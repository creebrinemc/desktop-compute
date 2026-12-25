import { z } from "zod";

export const ModelProfileSchema = z.object({
  id: z.string().min(1).max(128),
  name: z.string().min(1).max(128),
  providerId: z.string().min(1).max(128),
  modelId: z.string().min(1).max(256),
  contextWindow: z.number().int().positive(),
  maxOutputTokens: z.number().int().positive(),
  capabilities: z.array(
    z.enum(["chat", "coding", "reasoning", "vision", "tools"]),
  ),
  temperature: z.number().min(0).max(2).default(0.7),
});

export type ModelProfile = z.infer<typeof ModelProfileSchema>;

export const DEFAULT_MODEL_PROFILES: ModelProfile[] = [
  {
    id: "general",
    name: "General Assistant",
    providerId: "ollama",
    modelId: "REPLACE_WITH_MODEL",
    contextWindow: 8192,
    maxOutputTokens: 2048,
    capabilities: ["chat", "reasoning", "tools"],
    temperature: 0.7,
  },
  {
    id: "coding",
    name: "Coding Assistant",
    providerId: "ollama",
    modelId: "REPLACE_WITH_MODEL",
    contextWindow: 8192,
    maxOutputTokens: 4096,
    capabilities: ["chat", "coding", "reasoning", "tools"],
    temperature: 0.3,
  },
];
