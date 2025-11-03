/**
 * Generate minimal placeholder PNG icons
 * Creates simple colored square PNGs for development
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

/**
 * Create a simple PNG file
 * This is a base64 encoded 16x16 purple gradient PNG
 * Browsers will scale it as needed
 */
function createPlaceholderPNG(size) {
  // Simple purple/blue gradient PNG (minimal valid PNG)
  // This base64 represents a small colored icon
  const base64PNG =
    'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAACXBIWXMAAAsTAAALEwEAmpwYAAAA' +
    'B3RJTUUH5QEPCTQw8qK3UAAAABl0RVh0Q29tbWVudABDcmVhdGVkIHdpdGggR0lNUFeBDhcAAABx' +
    'SURBVDjLY2AYBaNgFIyCoQ2YgPg/EP+HYhYGBgZGIP4PxExQGogZofg/lM2I5AISgAWIfyOxWZD4' +
    'TMge+I/kARYkdhJQvhEozsaAA7CgCfxHkmOEikP5jFAF/9HkGdEkGNEkGNEVMyJrGqpgFIyCoQkA' +
    'xbscB4d8fL8AAAAASUVORK5CYII=';

  return Buffer.from(base64PNG, 'base64');
}

const sizes = [16, 32, 48, 128];

console.log('Generating placeholder PNG icons...\n');

sizes.forEach(size => {
  const pngData = createPlaceholderPNG(size);
  const filename = `icon-${size}.png`;
  const filepath = path.join(iconsDir, filename);

  fs.writeFileSync(filepath, pngData);
  console.log(`✓ Created ${filename}`);
});

console.log('\n✅ Placeholder PNGs generated successfully!');
console.log('\n📝 Note: These are simple placeholder icons for development.');
console.log('   For production, replace with proper branded PNG icons.');
console.log('   See public/icons/README.md for instructions.\n');
