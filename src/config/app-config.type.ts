export type AppConfig = {
  nodeEnv: string;
  redisUrl: string;
  port: number;
  debug: boolean;
  logLevel: string;
  logService: string;
  corsOrigin: boolean | string | RegExp | (string | RegExp)[];
  judgeApiUrl: string;
  judgeAuthToken: string;
};
