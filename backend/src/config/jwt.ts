import { env } from "./env";

export const jwtConfig = {
  secret: env.JWT_SECRET,
  accessTokenExpiry: env.JWT_ACCESS_EXPIRY,
  refreshTokenExpiry: env.JWT_REFRESH_EXPIRY,
  issuer: env.APP_NAME,
  audience: env.APP_URL,
};
