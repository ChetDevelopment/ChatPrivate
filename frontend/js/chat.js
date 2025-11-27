class ChatManager {
    constructor() {
        this.currentUser = null;
        this.activeChat = null;
        this.conversations = [];
        this.onlineUsers = [];
        this.init();
    }

    init() {
        this.setupEventListeners();
    }

    setUser(user) {
        this.currentUser = user;
    }

    setupEventListeners() {
        document.getElementById('send-btn').addEventListener('click', () => this.sendMessage());
        document.getElementById('message-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendMessage();
        });
        
        document.getElementById('search-input').addEventListener('input', 
            Utils.debounce((e) => this.searchConversations(e.target.value), 300)
        );
    }

    async loadConversations() {
        try {
            const data = await Utils.apiCall('/chat/conversations');
            this.conversations = data.conversations;
            this.renderConversations();
        } catch (error) {
            console.error('Failed to load conversations:', error);
        }
    }

    async loadOnlineUsers() {
        try {
            const data = await Utils.apiCall('/chat/users/online');
            this.onlineUsers = data.online_users;
            this.renderOnlineUsers();
        } catch (error) {
            console.error('Failed to load online users:', error);
        }
    }

    renderConversations() {
        const container = document.getElementById('conversations-list');
        container.innerHTML = '';

        this.conversations.forEach(conv => {
            const element = this.createConversationElement(conv);
            container.appendChild(element);
        });
    }

    renderOnlineUsers() {
        const container = document.getElementById('online-users-list');
        container.innerHTML = '';

        this.onlineUsers.forEach(user => {
            const element = this.createOnlineUserElement(user);
            container.appendChild(element);
        });
    }

    createConversationElement(conversation) {
        const div = document.createElement('div');
        div.className = 'conversation-item';
        div.innerHTML = `
            <div class="avatar">${conversation.user.avatar}</div>
            <div class="conversation-info">
                <div class="conversation-name">${conversation.user.display_name}</div>
                <div class="conversation-preview">${conversation.last_message ? conversation.last_message.content : 'No messages yet'}</div>
            </div>
            ${conversation.last_message ? `<div class="conversation-time">${Utils.formatTime(conversation.last_message.timestamp)}</div>` : ''}
        `;

        div.addEventListener('click', () => this.setActiveChat(conversation.user));
        return div;
    }

    createOnlineUserElement(user) {
        const div = document.createElement('div');
        div.className = 'online-user-item';
        div.innerHTML = `
            <div class="avatar">${user.avatar}</div>
            <div class="online-user-info">
                <div class="online-user-name">${user.display_name}</div>
            </div>
            <div class="online-dot"></div>
        `;

        div.addEventListener('click', () => this.startChat(user));
        return div;
    }

    async setActiveChat(user) {
        this.activeChat = user;
        
        // Update UI
        document.getElementById('active-chat-avatar').textContent = user.avatar;
        document.getElementById('active-chat-name').textContent = user.display_name;
        document.getElementById('active-chat-status').textContent = user.is_online ? 'Online' : 'Offline';
        
        // Enable message input
        document.getElementById('message-input').disabled = false;
        document.getElementById('send-btn').disabled = false;
        
        // Load messages
        await this.loadMessages(user.id);
        
        // Highlight active conversation
        document.querySelectorAll('.conversation-item').forEach(item => {
            item.classList.remove('active');
        });
    }

    async startChat(user) {
        // Check if conversation already exists
        let conversation = this.conversations.find(c => c.user.id === user.id);
        
        if (!conversation) {
            conversation = { user, last_message: null };
            this.conversations.unshift(conversation);
            this.renderConversations();
        }
        
        await this.setActiveChat(user);
    }

    async loadMessages(userId) {
        try {
            const data = await Utils.apiCall(`/chat/messages/${userId}`);
            this.renderMessages(data.messages);
        } catch (error) {
            console.error('Failed to load messages:', error);
        }
    }

    renderMessages(messages) {
        const container = document.getElementById('messages-container');
        container.innerHTML = '';

        if (messages.length === 0) {
            container.innerHTML = `
                <div class="welcome-message">
                    <i class="fas fa-comments"></i>
                    <h3>Start a conversation</h3>
                    <p>Send a message to begin chatting with ${this.activeChat.display_name}</p>
                </div>
            `;
            return;
        }

        messages.forEach(message => {
            const messageElement = this.createMessageElement(message);
            container.appendChild(messageElement);
        });

        container.scrollTop = container.scrollHeight;
    }

    createMessageElement(message) {
        const div = document.createElement('div');
        const isSent = message.sender.id === this.currentUser.id;
        
        div.className = `message ${isSent ? 'sent' : 'received'}`;
        div.innerHTML = `
            <div class="message-content">${message.content}</div>
            <div class="message-time">${Utils.formatTime(message.timestamp)}</div>
        `;
        
        return div;
    }

    async sendMessage() {
        const input = document.getElementById('message-input');
        const content = input.value.trim();
        
        if (!content || !this.activeChat) return;

        try {
            await Utils.apiCall('/chat/messages', {
                method: 'POST',
                body: {
                    receiver_id: this.activeChat.id,
                    content: content
                }
            });

            input.value = '';
            await this.loadMessages(this.activeChat.id);
            await this.loadConversations(); // Refresh conversation list
        } catch (error) {
            Utils.showNotification('Failed to send message', 'error');
        }
    }

    searchConversations(query) {
        const items = document.querySelectorAll('.conversation-item, .online-user-item');
        const searchTerm = query.toLowerCase();
        
        items.forEach(item => {
            const name = item.querySelector('.conversation-name, .online-user-name').textContent.toLowerCase();
            item.style.display = name.includes(searchTerm) ? 'flex' : 'none';
        });
    }
}