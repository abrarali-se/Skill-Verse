export type CsvValue = string | number | boolean | null | undefined;

/** Formats and quotes one CSV cell, neutralizing formula-like values for spreadsheets. */
export function csvCell(value: CsvValue): string {
  const text = value == null ? "" : String(value);
  const safe = /^[\u0000-\u0020]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

/** Serializes headers and rows consistently, including quoting cells with commas or quotes. */
export function serializeCsv(headers: readonly string[], rows: readonly (readonly CsvValue[])[]): string {
  return [
    headers.map(csvCell).join(","),
    ...rows.map((row) => row.map(csvCell).join(",")),
  ].join("\n");
}
