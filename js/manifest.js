export async function loadManifest() {
  const response = await fetch("posts/manifest.json");
  if (!response.ok) {
    throw new Error(`Failed to load posts/manifest.json (${response.status})`);
  }
  return response.json();
}
