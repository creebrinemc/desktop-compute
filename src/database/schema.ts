import {
  index,
  integer,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

export const agentRequests = sqliteTable(
  "agent_requests",
  {
    id: text("id").primaryKey(),
    agentId: text("agent_id").notNull(),
    conversationId: text("conversation_id"),
    modelProfile: text("model_profile").notNull(),
    priority: text("priority").notNull(),
    status: text("status").notNull(),
    payload: text("payload").notNull(),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    index("agent_requests_status_priority_idx").on(
      table.status,
      table.priority,
      table.createdAt,
    ),
    index("agent_requests_agent_id_idx").on(table.agentId),
  ],
);

export const requestResults = sqliteTable("request_results", {
  requestId: text("request_id")
    .primaryKey()
    .references(() => agentRequests.id),
  output: text("output").notNull(),
  metadata: text("metadata"),
  createdAt: integer("created_at").notNull(),
});
