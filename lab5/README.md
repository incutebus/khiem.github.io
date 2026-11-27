# Lab 5 – Famous Quote Finder

CST 336 Internet Programming · CSUMB

## Setup

1. Put your name in `index.js` (`app.locals.studentName`).
2. Create a Postgres database on Render and run `db/quotes.sql` in it.
3. Upload the project to GitHub.
4. On Render, create a Web Service from the repo:
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Environment variable: `DATABASE_URL` = your External Database URL

## Run locally

Create a `.env` file with `DATABASE_URL=...`, then run `npm install` and `npm start`.
