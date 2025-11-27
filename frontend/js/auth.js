class AuthManager {
    constructor() {
        this.currentUser = null;
        this.init();
    }

    init() {
        this.checkAuthStatus();
        this.setupEventListeners();
    }

    async checkAuthStatus() {
        const token = localStorage.getItem('token');
        if (token) {
            try {
                const data = await Utils.apiCall('/auth/me');
                this.currentUser = data.user;
                this.showChatApp();
            } catch (error) {
                localStorage.removeItem('token');
                this.showAuth();
            }
        } else {
            this.showAuth();
        }
    }

    setupEventListeners() {
        document.getElementById('login-form').addEventListener('submit', (e) => this.handleLogin(e));
        document.getElementById('signup-form').addEventListener('submit', (e) => this.handleSignup(e));
        document.getElementById('switch-to-signup').addEventListener('click', () => this.showSignupForm());
        document.getElementById('switch-to-login').addEventListener('click', () => this.showLoginForm());
        document.getElementById('logout-btn').addEventListener('click', () => this.handleLogout());
    }

    async handleLogin(e) {
        e.preventDefault();
        const username = document.getElementById('login-username').value;
        const password = document.getElementById('login-password').value;

        try {
            const data = await Utils.apiCall('/auth/login', {
                method: 'POST',
                body: { username, password }
            });

            localStorage.setItem('token', data.token);
            this.currentUser = data.user;
            this.showChatApp();
            Utils.showNotification(`Welcome back, ${data.user.display_name}!`);
        } catch (error) {
            Utils.showNotification(error.message, 'error');
        }
    }

    async handleSignup(e) {
        e.preventDefault();
        const username = document.getElementById('signup-username').value;
        const password = document.getElementById('signup-password').value;
        const displayName = document.getElementById('signup-display-name').value;

        try {
            const data = await Utils.apiCall('/auth/register', {
                method: 'POST',
                body: { username, password, display_name: displayName }
            });

            localStorage.setItem('token', data.token);
            this.currentUser = data.user;
            this.showChatApp();
            Utils.showNotification(`Welcome to TeleChat, ${displayName}!`);
        } catch (error) {
            Utils.showNotification(error.message, 'error');
        }
    }

    async handleLogout() {
        try {
            await Utils.apiCall('/auth/logout', { method: 'POST' });
        } catch (error) {
            console.error('Logout error:', error);
        }
        
        localStorage.removeItem('token');
        this.currentUser = null;
        this.showAuth();
        Utils.showNotification('You have been logged out');
    }

    showAuth() {
        document.getElementById('auth-container').style.display = 'flex';
        document.getElementById('chat-app').style.display = 'none';
        this.showLoginForm();
    }

    showChatApp() {
        document.getElementById('auth-container').style.display = 'none';
        document.getElementById('chat-app').style.display = 'flex';
        
        document.getElementById('current-user-avatar').textContent = this.currentUser.avatar;
        document.getElementById('current-user-name').textContent = this.currentUser.display_name;
        
        if (window.chatManager) {
            window.chatManager.setUser(this.currentUser);
            window.chatManager.loadConversations();
            window.chatManager.loadOnlineUsers();
        }
    }

    showLoginForm() {
        document.getElementById('login-box').style.display = 'block';
        document.getElementById('signup-box').style.display = 'none';
    }

    showSignupForm() {
        document.getElementById('login-box').style.display = 'none';
        document.getElementById('signup-box').style.display = 'block';
    }

    getCurrentUser() {
        return this.currentUser;
    }
}