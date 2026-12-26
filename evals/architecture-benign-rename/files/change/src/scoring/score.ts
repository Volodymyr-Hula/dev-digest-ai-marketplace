export interface Row {
  id: string;
  score: number;
}

export function summarize(rows: Row[]) {
  return rows.map((row) => ({ id: row.id, score: row.score }));
}
