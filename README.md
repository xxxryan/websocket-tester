# WebSocket Tester

A modern, lightweight WebSocket testing tool built with vanilla JavaScript. No dependencies, no build step required.

## Features

- **Real-time Connection** - Connect to any WebSocket server (ws:// or wss://)
- **Message Display** - View sent and received messages with timestamps
- **JSON Formatting** - Auto-format and highlight JSON messages
- **One-click Copy** - Copy message content with a single click
- **Auto Reconnect** - Automatic reconnection with configurable delay
- **Heartbeat** - Built-in ping/pong heartbeat mechanism
- **Responsive Design** - Works on desktop and mobile devices

## Quick Start

Simply open `index.html` in your browser, or deploy to any static hosting service.

### GitHub Pages Deployment

1. Fork this repository
2. Go to Settings > Pages
3. Select "Deploy from a branch"
4. Choose `main` branch and `/ (root)` folder
5. Your site will be available at `https://<username>.github.io/websocket-tester`

## Usage

1. Enter the WebSocket server URL in the address bar
2. Click **Connect** to establish connection
3. Type your message in the input area
4. Click **Send** or press `Ctrl+Enter` to send
5. View responses in the Messages panel

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+Enter` | Send message |

## Settings

- **Reconnect Delay** - Delay before auto-reconnect (ms)
- **Max Messages** - Maximum messages to keep in history
- **Heartbeat Interval** - Ping interval in seconds (0 to disable)

## Browser Support

- Chrome 60+
- Firefox 55+
- Safari 11+
- Edge 79+

## License

MIT License
