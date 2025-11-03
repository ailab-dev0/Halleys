/**
 * Generate placeholder icons for the extension
 * Run: node scripts/generate-icons.js
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const iconsDir = path.join(__dirname, '../public/icons');

// Ensure icons directory exists
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

const sizes = [16, 32, 48, 128];

// Simple SVG template for comet icon (Halleys theme)
function generateSVG(size) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#6366f1;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#8b5cf6;stop-opacity:1" />
    </linearGradient>
  </defs>

  <!-- Comet head -->
  <circle cx="${size * 0.65}" cy="${size * 0.35}" r="${size * 0.25}" fill="url(#grad)" />

  <!-- Comet tail -->
  <path d="M ${size * 0.5} ${size * 0.45} Q ${size * 0.3} ${size * 0.6} ${size * 0.15} ${size * 0.75}"
        stroke="url(#grad)"
        stroke-width="${size * 0.08}"
        fill="none"
        stroke-linecap="round"
        opacity="0.7" />
  <path d="M ${size * 0.55} ${size * 0.5} Q ${size * 0.35} ${size * 0.65} ${size * 0.2} ${size * 0.85}"
        stroke="url(#grad)"
        stroke-width="${size * 0.06}"
        fill="none"
        stroke-linecap="round"
        opacity="0.5" />

  <!-- Sparkles -->
  <circle cx="${size * 0.7}" cy="${size * 0.25}" r="${size * 0.04}" fill="#fff" opacity="0.8" />
  <circle cx="${size * 0.75}" cy="${size * 0.4}" r="${size * 0.03}" fill="#fff" opacity="0.6" />
</svg>`;
}

// Generate SVG files
sizes.forEach(size => {
  const svg = generateSVG(size);
  const filename = `icon-${size}.svg`;
  fs.writeFileSync(path.join(iconsDir, filename), svg);
  console.log(`Generated ${filename}`);
});

// Create a simple PNG placeholder script note
fs.writeFileSync(
  path.join(iconsDir, 'README.md'),
  `# Extension Icons

## Current Status
SVG placeholders have been generated. For production, you should:

1. **Convert SVGs to PNGs**: Use a tool like ImageMagick or an online converter
   \`\`\`bash
   # Using ImageMagick
   convert icon-16.svg icon-16.png
   convert icon-32.svg icon-32.png
   convert icon-48.svg icon-48.png
   convert icon-128.svg icon-128.png
   \`\`\`

2. **Or create custom icons**: Replace these with your designed icons

## Sizes
- **16x16**: Browser toolbar (small)
- **32x32**: Browser toolbar (retina)
- **48x48**: Extension management page
- **128x128**: Chrome Web Store

## Design Guidelines
- Keep it simple and recognizable at small sizes
- Use the brand colors (#6366f1, #8b5cf6)
- Comet theme to match "Halleys" name
`
);

console.log('\nIcon generation complete!');
console.log('Note: For production, convert SVGs to PNGs or create custom PNG icons.');
