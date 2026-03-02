# Skills Viewer

A local web viewer for AI agent skills. Scans and displays skills from OpenClaw, Cursor, Claude Code, and other AI agents in a searchable, filterable web interface.

![Skills Viewer](screenshot.png)

## Features

- 📊 View all agent skills in one place
- 🔍 Searchable skill list
- 🏷️ Filter by agent (OpenClaw, Cursor, Claude Code)
- 📱 Works on mobile (access via local IP)
- 🎨 Dark theme UI

## Supported Agents

| Agent | Skills Location |
|-------|----------------|
| OpenClaw | `~/.openclaw/lib/node_modules/openclaw/skills/` |
| Cursor | `~/.cursor/skills-cursor/` |
| Claude Code | `~/.claude/skills/` |

## Quick Start

```bash
# Run the viewer
~/.openclaw/skills-viewer.sh
```

Or run manually:

```bash
# Generate HTML
node skills-viewer.js

# Serve locally
python3 -m http.server 8080
```

Then open: **http://localhost:8080/skills-viewer.html**

For mobile access (same WiFi): **http://YOUR_IP:8080/skills-viewer.html**

## How It Works

1. **Scan** - Reads all `SKILL.md` files from agent skill directories
2. **Parse** - Extracts name, description, emoji from frontmatter
3. **Generate** - Creates a static HTML page with all skills as JSON
4. **Serve** - Local HTTP server for browsing

## Project Structure

```
skills-viewer/
├── skills-viewer.js   # Main script - scans skills & generates HTML
├── skills-viewer.sh   # Convenience script to run everything
└── README.md          # This file
```

## Customization

### Adding More Agents

Edit `skills-viewer.js` and add more paths to the `scanSkills` function:

```javascript
const skills = [
  ...scanSkills(openClawDir, 'OpenClaw', '🍜'),
  ...scanSkills(cursorDir, 'Cursor', '📝'),
  ...scanSkills(claudeDir, 'Claude Code', '🧠'),
  ...scanSkills(yourCustomDir, 'Your Agent', '🤖')
];
```

### Changing the UI

Edit the `html` string in `skills-viewer.js` to customize:
- Colors (`#0f0f0f` background, etc.)
- Card layout
- Filter buttons
- Search behavior

## Requirements

- Node.js (for running the scanner)
- Python 3 (for serving locally)
- macOS (skill paths are macOS defaults)

## License

MIT
