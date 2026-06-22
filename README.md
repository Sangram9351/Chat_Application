# Real-Time Chat Application

A modern, full-featured real-time chat application built with React, Node.js, Socket.io, and MongoDB. Perfect for academic institutions, teams, and organizations seeking a customizable, privacy-focused communication solution.

![Chat Application](https://img.shields.io/badge/Chat-Application-6366f1?style=for-the-badge)
![React](https://img.shields.io/badge/React-18-61dafb?style=flat-square&logo=react)
![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=flat-square&logo=node.js)
![Socket.io](https://img.shields.io/badge/Socket.io-4.7-010101?style=flat-square&logo=socket.io)
![MongoDB](https://img.shields.io/badge/MongoDB-7-47A248?style=flat-square&logo=mongodb)

## Features

- **Real-Time Messaging** - Instant message delivery using WebSockets (Socket.io)
- **Private Chat** - One-on-one conversations between users
- **Group Chats** - Create groups, add/remove members, admin roles
- **Online Status** - Live online/offline presence indicators
- **Typing Indicators** - See when others are typing in real-time
- **Message Actions** - Edit and delete your messages
- **Read Receipts** - Track when messages are read
- **User Authentication** - Secure JWT-based authentication
- **Profile Management** - Update username and bio
- **Responsive Design** - Works on desktop and mobile devices
- **Dark Theme** - Modern, eye-friendly dark UI
- **Chat History** - Persistent message storage with pagination

## Tech Stack

| Technology | Purpose |
|------------|---------|
| **React.js** | Frontend UI library |
| **Vite** | Fast frontend build tool |
| **Node.js** | Backend runtime |
| **Express.js** | Web server framework |
| **Socket.io** | Real-time bidirectional communication |
| **MongoDB** | NoSQL database for persistence |
| **Mongoose** | MongoDB ODM |
| **JWT** | JSON Web Tokens for authentication |
| **bcrypt.js** | Password hashing |

## Prerequisites

Before running this project, ensure you have:

- **Node.js** (v18 or higher) - [Download](https://nodejs.org/)
- **MongoDB** (v6 or higher) - [Download](https://www.mongodb.com/try/download/community)
  - Either install MongoDB locally, or use [MongoDB Atlas](https://www.mongodb.com/atlas) (cloud)
- **npm** (comes with Node.js)

## Project Structure

```
Chat Application/
├── backend/                      # Backend server
│   ├── config/
│   │   └── db.js                # MongoDB connection config
│   ├── middleware/
│   │   └── auth.js              # JWT authentication middleware
│   ├── models/
│   │   ├── User.js              # User schema
│   │   ├── Message.js           # Message schema
│   │   └── Chat.js              # Chat/Group schema
│   ├── routes/
│   │   ├── auth.js              # Auth routes (register, login, profile)
│   │   ├── chat.js              # Chat routes (messages, private chats)
│   │   └── group.js             # Group routes (create, manage)
│   ├── server.js                # Main server + Socket.io setup
│   ├── .env                     # Environment variables
│   └── package.json
├── frontend/                     # React frontend
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Auth/            # Login, Register components
│   │   │   └── Chat/            # Chat UI components
│   │   ├── context/
│   │   │   ├── AuthContext.jsx  # Authentication state
│   │   │   └── SocketContext.jsx # Socket.io connection
│   │   ├── styles/
│   │   │   └── index.css        # Global styles
│   │   ├── App.jsx              # Main app component
│   │   └── main.jsx             # Entry point
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── package.json                  # Root package.json for scripts
└── README.md
```

## Installation

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/chat-application.git
cd chat-application
```

### 2. Install Dependencies

Install all dependencies (backend + frontend) at once:

```bash
npm run install-all
```

Or install separately:

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 3. Configure Environment Variables

The backend `.env` file is located at `backend/.env`. Update it with your settings:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/chatapp
JWT_SECRET=your_secret_key_change_in_production
JWT_EXPIRE=7d
CLIENT_URL=http://localhost:5173
```

> **Important:** Change `JWT_SECRET` to a strong random string for production use.

### 4. Start MongoDB

Make sure MongoDB is running before starting the backend:

**Windows:**
```bash
# If MongoDB is installed as a service, it should start automatically
# Otherwise, run:
mongod
```

**macOS/Linux:**
```bash
# Start MongoDB service
sudo systemctl start mongod
# or
brew services start mongodb-community
```

**Using MongoDB Atlas (Cloud):**
1. Create a free cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Get your connection string
3. Update `MONGODB_URI` in `backend/.env`

## Running the Project

### Development Mode

Run both backend and frontend simultaneously:

```bash
npm run dev
```

This starts:
- **Backend server** at `http://localhost:5000`
- **Frontend client** at `http://localhost:5173`

### Run Servers Separately

```bash
# Backend only (port 5000)
npm run server

# Frontend only (port 5173)
npm run client
```

### Production Build

```bash
# Build the frontend for production
npm run build

# The production files will be in frontend/dist/
```

## Usage

1. Open your browser and navigate to `http://localhost:5173`
2. **Register** a new account (or login if you already have one)
3. Click the **+** button in the sidebar to start a new chat
4. Select a user to begin a private conversation
5. Click the **group icon** to create a group chat
6. Send messages, edit, or delete them using the message menu

### Testing Real-Time Features

To test real-time messaging between users:

1. Open two browser windows (or use incognito mode)
2. Register/login with two different accounts
3. Start a chat between them
4. Send messages from one window and see them appear instantly in the other

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login user |
| GET | `/api/auth/me` | Get current user profile |
| PUT | `/api/auth/profile` | Update profile |
| GET | `/api/auth/users` | Get all users |

### Chat
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/chat` | Get all user chats |
| POST | `/api/chat` | Create/access private chat |
| GET | `/api/chat/:id/messages` | Get chat messages |
| POST | `/api/chat/:id/messages` | Send message (REST) |

### Group
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/group` | Create new group |
| PUT | `/api/group/:id` | Update group |
| POST | `/api/group/:id/add-members` | Add members |
| DELETE | `/api/group/:id` | Delete group |

## Socket.io Events

| Event | Description |
|-------|-------------|
| `message:send` | Send a new message |
| `message:receive` | Receive a message |
| `message:edit` | Edit a message |
| `message:delete` | Delete a message |
| `typing:start` | User started typing |
| `typing:stop` | User stopped typing |
| `user:status` | User online/offline status |

## Troubleshooting

### Port Already in Use

If you see `EADDRINUSE` errors:

```bash
# Windows - Find and kill process on port 5000
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# macOS/Linux
lsof -ti:5000 | xargs kill -9
```

### MongoDB Connection Error

Make sure MongoDB is running:
```bash
# Check MongoDB status
mongod --version
# Start MongoDB
mongod
```

### Frontend Not Connecting to Backend

1. Ensure backend is running on port 5000
2. Check `frontend/vite.config.js` proxy settings
3. Check browser console for CORS errors

---

Built with React, Socket.io, and MongoDB for real-time communication.
