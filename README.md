# Fullstack CountryGuesser

A geography game for learning countries and flags. Players find countries on an interactive world map and earn points for accuracy and speed. Results are saved to a SQLite database and shown on a scoreboard.

The project is an npm workspaces monorepo with a **React** frontend and a **Node.js / Express** REST API.

<img width="959" height="444" alt="image" src="https://github.com/user-attachments/assets/85ab921b-6e2c-4a52-ac41-713f3339ae01" />



**Screencast:** https://www.youtube.com/watch?v=UYaDmPBrUGk

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) 22.12 or newer (includes npm)
- [Docker](https://www.docker.com/) (optional, only for running the production build in a container)

### Run in development mode

```bash
npm install
```

```bash
npm start
```

Then open http://localhost:5173.

`npm start` uses [concurrently](https://www.npmjs.com/package/concurrently) to run two processes:

| Process | Command | Port |
|---------|---------|------|
| Frontend | Vite dev server (`npm run dev --workspace=frontend`) | 5173 |
| Backend | Express API (`npm start --workspace=backend`) | 3000 |

Vite forwards requests for `/api/*` to the backend on port 3000.

### Run with Docker

```bash
docker compose up --build
```

Then open http://localhost:3000.

## How to play

1. On the home page, choose a **region** (Europe, Africa or Asia), a **length** and the **clues**, then press **Start game**.
2. Click the country you are asked to find. You have three guesses per country. Drag the map with the left or middle mouse button, and zoom with the mouse wheel or the **+** / **−** buttons.
3. After the last round, enter your name and press **Save score** to put your result on the **Scores** page. An empty name saves as "Anonymous". A game you leave without saving is not recorded.

| Setting | Options |
|---------|---------|
| Length | Short: 10 countries, Long: 25 countries |
| Clues | Name and flag: the country name and flag are shown<br>Flag only: only the flag is shown |

Countries that span two continents are placed as in the UN geoscheme: Russia is in Europe, and Turkey, Kazakhstan, Georgia, Armenia, Azerbaijan and Cyprus are in Asia.

### Map feedback

| Colour | Meaning |
|--------|---------|
| Green | Correct guess |
| Orange | Wrong guess. The country you clicked and the guesses you have left are shown in a box in the bottom left corner of the map, even for a country outside the chosen region |
| Magenta | The correct country, shown for 2.5 seconds after three wrong guesses |
| Pink | Country under the mouse pointer |

A sound plays after every guess.

### Scoring

Each round is worth points based on how many guesses you needed:

| Guess | Points |
|-------|--------|
| 1st | 180 |
| 2nd | 120 |
| 3rd | 60 |
| Not found | 0 |

When the game ends, the round points are adjusted by the total time in seconds:

```text
final points = round points × 5 / (time / 50 + 1)
```

For example, 1,740 round points in 100 seconds gives 1740 × 5 / 3 = 2,900 points.

## Screenshots

### Home page

<img width="950" height="442" alt="image" src="https://github.com/user-attachments/assets/756401d3-a925-4691-a957-a98e005a7ba4" />



### Scoreboard

Pick a region and a length to see their leaderboards, one for each kind of clue, sorted from highest to lowest. Scores from different regions and lengths are never ranked together: a 25-country game earns far more points than a 10-country one, and Europe is easier for most players than Africa or Asia. Each entry shows the points, player name and time. The page opens on the settings of the last game played.

<img width="695" height="296" alt="image" src="https://github.com/user-attachments/assets/5bcf4e1b-4941-4329-a812-8898dfc1385c" />



## Tech stack

| Part | Technologies |
|------|--------------|
| Frontend | React 18, React Router, Material UI, React Simple Maps, Vite |
| Backend | Node.js, Express 5, SQLite (`sqlite` + `sqlite3`) |
| Deployment | Docker multi-stage build, Docker Compose |

Exact versions are listed in each `package.json`.

## Project structure

```text
.
├── backend/
│   ├── index.js            Express server: startup, table creation, static files
│   ├── routes.js           REST API route handlers and input validation
│   ├── connection.js       SQLite connection
│   ├── countriesSQLite.js  Country lists per region and database seeding
│   └── test.http           Example API requests (VS Code REST Client)
├── frontend/
│   ├── public/             World maps (GeoJSON.json for the game, globe.json for the home globe), flags and sounds
│   ├── scripts/
│   │   └── make-globe-map.js       Builds globe.json, a simplified copy of GeoJSON.json
│   └── src/
│       ├── App.jsx                 Routes and shared game settings
│       ├── game.js                 Game rules and settings: rounds, guesses, scoring, setting choices, start view per region
│       ├── geoData.js              Loads the game map once and shares it
│       ├── theme.js                Material UI theme
│       ├── playSound.js            Correct / wrong sound effects
│       └── components/
│           ├── Home.jsx            Game setup screen
│           ├── Globe.jsx           Globe on the setup screen that shows the chosen region
│           ├── Game.jsx            Game screen: map, rounds, scoring, timer and game-over card
│           ├── GameHud.jsx         Target country, round, points, time, guesses left and the result of the last guess
│           ├── ZoomControls.jsx    Zoom buttons over the map
│           ├── SettingToggle.jsx   One setting as a row of buttons (setup screen and scores page)
│           ├── Navbar.jsx          Navigation bar
│           └── Scores.jsx          Scoreboard
├── Dockerfile
└── docker-compose.yml
```

## Backend

### Startup

When the backend starts, it:

1. Opens the SQLite database file (`backend/database.db`, or the path in `DB_PATH`).
2. Creates the `gamedata` table if it does not exist.
3. Creates the `europe`, `africa` and `asia` tables and refills them with the country names and flag codes from `countriesSQLite.js`.
4. Registers the API routes and listens on `PORT` (default 3000).

Each country's flag code must match the `ISO3166-1-Alpha-2` property of its shapes in `frontend/public/GeoJSON.json` (in lower case); otherwise the country cannot be guessed. The name is only displayed, so it can be written freely.

### API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/gamedata` | List all saved game results |
| POST | `/api/gamedata` | Save a game result |
| GET | `/api/europe` | List the European countries |
| GET | `/api/africa` | List the African countries |
| GET | `/api/asia` | List the Asian countries |

Country endpoints return objects such as `{ "countryId": 1, "name": "Finland", "code": "fi" }`.

#### POST /api/gamedata

Request body:

```json
{
  "points": 2900,
  "mode": "nameflag",
  "region": "europe",
  "difficulty": "easy",
  "time": 100,
  "username": "Player"
}
```

| Field | Rule |
|-------|------|
| `points` | Number, 0 or more |
| `time` | Whole number of seconds, 0 or more |
| `mode` | `nameflag` or `flag` |
| `region` | `europe`, `africa` or `asia` |
| `difficulty` | `easy` (shown as Short, 10 countries) or `hard` (shown as Long, 25 countries) |
| `username` | 1–30 characters (surrounding spaces are removed) |

Responses:

- `201 Created` with `{ "gameId": 1 }`
- `400 Bad Request` with `{ "error": "..." }` if a field is invalid or the body is not valid JSON

Submitted values are passed to SQL as parameters of prepared statements, so they cannot change a query. The only request value placed in a query directly is the region in `/api/:region`, used as a table name, and it must be one of `europe`, `africa` or `asia`.

### Environment variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | Port the server listens on |
| `DB_PATH` | `backend/database.db` | Location of the SQLite database file |

## Docker

The `Dockerfile` uses a multi-stage build:

1. **Build stage:** installs the frontend dependencies and builds the frontend with Vite.
2. **Runtime stage:** installs only the backend's production dependencies and copies the built frontend into `backend/public`.

In the container, Express serves both the API and the frontend on port 3000. Other paths, such as `/play` and `/scores`, return `index.html`, so refreshing those pages works.

`docker-compose.yml` stores the database on the named volume `db-data`, so scores are kept when the container is rebuilt. To delete all saved scores:

```bash
docker compose down -v
```

## Known issues

- Small countries are hard to click, even when zoomed in.
- `GeoJSON.json` is about 15 MB, so the game screen loads slowly on the first visit. The home screen starts downloading it in the background.
- The scoreboard does not prevent fake results: anyone can send a valid request to `POST /api/gamedata`.
