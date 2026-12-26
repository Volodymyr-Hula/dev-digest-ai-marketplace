import { readFileSync } from 'node:fs';

export interface Row {
  id: string;
  score: number;
}

export function summarize(rows: Row[], weightsPath: string) {
  const weights = JSON.parse(readFileSync(weightsPath, 'utf8')) as Record<string, number>;
  return rows.map((r) => ({ id: r.id, score: r.score * (weights[r.id] ?? 1) }));
}
