import { GenReqId, Options, ReqId } from 'pino-http';
import { ConfigService } from '@nestjs/config';
import { AllConfigType } from '@/config/config.type';
import { Params } from 'nestjs-pino';
import type { IncomingMessage, ServerResponse } from 'http';
import { v4 as uuidv4 } from 'uuid';
import { loggingRedactPaths, LogService } from '@/constants/app.constant';
import * as path from 'path';
import * as fs from 'fs';

const genReqId: GenReqId = (
  req: IncomingMessage,
  res: ServerResponse<IncomingMessage>,
) => {
  const id: ReqId = req.headers['x-request-id'] || uuidv4();
  res.setHeader('X-Request-Id', id.toString());
  return id;
};

const customSuccessMessage = (
  req: IncomingMessage,
  res: ServerResponse<IncomingMessage>,
  responseTime: number,
) => {
  return `[${req.id || '*'}] "${req.method} ${req.url}" ${res.statusCode} - "${req.headers['host']}" "${req.headers['user-agent']}" - ${responseTime} ms`;
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const customReceivedMessage = (req: IncomingMessage) => {
  return `[${req.id || '*'}] "${req.method} ${req.url}"`;
};

const customErrorMessage = (req, res, err) => {
  return `[${req.id || '*'}] "${req.method} ${req.url}" ${res.statusCode} - "${req.headers['host']}" "${req.headers['user-agent']}" - message: ${err.message}`;
};

function logServiceConfig(logService: string): Options {
  switch (logService) {
    case LogService.CONSOLE:
    default:
      return consoleLoggingConfig();
  }
}

function consoleLoggingConfig(): Options {
  return {
    messageKey: 'msg',
    transport: {
      target: 'pino-pretty',
      options: {
        singleLine: true,
        ignore:
          'req.id,req.method,req.url,req.headers,req.remoteAddress,req.remotePort,res.headers',
      },
    },
  };
}

function fileLoggingConfig(logFilePath: string): Options {
  // Ensure directory exists
  const logDir = path.dirname(logFilePath);
  if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
  }

  return {
    messageKey: 'message', // Loki-friendly message key
    transport: {
      target: 'pino-roll',
      options: {
        file: logFilePath,
        frequency: 'daily', // Rotate daily
        size: '50m', // Max 50MB per file
        mkdir: true,
        extension: '.log',
        // JSON format - no pretty printing for Loki
      },
    },
  };
}

function multiTransportConfig(logFilePath: string): Options {
  // Ensure directory exists
  const logDir = path.dirname(logFilePath);
  if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
  }

  return {
    messageKey: 'message',
    transport: {
      targets: [
        // Console transport with pretty printing
        {
          target: 'pino-pretty',
          level: 'info',
          options: {
            singleLine: true,
            ignore:
              'req.id,req.method,req.url,req.headers,req.remoteAddress,req.remotePort,res.headers',
          },
        },
        // File transport with JSON format for Loki
        {
          target: 'pino-roll',
          level: 'info',
          options: {
            file: logFilePath,
            frequency: 'daily',
            size: '50m',
            mkdir: true,
            extension: '.log',
          },
        },
      ],
    },
  };
}

async function loggerFactory(
  configService: ConfigService<AllConfigType>,
): Promise<Params> {
  const logLevel = configService.get('app.logLevel', { infer: true });
  const logService = configService.get('app.logService', { infer: true });
  const logFilePath = configService.get('app.logFilePath', { infer: true });
  const isDebug = configService.get('app.debug', { infer: true });
  const nodeEnv = configService.get('app.nodeEnv', { infer: true });

  // Choose transport based on environment and configuration
  let transportConfig: Options;
  if (nodeEnv === 'production') {
    // Production: Both console and file
    transportConfig = multiTransportConfig(logFilePath);
  } else if (process.env.APP_LOG_FILE_PATH) {
    // Development: Only write to file if explicitly set in env
    transportConfig = multiTransportConfig(logFilePath);
  } else {
    // Development: Console only (default)
    transportConfig = logServiceConfig(logService);
  }

  const pinoHttpOptions: Options = {
    level: logLevel,
    genReqId: isDebug ? genReqId : undefined,
    // Skip logging for health check and metrics endpoints
    autoLogging: {
      ignore: (req: IncomingMessage) => {
        const url = req.url || '';
        return (
          url.includes('/neu-oj-metrics') ||
          url.includes('/health') ||
          url.includes('/health/liveness') ||
          url.includes('/health/readiness')
        );
      },
    },
    serializers: {
      req: (req) => {
        return {
          id: req.id,
          method: req.method,
          url: req.url,
          query: req.query,
          params: req.params,
          headers: {
            host: req.headers.host,
            'user-agent': req.headers['user-agent'],
            'content-type': req.headers['content-type'],
            referer: req.headers.referer,
          },
          remoteAddress: req.remoteAddress,
          remotePort: req.remotePort,
          body: req.raw?.body, // Request body
        };
      },
      res: (res) => {
        return {
          statusCode: res.statusCode,
          headers: {
            'content-type': res.headers?.['content-type'],
            'content-length': res.headers?.['content-length'],
          },
        };
      },
    },
    customSuccessMessage,
    // customReceivedMessage,
    customErrorMessage,
    redact: {
      paths: loggingRedactPaths,
      censor: '**GDPR COMPLIANT**',
    }, // Redact sensitive information
    ...transportConfig,
  };

  return {
    pinoHttp: pinoHttpOptions,
  };
}

export default loggerFactory;
