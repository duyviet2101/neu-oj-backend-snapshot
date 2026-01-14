export enum Environment {
  LOCAL = 'local',
  DEVELOPMENT = 'development',
  STAGING = 'staging',
  PRODUCTION = 'production',
  TEST = 'test',
}

export const DEFAULT_PAGE_LIMIT = 10;
export const DEFAULT_CURRENT_PAGE = 1;
export const DEFAULT_MAX_PAGE_LIMIT = 100;

export enum Order {
  ASC = 'ASC',
  DESC = 'DESC',
}

export const IS_PUBLIC = 'isPublic';
export const IS_NEU_ACCOUNT = 'isNeuAccount';
export const IS_AUTH_OPTIONAL = 'isAuthOptional';
export const IS_ADMIN = 'isAdmin';

export enum LogService {
  CONSOLE = 'console',
  GOOGLE_LOGGING = 'google_logging',
  AWS_CLOUDWATCH = 'aws_cloudwatch',
}

// Redact value of these paths from logs
export const loggingRedactPaths = [
  'req.headers.authorization',
  'req.body.token',
  'req.body.refreshToken',
  'req.body.email',
  'req.body.password',
  'req.body.oldPassword',
];
