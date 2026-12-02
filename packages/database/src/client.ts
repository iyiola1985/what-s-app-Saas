import { config as loadEnv } from "dotenv";
import { resolve } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";

loadEnv({ path: resolve(process.cwd(), ".env") });
loadEnv({ path: resolve(process.cwd(), "../../.env") });

const globalForPrisma = globalThis as unknown as { chatflowPrisma?: PrismaClient };

export function getPrisma(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured.");
  }
  if (!globalForPrisma.chatflowPrisma) {
    const adapter = new PrismaPg({ connectionString });
    globalForPrisma.chatflowPrisma = new PrismaClient({ adapter });
  }
  return globalForPrisma.chatflowPrisma;
}

export async function disconnectPrisma(): Promise<void> {
  if (globalForPrisma.chatflowPrisma) {
    await globalForPrisma.chatflowPrisma.$disconnect();
    globalForPrisma.chatflowPrisma = undefined;
  }
}
