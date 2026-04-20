# NexChat — Architecture

## System Architecture

```
┌────────────────────────────────────────────────────────┐
│                     Browser (Client)                    │
│   React 18 + Vite + Context API + @stomp/stompjs       │
│                                                         │
│   ┌──────────────────┐   ┌──────────────────────────┐  │
│   │   HTTP/REST      │   │   WebSocket (STOMP/SJS)  │  │
│   │   (Axios + JWT)  │   │   Real-time messaging    │  │
│   └────────┬─────────┘   └───────────┬──────────────┘  │
└────────────│─────────────────────────│────────────────┘
             │                         │
             ▼                         ▼
┌────────────────────────────────────────────────────────┐
│                Spring Boot 3.2 (Port 8080)             │
│                                                        │
│  ┌──────────────┐  ┌──────────────┐  ┌─────────────┐  │
│  │ REST Layer   │  │ WebSocket    │  │ Security    │  │
│  │ Controllers  │  │ STOMP Broker │  │ JWT Filter  │  │
│  └──────┬───────┘  └──────┬───────┘  └─────────────┘  │
│         │                  │                           │
│  ┌──────▼──────────────────▼────────────────────────┐  │
│  │          Service Layer (Business Logic)           │  │
│  │    AuthService │ ChatService │ UserService        │  │
│  └──────────────────────────┬──────────────────────┘  │
│                             │ JPA/Hibernate            │
│  ┌──────────────────────────▼──────────────────────┐  │
│  │           Repository Layer (Spring Data JPA)     │  │
│  └──────────────────────────┬──────────────────────┘  │
└────────────────────────────-│──────────────────────────┘
                              │ JDBC
                              ▼
┌─────────────────────────────────────────────────────────┐
│                     MySQL 8.0 (Port 3306)               │
│   users | chat_rooms | messages | chat_room_members     │
│   message_read_receipts                                 │
└─────────────────────────────────────────────────────────┘
```

## Clean Architecture Layers

### Backend

```
com.chatapp/
├── config/          Configuration (Security, WebSocket, JWT)
├── controller/      REST API endpoints (thin layer)
├── service/         Business logic interfaces
│   └── impl/        Business logic implementations
├── repository/      Data access layer (Spring Data JPA)
├── model/           JPA entities (DB mapping)
├── dto/             Data Transfer Objects (API contracts)
├── websocket/       STOMP message handlers
├── exception/       Global error handling
└── util/            Shared constants
```

### Frontend

```
src/
├── api/         HTTP + WebSocket API abstractions
├── context/     Global state (Auth + Chat)
├── hooks/       WebSocket hook
├── pages/       Route-level components
├── components/  UI building blocks
│   ├── Auth/
│   ├── Sidebar/
│   ├── Chat/
│   └── Common/
├── styles/      Design system (CSS variables)
└── utils/       Helpers + constants
```

## Real-Time Flow

```
User types message
      │
      ▼
MessageInput.jsx
      │ sendMessage(roomId, content)
      ▼
useWebSocket hook
      │ STOMP publish → /app/chat.send
      ▼
Spring Boot ChatWebSocketController
      │ @MessageMapping("/chat.send")
      │ chatService.saveMessage() — persists to MySQL
      │
      ▼
SimpMessagingTemplate.convertAndSend()
      │ → /topic/room/{roomId}
      ▼
All subscribers (STOMP clients)
      │
      ▼
ChatContext.addMessage()
      │
      ▼
ChatWindow re-renders with new message ✓
```

## Database ERD

```
users
  id, username, email, password, display_name, avatar_url,
  status, role, last_seen, created_at, updated_at

chat_rooms
  id, name, description, type(PRIVATE|GROUP),
  avatar_url, created_by→users, created_at

chat_room_members (join table)
  user_id→users, room_id→chat_rooms, joined_at

messages
  id, sender_id→users, room_id→chat_rooms,
  content, type(TEXT|IMAGE|FILE|SYSTEM),
  file_url, file_name, is_deleted, created_at

message_read_receipts (join table)
  message_id→messages, user_id→users, read_at
```

## Security

- **JWT** — stateless authentication, 24h expiry
- **BCrypt** — password hashing (strength 10)
- **CORS** — restricted to configured origins only
- **Spring Security** — filter chain guards all `/api/**` routes
- **WebSocket** — authenticated via JWT in STOMP connect headers

## Scalability Considerations

- Stateless backend — horizontally scalable
- Replace in-memory STOMP broker with **RabbitMQ** or **Redis** for multi-instance
- Add **Redis** for session/presence caching
- Use **S3** for file storage in production
- **Pagination** on message queries prevents N+1 issues
