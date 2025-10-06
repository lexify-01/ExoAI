export interface ParsedCSV {
  headers: string[];
  rows: Record<string, string | number | null>[];
}

export function parseCSV(csvText: string): ParsedCSV {
  const lines = csvText.split('\n');

  let headerLine = '';
  const dataLines: string[] = [];

  for (const line of lines) {
    if (line.trim() === '' || line.startsWith('#')) {
      continue;
    }

    if (headerLine === '') {
      headerLine = line;
    } else {
      dataLines.push(line);
    }
  }

  const headers = headerLine.split(',').map(h => h.trim());

  const rows = dataLines.map(line => {
    const values = parseCSVLine(line);
    const row: Record<string, string | number | null> = {};

    headers.forEach((header, index) => {
      const value = values[index];
      if (value === '' || value === 'null' || value === undefined) {
        row[header] = null;
      } else {
        const num = Number(value);
        row[header] = isNaN(num) ? value : num;
      }
    });

    return row;
  });

  return { headers, rows };
}

function parseCSVLine(line: string): string[] {
  const values: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      values.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  values.push(current.trim());
  return values;
}

export async function loadCSVData(filePath: string): Promise<ParsedCSV> {
  const response = await fetch(filePath);
  const text = await response.text();
  return parseCSV(text);
}
