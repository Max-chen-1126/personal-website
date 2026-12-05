/**
 * Note path → URL id. The `NN-` prefix only orders files; it never reaches the URL,
 * so reordering chapters doesn't break links.
 *   mit-6s191/01-foundations.mdx       → mit-6s191/foundations
 *   mit-6s191/03-cnn/index.mdx         → mit-6s191/cnn
 *   standalone/my-post.md              → standalone/my-post
 */
export function noteId(entry: string, slugOverride?: unknown): string {
  if (typeof slugOverride === 'string') return slugOverride;
  return entry
    .replace(/\.(md|mdx)$/, '')
    .replace(/\/index$/, '')
    .replace(/(^|\/)\d+-/g, '$1');
}
