# FixLog

FixLog is a small bug tracker that remembers how each bug was fixed, so a team does not solve the same bug twice.

**Live demo:** https://fixlog-jzv3.onrender.com

The demo runs on a free plan, so the first visit can take about a minute. It uses sample bugs, and there is no login.

![FixLog home page](docs/screenshots/home.jpg)

## The problem

Small teams often fix a bug, forget how they did it, and spend the same time again when it comes back. Many bugs also have no clear owner, so everyone thinks someone else is fixing them.

FixLog solves this with two rules and one main feature:

- Every bug must have an owner.
- A bug cannot be marked Resolved until its cause and fix are written down.
- When you type a new bug, FixLog shows similar bugs that were already fixed, with their cause and fix.

## Features

- Add, edit and delete bugs. Delete asks you to confirm first.
- Similar past fixes appear while you type the title of a bug.
- Search by title, cause or fix, and filter by status and severity.
- Dashboard numbers: bugs not fixed, critical bugs not fixed, and average time to fix.
- Clear messages next to each field that needs attention.
- Loading, empty and error messages, and a layout that works on phones.
- Every bug is a 3D beetle. The colour shows how serious it is. Open bugs walk around, bugs being fixed sit under a glass, and fixed bugs are pinned to a card.

## Screenshots

**Dashboard:** open bugs and the three numbers

![Dashboard with open bugs](docs/screenshots/dashboard.jpg)

**Similar past fixes:** an old fix appears while you type a new bug

![Form showing a similar past fix](docs/screenshots/similar-fixes.jpg)

**Search:** find an old fix by title, cause or fix

![Search results for the word button](docs/screenshots/search.jpg)

**Clear errors:** a bug cannot be Resolved without a cause and a fix

![Form with an error message under each empty field](docs/screenshots/form-errors.jpg)

**Phone**

<img src="docs/screenshots/phone.jpg" alt="FixLog on a phone" width="260">

## Technologies

| Part | Used for |
|---|---|
| MongoDB Atlas | Stores the bugs |
| Mongoose | Describes a bug and checks the rules before saving |
| Express and Node.js | The API |
| React and Vite | The website |
| three.js | The 3D beetles |

## Architecture

```text
Browser (React)  -->  Express API  -->  Mongoose rules  -->  MongoDB Atlas
```

```text
fixlog/
  client/                React website
    src/api/             Calls to the API
    src/components/      Parts of the page
    src/three/           3D beetles
    src/utils/           Form rules and small helpers
  server/                Express API
    src/config/          MongoDB connection
    src/models/          The Bug model and its rules
    src/controllers/     What each API address does
    src/routes/          Connects addresses to controllers
    src/middleware/      404 and error answers
    src/utils/           Compares bug titles
    scripts/seed.js      Adds sample bugs
    test/                Automated API tests
```

The form checks the fields first, so the user gets a quick answer. The server checks the same rules again, because a request can also reach the API without the website.

**How similar fixes are found:** the title is split into words, and small common words such as "the" are ignored. A fixed bug is shown when at least half of the words in the shorter title match. The best three are returned.

## API

| Method | Address | What it does |
|---|---|---|
| GET | `/api/health` | Checks that the server is running |
| GET | `/api/bugs` | Lists bugs, newest first. Optional: `search`, `status`, `severity` |
| GET | `/api/bugs/similar?title=...` | Finds up to 3 similar fixed bugs |
| GET | `/api/bugs/:id` | Gets one bug |
| POST | `/api/bugs` | Adds a bug |
| PUT | `/api/bugs/:id` | Changes a bug |
| DELETE | `/api/bugs/:id` | Deletes a bug |
| GET | `/api/stats` | Gets the dashboard numbers |

- **Severity:** `Low`, `Medium`, `High`, `Critical`
- **Status:** `Open`, `In Progress`, `Resolved`
- **Errors:** wrong input returns 400 with a message, and a missing bug returns 404.

Example:

```text
GET /api/bugs?search=button&status=Resolved
```

## Set up and run

You need Node.js 24 and a MongoDB database. A free MongoDB Atlas cluster works.

1. Set up the server:

   ```bash
   cd server
   npm install
   cp .env.example .env
   ```

2. Put your MongoDB link in `server/.env`. Git ignores this file, so your password stays on your computer.

3. Add 8 sample bugs (optional). This does not delete or change bugs you already have.

   ```bash
   npm run seed
   ```

4. Start the server:

   ```bash
   npm run dev
   ```

5. In a second terminal, start the website:

   ```bash
   cd client
   npm install
   npm run dev
   ```

6. Open http://localhost:5173

### Production

In production, Express also serves the built website, so only one server is needed. Set `NODE_ENV=production` and `MONGODB_URI` on the host.

```bash
# Build
npm ci --prefix server && npm ci --prefix client && npm run build --prefix client

# Start
npm start --prefix server
```

The file `render.yaml` holds these settings for hosting on Render.

## Testing

```bash
cd server
npm test
```

There are 60 automated API tests. They cover adding, resolving, searching, filtering and deleting bugs, similar fixes, the dashboard numbers, and wrong input.

The tests start their own temporary MongoDB and never use the database in `.env`. The first run downloads MongoDB (several hundred MB), so it needs internet and takes longer.

They use Node's built-in test runner and one extra library, `mongodb-memory-server-core`. The website has no automated tests. It was checked in the browser.

## Known limitations

- There is no login. Anyone who can open the app can add, change or delete bugs.
- The owner is typed as text. It is not connected to a user account.
- Similar fixes are found by matching words in the title. "Sign in fails" will not find "Login broken".
- All bugs load at once, without pages. This is fine for a small team, but not for thousands of bugs.

## How I used Code0

I used Code0 in VS Code for these four tasks:

| Task | What Code0 did | What I checked | Result |
|---|---|---|---|
| Rule for Resolved bugs | Changed `Bug.js` so cause and fix are required, and `resolvedAt` is set or cleared with the status | I tried to save a Resolved bug without a cause and fix. Red messages appeared | Worked without corrections |
| Search and filters | Changed `bugController.js` to search three fields, combine filters, and treat special characters as normal text | I searched for `button` and `(` on the live site, and it worked well | Worked without corrections |
| Dashboard numbers | Added `statsController.js` and `statsRoutes.js`, and connected them in `app.js` | I added a bug, and "Not fixed yet" went up from 3 to 4 | Worked without corrections |
| Automated tests | Wrote `bugs.test.js` with 60 API tests on a temporary database | I ran `npm test` and saw 60 pass and 0 fail | They found no bugs in the app |

Claude Code also checked the first three results with API requests on a temporary database. It checked the tests by breaking a copy of the app in 11 ways, and they caught every mistake.

**Other AI help:** Claude Code wrote much of the rest of the code, including the website and the other API parts, helped plan the project, ran checks and drafted this README.
