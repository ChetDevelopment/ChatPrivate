from flask import Blueprint, request, jsonify
from models import User, Message
from database import db
from utils import get_user_from_request
from datetime import datetime

chat_bp = Blueprint('chat', __name__)

@chat_bp.route('/users', methods=['GET'])
def get_users():
    current_user = get_user_from_request(request)
    if not current_user:
        return jsonify({'error': 'Invalid token'}), 401
    
    users = User.query.filter(User.id != current_user.id).all()
    return jsonify({'users': [user.to_dict() for user in users]}), 200

@chat_bp.route('/messages/<int:user_id>', methods=['GET'])
def get_messages(user_id):
    current_user = get_user_from_request(request)
    if not current_user:
        return jsonify({'error': 'Invalid token'}), 401
    
    messages = Message.query.filter(
        ((Message.sender_id == current_user.id) & (Message.receiver_id == user_id)) |
        ((Message.sender_id == user_id) & (Message.receiver_id == current_user.id))
    ).order_by(Message.timestamp.asc()).all()
    
    # Mark messages as read
    for message in messages:
        if message.receiver_id == current_user.id and not message.is_read:
            message.is_read = True
    
    db.session.commit()
    
    return jsonify({'messages': [msg.to_dict() for msg in messages]}), 200

@chat_bp.route('/messages', methods=['POST'])
def send_message():
    current_user = get_user_from_request(request)
    if not current_user:
        return jsonify({'error': 'Invalid token'}), 401
    
    data = request.get_json()
    if not all(k in data for k in ['receiver_id', 'content']):
        return jsonify({'error': 'Missing required fields'}), 400
    
    receiver = User.query.get(data['receiver_id'])
    if not receiver:
        return jsonify({'error': 'Receiver not found'}), 404
    
    message = Message(
        content=data['content'],
        sender_id=current_user.id,
        receiver_id=receiver.id
    )
    
    db.session.add(message)
    db.session.commit()
    
    return jsonify({
        'message': 'Message sent successfully',
        'message_data': message.to_dict()
    }), 201

@chat_bp.route('/conversations', methods=['GET'])
def get_conversations():
    current_user = get_user_from_request(request)
    if not current_user:
        return jsonify({'error': 'Invalid token'}), 401
    
    # Get distinct users that current user has conversations with
    sent_users = db.session.query(Message.receiver_id).filter(
        Message.sender_id == current_user.id
    ).distinct()
    
    received_users = db.session.query(Message.sender_id).filter(
        Message.receiver_id == current_user.id
    ).distinct()
    
    user_ids = set([uid for (uid,) in sent_users] + [uid for (uid,) in received_users])
    
    conversations = []
    for user_id in user_ids:
        user = User.query.get(user_id)
        last_message = Message.query.filter(
            ((Message.sender_id == current_user.id) & (Message.receiver_id == user_id)) |
            ((Message.sender_id == user_id) & (Message.receiver_id == current_user.id))
        ).order_by(Message.timestamp.desc()).first()
        
        conversations.append({
            'user': user.to_dict(),
            'last_message': last_message.to_dict() if last_message else None
        })
    
    return jsonify({'conversations': conversations}), 200

@chat_bp.route('/users/online', methods=['GET'])
def get_online_users():
    current_user = get_user_from_request(request)
    if not current_user:
        return jsonify({'error': 'Invalid token'}), 401
    
    online_users = User.query.filter(
        User.is_online == True, 
        User.id != current_user.id
    ).all()
    
    return jsonify({'online_users': [user.to_dict() for user in online_users]}), 200