import type { z } from 'zod';

export interface StructuredRequest<T> {
  model: string;
  schema: z.ZodType<T>;
  schemaName: string;
  temperature: number;
  messages: { role: 'system' | 'user'; content: string }[];
}

export interface LLMProvider {
  completeStructured<T>(request: StructuredRequest<T>): Promise<{ data: T; model: string; costUsd: number }>;
}
