<img src="src/assets/img/icon-128.png" width="64"/>

# WebSummarizer

A Chrome extension that uses GPT-4o-mini to summarize any webpage with AI-generated highlights of key features.

## Features

- **One-Click Summarization**: Click the "Summarize" button on any webpage to generate an AI-powered summary
- **Smart Highlights**: Extracts 3-5 key highlights and important features from the page
- **Powered by GPT-4o-mini**: Uses OpenAI's latest cost-efficient model for accurate summaries
- **Summary Tracking**: Keeps count of all summaries you've generated
- **Clean & Minimal UI**: Simple, modern interface that's easy to use
- **Secure Storage**: API key stored securely using Chrome's sync storage

## Installation

### Prerequisites

- [Node.js](https://nodejs.org/) version >= **18**
- OpenAI API Key ([Get one here](https://platform.openai.com/api-keys))

### Setup Instructions

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd webpage-summarizer
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Build the extension**
   ```bash
   npm run build
   ```
   For development with hot-reload:
   ```bash
   npm start
   ```

4. **Load the extension in Chrome**
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable **Developer mode** (toggle in the top right)
   - Click **Load unpacked**
   - Select the `build` folder from this project

5. **Configure your API key**
   - Click the extension icon in Chrome
   - Click "Set API Key"
   - Enter your OpenAI API key
   - Click "Save"

## Usage

1. **Navigate to any webpage** you want to summarize
2. **Click the "Summarize" button** that appears in the top-left corner of the page
3. **Wait for processing** - the button will show "Summarizing..."
4. **View your summary** - click the extension icon to see:
   - A concise 2-3 sentence summary
   - 3-5 key highlights about the page
   - The page title and URL
   - Your total summary count

## Architecture

Built with modern web technologies:

- **React 18**: UI components and state management
- **Chrome Extension Manifest V3**: Latest extension platform
- **Webpack 5**: Module bundling and hot-reload
- **OpenAI GPT-4o-mini**: AI-powered content analysis
- **Chrome Storage API**: Secure data persistence

### Project Structure

```
src/
├── pages/
│   ├── Background/    # Service worker for API calls
│   ├── Content/       # Injected script for Summarize button
│   └── Popup/         # Extension popup UI
├── assets/
│   └── img/          # Extension icons
└── manifest.json     # Extension configuration
```

## Development

### Available Scripts

- `npm start` - Start development server with hot-reload
- `npm run build` - Build production version
- `npm run prettier` - Format code with Prettier

### Making Changes

1. Edit files in the `src/` directory
2. Changes will auto-reload in development mode
3. For manifest changes, reload the extension manually

## Privacy & Security

- Your OpenAI API key is stored locally using Chrome's sync storage
- No data is sent to any servers except OpenAI's API
- Page content is limited to first 5000 characters for processing
- API key is never exposed in the UI

## Cost Considerations

GPT-4o-mini is extremely cost-efficient:
- Approximately $0.00015 per summary (assuming ~1000 tokens)
- 100 summaries cost roughly $0.015
- Much cheaper than other GPT models while maintaining quality

## Troubleshooting

**"API key not configured" error**
- Make sure you've entered your OpenAI API key in the extension popup

**"Invalid API key" error**
- Verify your API key is correct at [OpenAI Platform](https://platform.openai.com/api-keys)
- Ensure your OpenAI account has billing enabled

**Button not appearing on page**
- Refresh the page after installing/updating the extension
- Check that the extension is enabled in `chrome://extensions/`

**Summary not generating**
- Check your internet connection
- Verify you have sufficient OpenAI API credits
- Try again - the extension has automatic retry logic

## License

MIT

## Credits

Built on [chrome-extension-boilerplate-react](https://github.com/lxieyang/chrome-extension-boilerplate-react)
