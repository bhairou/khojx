# Khojx — Campus Lost & Found

> Report it. Find it. Claim it with proof. Hand it over on the record.

## Live Demo

[Open Khojx on Render](https://khojx.onrender.com)

Khojx is a campus lost-and-found platform for reporting items, discovering possible matches, verifying ownership, and tracking supervised handovers.

## Features

- Create and browse lost and found reports
- AI-powered text and image matching
- Image-based item recognition and category suggestions
- Private ownership challenge questions
- Claim review and supervised handover workflows
- Custody event history and notifications

## Tech Stack

- **Framework:** Next.js 15, React 19, TypeScript
- **Database:** MongoDB Atlas and Mongoose
- **Machine learning:** Transformers.js, CLIP, Sentence Transformers
- **Image processing:** Sharp
- **Styling and animation:** Tailwind CSS, Framer Motion
- **Authentication:** JWT and bcrypt

## Prerequisites

- Node.js 20 or later
- npm
- MongoDB Atlas for persistent database storage

## Getting Started

### 1. Clone the repository

Replace the URL with your GitHub repository URL:

```bash
git clone https://github.com/<your-username>/<your-repository>.git
cd <your-repository>
```

### 2. Create a MongoDB Atlas database

1. Create a MongoDB Atlas cluster.
2. Create a database user and allow your development IP address in Network Access.
3. Copy the cluster connection string.
4. Use a database name such as `khojx` in the connection string.

### 3. Configure environment variables

Copy the example environment file:

**Windows PowerShell**

```powershell
Copy-Item .env.example .env.local
```

**macOS / Linux**

```bash
cp .env.example .env.local
```

Update `.env.local` with your own values:

```env
MONGODB_URI=mongodb+srv://<database-user>:<encoded-password>@<cluster-url>/khojx?retryWrites=true&w=majority
JWT_SECRET=<a-long-random-secret>
NEXT_PUBLIC_APP_URL=http://localhost:3000
STAFF_INVITE_CODE=<a-private-staff-invite-code>
GROQ_API_KEY=
```

`GROQ_API_KEY` is optional. Do not commit `.env.local` or share database credentials. If your MongoDB password contains special characters, URL-encode it before adding it to the connection string.

For persistent data, configure `MONGODB_URI` to use MongoDB Atlas. The development fallback may use temporary in-memory storage, which is not suitable for keeping data between restarts.

### 4. Install dependencies

```bash
npm install
```

### 5. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 6. Create accounts

Register a student account to report or claim items. To create a staff account, configure `STAFF_INVITE_CODE` in `.env.local` and use the Campus Staff registration option.

## MongoDB Atlas Vector Search (Optional)

Khojx can use Atlas Vector Search for semantic and image matching. The required index definitions are in [`vector-search-indexes.json`](./vector-search-indexes.json).

Create the indexes on the `items` collection in MongoDB Atlas. If Atlas Vector Search is not configured, the application can use local cosine-similarity matching instead.

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run the TypeScript type check |
| `npm run build` | Create a production build |
| `npm start` | Start the production server |

## Security Notes

- Keep `.env.local` private and never commit database passwords, JWT secrets, or staff invite codes.
- Ownership challenge answers are stored as hashes rather than public item data.
- Use HTTPS and configure production environment variables through your hosting provider.

## License

No license has been specified yet. Add a `LICENSE` file before distributing this project as open source.
