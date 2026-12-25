import { describe, expect, test } from "bun:test";
import { app } from "../src/api/server";

describe("Desktop Compute API", () => {
  test("GET /health returns healthy status", async () => {
    const response = await app.request("/health");
    const body = await response.json() as {
      status: string;
      service: string;
    };

    expect(response.status).toBe(200);
    expect(body.status).toBe("ok");
    expect(body.service).toBe("desktop-compute");
  });

  test("GET /status confirms database connectivity", async () => {
    const response = await app.request("/status");
    const body = await response.json() as {
      status: string;
      database: string;
    };

    expect(response.status).toBe(200);
    expect(body.status).toBe("operational");
    expect(body.database).toBe("connected");
  });
});
