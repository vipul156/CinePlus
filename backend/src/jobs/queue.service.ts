import { Queue, Worker } from "bullmq";
import { redisConfig } from "@config/redis";

// Job queue service will be implemented here
export class QueueService {
  private queues: Map<string, Queue> = new Map();

  createQueue(name: string): Queue {
    if (!this.queues.has(name)) {
      const queue = new Queue(name, { connection: redisConfig });
      this.queues.set(name, queue);
    }
    return this.queues.get(name)!;
  }

  getQueue(name: string): Queue | undefined {
    return this.queues.get(name);
  }
}

export const queueService = new QueueService();
