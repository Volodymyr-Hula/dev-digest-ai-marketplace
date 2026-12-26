import type { LLMProvider, StructuredRequest } from '../llm-provider.js';

/** Returns the given fixture and records every request. Throws when the fixture breaks the schema. */
export class FakeLLMProvider implements LLMProvider {
  readonly calls: StructuredRequest<unknown>[] = [];

  constructor(private readonly fixture: unknown, private readonly costUsd = 0) {}

  async completeStructured<T>(request: StructuredRequest<T>) {
    this.calls.push(request as StructuredRequest<unknown>);
    return { data: request.schema.parse(this.fixture), model: request.model, costUsd: this.costUsd };
  }
}
