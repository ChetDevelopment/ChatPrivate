from flask import Flask, jsonify
from flask_cors import CORS
from config import Config
from database import db, init_db
from auth_routes import auth_bp
from chat_routes import chat_bp
from models import User

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    # Initialize extensions
    CORS(app)
    init_db(app)

    # Register blueprints
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(chat_bp, url_prefix='/api/chat')

    # Flask 3.x Fix — run once before first request
    @app.before_request
    def create_demo_users_once():
        if not hasattr(app, "demo_users_created"):
            with app.app_context():
                if not User.query.filter_by(username='alice').first():
                    demo_users = [
                        {'username': 'alice', 'password': 'pass123', 'display_name': 'Alice Smith'},
                        {'username': 'bob', 'password': 'pass123', 'display_name': 'Bob Johnson'},
                        {'username': 'charlie', 'password': 'pass123', 'display_name': 'Charlie Brown'},
                        {'username': 'diana', 'password': 'pass123', 'display_name': 'Diana Prince'}
                    ]

                    for user_data in demo_users:
                        user = User(
                            username=user_data['username'],
                            display_name=user_data['display_name'],
                            avatar=user_data['display_name'][:2].upper()
                        )
                        user.set_password(user_data['password'])
                        db.session.add(user)
                    db.session.commit()
                    print("Demo users created successfully!")

            app.demo_users_created = True

    # Error handlers
    @app.errorhandler(404)
    def not_found(error):
        return jsonify({'error': 'Endpoint not found'}), 404

    @app.errorhandler(500)
    def internal_error(error):
        return jsonify({'error': 'Internal server error'}), 500

    # Health check
    @app.route('/api/health')
    def health_check():
        return jsonify({'status': 'healthy', 'message': 'TeleChat API is running'})



    return app

if __name__ == '__main__':
    app = create_app()
    print("TeleChat Backend Server Starting...")
    print("Available endpoints:")
    print("  POST /api/auth/register - Register new user")
    print("  POST /api/auth/login - Login user")
    print("  POST /api/auth/logout - Logout user")
    print("  GET  /api/auth/me - Get current user")
    print("  GET  /api/chat/users - Get all users")
    print("  GET  /api/chat/messages/<user_id> - Get messages with user")
    print("  POST /api/chat/messages - Send message")
    print("  GET  /api/chat/conversations - Get user conversations")
    print("  GET  /api/chat/users/online - Get online users")

    app.run(debug=True, host='0.0.0.0', port=5000)
