Khojx - Smart Campus Lost & Found System

Report it. Find it. Claim it with proof. Track every handover.

Khojx is an AI-powered Lost & Found platform built for campuses and institutions. It helps students and staff report lost or found items, discover intelligent matches, verify ownership securely, and maintain a transparent chain of custody until the item is returned.

🚀 Live Demo

🔗 Website: https://khojx.onrender.com

🎯 Problem Statement

Traditional lost-and-found systems are often:

Manual and inefficient
Difficult to search
Easy to misuse with false ownership claims
Lacking proper item handover tracking

Khojx solves these problems using AI-driven matching, secure claim verification, and custody tracking.

✨ Key Features
📌 Lost & Found Reporting
Create Lost Item reports
Create Found Item reports
Upload item photos
Categorize items automatically
🤖 AI-Powered Matching
Semantic text similarity matching
Image-based item matching
Intelligent category prediction
Automated match suggestions
🔒 Secure Ownership Verification
Private challenge questions
Ownership proof workflow
Staff review process
Fraud-resistant claim verification
📋 Claim Management
Submit ownership claims
Review pending requests
Approve or reject claims
Track claim status
🔄 Chain of Custody Tracking
Record handovers
Track item movement history
Maintain accountability
Generate custody timelines
🔔 Smart Notifications
Match alerts
Claim updates
Verification requests
Handover notifications
👨‍💼 Administrative Dashboard
User management
Item moderation
Claim oversight
Platform analytics
🛠 Tech Stack
Frontend
Next.js 15
React 19
TypeScript
Tailwind CSS
Framer Motion
Backend
Next.js API Routes
Node.js
MongoDB Atlas
Mongoose
Artificial Intelligence
Transformers.js
CLIP Embeddings
Sentence Transformers
Semantic Similarity Matching
Security & Authentication
JWT Authentication
bcrypt Password Hashing
Protected Routes
Role-Based Access Control
Image Processing
Sharp
🏗 Project Architecture
Users
   │
   ▼
Next.js Frontend
   │
   ▼
API Routes
   │
   ├── Authentication
   ├── Item Management
   ├── Claims
   ├── AI Matching
   ├── Notifications
   └── Analytics
   │
   ▼
MongoDB Atlas
   │
   ▼
Machine Learning Layer
📂 Project Structure
src
├── app
│   ├── admin
│   ├── dashboard
│   ├── items
│   ├── login
│   ├── register
│   └── api
│       ├── auth
│       ├── items
│       ├── claims
│       ├── matches
│       ├── notifications
│       ├── ml
│       └── admin
│
├── components
│   ├── admin
│   ├── chat
│   ├── items
│   ├── layout
│   └── ui
│
├── lib
│   ├── ml
│   ├── auth
│   ├── db
│   └── utils
│
└── models
    ├── User
    ├── Item
    ├── Claim
    ├── CustodyEvent
    └── Notification
🧠 How Khojx Works
Step 1: Report

Users create a Lost or Found report with details and photos.

Step 2: AI Analysis

The platform analyzes:

Item description
Item category
Image features
Similar existing reports
Step 3: Match Discovery

Potential matches are automatically suggested.

Step 4: Ownership Verification

Claimants answer ownership verification questions.

Step 5: Claim Review

Staff reviews evidence and approves valid claims.

Step 6: Secure Handover

A custody record is created when the item is returned.

⚙️ Installation
Clone Repository
git clone https://github.com/your-username/khojx.git
cd khojx
Install Dependencies
npm install
Configure Environment Variables

Create:

.env.local

Add:

MONGODB_URI=your_mongodb_connection_string
 
JWT_SECRET=your_super_secret_key
 
NEXT_PUBLIC_APP_URL=http://localhost:3000
 
STAFF_INVITE_CODE=your_staff_access_code
 
GROQ_API_KEY=your_groq_api_key
▶️ Run Locally

Development Server:

npm run dev

Production Build:

npm run build
npm start

Open:

http://localhost:3000
📊 Available Scripts
npm run dev

Start development server

npm run build

Build production application

npm run start

Run production server

npm run lint

Run ESLint

npm run typecheck

Run TypeScript type checking

🔐 Security Highlights
Password hashing with bcrypt
JWT-based authentication
Role-based permissions
Protected staff operations
Secure ownership verification
Chain-of-custody tracking
🌟 Future Enhancements
QR-based item recovery
Mobile application
Email & SMS notifications
Real-time chat support
Advanced AI recommendations
Multi-campus support
🤝 Contributing

Contributions, suggestions, and improvements are welcome.

Fork → Create Branch → Commit → Push → Pull Request
👨‍💻 Developed By

Team Khojx

Built to make campus lost-and-found management smarter, safer, and more transparent.

📜 License

This project is currently not licensed.

Consider adding an MIT License before making the repository public.

⭐ If you like Khojx, don't forget to star the repository!
