class WebSocketTester {
    constructor() {
        this.ws = null;
        this.isConnecting = false;
        this.connectTime = null;
        this.messageCount = 0;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.pingInterval = null;

        this.initElements();
        this.bindEvents();
        this.loadSettings();
    }

    initElements() {
        // Get DOM elements
        this.elements = {
            wsUrl: document.getElementById('ws-url'),
            btnConnect: document.getElementById('btn-connect'),
            btnDisconnect: document.getElementById('btn-disconnect'),
            btnSend: document.getElementById('btn-send'),
            btnClearMessages: document.getElementById('btn-clear-messages'),
            btnSettings: document.getElementById('btn-settings'),
            settingsPanel: document.getElementById('settings-panel'),
            messageInput: document.getElementById('message-input'),
            messagesContainer: document.getElementById('messages-container'),
            status: document.getElementById('status'),
            connectionTime: document.getElementById('connection-time'),
            messageCount: document.getElementById('message-count'),
            autoReconnect: document.getElementById('auto-reconnect'),
            reconnectDelay: document.getElementById('reconnect-delay'),
            maxMessages: document.getElementById('max-messages'),
            pingInterval: document.getElementById('ping-interval'),
            autoScroll: document.getElementById('auto-scroll'),
            showTimestamps: document.getElementById('show-timestamps')
        };
    }

    bindEvents() {
        // Connect/Disconnect button events
        this.elements.btnConnect.addEventListener('click', () => this.connect());
        this.elements.btnDisconnect.addEventListener('click', () => this.disconnect());

        // Send message events
        this.elements.btnSend.addEventListener('click', () => this.sendMessage());
        this.elements.messageInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && e.ctrlKey) {
                this.sendMessage();
            }
        });

        // Clear messages
        this.elements.btnClearMessages.addEventListener('click', () => {
            this.clearMessages();
        });

        // Toggle settings panel
        this.elements.btnSettings.addEventListener('click', () => {
            this.elements.settingsPanel.classList.toggle('hidden');
        });

        // Example URL click events
        document.querySelectorAll('.example').forEach(example => {
            example.addEventListener('click', (e) => {
                this.elements.wsUrl.value = e.target.dataset.url;
            });
        });

        // Template message click events
        document.querySelectorAll('.template-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.elements.messageInput.value = e.target.dataset.msg;
                this.elements.messageInput.focus();
            });
        });

        // Settings change events
        this.elements.reconnectDelay.addEventListener('change', () => this.saveSettings());
        this.elements.maxMessages.addEventListener('change', () => this.saveSettings());
        this.elements.pingInterval.addEventListener('change', () => this.saveSettings());
        this.elements.autoScroll.addEventListener('change', () => this.saveSettings());
        this.elements.showTimestamps.addEventListener('change', () => this.saveSettings());
        this.elements.autoReconnect.addEventListener('change', () => this.saveSettings());
    }

    loadSettings() {
        const settings = JSON.parse(localStorage.getItem('websocket-tester-settings') || '{}');

        this.elements.reconnectDelay.value = settings.reconnectDelay || 3000;
        this.elements.maxMessages.value = settings.maxMessages || 100;
        this.elements.pingInterval.value = settings.pingInterval || 30;
        this.elements.autoScroll.checked = settings.autoScroll !== false;
        this.elements.showTimestamps.checked = settings.showTimestamps !== false;
        this.elements.autoReconnect.checked = settings.autoReconnect !== false;

        const savedUrl = localStorage.getItem('websocket-url');
        if (savedUrl) {
            this.elements.wsUrl.value = savedUrl;
        }
    }

    saveSettings() {
        const settings = {
            reconnectDelay: parseInt(this.elements.reconnectDelay.value),
            maxMessages: parseInt(this.elements.maxMessages.value),
            pingInterval: parseInt(this.elements.pingInterval.value),
            autoScroll: this.elements.autoScroll.checked,
            showTimestamps: this.elements.showTimestamps.checked,
            autoReconnect: this.elements.autoReconnect.checked
        };

        localStorage.setItem('websocket-tester-settings', JSON.stringify(settings));
        localStorage.setItem('websocket-url', this.elements.wsUrl.value);
    }

    connect() {
        const url = this.elements.wsUrl.value.trim();

        if (!url) {
            this.addSystemMessage('Please enter a WebSocket server URL');
            this.elements.wsUrl.focus();
            return;
        }

        if (this.isConnecting) return;

        this.isConnecting = true;
        this.updateStatus('connecting', 'Connecting...');
        this.elements.btnConnect.disabled = true;
        this.elements.btnDisconnect.disabled = false;

        try {
            this.ws = new WebSocket(url);

            this.ws.onopen = () => this.onOpen();
            this.ws.onmessage = (event) => this.onMessage(event);
            this.ws.onerror = (error) => this.onError(error);
            this.ws.onclose = (event) => this.onClose(event);

        } catch (error) {
            this.onError(error);
        }
    }

    onOpen() {
        this.isConnecting = false;
        this.connectTime = new Date();
        this.messageCount = 0;
        this.reconnectAttempts = 0;

        this.updateStatus('connected', 'Connected');
        this.elements.btnSend.disabled = false;
        this.addSystemMessage(`Connected to ${this.elements.wsUrl.value}`);

        // Start heartbeat
        this.startHeartbeat();

        // Start updating connection time
        this.updateConnectionTime();

        // Save URL to settings
        this.saveSettings();
    }

    onMessage(event) {
        this.messageCount++;
        this.elements.messageCount.textContent = this.messageCount;

        const timestamp = new Date().toLocaleTimeString();
        let message = event.data;
        let isJson = false;

        try {
            // Try to parse JSON
            const parsed = JSON.parse(event.data);
            message = JSON.stringify(parsed, null, 2);
            isJson = true;
        } catch (e) {
            // Not JSON, keep as is
        }

        const showTimestamps = this.elements.showTimestamps.checked;
        const timestampHtml = showTimestamps ?
            `<span class="timestamp">${timestamp}</span>` : '';

        const messageId = `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const messageHtml = `
            <div class="message-item message-received">
                <div class="message-header">
                    <span class="message-type">Received</span>
                    ${timestampHtml}
                    <button class="btn-copy" onclick="window.wsTester.copyMessage('${messageId}')" title="Copy">
                        <i class="fas fa-copy"></i> Copy
                    </button>
                </div>
                <pre class="message-content${isJson ? ' json' : ''}" id="${messageId}">${this.escapeHtml(message)}</pre>
            </div>
        `;

        this.elements.messagesContainer.innerHTML += messageHtml;
        this.scrollToBottom();
        this.trimMessages();
    }

    onError(error) {
        this.isConnecting = false;
        this.updateStatus('error', 'Connection Error');
        this.addSystemMessage(`Connection error: ${error.message || 'Unknown error'}`);
        this.elements.btnConnect.disabled = false;
    }

    onClose(event) {
        this.isConnecting = false;
        this.updateStatus('disconnected', 'Disconnected');

        if (event.code !== 1000) {
            this.addSystemMessage(`Connection closed: Code ${event.code}, Reason: ${event.reason || 'Unknown'}`);
        }

        this.elements.btnConnect.disabled = false;
        this.elements.btnDisconnect.disabled = true;
        this.elements.btnSend.disabled = true;

        this.stopHeartbeat();

        // Auto reconnect
        if (this.elements.autoReconnect.checked && this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            const delay = parseInt(this.elements.reconnectDelay.value);

            this.addSystemMessage(`Reconnecting in ${delay / 1000}s (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);

            setTimeout(() => {
                if (!this.ws || this.ws.readyState === WebSocket.CLOSED) {
                    this.connect();
                }
            }, delay);
        }
    }

    disconnect() {
        if (this.ws) {
            this.ws.close(1000, 'User disconnect');
            this.ws = null;
        }
    }

    sendMessage() {
        if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
            this.addSystemMessage('Not connected to server');
            return;
        }

        const message = this.elements.messageInput.value.trim();
        if (!message) {
            this.addSystemMessage('Please enter a message to send');
            this.elements.messageInput.focus();
            return;
        }

        try {
            this.ws.send(message);

            const timestamp = new Date().toLocaleTimeString();
            const showTimestamps = this.elements.showTimestamps.checked;
            const timestampHtml = showTimestamps ?
                `<span class="timestamp">${timestamp}</span>` : '';

            // Try to format JSON
            let displayMessage = message;
            let isJson = false;
            try {
                const parsed = JSON.parse(message);
                displayMessage = JSON.stringify(parsed, null, 2);
                isJson = true;
            } catch (e) {
                // Not JSON, keep as is
            }

            const messageId = `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
            const messageHtml = `
                <div class="message-item message-sent">
                    <div class="message-header">
                        <span class="message-type">Sent</span>
                        ${timestampHtml}
                        <button class="btn-copy" onclick="window.wsTester.copyMessage('${messageId}')" title="Copy">
                            <i class="fas fa-copy"></i> Copy
                        </button>
                    </div>
                    <pre class="message-content${isJson ? ' json' : ''}" id="${messageId}">${this.escapeHtml(displayMessage)}</pre>
                </div>
            `;

            this.elements.messagesContainer.innerHTML += messageHtml;
            this.elements.messageInput.value = '';
            this.scrollToBottom();

        } catch (error) {
            this.addSystemMessage(`Send failed: ${error.message}`);
        }
    }

    startHeartbeat() {
        const interval = parseInt(this.elements.pingInterval.value) * 1000;

        if (interval > 0) {
            this.pingInterval = setInterval(() => {
                if (this.ws && this.ws.readyState === WebSocket.OPEN) {
                    this.ws.send(JSON.stringify({ type: 'ping', timestamp: Date.now() }));
                }
            }, interval);
        }
    }

    stopHeartbeat() {
        if (this.pingInterval) {
            clearInterval(this.pingInterval);
            this.pingInterval = null;
        }
    }

    updateConnectionTime() {
        if (this.connectTime) {
            const now = new Date();
            const diff = Math.floor((now - this.connectTime) / 1000);

            const hours = Math.floor(diff / 3600);
            const minutes = Math.floor((diff % 3600) / 60);
            const seconds = diff % 60;

            // Compact format: 1h 2m 3s
            let timeStr = '';
            if (hours > 0) timeStr += `${hours}h `;
            if (minutes > 0 || hours > 0) timeStr += `${minutes}m `;
            timeStr += `${seconds}s`;

            this.elements.connectionTime.textContent = timeStr;

            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
                requestAnimationFrame(() => this.updateConnectionTime());
            }
        }
    }

    updateStatus(status, text) {
        const iconMap = {
            disconnected: 'fas fa-circle',
            connected: 'fas fa-circle',
            connecting: 'fas fa-sync fa-spin',
            error: 'fas fa-exclamation-circle'
        };

        const classMap = {
            disconnected: 'status-badge status-disconnected',
            connected: 'status-badge status-connected',
            connecting: 'status-badge status-connecting',
            error: 'status-badge status-error'
        };

        const iconClass = iconMap[status] || 'fas fa-circle';
        const statusClass = classMap[status] || 'status-badge status-disconnected';

        this.elements.status.innerHTML = `<i class="${iconClass}"></i> ${text}`;
        this.elements.status.className = statusClass;
    }

    addSystemMessage(text) {
        const timestamp = new Date().toLocaleTimeString();
        const showTimestamps = this.elements.showTimestamps.checked;
        const timestampHtml = showTimestamps ? `<span class="timestamp">${timestamp}</span> · ` : '';

        const messageHtml = `
            <div class="message-system">
                ${timestampHtml}${this.escapeHtml(text)}
            </div>
        `;

        this.elements.messagesContainer.innerHTML += messageHtml;
        this.scrollToBottom();
        this.trimMessages();
    }

    clearMessages() {
        this.elements.messagesContainer.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-inbox"></i>
                <h4>No Messages</h4>
                <p>Connect to a WebSocket server to start sending and receiving messages</p>
            </div>
        `;
        this.messageCount = 0;
        this.elements.messageCount.textContent = '0';
    }

    scrollToBottom() {
        if (this.elements.autoScroll.checked) {
            this.elements.messagesContainer.scrollTop = this.elements.messagesContainer.scrollHeight;
        }
    }

    trimMessages() {
        const maxMessages = parseInt(this.elements.maxMessages.value);
        const messages = this.elements.messagesContainer.querySelectorAll('.message-item');

        if (messages.length > maxMessages) {
            const toRemove = messages.length - maxMessages;
            for (let i = 0; i < toRemove; i++) {
                messages[i].remove();
            }
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    copyMessage(messageId) {
        const element = document.getElementById(messageId);
        if (!element) return;

        const text = element.textContent;
        navigator.clipboard.writeText(text).then(() => {
            // Show copy success feedback
            const btn = element.parentElement.querySelector('.btn-copy');
            if (btn) {
                const icon = btn.querySelector('i');
                icon.className = 'fas fa-check';
                btn.classList.add('copied');
                setTimeout(() => {
                    icon.className = 'fas fa-copy';
                    btn.classList.remove('copied');
                }, 1500);
            }
        }).catch(err => {
            console.error('Copy failed:', err);
        });
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.wsTester = new WebSocketTester();
});
