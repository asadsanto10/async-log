# High-Performance Worker-Based Logger

Non-blocking, function-based logging with Node.js Worker Threads + Pino + Loki. Zero performance impact on your main service.

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Loki (Docker)
```bash
docker run -d \
  --name loki \
  -p 3100:3100 \
  grafana/loki:latest \
  -config.file=/etc/loki/local-config.yaml
```

### 3. Use in Your Code
```typescript
import { log, InfoLog } from "./log.js";

log({
  level: InfoLog,
  message: "Server started",
  extra: "Port 3000",
});
```

### 4. Run Tests & Benchmarks
```bash
npm test          # Test logger
npm run benchmark # 1M logs benchmark
```

## Architecture

```
┌─────────────────┐         ┌──────────────────┐
│   Main Thread   │         │  Worker Thread   │
│  (Your Service) │         │  (Log Handler)   │
│                 │         │                  │
│  log() ────────►│ Queue   │─► Pino Logger    │
│  [Non-Blocking] │ Message │   ├─► Loki       │
│                 │         │   └─► Batching   │
└─────────────────┘         └──────────────────┘
```

## How It Works

1. **Worker Thread**: Logging runs in a separate thread (log-worker.ts)
2. **Message Queue**: Logs are queued and sent to worker asynchronously
3. **Non-Blocking**: Main service never waits for I/O
4. **Batching**: Logs are sent to Loki in batches (every 5s)
5. **Graceful Shutdown**: Auto-flushes on SIGTERM/SIGINT

## Performance Features

✅ **Worker thread** - Separate thread for all logging I/O
✅ **Message queue** - Buffer logs until worker is ready
✅ **Non-blocking API** - Zero impact on main service
✅ **Batching** - 5-second intervals to Loki
✅ **Function-based** - No classes, simple API
✅ **Graceful shutdown** - Flushes all logs before exit

## Usage Examples

### Basic Logging
```typescript
import { log, InfoLog, ErrorLog, DebugLog, WarningLog } from "./log.js";

// Info log
log({
  level: InfoLog,
  message: "Server started",
  extra: "Port 3000",
});

// HTTP request log
log({
  level: InfoLog,
  path: "/api/orders",
  method: "GET",
  status: 200,
  latency: 45,
  ip: "192.168.1.1",
});

// Error log
log({
  level: ErrorLog,
  message: "Database connection failed",
  caller: "connectDB()",
});
```

### Graceful Shutdown
```typescript
import { flushLogs, shutdownLogger } from "./log.js";

async function shutdown() {
  await flushLogs();        // Wait for all logs
  await shutdownLogger();   // Terminate worker
  process.exit(0);
}

process.on("SIGTERM", shutdown);
```

## Configuration

### Change Loki URL
Edit [log-worker.ts:7-43](log-worker.ts#L7-L43):
```typescript
const transport = pino.transport({
  targets: [{
    target: "pino-loki",
    options: {
      host: "http://your-loki-url:3100",
      batching: true,
      interval: 5,
    },
  }],
});
```

### Change Service Name
Edit [log-worker.ts:4](log-worker.ts#L4):
```typescript
const ServiceName = "your-service-name";
```

## API Reference

### `log(args: Log): void`
Non-blocking log function.

**Fields:**
- `level`: "info" | "debug" | "warning" | "error"
- `message`: Log message
- `path`, `method`, `status`: HTTP fields
- `latency`: Request time in ms
- `ip`, `useragent`: Client info
- `caller`: Function/method name
- `extra`: Additional data

### `flushLogs(): Promise<void>`
Wait for all logs to be written. Use before shutdown.

### `shutdownLogger(): Promise<void>`
Flush logs and terminate worker thread.

## Performance Target

**Goal:** Process 1M logs in < 10 seconds
- Throughput: > 100K logs/sec
- Memory: < 100MB
- Main thread: 0% blocking

## Files

- [log.ts](log.ts) - Main logger with worker thread management
- [log-worker.ts](log-worker.ts) - Worker thread that handles Pino + Loki
- [example-usage.ts](example-usage.ts) - Usage examples

## Troubleshooting

**Worker not starting?**
- Ensure tsx is installed: `npm install tsx`
- Check [log-worker.ts](log-worker.ts) exists

**Logs not in Loki?**
- Verify Loki URL in [log-worker.ts:34](log-worker.ts#L34)
- Check Loki is running: `curl http://localhost:3100/ready`

**High memory?**
- Reduce batch interval in [log-worker.ts:36](log-worker.ts#L36)
- Monitor queue size during load
