import { config as loadEnv } from "dotenv";
import { resolve } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";
import { currentTenant } from "./context";
import { bindTenant } from "./rls";

loadEnv({ path: resolve(process.cwd(), ".env") });
loadEnv({ path: resolve(process.cwd(), "../../.env") });

const globalForPrisma = globalThis as unknown as {
  chatflowPrisma?: PrismaClient;
  chatflowAdminPrisma?: PrismaClient;
};

type ModelMethod = (...args: unknown[]) => Promise<unknown>;
type ModelDelegate = Record<string, ModelMethod>;

function createPool(connectionString: string, max: number) {
  return new PrismaPg({ connectionString, max });
}

function callOnTransaction(base: PrismaClient, modelKey: string, operation: string, args: unknown[]) {
  const scope = currentTenant();
  const delegate = (base as unknown as Record<string, ModelDelegate>)[modelKey];
  const run = delegate?.[operation];
  if (!run) {
    throw new Error(`Prisma operation ${operation} is not available on ${modelKey}.`);
  }
  if (!scope || (!scope.userId && !scope.organizationId)) {
    return run.apply(delegate, args);
  }
  const organizationId = scope.organizationId ?? "";
  const userId = scope.userId;
  return base.$transaction(
    async (tx) => {
      await bindTenant(tx, organizationId, userId);
      const boundDelegate = (tx as unknown as Record<string, ModelDelegate>)[modelKey];
      const boundRun = boundDelegate?.[operation];
      if (!boundRun) {
        throw new Error(`Prisma operation ${operation} is not available on ${modelKey}.`);
      }
      return boundRun.apply(boundDelegate, args);
    },
    { maxWait: 20_000, timeout: 20_000 },
  );
}

function wrapModel(base: PrismaClient, modelKey: string, model: object) {
  return new Proxy(model, {
    get(target, prop, receiver) {
      const value = Reflect.get(target, prop, receiver);
      if (typeof value !== "function" || typeof prop !== "string" || prop.startsWith("$")) {
        return typeof value === "function" ? value.bind(target) : value;
      }
      return (...args: unknown[]) => callOnTransaction(base, modelKey, prop, args);
    },
  });
}

function wrapClient(base: PrismaClient): PrismaClient {
  const models = new Map<string, object>();
  return new Proxy(base, {
    get(target, prop, receiver) {
      if (typeof prop !== "string") {
        return Reflect.get(target, prop, receiver);
      }
      const value = Reflect.get(target, prop, receiver);
      if (typeof value === "function") {
        return value.bind(target);
      }
      if (!value || typeof value !== "object" || prop.startsWith("$") || prop.startsWith("_")) {
        return value;
      }
      const cached = models.get(prop);
      if (cached) {
        return cached;
      }
      const wrapped = wrapModel(base, prop, value);
      models.set(prop, wrapped);
      return wrapped;
    },
  });
}

function createAdminClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured.");
  }
  return new PrismaClient({ adapter: createPool(connectionString, 2) });
}

function createAppClient(): PrismaClient {
  const connectionString = process.env.DATABASE_APP_URL?.trim();
  if (!connectionString) {
    throw new Error("DATABASE_APP_URL is not configured. Ordinary queries must use the chatflow_app role.");
  }
  return wrapClient(new PrismaClient({ adapter: createPool(connectionString, 10) }));
}

export function getPrisma(): PrismaClient {
  if (!globalForPrisma.chatflowPrisma) {
    globalForPrisma.chatflowPrisma = createAppClient();
  }
  return globalForPrisma.chatflowPrisma;
}

export function getAdminPrisma(): PrismaClient {
  if (!globalForPrisma.chatflowAdminPrisma) {
    globalForPrisma.chatflowAdminPrisma = createAdminClient();
  }
  return globalForPrisma.chatflowAdminPrisma;
}

export async function disconnectPrisma(): Promise<void> {
  if (globalForPrisma.chatflowPrisma) {
    await globalForPrisma.chatflowPrisma.$disconnect();
    globalForPrisma.chatflowPrisma = undefined;
  }
  if (globalForPrisma.chatflowAdminPrisma) {
    await globalForPrisma.chatflowAdminPrisma.$disconnect();
    globalForPrisma.chatflowAdminPrisma = undefined;
  }
}
