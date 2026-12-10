# 🔍 Khojx – Smart Campus Lost & Found System

> **Report it. Find it. Claim it with Proof. Track Every Handover.**

Khojx is an AI-powered Smart Campus Lost & Found Management System designed to help students, faculty members, and campus administrators report lost and found items, discover potential matches, verify ownership securely, and track item handovers transparently.

Built with modern web technologies and AI-powered matching capabilities, Khojx makes campus lost-and-found management faster, smarter, safer, and more reliable.

---

## 🌐 Live Demo

**Website:** https://khojx.onrender.com

---

## 📌 Table of Contents

- About Khojx
- Problem Statement
- Key Features
- How It Works
- Technology Stack
- System Architecture
- Project Structure
- Installation & Setup
- Environment Variables
- Running the Application
- Security Features
- Future Enhancements
- Contributing
- License
- Development Team

---

## 🎯 Problem Statement

Traditional lost-and-found systems in educational institutions often rely on manual reporting and inefficient communication.

Common challenges include:

- Difficulty finding lost belongings.
- No centralized reporting platform.
- Inefficient manual item searching.
- Fake ownership claims and fraudulent recovery attempts.
- Lack of transparent item handover records.
- Delayed communication between students and administrators.

### 💡 Our Solution

Khojx provides a centralized digital platform that combines AI-powered item matching, secure ownership verification, claim management, and transparent custody tracking.

---

## ✨ Key Features

### 📌 1. Lost & Found Reporting
- Report lost belongings.
- Report discovered items.
- Upload item photographs.
- Add descriptions, categories, locations, and dates.
- Organize reports in a centralized database.

### 🤖 2. AI-Powered Smart Matching
- Semantic text similarity matching.
- Image-based item similarity detection.
- Intelligent category prediction.
- Automated potential match suggestions.
- Improved item discovery through AI.

### 🔐 3. Secure Ownership Verification
- Private ownership challenge questions.
- Ownership proof submission.
- Secure claim verification workflow.
- Staff-assisted verification.
- Reduced risk of fraudulent claims.

### 📋 4. Claim Management
- Submit item ownership claims.
- View pending claim requests.
- Approve or reject claims.
- Track claim progress.
- Maintain claim history.

### 🔄 5. Chain of Custody Tracking
- Record item handovers.
- Track item movement history.
- Maintain handover accountability.
- Generate transparent custody timelines.

### 🔔 6. Smart Notifications
- Potential match alerts.
- Claim status updates.
- Ownership verification requests.
- Handover notifications.

### 👨‍💼 7. Administrative Dashboard
- Manage registered users.
- Moderate lost and found reports.
- Review ownership claims.
- Monitor item recovery activities.
- Access platform analytics.

---

## 🧠 How Khojx Works

| Step | Process | Description |
|---|---|---|
| 01 | Report | User submits a lost or found item report. |
| 02 | AI Analysis | AI analyzes descriptions, categories, and images. |
| 03 | Smart Matching | System identifies potential matching reports. |
| 04 | Claim Submission | User submits an ownership claim. |
| 05 | Verification | Staff reviews ownership evidence. |
| 06 | Secure Handover | Item is returned and custody is recorded. |

---

## 🛠 Technology Stack

### Frontend
- Next.js 15
- React 19
- TypeScript
- Tailwind CSS
- Framer Motion

### Backend
- Next.js API Routes
- Node.js
- MongoDB Atlas
- Mongoose

### Artificial Intelligence
- Transformers.js
- CLIP Embeddings
- Sentence Transformers
- Semantic Similarity Matching

### Authentication & Security
- JSON Web Tokens (JWT)
- bcrypt Password Hashing
- Protected Routes
- Role-Based Access Control (RBAC)

### Image Processing
- Sharp

---

## 🏗 System Architecture

```text
                 USERS
                   |
                   ▼
            NEXT.JS FRONTEND
                   |
                   ▼
               API ROUTES
                   |
       ┌───────────┼───────────┐
       |           |           |
       ▼           ▼           ▼
 Authentication  Items       Claims
       |           |           |
       └───────────┼───────────┘
                   |
       ┌───────────┼───────────┐
       |           |           |
       ▼           ▼           ▼
   AI Matching Notifications Analytics
       |           |           |
       └───────────┼───────────┘
                   |
                   ▼
              MONGODB ATLAS
                   |
                   ▼
             MACHINE LEARNING
```

---

## 📂 Project Structure

```text
khojx/
│
├── src/
│   ├── app/
│   │   ├── admin/
│   │   ├── dashboard/
│   │   ├── items/
│   │   ├── login/
│   │   ├── register/
│   │   └── api/
│   │       ├── auth/
│   │       ├── items/
│   │       ├── claims/
│   │       ├── matches/
│   │       ├── notifications/
│   │       ├── ml/
│   │       └── admin/
│   │
│   ├── components/
│   │   ├── admin/
│   │   ├── chat/
│   │   ├── items/
│   │   ├── layout/
│   │   └── ui/
│   │
│   ├── lib/
│   │   ├── ml/
│   │   ├── auth/
│   │   ├── db/
│   │   └── utils/
│   │
│   └── models/
│       ├── User
│       ├── Item
│       ├── Claim
│       ├── CustodyEvent
│       └── Notification
│
├── public/
├── .env.local
├── package.json
├── tsconfig.json
└── README.md
```

---

## ⚙️ Installation & Setup

### Prerequisites

Make sure you have installed:

- Node.js (18.18 or later, compatible with your dependencies)
- npm
- MongoDB Atlas Account
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/khojx.git
```

### 2. Navigate to Project Directory

```bash
cd khojx
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env.local` file in the root directory.

```env
MONGODB_URI=your_mongodb_connection_string

JWT_SECRET=your_secure_jwt_secret

NEXT_PUBLIC_APP_URL=http://localhost:3000

STAFF_INVITE_CODE=your_staff_invite_code

GROQ_API_KEY=your_groq_api_key
```

**Important:** Never commit your `.env.local` file or expose secret API keys publicly.

### 5. Start Development Server

```bash
npm run dev
```

Open your browser and visit:

```text
http://localhost:3000
```

---

## 🚀 Production Build

Build the application:

```bash
npm run build
```

Start production server:

```bash
npm start
```

---

## 📜 Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Create production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript checks |

---

## 🔒 Security Features

Khojx focuses on secure item recovery and responsible data management.

- Password hashing using bcrypt.
- JWT-based authentication.
- Role-based access control.
- Protected administrative operations.
- Secure ownership verification.
- Controlled claim approval workflow.
- Item handover history and accountability.
- Environment-based secret management.

---

## 🔮 Future Enhancements

The following features are planned for future development:

- 📱 Dedicated Android and iOS applications.
- 📷 QR-based item recovery.
- 📧 Email and SMS notifications.
- 💬 Real-time communication between users and staff.
- 🧠 Advanced AI recommendation engine.
- 🏫 Multi-campus and multi-institution support.
- 📊 Advanced recovery analytics.
- 🌍 Support for multiple languages.

---

## 🤝 Contributing

Contributions, suggestions, and improvements are welcome!

To contribute:

1. Fork this repository.
2. Create a new branch.
3. Make your changes.
4. Commit your changes.
5. Push to your branch.
6. Submit a Pull Request.

```bash
git checkout -b feature/your-feature
git add .
git commit -m "Add: your feature"
git push origin feature/your-feature
```

---

## 📄 License

This project is currently not licensed.

A suitable open-source license, such as the MIT License, can be added before public distribution.

---

## 👨‍💻 Development Team

**Team Khojx**

Building smarter campus experiences through technology and innovation.

---

## ⭐ Support the Project

If you find Khojx useful or interesting, consider giving this repository a ⭐ Star on GitHub.

**Khojx – Making Lost Things Found Again.**

