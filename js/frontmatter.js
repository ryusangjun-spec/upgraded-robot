const FRONT_MATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

function parseValue(raw) {
  const trimmed = raw.trim();
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    return trimmed
      .slice(1, -1)
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return trimmed;
}

function parseYamlBlock(block) {
  const data = {};
  for (const line of block.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const separatorIndex = line.indexOf(":");
    if (separatorIndex === -1) continue;
    const key = line.slice(0, separatorIndex).trim();
    const value = parseValue(line.slice(separatorIndex + 1));
    data[key] = value;
  }
  if (typeof data.tags === "string") {
    data.tags = data.tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
  }
  return data;
}

export function parseFrontMatter(rawText) {
  const match = rawText.match(FRONT_MATTER_RE);
  if (!match) {
    return { data: {}, content: rawText };
  }
  const [, yamlBlock, content] = match;
  return { data: parseYamlBlock(yamlBlock), content };
}
