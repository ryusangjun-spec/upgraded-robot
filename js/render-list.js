import { loadManifest } from "./manifest.js";
import { loadPost, formatDate } from "./post-loader.js";

function renderPostCard(post) {
  const li = document.createElement("li");
  li.className = "post-card";

  const title = document.createElement("h2");
  title.className = "post-card-title";
  const link = document.createElement("a");
  link.href = `post.html?slug=${encodeURIComponent(post.slug)}`;
  link.textContent = post.data.title || post.slug;
  title.appendChild(link);
  li.appendChild(title);

  if (post.data.date) {
    const meta = document.createElement("p");
    meta.className = "post-meta";
    meta.textContent = formatDate(post.data.date);
    li.appendChild(meta);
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
    li.appendChild(tagList);
  }

  return li;
}

function renderNotice(container, message) {
  container.innerHTML = "";
  const notice = document.createElement("p");
  notice.className = "notice";
  notice.textContent = message;
  container.appendChild(notice);
}

async function init() {
  const container = document.getElementById("post-list");
  if (!container) return;

  let filenames;
  try {
    filenames = await loadManifest();
  } catch (error) {
    renderNotice(container, "글 목록을 불러오지 못했습니다.");
    return;
  }

  if (!filenames.length) {
    renderNotice(container, "아직 작성된 글이 없습니다.");
    return;
  }

  const posts = await Promise.all(
    filenames.map((filename) =>
      loadPost(filename).catch(() => null)
    )
  );

  const validPosts = posts
    .filter(Boolean)
    .sort((a, b) => new Date(b.data.date || 0) - new Date(a.data.date || 0));

  if (!validPosts.length) {
    renderNotice(container, "글을 불러오지 못했습니다.");
    return;
  }

  container.innerHTML = "";
  for (const post of validPosts) {
    container.appendChild(renderPostCard(post));
  }
}

init();
