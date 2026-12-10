# 💡 ValIdea

Validate startup ideas before you build them. Sign up, post an idea, and let other people vote 👍 or 👎. Each idea shows a **% validated** meter, and authors get private insights into which age groups and cities liked it.

Built during **The Founders' Web — Day 25 Full-Stack Masterclass**: MERN with **JWT authentication**, organised with the **MVC** pattern.

## Features
- Sign up / log in with JWT bearer tokens (7-day expiry)
- Passwords hashed with scrypt + salt, never stored as plain text
- Create, edit and delete ideas (only the author can edit or delete)
- Upvote / downvote others' ideas (not your own); toggle or switch votes
- Search, category filters, "only mine", and sort by newest / top rated / most debated
- Author-only insights by age group, city and gender, shown only once 3+ people have voted, so no single voter can be identified
- Profile dashboard with totals and your best idea

## Tech
MongoDB · Express · React (Vite) · Node.js · Mongoose · jsonwebtoken · Node crypto (scrypt)

## Project layout (MVC)
```
backend/
  models/        User and Idea schemas (M)
  controllers/   auth + idea API logic (C)
  routes/        /api/auth and /api/ideas
  middleware/    authenticate.js (JWT check)
  utils/         password hashing
frontend/        React app (V)
```

## API (all under `/api`)
| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/auth/signup` | – | Create account, returns token |
| POST | `/auth/login` | – | Log in, returns token |
| GET | `/auth/me` | ✔ | Current user |
| GET | `/ideas` | ✔ | List (`q`, `category`, `mine`, `sort`) |
| POST | `/ideas` | ✔ | Create idea |
| GET / PUT / DELETE | `/ideas/:id` | ✔ | Read / edit / delete (owner only for edit and delete) |
| POST | `/ideas/:id/vote` | ✔ | `{ value: 1 \| -1 }` |
| GET | `/ideas/:id/insights` | ✔ owner | Voter breakdowns |
| GET | `/ideas/dashboard/me` | ✔ | Profile stats |

Send the token as `Authorization: Bearer <token>`.

## Run it
```bash
cd backend && npm install
cp .env.example .env    # set MONGO_URI and JWT_SECRET
npm start               # http://localhost:3004/api

cd ../frontend && npm install
npm run dev             # http://localhost:5175
```
Without a `MONGO_URI`, a temporary in-memory MongoDB is used. Without a `JWT_SECRET`, a random one is used, which logs everyone out on restart.

## Deploy (Vercel)
1. MongoDB Atlas → Network Access → allow access from anywhere.
2. Backend: new Vercel project, root directory `backend`, env vars `MONGO_URI` and `JWT_SECRET`.
3. Frontend: new Vercel project, root directory `frontend`, env var `VITE_API_URL` = backend URL + `/api`.
