/** Tiny helpers for build-time SVG charts (no chart library needed). */

export type Domain = [number, number];

export function scale([d0, d1]: Domain, [r0, r1]: Domain) {
  return (v: number) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);
}

/** Sample f over [x0, x1] and return an SVG path, clipping y to yDomain. */
export function linePath(
  f: (x: number) => number,
  xDomain: Domain,
  yDomain: Domain,
  sx: (v: number) => number,
  sy: (v: number) => number,
  samples = 160,
): string {
  const [x0, x1] = xDomain;
  const [y0, y1] = yDomain;
  let d = '';
  let pen = false;
  for (let i = 0; i <= samples; i++) {
    const x = x0 + ((x1 - x0) * i) / samples;
    const y = f(x);
    if (!Number.isFinite(y) || y < y0 - 1e-9 || y > y1 + 1e-9) {
      pen = false;
      continue;
    }
    d += `${pen ? 'L' : 'M'}${sx(x).toFixed(2)},${sy(y).toFixed(2)}`;
    pen = true;
  }
  return d;
}

export function ticks([a, b]: Domain, step: number): number[] {
  const out: number[] = [];
  for (let v = Math.ceil(a / step) * step; v <= b + 1e-9; v += step) out.push(+v.toFixed(6));
  return out;
}

export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
