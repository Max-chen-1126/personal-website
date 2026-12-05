// Renders the shared Open Graph image (public/og.png). Run: node scripts/og-image.mjs
import sharp from 'sharp';

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#0d1117"/>
  <g stroke="#161b22" stroke-width="1">
    ${Array.from({ length: 21 }, (_, i) => `<line x1="${i * 60}" y1="0" x2="${i * 60}" y2="630"/>`).join('')}
    ${Array.from({ length: 11 }, (_, i) => `<line x1="0" y1="${i * 60}" x2="1200" y2="${i * 60}"/>`).join('')}
  </g>
  <rect x="80" y="80" width="88" height="88" rx="18" fill="#161b22" stroke="#30363d"/>
  <path d="M104 106l22 18-22 18M134 146h22" fill="none" stroke="#5eead4" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="80" y="330" font-family="Menlo, monospace" font-size="76" font-weight="700" fill="#e6edf3"><tspan fill="#8b949e">~/</tspan>weilingchen.fyi</text>
  <text x="80" y="400" font-family="Menlo, monospace" font-size="30" fill="#8b949e">notes on cloud · ai · dev</text>
  <text x="80" y="550" font-family="Menlo, monospace" font-size="24" fill="#5eead4">$ cat ./series/*</text>
  <rect x="80" y="572" width="1040" height="2" fill="#30363d"/>
</svg>`;

await sharp(Buffer.from(svg)).png().toFile('public/og.png');
console.log('wrote public/og.png');
