// Global type definitions
declare global {
  namespace NodeJS {
    interface ProcessEnv {
      NODE_ENV: "development" | "staging" | "production";
      PORT: string;
      DATABASE_URL: string;
      REDIS_HOST: string;
      REDIS_PORT: string;
      JWT_SECRET: string;
    }
  }
}

export {};
