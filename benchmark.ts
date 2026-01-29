import { log, flushLogs, InfoLog, DebugLog, ErrorLog } from "./log.js";

interface BenchmarkResult {
  totalLogs: number;
  duration: number;
  logsPerSecond: number;
  avgTimePerLog: number;
  memoryUsed: number;
}

function formatBytes(bytes: number): string {
  return (bytes / 1024 / 1024).toFixed(2);
}

function formatNumber(num: number): string {
  return num.toLocaleString();
}

async function runBenchmark(
  totalLogs: number,
  testName: string
): Promise<BenchmarkResult> {
  console.log(`\n🚀 Starting ${testName}...`);
  console.log(`Target: ${formatNumber(totalLogs)} logs\n`);

  // Force garbage collection if available
  if (global.gc) {
    global.gc();
  }

  const startMemory = process.memoryUsage().heapUsed;
  const startTime = process.hrtime.bigint();

  // Generate logs
  for (let i = 0; i < totalLogs; i++) {
    const level = i % 3 === 0 ? ErrorLog : i % 2 === 0 ? DebugLog : InfoLog;

    log({
      level,
      path: `/api/orders/${i}`,
      method: i % 2 === 0 ? "GET" : "POST",
      message: `Processing order ${i}`,
      status: 200,
      latency: Math.random() * 100,
      ip: `192.168.1.${i % 255}`,
      useragent: "Mozilla/5.0",
      query: `?id=${i}`,
    });

    // Progress indicator
    if ((i + 1) % 100000 === 0) {
      const progress = ((i + 1) / totalLogs) * 100;
      const elapsed = Number(process.hrtime.bigint() - startTime) / 1e9;
      const rate = (i + 1) / elapsed;
      console.log(
        `Progress: ${progress.toFixed(0)}% | ${formatNumber(
          i + 1
        )} logs | ${rate.toFixed(0)} logs/sec`
      );
    }
  }

  const endTime = process.hrtime.bigint();
  const duration = Number(endTime - startTime) / 1e9; // Convert to seconds

  console.log(`\n⏳ Flushing logs to Loki...`);
  await flushLogs();

  const endMemory = process.memoryUsage().heapUsed;
  const memoryUsed = endMemory - startMemory;

  const result: BenchmarkResult = {
    totalLogs,
    duration,
    logsPerSecond: totalLogs / duration,
    avgTimePerLog: (duration / totalLogs) * 1000, // ms
    memoryUsed,
  };

  return result;
}

function printResults(result: BenchmarkResult): void {
  console.log("\n" + "=".repeat(60));
  console.log("📊 BENCHMARK RESULTS");
  console.log("=".repeat(60));
  console.log(`Total Logs:           ${formatNumber(result.totalLogs)}`);
  console.log(`Duration:             ${result.duration.toFixed(2)}s`);
  console.log(
    `Throughput:           ${formatNumber(
      Math.floor(result.logsPerSecond)
    )} logs/sec`
  );
  console.log(
    `Avg Time per Log:     ${(result.avgTimePerLog * 1000).toFixed(2)}μs`
  );
  console.log(`Memory Used:          ${formatBytes(result.memoryUsed)} MB`);
  console.log("=".repeat(60));

  // Performance evaluation
  console.log("\n📈 Performance Evaluation:");
  if (result.logsPerSecond > 100000) {
    console.log("✅ EXCELLENT - Suitable for high-traffic production");
  } else if (result.logsPerSecond > 50000) {
    console.log("✅ GOOD - Suitable for medium-traffic production");
  } else if (result.logsPerSecond > 10000) {
    console.log("⚠️  FAIR - May struggle under heavy load");
  } else {
    console.log("❌ POOR - Needs optimization");
  }
}

async function main(): Promise<void> {
  console.log("🔥 Logger Performance Benchmark");
  console.log("================================\n");
  console.log("Configuration:");
  console.log("- Pino with async worker transport");
  console.log("- Batching enabled (5s interval)");
  console.log("- Target: Loki @ http://localhost:3100\n");

  try {
    // Run 1M log benchmark
    const result = await runBenchmark(1_000_000, "1 Million Logs Test");
    printResults(result);

    console.log("\n✅ Benchmark completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("\n❌ Benchmark failed:", error);
    process.exit(1);
  }
}

// Run benchmark
main();
