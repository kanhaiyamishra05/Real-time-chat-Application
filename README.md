# 💬 NexChat — Real-Time Chat Application

A full-stack, production-ready real-time chat application.

- **Backend**: Spring Boot 3 + WebSocket (STOMP) + JWT + MySQL
- **Frontend**: Pure Vanilla HTML / CSS / JavaScript — **No Node.js, No npm, No build step**

---

## ✨ Features

| Feature | Details |
|---|---|
| 🔐 Authentication | JWT register & login |
| 💬 Real-time messaging | WebSocket (STOMP + SockJS via CDN) |
| 👥 Group chats | Unlimited members |
| 🔒 Private DMs | One-on-one messaging |
| 🟢 Online status | Live presence updates |
| ✍️ Typing indicators | Real-time feedback |
| ✓✓ Read receipts | Seen status per message |
| 📎 File & image sharing | Drag-and-drop support |
| 😊 Emoji picker | Built-in emoji panel |
| 🤖 AI smart replies | Gemini API suggestions |
| 🌙 Dark / Light mode | Instant theme toggle |
| 📱 Responsive | Mobile-first layout |
| 🐳 Docker | One-command deployment |

---

## 🚀 Quick Start (Local — No Node Required!)

### Prerequisites
- Java 17+  &  Maven 3.9+
- MySQL 8.0+
- Any browser (Chrome / Firefox / Edge)

### 1. Configure MySQL

Edit **`backend/src/main/resources/application.properties`**:
```properties
spring.datasource.username=root
spring.datasource.password=YOUR_MYSQL_PASSWORD
```

Or run the schema manually:
```bash
mysql -u root -p < database/schema.sql
mysql -u root -p chatapp_db < database/seed.sql
```

### 2. Start the Backend
```bash
cd backend
mvn spring-boot:run
# Running at http://localhost:8080
```

> **Shortcut**: A pre-compiled JAR already exists:
> ```bash
> java -jar backend/target/chatapp-backend-1.0.0.jar
> ```

### 3. Open the Frontend  ← No Node needed!

**Option A — Double-click** `frontend/index.html` in File Explorer  
*(May have CORS issues with `file://` — use Option B instead)*

**Option B — Python HTTP server** (Python is built into Windows 11 / most systems):
```bash
cd frontend
python -m http.server 5173
# Open http://localhost:5173
```

**Option C — VS Code Live Server** extension → Right-click `index.html` → Open with Live Server

**Option D — IntelliJ IDEA** → Right-click `frontend/index.html` → Open in Browser

### 4. (Optional) Add Gemini AI Key

Edit **`frontend/js/config.js`**:
```js
export const GEMINI_KEY = 'your_gemini_api_key_here';
```
Smart replies work without a key (fallback suggestions provided).

---

## 🐳 Docker (One Command)

```bash
docker-compose up --build
# Frontend: http://localhost
# Backend:  http://localhost:8080
```

---

## 🏗️ Project Structure

```
chatapp/
├── backend/                    Spring Boot 3
│   └── src/main/java/com/chatapp/
│       ├── config/             Security, WebSocket, JWT
│       ├── controller/         REST API endpoints
│       ├── service/impl/       Business logic
│       ├── model/              JPA entities
│       ├── dto/                Transfer objects
│       ├── websocket/          STOMP controllers
│       └── exception/          Global error handling
│
├── frontend/                   Pure Vanilla JS (No Node!)
│   ├── index.html              SPA entry point
│   ├── css/
│   │   ├── global.css          Design system (dark/light theme)
│   │   └── chat.css            Auth & chat layout styles
│   └── js/
│       ├── app.js              Router / entry
│       ├── config.js           API URL, Gemini key, emojis
│       ├── state.js            Reactive state store
│       ├── api.js              fetch-based REST + Gemini API
│       ├── socket.js           STOMP WebSocket manager
│       ├── auth.js             Auth page (login / register)
│       ├── chat.js             Chat page (sidebar + window)
│       └── toast.js            Toast notifications
│
├── database/
│   ├── schema.sql              Full DDL
│   └── seed.sql                Sample users & messages
│
├── docs/
│   ├── API_Documentation.md
│   └── Architecture.md
│
├── docker-compose.yml
└── README.md
```

---

## 🔌 API Endpoints

### Auth
| Method | Endpoint | Body |
|--------|----------|------|
| POST | `/api/auth/register` | `{username, email, password, displayName}` |
| POST | `/api/auth/login` | `{usernameOrEmail, password}` |

### Users
| Method | Endpoint |
|--------|----------|
| GET | `/api/users` — all users |
| GET | `/api/users/me` — current user |
| GET | `/api/users/online` — online users |

### Chat
| Method | Endpoint |
|--------|----------|
| GET | `/api/chat/rooms` — my rooms |
| POST | `/api/chat/rooms/group` — create group |
| POST | `/api/chat/rooms/private/{userId}` — open DM |
| GET | `/api/chat/rooms/{id}/messages` — history |
| POST | `/api/chat/upload` — upload file |

### WebSocket (STOMP)
| Publish to | Effect |
|------------|--------|
| `/app/chat.send` | Send a message |
| `/app/chat.typing` | Typing indicator |
| `/app/chat.read` | Mark as read |

| Subscribe to | Receives |
|-------------|----------|
| `/topic/room/{id}` | New messages |
| `/topic/room/{id}/typing` | Typing events |
| `/topic/users/status` | Online/offline changes |

---

## 🔐 Configuration

### Backend (`application.properties`)
```properties
spring.datasource.url=jdbc:mysql://localhost:3306/chatapp_db
spring.datasource.username=root
spring.datasource.password=root
app.jwt.secret=404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970
app.cors.allowed-origins=http://localhost:5173,http://localhost
```

### Frontend (`js/config.js`)
```js
export const API_URL    = 'http://localhost:8080';
export const WS_URL     = 'http://localhost:8080/ws';
export const GEMINI_KEY = ''; // optional
```

---

## 👤 Seed Users (for testing)

| Username | Password | Name |
|----------|----------|------|
| alice | password123 | Alice Johnson |
| bob | password123 | Bob Smith |
| charlie | password123 | Charlie Brown |
| admin | password123 | Admin User |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Spring Boot 3.2, Spring Security, Spring WebSocket |
| Auth | JWT (jjwt 0.12), BCrypt |
| Database | MySQL 8, Spring Data JPA |
| Frontend | Vanilla HTML5, CSS3, JavaScript (ES Modules) |
| Real-time | STOMP protocol, SockJS (CDN) |
| AI | Google Gemini API (optional) |
| DevOps | Docker, Docker Compose, Nginx |

---

Built with ❤️ — Java Full Stack Developer
