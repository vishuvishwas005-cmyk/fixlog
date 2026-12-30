# FixLog

A small bug tracker that records how each bug was fixed, so a team does not solve the same bug twice.

**Status:** in progress. You can add, see, edit and delete bugs. Search, dashboard numbers and the rule for resolved bugs come next.

## Run it

You need Node.js and a MongoDB database (a free MongoDB Atlas cluster works).

1. Start the server:

   ```bash
   cd server
   npm install
   cp .env.example .env
   ```

   Put your MongoDB link in `server/.env`, then run:

   ```bash
   npm run dev
   ```

2. In a second terminal, start the website:

   ```bash
   cd client
   npm install
   npm run dev
   ```

3. Open http://localhost:5173
