import { config as loadEnv } from "dotenv";
import { resolve } from "node:path";
import { Worker, type Job } from "bullmq";
import IORedis from "ioredis";
import { getPrisma } from "@chatflow/database";

loadEnv({ path: resolve(process.cwd(), ".env") });
loadEnv({ path: resolve(process.cwd(), "../../.env") });

const redisUrl = process.env.REDIS_URL;

if (!redisUrl) {
  console.error("REDIS_URL is not configured. The worker will not start.");
  process.exit(1);
}

const connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });

const STAGE_ONE_MESSAGE =
  "This queue is registered, but the Stage 1 worker does not send WhatsApp messages or webhook deliveries.";

async function markUnimplemented(job: Job, queueName: string): Promise<void> {
  const messageJobId = typeof job.data?.messageJobId === "string" ? job.data.messageJobId : null;
  if (messageJobId && process.env.DATABASE_URL) {
    await getPrisma().messageJob.update({
      where: { id: messageJobId },
      data: {
        status: "FAILED",
        attempts: { increment: 1 },
        lastError: `${queueName}: ${STAGE_ONE_MESSAGE}`,
      },
    });
  }
  throw new Error(`${queueName}: ${STAGE_ONE_MESSAGE}`);
}

const queues = ["message.send", "webhook.deliver", "campaign.schedule"] as const;

const workers = queues.map(
  (name) =>
    new Worker(name, (job) => markUnimplemented(job, name), {
      connection,
      concurrency: 2,
    }),
);

for (const worker of workers) {
  worker.on("failed", (job, error) => {
    console.error(`[${worker.name}] job ${job?.id ?? "unknown"} failed: ${error.message}`);
  });
}

console.log(`Chatflow worker listening on ${queues.join(", ")}.`);

async function shutdown(): Promise<void> {
  await Promise.all(workers.map((worker) => worker.close()));
  await connection.quit();
  process.exit(0);
}

process.on("SIGINT", () => {
  void shutdown();
});
process.on("SIGTERM", () => {
  void shutdown();
});
