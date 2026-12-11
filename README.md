# Exchange — Full-Stack Real-Time Chat Application

Exchange is a full-stack real-time messaging web application built with the **MERN** stack (**MongoDB, Express.js, React.js, Node.js**) and **Socket.io**. It solves the need for fast, persistent, authenticated one-to-one communication with instant message delivery, live user presence tracking, image sharing, and customizable UI themes.

---

## Core Features & User Workflows

1. **User Authentication & Session Persistence**
   - Sign up with full name, email, and password (validated on both client and server; passwords hashed with `bcryptjs`).
   - Sign in and log out using JWT tokens stored in `httpOnly` (`sameSite: "strict"`) cookies.
   - Automatic session verification (`/api/auth/check`) and protected routes for authenticated pages (`/` and `/profile`).

2. **Real-Time One-to-One Messaging**
   - Send and receive text messages instantly via **Socket.io** while persisting full conversation history in **MongoDB**.
   - Share image attachments with client-side preview, file-type/size validation (max 3.5 MB), and **Cloudinary** cloud storage.
   - Auto-scrolling chat feed with sender/receiver avatars, timestamps, and loading skeletons.

3. **Contacts Sidebar & Live Online Presence**
   - View all registered contacts with real-time **Online / Offline** status indicators synced over Socket.io (`getOnlineUsers`), including multi-tab socket tracking.
   - Toggle **"Show online only"** to filter active contacts with live online count.

4. **Profile Management**
   - View account details (full name, email, join date) and preview/upload a custom profile avatar to Cloudinary (`PUT /api/auth/update-profile`).

5. **Customizable Themes**
   - Switch between **32 DaisyUI themes** on the Settings page with a live mock-chat preview; preferences persist in `localStorage`.

---

## Technologies Used

- **Frontend:** React 18, Vite, React Router DOM, Zustand, Axios, Socket.io Client, Tailwind CSS, DaisyUI, Lucide React, React Hot Toast
- **Backend:** Node.js (ESM), Express.js, Mongoose, Socket.io, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `cookie-parser`, CORS, `dotenv`
- **Database & Media Storage:** MongoDB, Cloudinary
- **Testing & Linting:** Node.js built-in test runner (`node:test`), ESLint

---

## Application Architecture

```text
Exchange/
├── backend/
│   ├── src/
│   │   ├── controllers/      # Route handlers (auth, messages)
│   │   ├── lib/              # DB connection, Cloudinary config, JWT helper, Socket.io server
│   │   ├── middleware/       # JWT protectRoute auth guard
│   │   ├── models/           # Mongoose schemas (User, Message)
│   │   ├── routes/           # Express API routers (/api/auth, /api/messages)
│   │   ├── seeds/            # Database seed script (15 sample users)
│   │   └── index.js          # Express + HTTP + Socket.io server entry point
│   └── tests/                # Unit tests for auth & message controllers/middleware
├── frontend/
│   └── src/
│       ├── components/       # Navbar, Sidebar, ChatContainer, ChatHeader, MessageInput, skeletons
│       ├── constants/        # DaisyUI theme list
│       ├── lib/              # Axios instance & date formatting helper
│       ├── pages/            # HomePage, LoginPage, SignUpPage, ProfilePage, SettingsPage
│       └── store/            # Zustand stores (useAuthStore, useChatStore, useThemeStore)
└── package.json              # Root build, start, test, and lint scripts
```

### API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/signup` | Public | Register a new user and set JWT cookie |
| `POST` | `/api/auth/login` | Public | Authenticate user and set JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear JWT cookie |
| `GET` | `/api/auth/check` | Protected | Return current authenticated user |
| `PUT` | `/api/auth/update-profile` | Protected | Upload new profile picture to Cloudinary |
| `GET` | `/api/messages/users` | Protected | Fetch all users except the logged-in user |
| `GET` | `/api/messages/:id` | Protected | Fetch chronological message history with user `:id` |
| `POST` | `/api/messages/send/:id` | Protected | Save text/image message and emit `newMessage` via Socket.io |

### Real-Time Socket.io Flow

- On authentication, the client connects to Socket.io with `query.userId`.
- The server maintains a `Map<userId, Set<socketId>>` so users connected across multiple tabs remain marked online until their last socket disconnects.
- Connecting or disconnecting broadcasts `getOnlineUsers` to all clients.
- Sending a message persists it in MongoDB and emits `newMessage` directly to all active socket IDs of the recipient.

---

## Setup & Installation

### Prerequisites

- **Node.js** v18+ (tested on Node v22.14.0) and **npm**
- A **MongoDB** database URI (local MongoDB or MongoDB Atlas)
- A **Cloudinary** account (for profile avatars and chat image attachments)

### 1. Clone and Install Dependencies

```shell
git clone https://github.com/teknarayan10y/Exchange.git
cd Exchange
npm install --prefix backend
npm install --prefix frontend
```

### 2. Configure Environment Variables

Copy `backend/.env.example` to `backend/.env` and fill in your credentials:

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/exchange?retryWrites=true&w=majority
PORT=5001
JWT_SECRET=your_super_secret_jwt_key
CLIENT_URL=http://localhost:5173

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

NODE_ENV=development
```

### 3. (Optional) Seed Sample Users

```shell
npm run seed --prefix backend
```

All seeded accounts use password `123456` (hashed with `bcryptjs`).

---

## Running the Application

### Development Mode (Backend + Frontend)

Run in two separate terminals:

```shell
# Terminal 1 — Backend API & Socket.io server (http://localhost:5001)
npm run dev --prefix backend

# Terminal 2 — Vite React dev server (http://localhost:5173)
npm run dev --prefix frontend
```

### Production Build & Start

```shell
npm run build
npm start
```

In production (`NODE_ENV=production`), the Express server serves the compiled React app from `frontend/dist`.

---

## Testing & Code Quality Checks

Run automated backend unit tests, frontend ESLint, and the production build:

```shell
npm test
npm run lint
npm run build --prefix frontend
```

- **Backend tests (`backend/tests/auth.test.js`, `backend/tests/message.test.js`):** Validate JWT generation/cookie options, `protectRoute` token verification and `401` handling, signup/login input validation, password hashing, ObjectId checks, empty message rejection, and recipient existence checks using mocked Mongoose models.

---

## Known Limitations

- **Direct 1-on-1 chats only:** Group chats, typing indicators, read receipts, and message edit/delete are not implemented.
- **Unpaginated message history:** `GET /api/messages/:id` loads the full conversation at once; very long chat histories are not yet paginated.
- **Mocked database layer in unit tests:** Automated backend tests mock Mongoose models so they run without a live database; end-to-end tests against a live MongoDB/Cloudinary instance require valid `.env` credentials and manual verification.
- **Image attachment size:** Uploads are sent as base64 JSON payloads capped at 5 MB on the server (3.5 MB raw file limit on the client).

---

## Screenshots / Demonstration

| Real-Time Chat | Profile Page |
| :---: | :---: |
| ![Real-Time Chat](docs/screenshots/chat.png) | ![Profile Page](docs/screenshots/profile.png) |

| Login Page | Sign Up Page |
| :---: | :---: |
| ![Login Page](docs/screenshots/login.png) | ![Sign Up Page](docs/screenshots/signup.png) |

| Theme Settings (32 DaisyUI Themes) |
| :---: |
| ![Theme Settings](docs/screenshots/settings.png) |

---

## AI Development Experience (Code0 VS Code Extension)

> **[TODO before submission]:** Install and use the [Code0 VS Code Extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) during development/testing/debugging, and document **3–5 specific activities** below using the template. Only include tasks you actually performed and verified with Code0.

Task 1 — Contact Search Filter

"In frontend/src/components/Sidebar.jsx, add a search input above the 'Show online only' checkbox so users can filter contacts by fullName (case-insensitive) alongside the online-only toggle."

Task 2 — Real-Time Typing Indicator

"Add a real-time typing indicator across backend/src/lib/socket.js, frontend/src/components/MessageInput.jsx, and frontend/src/components/ChatHeader.jsx using 'typing' and 'stopTyping' Socket.io events."
