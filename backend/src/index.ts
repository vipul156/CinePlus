import { createApp } from "./app";
import { env } from "@config/env";

const app = createApp();

app.listen(env.PORT, () => {
  console.log(`🚀 CinePlus Backend is running on ${env.APP_URL}`);
  console.log(`📚 API Documentation: ${env.APP_URL}/swagger`);
  console.log(`🏥 Health Check: ${env.APP_URL}/health`);
  console.log(`🌍 Environment: ${env.NODE_ENV}`);
});
