export interface AnswerParts {
  answer: string;
  how: string[];
  links?: { title: string; url: string }[];
  table?: { headers: string[]; rows: string[][] };
}

export function formatStructuredResponse(parts: AnswerParts): string {
  const lines: string[] = [parts.answer.trim(), ''];

  if (parts.how.length > 0) {
    lines.push('**How I got this**');
    parts.how.forEach(h => lines.push(`- ${h}`));
  }

  if (parts.table && parts.table.rows.length > 0) {
    lines.push('');
    const headers = parts.table.headers.join(' | ');
    const separator = parts.table.headers.map(() => '---').join(' | ');
    lines.push(headers);
    lines.push(separator);
    parts.table.rows.forEach(row => {
      lines.push(row.join(' | '));
    });
  }

  if (parts.links && parts.links.length > 0) {
    lines.push('');
    lines.push('**Key links**');
    parts.links.forEach(l => lines.push(`- [${l.title}](${l.url})`));
  }

  return lines.join('\n');
}

export function formatSimpleAnswer(answer: string, reasoning: string[]): string {
  return formatStructuredResponse({ answer, how: reasoning });
}

export function formatTableResponse(
  answer: string,
  reasoning: string[],
  headers: string[],
  rows: string[][]
): string {
  return formatStructuredResponse({
    answer,
    how: reasoning,
    table: { headers, rows }
  });
}
