import { z } from "zod";

const envSchema = z.object({
  // Application
  NODE_ENV: z.enum(["development", "staging", "production", "test"]).default("development"),
  PORT: z.string().default("3000"),
  APP_NAME: z.string().default("CinePlus Backend"),
  APP_URL: z.string().url().default("http://localhost:3000"),

  // Database
  DATABASE_URL: z.string().url().default("mongodb://localhost:27017/cineplus"),

  // Redis
  REDIS_HOST: z.string().default("localhost"),
  REDIS_PORT: z.string().default("6379"),
  REDIS_PASSWORD: z.string().optional(),
  REDIS_DB: z.string().default("0"),

  // JWT
  JWT_SECRET: z.string().min(32),
  JWT_ACCESS_EXPIRY: z.string().default("15m"),
  JWT_REFRESH_EXPIRY: z.string().default("7d"),

  // OAuth2
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_CALLBACK_URL: z.string().url().optional(),
  FACEBOOK_APP_ID: z.string().optional(),
  FACEBOOK_APP_SECRET: z.string().optional(),
  FACEBOOK_CALLBACK_URL: z.string().url().optional(),

  // Payment
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_PUBLISHABLE_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),

  // Cloudinary
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),

  // Twilio
  TWILIO_ACCOUNT_SID: z.string().optional(),
  TWILIO_AUTH_TOKEN: z.string().optional(),
  TWILIO_PHONE_NUMBER: z.string().optional(),

  // Firebase
  FIREBASE_PROJECT_ID: z.string().optional(),
  FIREBASE_PRIVATE_KEY: z.string().optional(),
  FIREBASE_CLIENT_EMAIL: z.string().optional(),

  // Email
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.string().optional(),
  SMTP_SECURE: z.string().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  SMTP_FROM_NAME: z.string().default("CinePlus"),
  SMTP_FROM_EMAIL: z.string().email().optional(),

  // CORS
  CORS_ORIGIN: z.string().default("http://localhost:5173"),

  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: z.string().default("900000"),
  RATE_LIMIT_MAX_REQUESTS_UNAUTHENTICATED: z.string().default("100"),
  RATE_LIMIT_MAX_REQUESTS_AUTHENTICATED: z.string().default("1000"),
  RATE_LIMIT_MAX_REQUESTS_BOOKING: z.string().default("5"),

  // Security
  BCRYPT_ROUNDS: z.string().default("12"),
  ACCOUNT_LOCKOUT_THRESHOLD: z.string().default("3"),
  ACCOUNT_LOCKOUT_DURATION_MINUTES: z.string().default("30"),

  // Seat Locking
  SEAT_LOCK_DURATION_MINUTES: z.string().default("10"),

  // Booking
  BOOKING_EXPIRY_MINUTES: z.string().default("10"),
  BOOKING_CANCELLATION_HOURS: z.string().default("2"),

  // Cache TTL
  CACHE_TTL_SEARCH: z.string().default("300"),
  CACHE_TTL_RECOMMENDATIONS: z.string().default("3600"),
  CACHE_TTL_ANALYTICS: z.string().default("900"),
  CACHE_TTL_PRICING: z.string().default("300"),
  CACHE_TTL_INVOICE: z.string().default("86400"),

  // Job Queue
  QUEUE_CONCURRENCY: z.string().default("5"),

  // Logging
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  LOG_FILE_PATH: z.string().default("./logs"),
  LOG_MAX_FILES: z.string().default("30"),
});

export type Env = z.infer<typeof envSchema>;

function validateEnv(): Env {
  try {
    return envSchema.parse(process.env);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const missingVars = error.errors.map((err) => err.path.join(".")).join(", ");
      throw new Error(`Missing or invalid environment variables: ${missingVars}`);
    }
    throw error;
  }
}

export const env = validateEnv();
