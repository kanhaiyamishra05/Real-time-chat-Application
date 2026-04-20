-- ============================================================
-- NexChat Seed Data
-- Passwords are BCrypt of "password123"
-- ============================================================
USE chatapp_db;

-- Users
INSERT INTO users (username, email, password, display_name, avatar_url, status, role) VALUES
('alice', 'alice@example.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Alice Johnson', 'https://api.dicebear.com/7.x/avataaars/svg?seed=alice', 'OFFLINE', 'USER'),
('bob', 'bob@example.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Bob Smith', 'https://api.dicebear.com/7.x/avataaars/svg?seed=bob', 'OFFLINE', 'USER'),
('charlie', 'charlie@example.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Charlie Brown', 'https://api.dicebear.com/7.x/avataaars/svg?seed=charlie', 'OFFLINE', 'USER'),
('admin', 'admin@example.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Admin User', 'https://api.dicebear.com/7.x/avataaars/svg?seed=admin', 'OFFLINE', 'ADMIN');

-- Group chat room
INSERT INTO chat_rooms (name, description, type, created_by) VALUES
('General 🌍', 'Welcome to NexChat! This is the general channel.', 'GROUP', 1);

-- Members
INSERT INTO chat_room_members (user_id, room_id) VALUES (1, 1), (2, 1), (3, 1), (4, 1);

-- Seed messages
INSERT INTO messages (sender_id, room_id, content, type) VALUES
(1, 1, 'Hey everyone! Welcome to NexChat 👋', 'TEXT'),
(2, 1, 'Thanks! This looks amazing 🔥', 'TEXT'),
(3, 1, 'Loving the UI!', 'TEXT'),
(1, 1, 'Feel free to start chatting!', 'TEXT');
