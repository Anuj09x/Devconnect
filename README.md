# DevConnect

A full-stack social platform for developers. Create a profile, import GitHub repositories, write posts, follow other developers, like and comment.

## Tech Stack

- Frontend: React (Vite), React Router, Axios
- Backend: Node.js, Express
- Database: MongoDB (Mongoose)
- Auth: JWT access + refresh tokens (httpOnly cookie), bcrypt
- Other: Zod validation, express-rate-limit, Cloudinary, GitHub REST API

## Features

- Register and login with access token and refresh token rotation
- Profile builder (bio, skills, GitHub username)
- GitHub repositories on profile (cached for 10 minutes to avoid rate limits)
- Posts with likes and image upload
- Follow and unfollow with a personalised feed
- Cursor-based pagination
- Full-text search across users and posts
- Rate limiting on write endpoints and input validation

## Run Locally

### Tests

    cd server
    npm test

9 automated tests (Vitest + Supertest) cover registration, duplicate email, password validation, wrong and correct login, refresh token rotation (the old token is rejected after use), protected routes, creating posts and liking. Tests run against a separate `devconnect_test` database that is dropped afterwards.

### Backend

    cd server
    npm install
    npm run dev

Create `server/.env` (see `server/.env.example`).

### Frontend

    cd client
    npm install
    npm run dev

Open http://localhost:5173

## Design Notes

**Why MongoDB:** posts and comments are naturally document-shaped, and the feed reads are simple.

**Cursor vs offset pagination:** offset (`skip`) gets slower as data grows and can show duplicates when new posts arrive. A cursor ("posts older than this ID") uses the index directly and stays consistent.

**Why refresh tokens:** the access token lives 15 minutes and is kept only in memory. The refresh token is in an httpOnly cookie, hashed in the database, and rotated on every use, so a leaked token has a short life.

**Feed query performance:** benchmarked on 50,000 seeded posts (500 users, feed of 5 followed authors). Without a compound index the query examined 860 documents for one page of 11 posts; with the `{ author: 1, _id: -1 }` index it examines 11. Script: `server/scripts/bench.js`.

## Live Demo

https://devconnect-eight-bay.vercel.app