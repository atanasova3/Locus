// wikipedia/ wikimedia photo choosing
const cache = new Map();

async function queryThumbnails(params) {
  const url =
    "https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*" +
    "&prop=pageimages&piprop=thumbnail&pithumbsize=1000&redirects=1&" +
    params;

  const res = await fetch(url);
  if (!res.ok) return null;

  const data = await res.json();
  const pages = data?.query?.pages;
  if (!pages) return null;

  const ordered = Object.values(pages).sort(
    (a, b) => (a.index ?? 99) - (b.index ?? 99)
  );

  for (const page of ordered) {
    const source = page?.thumbnail?.source;
    if (source && !/\.svg(\.png)?(\?|$)/i.test(source)) return source;
  }

  return null;
}

async function lookup(name) {
  try {
    const direct = await queryThumbnails(`titles=${encodeURIComponent(name)}`);
    if (direct) return direct;

    return await queryThumbnails(
      `generator=search&gsrsearch=${encodeURIComponent(name)}&gsrlimit=1`
    );
  } catch (e) {
    console.log("PLACE PHOTO FAILED:", name, e.message);
    return null;
  }
}

export function getPlacePhoto(name) {
  const query = typeof name === "string" ? name.trim() : "";
  if (!query) return Promise.resolve(null);

  const key = query.toLowerCase();
  if (!cache.has(key)) {
    cache.set(key, lookup(query));
  }

  return cache.get(key);
}
