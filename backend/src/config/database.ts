import { env } from "./env";

export const databaseConfig = {
  url: env.DATABASE_URL,
  options: {
    maxPoolSize: 100,
    minPoolSize: 10,
    maxIdleTimeMS: 30000,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  },
};
