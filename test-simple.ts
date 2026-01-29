import { log, InfoLog, ErrorLog, flushLogs, shutdownLogger } from "./log.js";

console.log("Testing logger...");

// Send multiple logs
log({
  level: InfoLog,
  message: "Test message 1",
  extra: "Testing console output",
});

log({
  level: ErrorLog,
  message: "Test error message",
  extra: "This should appear in console",
});

log({
  level: InfoLog,
  path: "/api/test",
  method: "GET",
  status: 200,
  latency: 50,
});

// Wait for logs to flush
setTimeout(async () => {
  console.log("Flushing logs...");
  await flushLogs();
  console.log("Test complete");
  await shutdownLogger();
  process.exit(0);
}, 3000);
