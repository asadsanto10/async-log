import { log, flushLogs, InfoLog, ErrorLog, DebugLog } from "./log.js";

async function testLogger(): Promise<void> {
  console.log("🧪 Testing Logger...\n");

  // Test different log levels
  log({
    level: InfoLog,
    message: "Test info log",
    path: "/api/test",
    method: "GET",
    status: 200,
  });

  log({
    level: DebugLog,
    message: "Test debug log",
    extra: "Debug information",
  });

  log({
    level: ErrorLog,
    message: "Test error log",
    path: "/api/error",
    status: 500,
  });

  console.log("✅ Sent 3 test logs");
  console.log("⏳ Flushing to Loki...");

  await flushLogs();

  console.log("✅ Logs flushed successfully!");
  console.log("\nCheck Loki at: http://localhost:3100");

  process.exit(0);
}

testLogger();
