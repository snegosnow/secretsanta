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

function candidateQueries(query: string): string[] {
  const trimmed = query.trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  const candidates = [trimmed];
  if (words.length > 2) candidates.push(words.slice(0, 2).join(" "));
  if (words.length > 1) candidates.push(words[0]);
  return [...new Set(candidates)];
}

async function fetchFirstPhoto(
  query: string,
  accessKey: string,
  signal?: AbortSignal,
): Promise<UnsplashPhoto | null> {
  const url = new URL("https://api.unsplash.com/search/photos");
  url.searchParams.set("query", query);
  url.searchParams.set("per_page", "1");
  url.searchParams.set("orientation", "landscape");
  url.searchParams.set("content_filter", "high");

  const res = await fetch(url, { headers: { Authorization: `Client-ID ${accessKey}` }, signal });
  if (!res.ok) return null;
  const data = (await res.json()) as { results?: UnsplashPhoto[] };
  return data.results?.[0] ?? null;
}

/**
 * Ищет фото под идею подарка через Unsplash Search API. Пробует запрос, а при
 * пустом результате — упрощённые варианты (первые 2 слова, затем первое
 * слово). Возвращает null, если ключа нет, ничего не найдено или API недоступен.
 */
export async function searchGiftImage(
  query: string,
  signal?: AbortSignal,
): Promise<GiftImageResult | null> {
  const accessKey = process.env.UNSPLASH_ACCESS_KEY;
  if (!accessKey || !query.trim()) return null;

  try {
    for (const candidate of candidateQueries(query)) {
      const photo = await fetchFirstPhoto(candidate, accessKey, signal);
      if (photo) {
        return {
          url: photo.urls.regular,
          alt: photo.alt_description ?? query,
          photographerName: photo.user.name,
          photographerUrl: `${photo.user.links.html}?${UTM}`,
        };
      }
    }
    return null;
  } catch {
    return null;
  }
}
