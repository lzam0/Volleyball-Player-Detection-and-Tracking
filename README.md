# Volleyball Player Tracking & Analytics (Computer Vision Web App)

## Project Overview
This repository contains a full-stack web application for volleyball player tracking and analytics. Users upload match footage, annotate 10 court reference points, compute a homography for 2D court mapping, and run an analysis pipeline that performs:
- Player detection with Ultralytics **YOLO** models
- Multi-object tracking via YOLO tracking with **ByteTrack** (`tracker="bytetrack.yaml"`)
- Homography-based court projection (pixel → 2D court image coordinates)
- A web dashboard that summarizes uploads and analysis metadata stored in PostgreSQL

## Project Structure
Directory tree reflects the current repository layout (excluding `node_modules/`, `.next/`, and caches):

```text
.
├─ client/                         Next.js (App Router) frontend
│  ├─ app/                          Pages/layouts (auth, media, analyse)
│  ├─ components/                   UI + feature components (upload, annotate, analyse, gallery)
│  ├─ constants/                    Frontend constants (models list, steps)
│  ├─ context/                      React contexts (auth + analysis state)
│  ├─ lib/                          Frontend helpers
│  ├─ public/                       Static assets (icons/images)
│  ├─ .env                          Frontend env (API base URL)
│  └─ package.json                  Frontend scripts/deps (`next dev`, `next build`, ...)
├─ server/                          Express API + PostgreSQL integration
│  ├─ controllers/                  Route handlers (auth, upload, analysis, homography, dashboard, ...)
│  ├─ routes/                       Express routers mounted in `server.js`
│  ├─ middleware/                   Auth + error middleware
│  ├─ models/                       DB model helpers (users/files/dashboard)
│  ├─ service/                      Domain services (dashboard aggregation)
│  ├─ utils/                        Node utilities (video preprocessing)
│  ├─ test/                         Jest unit tests (FR1/FR2/FR10)
│  ├─ database/init.sql             PostgreSQL schema + seed users + `media` view
│  ├─ python/                       CV pipeline invoked by Node (YOLO + ByteTrack + homography)
│  │  ├─ main.py                    Video analysis entrypoint (`--video_path`, `--model`, `--imgsz`, ...)
│  │  ├─ court/homography.py        Homography computation from `court_points.csv` → `homography.npy`
│  │  ├─ trackers/                  Player tracking + optional pose estimator
│  │  ├─ utils/                     Video processing + drawing + CSV export
│  │  └─ tests/                     Pytest unit tests (FR5/FR7)
│  ├─ .env                          Backend env (DB, JWT, ports, storage path)
│  ├─ requirements.txt              Python runtime dependencies for the CV pipeline
│  ├─ package.json                  Backend scripts/deps (`nodemon`, `jest`, ...)
│  └─ server.js                     Express app bootstrap (ports, CORS, route mounts)
├─ CV-PIPELINE/                     Standalone CV prototype pipeline (not used by the web server)
├─ python/                          Additional prototypes/evaluation scripts (not used by the web server)
└─ docker-compose.yml               Local PostgreSQL container (mounts `server/database/init.sql`)
```

## Tech Stack
Detected from `client/package.json`, `server/package.json`, and `server/requirements.txt` (plus Python imports used in the pipeline):

**Frontend (client)**
- Next.js 16 (`next`), React 19, TypeScript
- Tailwind CSS
- Recharts (charts), Radix UI primitives, React Hook Form + Zod (validation)

**Backend (server)**
- Node.js + Express
- PostgreSQL (`pg`)
- JWT auth (`jsonwebtoken`) + password hashing (`bcrypt`)
- Uploads: `multer`
- Video tooling: `fluent-ffmpeg` + `ffmpeg-static` + `@ffprobe-installer/ffprobe`
- Tests: Jest + Supertest

**Database**
- PostgreSQL 13 (via `docker-compose.yml`)

**CV pipeline (server/python)**
- Ultralytics YOLO (`ultralytics`), OpenCV (`opencv-python`), NumPy (`numpy`)
- Homography helper script uses Pandas (`pandas`) to read `court_points.csv` (`server/python/court/homography.py`)
- Tests: Pytest (`server/python/tests/requirements-test.txt`)

## Prerequisites
- **Node.js:** no version pin found (no `.nvmrc` and no `engines` in `client/package.json` / `server/package.json`)
- **Python:** no version pin found (no `.python-version` / `pyproject.toml`); must be available as `python` on PATH (the backend spawns `python`)
- **PostgreSQL:** provided via Docker (PostgreSQL 13 image)
- **Docker + Docker Compose:** required to run the local DB (`docker-compose.yml`)

## Installation & Setup

### 1) Clone the repository
```bash
git clone https://github.com/lzam0/Computer-Vision-Web-Application.git
cd Computer-Vision-Web-Application
```

### 2) Install dependencies
```bash
# Backend (Node)
cd server
npm install

# CV pipeline (Python)
python -m pip install -r requirements.txt

# Frontend (Next.js)
cd ..\client
npm install
```

### 3) Set up the PostgreSQL database
```bash
cd server
npm run db
```
This (1) resets `server/storage/`, (2) starts a container named `cv-db`, and (3) initializes the schema from `server/database/init.sql`.

### 4) Configure environment variables
This repo uses real `.env` files (no `.env.example` present). Do not commit secrets.

**Backend:** `server/.env`

| Variable | Description |
|---|---|
| `PGUSER` | PostgreSQL username (used by `server/controllers/dbController.js`) |
| `PGPASSWORD` | PostgreSQL password |
| `PGDATABASE` | PostgreSQL database name |
| `PGHOST` | PostgreSQL host |
| `PGPORT` | PostgreSQL port |
| `UPLOAD_DIR` | Directory used for uploaded media storage (also served at `/storage`) |
| `JWT_SECRET` | Secret for signing/verifying JWTs |
| `JWT_EXPIRES_IN` | JWT expiry (passed to `jsonwebtoken`) |
| `FRONTEND_URL` | CORS allowlist origin for the frontend |
| `PORT` | Express server port |
| `NODE_ENV` | Optional; controls secure cookie behavior (`production` enables `secure: true`) |

**Frontend:** `client/.env`

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_URL` | Base URL for the backend API (used throughout the client) |

### 5) Run the development server(s)
Open two terminals:
```bash
# Terminal 1 (backend)
cd server
npm run dev

# Terminal 2 (frontend)
cd client
npm run dev
```

## Running the Application

**Database**
```bash
cd server
npm run db
```
Expected: container `cv-db` running and schema applied from `server/database/init.sql`.

**Backend API**
```bash
cd server
npm run dev
```
Expected: log similar to `Server running on port 5000` (port is `PORT` from `server/.env`).

**Frontend**
```bash
cd client
npm run dev
```
Expected: frontend served at `FRONTEND_URL` (set to `http://localhost:3000` in `server/.env` by default).

**CV pipeline**
- Triggered by the backend when you run an analysis from the UI (the server spawns `python server/python/main.py ...`).
- You can also run it manually (requires `court_points.csv` and `homography.npy` next to the video file):

```bash
python server/python/main.py --video_path <ABS_OR_REL_PATH_TO_VIDEO> --model yolov11n --imgsz 640
```
Expected: JSON log lines on stdout (e.g. stages `video_init`, `processing`, `video_complete`, `complete`).

## Running the Tests
Unit tests live in two places:

```bash
# Node (FR1 authentication, FR2 upload, FR10 dashboard)
cd server
npm test

# Python (FR5 player detection, FR7 court mapping)
cd server\python
python -m pip install -r tests\requirements-test.txt
pytest
```

Tests cover:
- FR1 (authentication), FR2 (video upload), FR5 (player detection), FR7 (court mapping), FR10 (dashboard)

## CV Pipeline
Flow used by the web application:
1. Video upload (frontend → backend): files stored under `UPLOAD_DIR` and metadata stored in PostgreSQL (`files` table).
2. Court point annotation: user annotates 10 reference points; points are stored in the `court_points` table.
3. Homography computation: backend generates `court_points.csv` next to the uploaded video folder, then runs `server/python/court/homography.py` to create `homography.npy`.
4. Detection + tracking: backend runs `server/python/main.py`, which uses Ultralytics YOLO detection and YOLO tracking with ByteTrack (`tracker="bytetrack.yaml"`).
5. 2D court mapping: tracked “foot anchor” points are projected to a 2D court image using the computed homography.
6. Results stored + displayed: output video + CSV(s) are written next to the input video; the backend stores an `output_video` record in `file_assets` and the frontend displays results via the media gallery/dashboard.

## Submission Structure
This submission includes:
- Source code (frontend `client/`, backend `server/`, CV pipeline under `server/python/`)
- This `README.md`
- Runnable version: run locally via the commands in **Installation & Setup** (production builds via `npm run build` / `npm start` in `client/` and `server/`)
