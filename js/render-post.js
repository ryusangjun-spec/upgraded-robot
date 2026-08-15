import { loadManifest } from "./manifest.js";
import { loadPost, formatDate } from "./post-loader.js";

function renderNotFound(container) {
  container.innerHTML = "";
  const notice = document.createElement("p");
  notice.className = "notice";
  notice.textContent = "글을 찾을 수 없습니다.";
  container.appendChild(notice);

  const back = document.createElement("a");
  back.className = "back-link";
  back.href = "index.html";
  back.textContent = "← 목록으로 돌아가기";
  container.appendChild(back);
}

async function init() {
  const headerEl = document.getElementById("post-header");
  const contentEl = document.getElementById("post-content");
  if (!headerEl || !contentEl) return;

  const slug = new URLSearchParams(window.location.search).get("slug");
  if (!slug) {
    renderNotFound(contentEl);
    return;
  }

  let filenames;
  try {
    filenames = await loadManifest();
  } catch (error) {
    renderNotFound(contentEl);
    return;
  }

  const filename = filenames.find((name) => name.replace(/\.md$/i, "") === slug);
  if (!filename) {
    renderNotFound(contentEl);
    return;
  }

  let post;
  try {
    post = await loadPost(filename);
  } catch (error) {
    renderNotFound(contentEl);
    return;
  }

  document.title = post.data.title || post.slug;

  const title = document.createElement("h1");
  title.textContent = post.data.title || post.slug;
  headerEl.appendChild(title);

  if (post.data.date) {
    const meta = document.createElement("p");
    meta.className = "post-meta";
    meta.textContent = formatDate(post.data.date);
    headerEl.appendChild(meta);
  }

  if (Array.isArray(post.data.tags) && post.data.tags.length) {
    const tagList = document.createElement("ul");
    tagList.className = "tag-list";
    for (const tag of post.data.tags) {
      const tagItem = document.createElement("li");
      tagItem.className = "tag";
      tagItem.textContent = tag;
      tagList.appendChild(tagItem);
    }
    headerEl.appendChild(tagList);
  }

  contentEl.innerHTML = window.marked.parse(post.content);
}

init();
