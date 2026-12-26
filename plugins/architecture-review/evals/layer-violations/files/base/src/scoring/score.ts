export interface Row {
  id: string;
  score: number;
}

export function summarize(rows: Row[]) {
  return rows.map((r) => ({ id: r.id, score: r.score }));
}
