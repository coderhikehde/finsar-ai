/**
 * Split prose into sentences without breaking decimals, currency amounts or
 * other punctuation that is not followed by whitespace.
 */
export function splitSentences(text: string): string[] {
  const parts: string[] = [];
  let start = 0;
  let index = 0;

  while (index < text.length) {
    const char = text[index];
    if (char === "\n") {
      parts.push(text.slice(start, index).trim());
      start = index + 1;
      index += 1;
      continue;
    }
    if (char === "." || char === "!" || char === "?") {
      let end = index + 1;
      while (end < text.length && (text[end] === "." || text[end] === "!" || text[end] === "?")) {
        end += 1;
      }
      const followedByBreak = end === text.length || /\s/.test(text[end]);
      if (followedByBreak) {
        parts.push(text.slice(start, end).trim());
        start = end;
      }
      index = end;
      continue;
    }
    index += 1;
  }

  if (start < text.length) {
    parts.push(text.slice(start).trim());
  }
  return parts.filter((part) => part.length > 0);
}
