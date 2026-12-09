import { getCollection, getEntry, type CollectionEntry } from 'astro:content';

export type Note = CollectionEntry<'notes'>;
export type Series = CollectionEntry<'series'>;

/** Drafts are visible in `astro dev` but never in a production build. */
export async function getPublishedNotes(): Promise<Note[]> {
  const notes = await getCollection('notes', ({ data }) => import.meta.env.DEV || !data.draft);
  return notes.sort((a, b) => lastTouched(b) - lastTouched(a));
}

export const lastTouched = (n: Note) => (n.data.updated ?? n.data.date).valueOf();

export async function getSeriesNotes(seriesId: string): Promise<Note[]> {
  const notes = await getPublishedNotes();
  return notes
    .filter((n) => n.data.series?.id === seriesId)
    .sort((a, b) => (a.data.order ?? 0) - (b.data.order ?? 0));
}

export async function getAllSeries(): Promise<Series[]> {
  const order = { ongoing: 0, planned: 1, paused: 2, completed: 3 } as const;
  const all = await getCollection('series');
  return all.sort((a, b) => order[a.data.status] - order[b.data.status]);
}

export async function getSeriesOf(note: Note): Promise<Series | undefined> {
  if (!note.data.series) return undefined;
  const series = await getEntry(note.data.series);
  // Astro only logs a broken reference; fail the build instead.
  if (!series) {
    throw new Error(
      `筆記 "${note.id}" 的 series: "${note.data.series.id}" 不存在，請檢查 src/content/series/。`,
    );
  }
  return series;
}

/** Planned chapter count: outline length, or the highest written order. */
export function totalChapters(series: Series, notes: Note[]): number {
  const maxOrder = Math.max(0, ...notes.map((n) => n.data.order ?? 0));
  return Math.max(series.data.outline.length, maxOrder);
}

export const noteUrl = (note: Note) => `/notes/${note.id}/`;
export const seriesUrl = (series: Series | { id: string }) => `/series/${series.id}/`;

export const pad2 = (n: number) => String(n).padStart(2, '0');

export const KIND_LABEL = { course: '課程', book: '書', topic: '主題' } as const;
export const STATUS_LABEL = {
  planned: '規劃中',
  ongoing: '進行中',
  completed: '已完成',
  paused: '暫停',
} as const;

export const formatDate = (d: Date) =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

/**
 * Reading time for mixed CJK / English text.
 * ~400 CJK characters or ~220 English words per minute; MDX/JSX/math is stripped first.
 */
export function readingMinutes(body = ''): number {
  const text = body
    .replace(/^import .*$/gm, '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/<[^>]+>/g, ' ');
  const cjk = (text.match(/[㐀-鿿豈-﫿]/g) ?? []).length;
  const words = (text.replace(/[㐀-鿿豈-﫿]/g, ' ').match(/[A-Za-z0-9]+/g) ?? [])
    .length;
  return Math.max(1, Math.round(cjk / 400 + words / 220));
}

export const tagUrl = (tag: string) => `/tags/${encodeURIComponent(tag)}/`;

/** Tag → notes, sorted by most-used tag first. */
export async function getTagIndex(): Promise<[string, Note[]][]> {
  const map = new Map<string, Note[]>();
  for (const note of await getPublishedNotes()) {
    for (const tag of note.data.tags) map.set(tag, [...(map.get(tag) ?? []), note]);
  }
  return [...map.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
}
