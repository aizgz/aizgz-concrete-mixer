export function parseLocalizedTranslations(source) {
  const frontMatter = String(source).replace(/^\\uFEFF/, '').match(/^---\\r?\\n([\\s\\S]*?)\\r?\\n---(?:\\r?\\n|$)/);
  if (!frontMatter) return {};

  const lines = frontMatter[1].split(/\\r?\\n/);
  const start = lines.findIndex((line) => /^translations:\\s*$/.test(line));
  if (start < 0) return {};

  const result = {};
  let language = '';
  for (let index = start + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (/^[A-Za-z0-9_-]+:/.test(line)) break;

    const languageMatch = line.match(/^  (es|ar|ru):\\s*$/);
    if (languageMatch) {
      language = languageMatch[1];
      result[language] = {};
      continue;
    }

    const fieldMatch = line.match(/^    (title|summary|body):(?:\\s*(.*))?$/);
    if (!language || !fieldMatch) continue;

    const field = fieldMatch[1];
    const rawValue = fieldMatch[2] || '';
    if (['|', '|-', '|+', '>', '>-', '>+'].includes(rawValue)) {
      const block = [];
      while (index + 1 < lines.length) {
        const next = lines[index + 1];
        if (next.trim() && !/^      /.test(next)) break;
        index += 1;
        block.push(next.replace(/^      /, ''));
      }
      result[language][field] = block.join(rawValue.startsWith('>') ? ' ' : '\\n').trim();
    } else {
      result[language][field] = rawValue.replace(/^(['"])(.*)\\1$/, '$2').trim();
    }
  }

  return result;
}
