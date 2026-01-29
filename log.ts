import { Worker } from "worker_threads";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

export const InfoLog = "info";
export const DebugLog = "debug";
export const WarningLog = "warning";
export const ErrorLog = "error";

type LogLevel = "info" | "debug" | "warning" | "error";

interface Log {
  service?: string;
  level?: LogLevel;
  timestamp?: string;
  path?: string;
  query?: string;
  method?: string;
  message?: string;
  extra?: string;
  useragent?: string;
  ip?: string;
  caller?: string;
  status?: number;
  latency?: number;
  localTime?: string;
}

// Get current directory for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Worker thread instance
let logWorker: Worker | null = null;
let isWorkerReady = false;
let messageQueue: Array<{ type: string; data: any }> = [];

// Initialize worker thread
function initializeWorker(): void {
  if (logWorker) return;

  // Use tsx loader for TypeScript worker support
  // Note: When running with tsx, __dirname points to the source directory
  const workerPath = join(__dirname, "log-worker.ts");
  logWorker = new Worker(workerPath, {
    execArgv: process.execArgv, // Inherit tsx loader from parent process
  });

  logWorker.on("message", (message) => {
    if (message.type === "ready") {
      isWorkerReady = true;
      // Process queued messages
      while (messageQueue.length > 0) {
        const queuedMessage = messageQueue.shift();
        if (queuedMessage) {
          logWorker?.postMessage(queuedMessage);
        }
      }
    }
  });

  logWorker.on("error", (error) => {
    console.error("Log worker error:", error);
    // Fallback to console logging if worker fails
    isWorkerReady = false;
  });

  logWorker.on("exit", (code) => {
    if (code !== 0) {
      console.error(`Log worker stopped with exit code ${code}`);
      logWorker = null;
      isWorkerReady = false;
    }
  });
}

// Initialize worker on module load
initializeWorker();

// Send log message to worker thread
function sendToWorker(type: string, data: any): void {
  const message = { type, data };

  if (!logWorker || !isWorkerReady) {
    // Queue messages until worker is ready
    messageQueue.push(message);
    return;
  }

  try {
    logWorker.postMessage(message);
  } catch (error) {
    console.error("Failed to send log to worker:", error);
    // Fallback to console
    console.log(data);
  }
}

// Main log function - non-blocking
export function log(args: Log): void {
  const level: LogLevel = args.level ?? InfoLog;
  const { level: _, ...logData } = args;

  // Send to worker thread - this is non-blocking
  sendToWorker("log", { level, logData });
}

// Flush logs and wait for completion
export async function flushLogs(): Promise<void> {
  return new Promise((resolve) => {
    if (!logWorker || !isWorkerReady) {
      resolve();
      return;
    }

    const timeout = setTimeout(() => {
      resolve();
    }, 5000); // 5 second timeout

    const messageHandler = (message: any) => {
      if (message.type === "flushed") {
        clearTimeout(timeout);
        logWorker?.off("message", messageHandler);
        resolve();
      }
    };

    logWorker.on("message", messageHandler);
    sendToWorker("flush", {});
  });
}

// Graceful shutdown
export async function shutdownLogger(): Promise<void> {
  if (!logWorker) return;

  return new Promise((resolve) => {
    const timeout = setTimeout(() => {
      logWorker?.terminate();
      logWorker = null;
      isWorkerReady = false;
      messageQueue = [];
      resolve();
    }, 3000);

    logWorker?.once("exit", () => {
      clearTimeout(timeout);
      logWorker = null;
      isWorkerReady = false;
      messageQueue = [];
      resolve();
    });

    // Send shutdown message to worker
    sendToWorker("shutdown", {});
  });
}

// Handle process termination
process.on("SIGTERM", () => {
  shutdownLogger().then(() => process.exit(0));
});

process.on("SIGINT", () => {
  shutdownLogger().then(() => process.exit(0));
});
