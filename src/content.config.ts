import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** A series: one course, book or topic (DESIGN.md §4.3). */
const series = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/content/series' }),
  schema: z.object({
    title: z.string(),
    shortTitle: z.string().optional(),
    description: z.string(),
    kind: z.enum(['course', 'book', 'topic']),
    status: z.enum(['planned', 'ongoing', 'completed', 'paused']),
    source: z
      .object({
        name: z.string(),
        url: z.url().optional(),
        author: z.string().optional(),
      })
      .optional(),
    links: z.array(z.object({ label: z.string(), href: z.url() })).default([]),
    /** Planned chapters. Unwritten ones show as "整理中" on the series page. */
    outline: z.array(z.object({ order: z.number().int(), title: z.string() })).default([]),
    startedAt: z.coerce.date().optional(),
  }),
});

/** Notes: series chapters or standalone posts. */
const notes = defineCollection({
  loader: glob({
    pattern: '**/*.{md,mdx}',
    base: './src/content/notes',
    // mit-6s191/01-foundations.mdx → mit-6s191/foundations (order lives in frontmatter)
    generateId: ({ entry, data }) => {
      if (typeof data.slug === 'string') return data.slug;
      return entry
        .replace(/\.(md|mdx)$/, '')
        .replace(/\/index$/, '')
        .replace(/(^|\/)\d+-/g, '$1');
    },
  }),
  schema: ({ image }) =>
    z
      .object({
        title: z.string(),
        description: z.string(),
        date: z.coerce.date(),
        updated: z.coerce.date().optional(),
        series: reference('series').optional(),
        order: z.number().int().optional(),
        tags: z.array(z.string()).default([]),
        draft: z.boolean().default(false),
        video: z.url().optional(),
        slides: z.url().optional(),
        cover: image().optional(),
      })
      .refine((d) => !d.series || d.order !== undefined, {
        message: '屬於系列的筆記必須有 order',
        path: ['order'],
      }),
});

export const collections = { series, notes };
