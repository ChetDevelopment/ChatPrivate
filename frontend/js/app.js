class TeleChatApp {
    constructor() {
        this.authManager = new AuthManager();
        this.chatManager = new ChatManager();
        this.init();
    }

    init() {
        window.authManager = this.authManager;
        window.chatManager = this.chatManager;
        window.Utils = Utils;
        
        console.log('TeleChat App initialized');
        
        // Auto-refresh conversations every 10 seconds
        setInterval(() => {
            if (this.authManager.currentUser) {
                this.chatManager.loadConversations();
                this.chatManager.loadOnlineUsers();
            }
        }, 10000);
    }
}


// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new TeleChatApp();
});