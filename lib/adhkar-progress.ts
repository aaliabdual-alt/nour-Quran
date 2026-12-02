export type AdhkarIdentity = { category: string; title: string; text: string };
export type AdhkarProgress = { counts: Record<string, number>; favorites: string[] };

export const ADHKAR_PROGRESS_KEY = "noor.adhkar.progress.v2";
const OLD_MAIN_COUNTS_KEY = "noor.adhkar.counts";
const OLD_MAIN_FAVORITES_KEY = "noor.adhkar.favorites";
const OLD_PANEL_KEY = "noor.adhkar.category-progress.v1";
const EMPTY_PROGRESS: AdhkarProgress = { counts: {}, favorites: [] };

function parseObject(value: string | null): Record<string, unknown> {
  if (!value) return {};
  try {
    const parsed: unknown = JSON.parse(value);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as Record<string, unknown> : {};
  } catch {
    return {};
  }
}

function parseStringArray(value: string | null): string[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function stableAdhkarId(item: AdhkarIdentity): string {
  const title = item.category === "الاستغفار"
    && item.title === "الإكثار من الاستغفار والتوبة"
    && item.text.includes("سَبْعِينَ")
    ? "استغفار مئة مرة"
    : item.title;
  const canonical = `${item.category}|${title}|${item.text}`.normalize("NFC");
  let hash = 2166136261;
  for (let index = 0; index < canonical.length; index += 1) {
    hash ^= canonical.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `adhkar-${(hash >>> 0).toString(36)}`;
}

export function migrateAdhkarProgress(
  items: AdhkarIdentity[],
  legacyCountsValue: string | null,
  legacyFavoritesValue: string | null,
  legacyPanelValue: string | null,
): AdhkarProgress {
  const stored = parseObject(legacyPanelValue);
  const panelCounts = stored.counts && typeof stored.counts === "object" ? stored.counts as Record<string, unknown> : {};
  const panelFavorites = Array.isArray(stored.favorites) ? stored.favorites.filter((item): item is string => typeof item === "string") : [];
  const mainCounts = parseObject(legacyCountsValue);
  const mainFavorites = parseStringArray(legacyFavoritesValue);
  const counts: Record<string, number> = {};
  const favorites: string[] = [];

  items.forEach((item, index) => {
    const id = stableAdhkarId(item);
    const legacyTitle = item.category === "الاستغفار"
      && item.title === "الإكثار من الاستغفار والتوبة"
      && item.text.includes("سَبْعِينَ")
      ? "استغفار مئة مرة"
      : item.title;
    const oldMainId = `${item.category}-${legacyTitle}-${index}`;
    const oldPanelId = `${item.category}:${legacyTitle}`;
    const savedCount = [mainCounts[oldMainId], panelCounts[oldPanelId]].find((value) => typeof value === "number" && Number.isFinite(value));
    if (typeof savedCount === "number" && savedCount > 0) counts[id] = Math.floor(savedCount);
    if (mainFavorites.includes(oldMainId) || panelFavorites.includes(oldPanelId)) favorites.push(id);
  });
  return { counts, favorites: [...new Set(favorites)] };
}

export function parseAdhkarProgress(value: string | null): AdhkarProgress {
  const parsed = parseObject(value);
  const rawCounts = parsed.counts && typeof parsed.counts === "object" ? parsed.counts as Record<string, unknown> : {};
  const counts = Object.fromEntries(Object.entries(rawCounts).filter((entry): entry is [string, number] => typeof entry[1] === "number" && Number.isFinite(entry[1]) && entry[1] >= 0));
  const favorites = Array.isArray(parsed.favorites) ? [...new Set(parsed.favorites.filter((item): item is string => typeof item === "string"))] : [];
  return counts || favorites.length ? { counts, favorites } : { ...EMPTY_PROGRESS };
}
