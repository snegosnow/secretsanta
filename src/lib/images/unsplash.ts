import "server-only";

export interface GiftImageResult {
  url: string;
  alt: string;
  photographerName: string;
  photographerUrl: string;
}

interface UnsplashPhoto {
  urls: { regular: string };
  alt_description: string | null;
  user: { name: string; links: { html: string } };
}

const UTM = "utm_source=secret-santa&utm_medium=referral";

/** Ищет фото под идею подарка через Unsplash Search API. Возвращает null, если ключа нет, ничего не найдено или API недоступен. */
export async function searchGiftImage(
  query: string,
  signal?: AbortSignal,
): Promise<GiftImageResult | null> {
  const accessKey = process.env.UNSPLASH_ACCESS_KEY;
  if (!accessKey || !query.trim()) return null;

  const url = new URL("https://api.unsplash.com/search/photos");
  url.searchParams.set("query", query);
  url.searchParams.set("per_page", "1");
  url.searchParams.set("orientation", "squarish");
  url.searchParams.set("content_filter", "high");

  try {
    const res = await fetch(url, {
      headers: { Authorization: `Client-ID ${accessKey}` },
      signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { results?: UnsplashPhoto[] };
    const photo = data.results?.[0];
    if (!photo) return null;
    return {
      url: photo.urls.regular,
      alt: photo.alt_description ?? query,
      photographerName: photo.user.name,
      photographerUrl: `${photo.user.links.html}?${UTM}`,
    };
  } catch {
    return null;
  }
}
