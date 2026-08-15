import { parseFrontMatter } from "./frontmatter.js";

export async function loadPost(filename) {
  const response = await fetch(`posts/${filename}`);
  if (!response.ok) {
    throw new Error(`Failed to load posts/${filename} (${response.status})`);
  }
  const raw = await response.text();
  const { data, content } = parseFrontMatter(raw);
  const slug = filename.replace(/\.md$/i, "");
  return { data, content, slug, filename };
}

export function formatDate(dateValue) {
  if (!dateValue) return "";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return String(dateValue);
  return date.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}
