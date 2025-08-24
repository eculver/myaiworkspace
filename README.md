# AI Conversation Manager

A desktop application built with Electron for managing and organizing AI conversation history from ChatGPT, Google Gemini, Claude, and other AI platforms.

## Features

- **Unified Storage**: Keep all your AI conversations in one place
- **Multiple Platform Support**: ChatGPT, Google Gemini, Claude, and more
- **Search & Filter**: Find conversations by title, content, platform, or tags
- **Import/Export**: JSON-based import and export functionality
- **Local Storage**: All data stored locally using SQLite
- **Auto-save**: Automatic saving with manual save option
- **Dark Theme**: Modern dark UI optimized for productivity

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Clone or download this project
2. Install dependencies:
   ```bash
   npm install
   ```

### Running the Application

Development mode (with DevTools):
```bash
npm run dev
```

Production mode:
```bash
npm start
```

### Building for Distribution

To build the application for your platform:
```bash
npm run build
```

To create distribution packages:
```bash
npm run dist
```

## Usage

### Adding Conversations

1. Click the "+ New Conversation" button
2. Enter a title for your conversation
3. Select the AI platform (ChatGPT, Gemini, Claude, etc.)
4. Add tags for better organization (optional)
5. Paste your conversation content
6. Click "Save" or use Ctrl/Cmd+S

### Importing Conversations

1. Go to File → Import Conversations
2. Select a JSON file containing your conversations
3. The app will import all conversations from the file

Expected JSON format:
```json
[
  {
    "title": "Conversation Title",
    "platform": "ChatGPT",
    "content": "Your conversation content here...",
    "tags": "tag1, tag2, tag3"
  }
]
```

### Exporting Conversations

1. Go to File → Export Conversations
2. Choose where to save your JSON file
3. All conversations will be exported

### Keyboard Shortcuts

- `Ctrl/Cmd + N` - New conversation
- `Ctrl/Cmd + S` - Save current conversation
- `Ctrl/Cmd + I` - Import conversations
- `Ctrl/Cmd + E` - Export conversations

## Data Storage

The application stores all data locally in a SQLite database located in your system's user data directory:

- **Windows**: `%APPDATA%/ai-conversation-manager/conversations.db`
- **macOS**: `~/Library/Application Support/ai-conversation-manager/conversations.db`
- **Linux**: `~/.config/ai-conversation-manager/conversations.db`

## Project Structure

```
src/
├── main.js          # Main Electron process
├── preload.js       # Preload script for secure IPC
├── index.html       # Main application window
├── styles.css       # Application styling
└── renderer.js      # Renderer process logic
```

## Contributing

Feel free to submit issues and enhancement requests!

## License

MIT License - see the LICENSE file for details.