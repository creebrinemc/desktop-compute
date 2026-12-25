import { eq } from "drizzle-orm";
import { db } from "../database/client";
import { requestResults } from "../database/schema";
import type { ExecutionResult } from "../providers/interface";

export function saveRequestResult(
  requestId: string,
  result: ExecutionResult,
) {
  const createdAt = Date.now();

  db.insert(requestResults)
    .values({
      requestId,
      output: result.text,
      metadata: result.metadata
        ? JSON.stringify(result.metadata)
        : null,
      createdAt,
    })
    .run();

  return getRequestResult(requestId);
}

export function getRequestResult(requestId: string) {
  const result = db
    .select()
    .from(requestResults)
    .where(eq(requestResults.requestId, requestId))
    .get();

  if (!result) return null;

  return {
    requestId: result.requestId,
    text: result.output,
    metadata: result.metadata
      ? JSON.parse(result.metadata)
      : null,
    createdAt: result.createdAt,
  };
}
