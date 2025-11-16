export type AppConfig = {
  nodeEnv: string;
  redisUrl: string;
  port: number;
  socketPort: number;
  debug: boolean;
  logLevel: string;
  logService: string;
  logFilePath?: string;
  corsOrigin: boolean | string | RegExp | (string | RegExp)[];
  judgeApiUrl: string;
  judgeAuthToken: string;
  minioEndpoint?: string;
  minioPort?: number;
  minioAccessKey?: string;
  minioSecretKey?: string;
  minioPublicUrl?: string;
};
