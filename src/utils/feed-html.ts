import { unified } from 'unified';
import rehypeParse from 'rehype-parse';
import rehypeStringify from 'rehype-stringify';
import type { Element, Root, RootContent } from 'hast';

/**
 * Turns a rendered note into HTML that feed readers can display without our CSS/JS:
 * drops scripts/styles, heading anchors and KaTeX's visual markup (MathML stays),
 * replaces interactive demos with a link back to the page, and absolutizes URLs.
 */
export async function toFeedHtml(html: string, pageUrl: string): Promise<string> {
  const tree = unified().use(rehypeParse, { fragment: true }).parse(html) as Root;

  const classes = (el: Element) => {
    const c = el.properties?.className;
    return Array.isArray(c) ? c.map(String) : typeof c === 'string' ? String(c).split(' ') : [];
  };

  const visit = (nodes: RootContent[]): RootContent[] =>
    nodes.flatMap((node): RootContent[] => {
      if (node.type === 'comment') return [];
      if (node.type !== 'element') return [node];
      const cls = classes(node);
      if (['script', 'style', 'button', 'input', 'dialog', 'svg', 'link'].includes(node.tagName)) return [];
      if (cls.includes('heading-anchor') || cls.includes('katex-html')) return [];

      // Figures and interactive demos → title + caption + link.
      if (node.tagName === 'figure' && cls.includes('demo')) {
        const title = textOf(node, 'demo-title');
        const caption = textOf(node, 'demo-caption');
        return [
          h('p', {}, [
            h('em', {}, [{ type: 'text', value: `［${title}］` }]),
            { type: 'text', value: caption ? ` ${caption} ` : ' ' },
            h('a', { href: pageUrl }, [{ type: 'text', value: '到網站上查看圖表與互動示範 →' }]),
          ]),
        ];
      }

      for (const attr of ['href', 'src'] as const) {
        const v = node.properties?.[attr];
        if (typeof v === 'string' && v.startsWith('/')) node.properties[attr] = new URL(v, pageUrl).href;
      }
      // Expressive Code wraps code in UI chrome; keep only the <pre>.
      if (cls.includes('expressive-code')) {
        const pre = find(node, (e) => e.tagName === 'pre');
        if (pre) return [plainPre(pre)];
      }
      delete node.properties.style;
      for (const key of Object.keys(node.properties)) {
        if (key.startsWith('dataAstroCid')) delete node.properties[key];
      }
      node.children = visit(node.children as RootContent[]) as Element['children'];
      return [node];
    });

  tree.children = visit(tree.children);
  return unified().use(rehypeStringify).stringify(tree);
}

function h(tagName: string, properties: Element['properties'], children: Element['children']): Element {
  return { type: 'element', tagName, properties, children };
}

function find(node: Element, test: (e: Element) => boolean): Element | undefined {
  for (const child of node.children) {
    if (child.type !== 'element') continue;
    if (test(child)) return child;
    const hit = find(child, test);
    if (hit) return hit;
  }
}

function text(node: RootContent): string {
  if (node.type === 'text') return node.value;
  if (node.type === 'element') return node.children.map(text).join('');
  return '';
}

function textOf(node: Element, className: string): string {
  const el = find(node, (e) => {
    const c = e.properties?.className;
    return Array.isArray(c) && c.map(String).includes(className);
  });
  return el ? text(el).trim() : '';
}

/** Code lines in Expressive Code are <div class="ec-line">; join them with newlines. */
function plainPre(pre: Element): Element {
  const lines: string[] = [];
  const walk = (n: Element) => {
    for (const c of n.children) {
      if (c.type !== 'element') continue;
      const cls = c.properties?.className;
      if (Array.isArray(cls) && cls.map(String).includes('ec-line')) lines.push(text(c).replace(/\n$/, ''));
      else walk(c);
    }
  };
  walk(pre);
  const code = lines.length ? lines.join('\n') : text(pre);
  return h('pre', {}, [h('code', {}, [{ type: 'text', value: code }])]);
}
