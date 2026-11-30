# Icons

Place your app icons here before building:

| File | Size | Used for |
|------|------|----------|
| `icon.png` | 512×512 px | Linux (AppImage, deb, rpm) |
| `icon.icns` | macOS icon bundle | macOS (dmg) |
| `icon.ico` | Multi-size ICO | Windows (installer) |
| `dmg-background.png` | 540×380 px | macOS DMG background (optional) |

## How to create icons from a single PNG

Install `electron-icon-maker`:
```bash
npm install -g electron-icon-maker
electron-icon-maker --input=icon.png --output=./
```

This generates `icon.icns` and `icon.ico` from your `icon.png`.

## Quick option — use the fox emoji as an icon

Use any online tool (e.g. https://favicon.io/emoji-favicons/fox/) to generate
a 512×512 PNG from the 🦊 emoji, save it as `icon.png`, then run the command above.
