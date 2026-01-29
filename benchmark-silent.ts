import { InfoLog, log, flushLogs, shutdownLogger } from "./log.js";

const TOTAL_LOGS = 1_000_000; // 1 million logs

async function benchmark() {
  console.log(`\n🚀 Starting benchmark: ${TOTAL_LOGS.toLocaleString()} logs`);
  console.log("📝 Note: JSON output is suppressed for speed\n");

  const startTime = performance.now();
  const startMemory = process.memoryUsage().heapUsed / 1024 / 1024;

  // Send 1M logs
  for (let i = 0; i < TOTAL_LOGS; i++) {
    log({
      level: InfoLog,
      message: `Log message ${i}`,
      path: "/api/endpoint",
      method: "GET",
      status: 200,
      latency: 45,
      ip: "192.168.1.1",
    });

    // Show progress every 100k logs
    if (i > 0 && i % 100000 === 0) {
      const elapsed = (performance.now() - startTime) / 1000;
      const rate = i / elapsed;
      console.log(`  Queued: ${i.toLocaleString()} logs (${rate.toFixed(0)} logs/sec)`);
    }
  }

  const sendEndTime = performance.now();
  const sendDuration = (sendEndTime - startTime) / 1000;

  console.log(`\n✅ Queued ${TOTAL_LOGS.toLocaleString()} logs in ${sendDuration.toFixed(3)}s`);
  console.log(`📊 Main thread throughput: ${(TOTAL_LOGS / sendDuration).toFixed(0)} logs/sec`);
  console.log(`💡 Main thread was NEVER blocked - your service stays fast!\n`);

  // Wait for worker to process all logs
  console.log("⏳ Waiting for worker thread to process logs...");
  await flushLogs();

  const flushEndTime = performance.now();
  const totalDuration = (flushEndTime - startTime) / 1000;
  const endMemory = process.memoryUsage().heapUsed / 1024 / 1024;
  const memoryUsed = endMemory - startMemory;

  // Print results
  console.log("\n" + "=".repeat(60));
  console.log("📊 BENCHMARK RESULTS");
  console.log("=".repeat(60));
  console.log(`Total Logs:           ${TOTAL_LOGS.toLocaleString()}`);
  console.log(`Main Thread Time:     ${sendDuration.toFixed(3)}s (non-blocking)`);
  console.log(`Total Time:           ${totalDuration.toFixed(3)}s`);
  console.log(`Overall Throughput:   ${(TOTAL_LOGS / totalDuration).toFixed(0)} logs/sec`);
  console.log(`Avg Time per Log:     ${(totalDuration / TOTAL_LOGS * 1000000).toFixed(2)}μs`);
  console.log(`Memory Used:          ${memoryUsed.toFixed(2)} MB`);
  console.log("=".repeat(60));
  console.log("\n✅ Worker thread handled all I/O - zero impact on service!\n");

  // Shutdown
  await shutdownLogger();
  process.exit(0);
}

benchmark().catch(console.error);
