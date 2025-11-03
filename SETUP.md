# 🚀 Quick Setup Guide

Get Halleys running in 5 minutes!

---

## Prerequisites

- Node.js 18+ and npm 9+
- Chrome or Firefox browser
- Basic terminal knowledge

---

## Installation Steps

### 1. Install Dependencies
```bash
cd Halleys
npm install
```

This will install:
- Vite (build tool)
- TypeScript (type checking)
- idb (IndexedDB wrapper)
- Testing tools (Vitest)

### 2. Generate Icons
```bash
node scripts/generate-icons.js
```

This creates SVG icons in `public/icons/`. For production, you'll want to convert these to PNGs:

**Option A - Using ImageMagick** (if installed):
```bash
cd public/icons
for size in 16 32 48 128; do
  convert icon-${size}.svg icon-${size}.png
done
```

**Option B - Online Tool**:
1. Go to https://convertio.co/svg-png/
2. Upload each SVG from `public/icons/`
3. Download PNG versions
4. Place in `public/icons/`

**Option C - Keep SVGs** (Chrome supports SVGs):
The extension will work with SVGs for development.

### 3. Build Extension
```bash
npm run build
```

This creates a `dist/` folder with the compiled extension.

### 4. Load in Browser

#### Chrome/Edge:
1. Open `chrome://extensions/`
2. Enable **Developer mode** (top right toggle)
3. Click **Load unpacked**
4. Select the `dist` folder
5. Done! 🎉

#### Firefox:
1. Open `about:debugging#/runtime/this-firefox`
2. Click **Load Temporary Add-on**
3. Navigate to `dist` folder
4. Select `manifest.json`
5. Done! 🎉

---

## Verify Installation

1. **Check Icon**: You should see the Halleys comet icon in your toolbar
2. **Visit a Platform**: Go to https://claude.ai/chat
3. **Check Badge**: Icon should show a "C" badge with orange background
4. **Type a Prompt**: Type something and press Enter
5. **Open Popup**: Click the extension icon
6. **See Prompt**: Your prompt should appear in the list!

---

## Development Mode

For active development with auto-rebuild:

```bash
npm run dev
```

This watches for file changes and rebuilds automatically. After changes:
1. Save your file
2. Go to `chrome://extensions`
3. Click the refresh icon on Halleys
4. Test your changes

---

## Testing

Run the test suite:
```bash
npm test
```

Run tests in watch mode:
```bash
npm test -- --watch
```

View test coverage:
```bash
npm test -- --coverage
```

---

## Troubleshooting

### "Module not found" errors
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Extension won't load
- Check `dist/manifest.json` exists
- Verify all icon files are present
- Check browser console for errors

### No prompts captured
- Check content script loaded (browser DevTools console)
- Verify URL matches platform patterns
- Check background worker is active (`chrome://extensions` > Halleys > service worker)

### Build fails
```bash
# Check Node version
node --version  # Should be 18+

# Run type check
npm run type-check

# Check for errors in terminal
```

---

## Next Steps

1. **Read the Docs**: Check out [README.md](README.md) for full documentation
2. **Architecture**: See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for design details
3. **Development**: Read [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) for coding guidelines
4. **Test It Out**: Visit all 4 platforms and capture prompts!

---

## Quick Reference

### Commands
```bash
npm install          # Install dependencies
npm run dev          # Development mode (watch)
npm run build        # Production build
npm test             # Run tests
npm run type-check   # Check TypeScript
npm run lint         # Lint code
```

### Supported Platforms
- 🤖 Claude: claude.ai/chat/*, claude.ai/project/*
- 💬 ChatGPT: chat.openai.com/*, chatgpt.com/*
- ✨ Gemini: gemini.google.com/*
- 🚀 Grok: x.com/i/grok/*

### Keyboard Shortcuts
- **Enter**: Submit and capture prompt
- **Ctrl+Enter** (or Cmd+Enter): Manual capture

---

## Getting Help

- **Issues**: Report bugs on GitHub Issues
- **Questions**: Check [DEVELOPMENT.md](docs/DEVELOPMENT.md)
- **Architecture**: See [ARCHITECTURE.md](docs/ARCHITECTURE.md)

---

**You're all set!** Start chatting with AI and let Halleys capture your prompts! ☄️
