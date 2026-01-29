// Example: Using logger in your service
import { log, InfoLog, ErrorLog, DebugLog } from "./log.js";

// Your service code
console.log("Service starting...");

// Log whenever something happens
log({
  level: InfoLog,
  message: "Service started successfully",
  extra: "Ready to handle requests",
});

// Example API handler
function handleRequest(path: string, method: string) {
  const startTime = Date.now();

  // Your business logic here

  const latency = Date.now() - startTime;

  // Log the request - this will appear in console
  log({
    level: InfoLog,
    path: path,
    method: method,
    status: 200,
    latency: latency,
    ip: "192.168.1.1",
  });
}

// Simulate some requests
handleRequest("/api/orders", "GET");
handleRequest("/api/users/123", "POST");

// Log errors when they happen
try {
  // Some operation that might fail
  throw new Error("Connection timeout");
} catch (error) {
  log({
    level: ErrorLog,
    message: "Database error",
    extra: error instanceof Error ? error.message : String(error),
    caller: "handleRequest()",
  });
}

// Debug logs
log({
  level: DebugLog,
  message: "Processing batch",
  extra: JSON.stringify({ batchSize: 100, queueLength: 500 }),
});

console.log("Service running... Check the JSON logs above!");

// Keep service running
setTimeout(() => {
  console.log("Service still running...");
}, 2000);
