import { InfoLog, log } from "./log";

const a = () => {
  // console.time("log-duration");
  // for (let index = 0; index < 100; index++) {
  //   log({
  //     level: InfoLog,
  //     message: "Your message" + index,
  //     path: "/api/endpoint",
  //     method: "GET",
  //     status: 200,
  //     latency: 45,
  //   });
  // }
  // console.timeEnd("log-duration");

  setInterval(() => {
    log({
      level: InfoLog,
      message: "Your message",
      path: "/api/endpoint",
      method: "GET",
      status: 200,
      latency: 45,
    });
    console.log(new Date().toISOString());
  }, 1000);
};

a();
console.log("okkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk");

import { flushLogs, shutdownLogger } from "./log.js";

const TOTAL_LOGS = 100000; // 1 million logs

async function benchmark() {
  console.log(`\n🚀 Starting benchmark: ${TOTAL_LOGS.toLocaleString()} logs\n`);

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
  }

  const sendEndTime = performance.now();
  const sendDuration = (sendEndTime - startTime) / 1000;

  console.log(
    `✅ Queued ${TOTAL_LOGS.toLocaleString()} logs in ${sendDuration.toFixed(3)}s`,
  );
  console.log(
    `📊 Queueing throughput: ${(TOTAL_LOGS / sendDuration).toFixed(0)} logs/sec\n`,
  );

  // Wait for worker to process all logs
  console.log("⏳ Flushing logs to worker thread...");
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
  console.log(`Total Duration:       ${totalDuration.toFixed(3)}s`);
  console.log(
    `Throughput:           ${(TOTAL_LOGS / totalDuration).toFixed(0)} logs/sec`,
  );
  console.log(
    `Avg Time per Log:     ${((totalDuration / TOTAL_LOGS) * 1000000).toFixed(2)}μs`,
  );
  console.log(`Memory Used:          ${memoryUsed.toFixed(2)} MB`);
  console.log("=".repeat(60) + "\n");

  // Shutdown
  await shutdownLogger();
  process.exit(0);
}

// benchmark().catch(console.error);
// console.log("okkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk");
