import { log, flushLogs, shutdownLogger, InfoLog, ErrorLog, DebugLog, WarningLog } from "./log.js";

// Example 1: Simple info log
log({
  level: InfoLog,
  message: "Server started successfully",
  extra: "Listening on port 3000",
});

// Example 2: HTTP request log
log({
  level: InfoLog,
  path: "/api/orders",
  method: "GET",
  status: 200,
  latency: 45,
  ip: "192.168.1.1",
  useragent: "Mozilla/5.0",
});

// Example 3: Error log
log({
  level: ErrorLog,
  message: "Database connection failed",
  extra: JSON.stringify({ error: "Connection timeout", code: "ETIMEDOUT" }),
  caller: "database.connect()",
});

// Example 4: Debug log
log({
  level: DebugLog,
  message: "Processing order",
  extra: JSON.stringify({ orderId: "12345", userId: "user-abc" }),
});

// Example 5: Warning log
log({
  level: WarningLog,
  message: "High memory usage detected",
  extra: "Memory usage: 85%",
});

// Example 6: API endpoint with multiple fields
log({
  level: InfoLog,
  path: "/api/users/123",
  query: "?include=orders",
  method: "POST",
  status: 201,
  latency: 120,
  ip: "10.0.0.5",
  useragent: "axios/1.4.0",
  message: "User created successfully",
});

// Example: Graceful shutdown
// When your application is shutting down, flush logs
async function gracefulShutdown() {
  console.log("Shutting down...");
  await flushLogs(); // Wait for all logs to be written
  await shutdownLogger(); // Terminate the worker thread
  console.log("Shutdown complete");
}

// You can also just use flushLogs() without shutdownLogger()
// if you want to ensure logs are written but keep the worker running
setTimeout(async () => {
  await gracefulShutdown();
}, 1000);
