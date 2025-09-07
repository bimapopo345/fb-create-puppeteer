/**
 * Logger utility dengan Winston untuk logging yang lengkap
 */

const winston = require('winston');
const chalk = require('chalk');

// Custom format untuk console logging
const consoleFormat = winston.format.combine(
  winston.format.timestamp({ format: 'HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    const colorMap = {
      error: chalk.red,
      warn: chalk.yellow,
      info: chalk.blue,
      debug: chalk.gray,
      verbose: chalk.cyan
    };
    
    const colorFn = colorMap[level] || chalk.white;
    const metaStr = Object.keys(meta).length ? JSON.stringify(meta, null, 2) : '';
    
    return `${chalk.gray(timestamp)} ${colorFn(level.toUpperCase().padEnd(7))} ${message} ${metaStr}`;
  })
);

// Konfigurasi logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    // Console transport dengan format yang bagus
    new winston.transports.Console({
      format: consoleFormat
    }),
    
    // File transport untuk error logs
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }),
    
    // File transport untuk semua logs
    new winston.transports.File({
      filename: 'logs/combined.log',
      maxsize: 5242880, // 5MB
      maxFiles: 5
    })
  ]
});

// Helper methods untuk logging khusus
logger.request = (method, url, status, timing) => {
  const statusColor = status >= 400 ? chalk.red : status >= 300 ? chalk.yellow : chalk.green;
  logger.info(`${chalk.cyan(method)} ${url} ${statusColor(status)} ${chalk.gray(timing + 'ms')}`);
};

logger.console = (type, message, location) => {
  const typeColor = type === 'error' ? chalk.red : type === 'warn' ? chalk.yellow : chalk.blue;
  logger.info(`${typeColor('CONSOLE')} [${type}] ${message} ${chalk.gray(location || '')}`);
};

logger.network = (url, resourceType, status, size) => {
  const sizeStr = size ? `${(size / 1024).toFixed(1)}KB` : 'unknown';
  logger.debug(`${chalk.magenta('NETWORK')} ${resourceType} ${url} ${status} ${chalk.gray(sizeStr)}`);
};

logger.timing = (action, duration) => {
  logger.info(`${chalk.green('TIMING')} ${action} completed in ${chalk.yellow(duration + 'ms')}`);
};

module.exports = logger;