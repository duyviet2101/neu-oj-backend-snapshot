export type AppConfig = {
  nodeEnv: string;
  port: number;
  debug: boolean;
  corsOrigin: boolean | string | RegExp | (string | RegExp)[];
};
