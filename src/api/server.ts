import { Hono } from "hono";
import { logger } from "hono/logger";
import pino from "pino";
import { ZodError } from "zod";
import { config } from "../config";
import { checkDatabase } from "../database/client";
import {
  createRequest,
  getRequest,
  recoverInterruptedRequests,
  RequestNotFoundError,
  InvalidTransitionError,
} from "../requests/manager";
import { CreateRequestSchema } from "../requests/types";
import { getQueue, getQueueStats } from "../scheduler/queue";
import { dispatcher, schedulerConfig } from "../scheduler/runtime";

const log = pino({
  level: config.NODE_ENV === "production" ? "info" : "debug",
});

export const app = new Hono();

app.use("*", logger());

app.get("/health", (c) => {
  return c.json({
    status: "ok",
    service: "desktop-compute",
    timestamp: new Date().toISOString(),
  });
});

app.get("/status", (c) => {
  let database: "connected" | "disconnected" = "disconnected";

  try {
    checkDatabase();
    database = "connected";
  } catch (error) {
    log.error({ error }, "Database health check failed");
  }

  return c.json({
    service: "desktop-compute",
    status: database === "connected" ? "operational" : "degraded",
    database,
    uptime: process.uptime(),
    version: "0.1.0",
  }, database === "connected" ? 200 : 503);
});

app.post("/v1/requests", async (c) => {
  try {
    const body: unknown = await c.req.json();
    const validated = CreateRequestSchema.parse(body);
    const request = createRequest(validated);

    return c.json({ request }, 201);
  } catch (error) {
    if (error instanceof ZodError) {
      return c.json({
        error: "Invalid request",
        details: error.issues,
      }, 400);
    }

    log.error({ error }, "Failed to create request");
    return c.json({ error: "Internal server error" }, 500);
  }
});

app.get("/v1/requests/:id", (c) => {
  const request = getRequest(c.req.param("id"));

  if (!request) {
    return c.json({ error: "Request not found" }, 404);
  }

  return c.json({ request });
});

app.get("/v1/queue", (c) => {
  return c.json({
    requests: getQueue(),
    stats: getQueueStats(),
  });
});

app.get("/v1/scheduler/status", (c) => {
  return c.json({
    status: dispatcher.active ? "busy" : "idle",
    activeRequestId: dispatcher.active,
    maxConcurrency: schedulerConfig.maxConcurrency,
    executionProvider: schedulerConfig.executionProvider,
    queue: getQueueStats(),
  });
});

app.post("/v1/requests/:id/cancel", (c) => {
  try {
    const request = dispatcher.cancel(c.req.param("id"));
    return c.json({ request });
  } catch (error) {
    if (error instanceof RequestNotFoundError) {
      return c.json({ error: error.message }, 404);
    }

    if (error instanceof InvalidTransitionError) {
      return c.json({ error: error.message }, 409);
    }

    log.error({ error }, "Failed to cancel request");
    return c.json({ error: "Internal server error" }, 500);
  }
});

if (import.meta.main) {
  const recovered = recoverInterruptedRequests();
  log.info({ recovered }, "Recovered interrupted requests");
}

export default {
  port: config.PORT,
  hostname: config.HOST,
  fetch: app.fetch,
};

log.info(
  { host: config.HOST, port: config.PORT },
  "Desktop Compute API initialized",
);
