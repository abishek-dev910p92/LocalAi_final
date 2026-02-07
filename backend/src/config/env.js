// Load environment variables and export config
import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: process.env.PORT || 5000,
  db: {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
  },
  jwtSecret: process.env.JWT_SECRET,
  frontendOrigins: (process.env.FRONTEND_ORIGINS || 'http://localhost:5173,https://localaitv.com,https://www.localaitv.com,https://app.localaitv.com')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean),
  requireHttps: process.env.REQUIRE_HTTPS === 'true',
  sslKeyPath: process.env.SSL_KEY_PATH || null,
  sslCertPath: process.env.SSL_CERT_PATH || null,
  requestTimeoutMs: Number.parseInt(process.env.REQUEST_TIMEOUT_MS || '30000', 10),
  headersTimeoutMs: Number.parseInt(process.env.HEADERS_TIMEOUT_MS || '35000', 10)
};

