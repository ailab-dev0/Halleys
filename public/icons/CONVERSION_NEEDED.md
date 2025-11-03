# Icon Generation

## Current State
SVG icons have been generated in this directory.

## To create PNG icons:

### Option 1: ImageMagick (Recommended)
```bash
cd public/icons
for size in 16 32 48 128; do
  convert icon-${size}.svg -resize ${size}x${size} icon-${size}.png
done
```

### Option 2: Online Converter
1. Go to https://convertio.co/svg-png/ or https://cloudconvert.com/svg-to-png
2. Upload each icon-*.svg file
3. Download as PNG
4. Save in this directory

### Option 3: GIMP or Inkscape
1. Open each SVG in GIMP or Inkscape
2. Export as PNG at the correct size
3. Save in this directory

## Temporary Workaround
For development, you can use the SVG files by updating manifest.json to reference them.
However, some browsers may not support SVG icons in extensions.

## File List Needed
- icon-16.png (16x16 pixels)
- icon-32.png (32x32 pixels)
- icon-48.png (48x48 pixels)
- icon-128.png (128x128 pixels)

All icons should be:
- PNG format
- Transparent background
- Match the brand colors (#6366f1, #8b5cf6)
- Clear at small sizes
