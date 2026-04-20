# NexChat API Documentation

## Base URL
```
http://localhost:8080
```

## Authentication
All protected endpoints require:
```
Authorization: Bearer <JWT_TOKEN>
```

---

## Auth Endpoints

### POST /api/auth/register
Register a new user.

**Request:**
```json
{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "securepass",
  "displayName": "John Doe"
}
```

**Response 200:**
```json
{
  "token": "eyJhbGci...",
  "tokenType": "Bearer",
  "user": {
    "id": 1,
    "username": "john_doe",
    "email": "john@example.com",
    "displayName": "John Doe",
    "avatarUrl": "https://api.dicebear.com/...",
    "status": "ONLINE",
    "createdAt": "2024-01-01T10:00:00"
  }
}
```

### POST /api/auth/login
Login with username/email + password.

**Request:**
```json
{
  "usernameOrEmail": "john_doe",
  "password": "securepass"
}
```

**Response 200:** Same as register response.

---

## User Endpoints

### GET /api/users
Get all users. **Auth required.**

### GET /api/users/me
Get the authenticated user's profile.

### GET /api/users/online
Get list of currently online users.

### GET /api/users/{id}
Get a specific user by ID.

### PATCH /api/users/me
Update profile (displayName, avatarUrl as query params).

---

## Chat Endpoints

### GET /api/chat/rooms
Get all chat rooms the current user is part of.

**Response:**
```json
[
  {
    "id": 1,
    "name": "General 🌍",
    "type": "GROUP",
    "members": [...],
    "lastMessage": { ... },
    "createdAt": "2024-01-01T10:00:00"
  }
]
```

### POST /api/chat/rooms/group
Create a new group chat.

**Request:**
```json
{
  "name": "Team Alpha",
  "description": "Our team channel",
  "memberIds": [2, 3, 4]
}
```

### POST /api/chat/rooms/private/{targetUserId}
Get or create a private DM room with another user.

### GET /api/chat/rooms/{roomId}/messages?page=0&size=50
Get paginated messages for a room (returns ascending order).

### POST /api/chat/rooms/{roomId}/read/{messageId}
Mark a message as read by the current user.

### POST /api/chat/upload
Upload a file (multipart/form-data, field name: `file`).

**Response:**
```json
{
  "fileUrl": "/api/uploads/uuid_filename.jpg",
  "fileName": "filename.jpg"
}
```

---

## WebSocket (STOMP)

### Connection
```javascript
const client = new Client({
  webSocketFactory: () => new SockJS('http://localhost:8080/ws'),
  connectHeaders: { Authorization: 'Bearer <token>' }
})
```

### Publish — Send Message
```
Destination: /app/chat.send
Body: { "roomId": 1, "content": "Hello!", "type": "TEXT" }
```

### Publish — Typing
```
Destination: /app/chat.typing
Body: { "roomId": 1, "typing": true }
```

### Subscribe — Room Messages
```
Topic: /topic/room/1
Payload: MessageDTO object
```

### Subscribe — Typing Events
```
Topic: /topic/room/1/typing
Payload: { "username": "alice", "roomId": 1, "typing": true }
```

### Subscribe — User Status
```
Topic: /topic/users/status
Payload: { "username": "alice", "status": "ONLINE" }
```

---

## Error Responses

```json
{
  "timestamp": "2024-01-01T10:00:00",
  "status": 401,
  "error": "Unauthorized",
  "message": "Invalid credentials"
}
```

| Code | Meaning |
|------|---------|
| 400 | Validation error |
| 401 | Invalid/missing token |
| 403 | Forbidden |
| 404 | Resource not found |
| 409 | Conflict (duplicate username/email) |
| 500 | Server error |
