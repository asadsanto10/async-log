import pino from "pino";
import { parentPort } from "worker_threads";

const ServiceName = "order-archive-service";

// Add error handling for the worker
process.on("uncaughtException", (error) => {
  console.error("Worker uncaught exception:", error);
  process.exit(1);
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("Worker unhandled rejection:", reason);
  process.exit(1);
});

// Simple pino logger - logs directly to stdout
const logger = pino({
  level: "debug",
  base: undefined,
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: {
    level(level) {
      return { level };
    },
  },
});

// Listen for log messages from main thread
if (parentPort) {
  parentPort.on("message", (message) => {
    const { type, data } = message;

    if (type === "log") {
      const { level, logData } = data;

      // Add service name to log data
      logData.service = ServiceName;

      // Route to appropriate log level
      switch (level) {
        case "error":
          logger.error(logData);
          break;
        case "warning":
          logger.warn(logData);
          break;
        case "debug":
          logger.debug(logData);
          break;
        case "info":
        default:
          logger.info(logData);
          break;
      }
    } else if (type === "flush") {
      logger.flush(() => {
        parentPort?.postMessage({ type: "flushed" });
      });
    } else if (type === "shutdown") {
      // Graceful shutdown
      logger.flush(() => {
        process.exit(0);
      });
    }
  });

  // Notify parent that worker is ready
  parentPort.postMessage({ type: "ready" });
}
