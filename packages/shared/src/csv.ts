export function parseCsv(text: string): Record<string, string>[] {
  const rows = tokenize(text.replace(/^\uFEFF/, ""));
  const header = rows[0];
  if (!header || header.every((cell) => cell.trim() === "")) {
    return [];
  }
  const keys = header.map((cell) => cell.trim().toLowerCase());
  const records: Record<string, string>[] = [];
  for (const row of rows.slice(1)) {
    if (row.every((cell) => cell.trim() === "")) {
      continue;
    }
    const record: Record<string, string> = {};
    keys.forEach((key, index) => {
      if (!key) {
        return;
      }
      record[key] = row[index] ?? "";
    });
    records.push(record);
  }
  return records;
}

function tokenize(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];
    if (inQuotes) {
      if (char === '"' && next === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        cell += char;
      }
      continue;
    }
    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") {
      cell += char;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}
