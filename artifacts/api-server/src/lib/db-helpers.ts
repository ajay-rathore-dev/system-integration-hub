import { sql } from "drizzle-orm";

export function inArray(column: any, values: string[]) {
  if (values.length === 0) return sql`false`;
  const placeholders = values.map((_, i) => `$${i + 1}`).join(", ");
  return sql`${column} IN (${sql.raw(values.map(v => `'${v.replace(/'/g, "''")}'`).join(", "))})`;
}
