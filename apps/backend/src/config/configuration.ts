export interface AppConfig {
  port: number;
  nodeEnv: string;
  mongodbUri: string;
  firebase: {
    projectId: string;
    clientEmail: string;
    privateKey: string;
  };
  jwt: {
    secret: string;
    expiresIn: string;
    refreshExpiresIn: string;
  };
  cors: {
    allowedOrigins: string[];
  };
  rateLimit: {
    ttl: number;
    limit: number;
  };
}

export default (): AppConfig => ({
  port: parseInt(process.env['PORT'] ?? '3000', 10),
  nodeEnv: process.env['NODE_ENV'] ?? 'development',
  mongodbUri: process.env['MONGODB_URI'] ?? '',
  firebase: {
    projectId: process.env['FIREBASE_PROJECT_ID'] ?? '',
    clientEmail: process.env['FIREBASE_CLIENT_EMAIL'] ?? '',
    privateKey: (process.env['FIREBASE_PRIVATE_KEY'] ?? '').replace(/\\n/g, '\n'),
  },
  jwt: {
    secret: process.env['JWT_SECRET'] ?? '',
    expiresIn: process.env['JWT_EXPIRES_IN'] ?? '7d',
    refreshExpiresIn: '30d',
  },
  cors: {
    allowedOrigins: (process.env['CORS_ALLOWED_ORIGINS'] ?? 'http://localhost:8081,http://localhost:19006')
      .split(',')
      .map((origin) => origin.trim()),
  },
  rateLimit: {
    ttl: parseInt(process.env['RATE_LIMIT_TTL'] ?? '60000', 10),
    limit: parseInt(process.env['RATE_LIMIT_MAX'] ?? '100', 10),
  },
});
