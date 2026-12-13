export type DiffTokenType = "same" | "added" | "removed";

export interface DiffToken {
  value: string;
  type: DiffTokenType;
}

/**
 * Word-level diff using a longest-common-subsequence table. Whitespace is kept
 * as tokens so the rendered result preserves spacing.
 */
export function diffWords(before: string, after: string): DiffToken[] {
  const a = before.split(/(\s+)/).filter((token) => token.length > 0);
  const b = after.split(/(\s+)/).filter((token) => token.length > 0);

  if (a.length * b.length > 4_000_000) {
    return [
      { value: before, type: "removed" },
      { value: after, type: "added" }
    ];
  }

  const rows = a.length + 1;
  const cols = b.length + 1;
  const table = new Uint32Array(rows * cols);
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      table[i * cols + j] =
        a[i] === b[j]
          ? table[(i + 1) * cols + (j + 1)] + 1
          : Math.max(table[(i + 1) * cols + j], table[i * cols + (j + 1)]);
    }
  }

  const tokens: DiffToken[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      push(tokens, a[i], "same");
      i += 1;
      j += 1;
    } else if (table[(i + 1) * cols + j] >= table[i * cols + (j + 1)]) {
      push(tokens, a[i], "removed");
      i += 1;
    } else {
      push(tokens, b[j], "added");
      j += 1;
    }
  }
  while (i < a.length) {
    push(tokens, a[i], "removed");
    i += 1;
  }
  while (j < b.length) {
    push(tokens, b[j], "added");
    j += 1;
  }
  return tokens;
}

function push(tokens: DiffToken[], value: string, type: DiffTokenType): void {
  const last = tokens[tokens.length - 1];
  if (last && last.type === type) {
    last.value += value;
  } else {
    tokens.push({ value, type });
  }
}
