import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { render } from 'astro:content';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as mdxRenderer } from '@astrojs/mdx/container-renderer';
import { SITE } from '../config/site';
import { getPublishedNotes, getSeriesOf, noteUrl } from '../utils/content';
import { toFeedHtml } from '../utils/feed-html';

export async function GET(context: APIContext) {
  const site = context.site ?? new URL(SITE.url);
  const container = await AstroContainer.create({ renderers: await loadRenderers([mdxRenderer()]) });
  const notes = (await getPublishedNotes()).filter((n) => !n.data.draft);

  const items = await Promise.all(
    notes.map(async (note) => {
      const link = new URL(noteUrl(note), site).href;
      const { Content } = await render(note);
      const html = await container.renderToString(Content, { locals: { video: note.data.video } });
      const series = await getSeriesOf(note);
      return {
        title: series
          ? `${series.data.shortTitle ?? series.data.title} L${note.data.order} · ${note.data.title}`
          : note.data.title,
        link,
        pubDate: note.data.date,
        description: note.data.description,
        content: await toFeedHtml(html, link),
        categories: note.data.tags,
      };
    }),
  );

  return rss({
    title: SITE.title,
    description: SITE.description,
    site,
    items,
    customData: `<language>zh-Hant</language>`,
    trailingSlash: true,
  });
}
