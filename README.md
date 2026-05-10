# Volleyball Player Detection and Tracking: A Computer Vision Web Application

A full stack web application for volleyball match analysis. Users upload footage, annotate court reference points, compute a homography for 2D court mapping, and run a computer vision pipeline that detects and tracks players across frames.

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js)
![Express](https://img.shields.io/badge/Express-5.1-000000?logo=express)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-13-336791?logo=postgresql)
![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python)
![YOLO](https://img.shields.io/badge/Ultralytics-YOLO-00FFFF)
![Docker](https://img.shields.io/badge/Docker-required-2496ED?logo=docker)

---

## Features

| # | Feature | Description |
|---|---------|-------------|
| FR1 | Authentication | JWT-based register/login with bcrypt password hashing |
| FR2 | Video Upload | Upload match footage; metadata stored in PostgreSQL |
| FR3 | Court Annotation | Manually mark 10 reference points on a video frame |
| FR4 | Homography | Compute perspective transform from court reference points |
| FR5 | Player Detection | Ultralytics YOLO detects players in every frame |
| FR6 | Multi-Object Tracking | ByteTrack maintains player IDs across frames |
| FR7 | 2D Court Mapping | Project tracked positions onto a top-down court view |
| FR8 | Output Video | Annotated output video written alongside the source file |
| FR9 | CSV Export | Per-frame tracking data exported as CSV |
| FR10 | Dashboard | Upload history and analysis metadata summary |

---

## Project Structure

```text
.
├─ client/                         Next.js (App Router) frontend
│  ├─ app/                          Pages/layouts — (auth), (root) route groups
│  ├─ components/                   UI + feature components (upload, annotate, analyse, gallery)
│  ├─ constants/                    Frontend constants (model list, step definitions)
│  ├─ context/                      React contexts (auth + analysis state)
│  ├─ lib/                          Frontend helpers
│  ├─ public/                       Static assets (icons/images)
│  ├─ .env                          Frontend env (NEXT_PUBLIC_API_URL)
│  └─ package.json                  Frontend scripts/deps
├─ server/                          Express API + PostgreSQL integration
│  ├─ controllers/                  Route handlers (auth, upload, analysis, homography, dashboard, …)
│  ├─ routes/                       Express routers mounted in server.js
│  ├─ middleware/                   Auth + error middleware
│  ├─ models/                       DB query helpers (users / files / dashboard)
│  ├─ service/                      Domain services (dashboard aggregation)
│  ├─ utils/                        Node utilities (video preprocessing)
│  ├─ test/                         Jest unit tests (FR1 / FR2 / FR10)
│  ├─ database/init.sql             PostgreSQL schema, seed users, and media view
│  ├─ python/                       CV pipeline invoked by Node
│  │  ├─ main.py                    Video analysis entrypoint (--video_path, --model, --imgsz, …)
│  │  ├─ annotate.py                Standalone court-point annotation helper
│  │  ├─ court/
│  │  │  ├─ homography.py           Reads court_points.csv → computes homography.npy
│  │  │  ├─ court_mapper.py         Homography wrapper (CourtMapper class)
│  │  │  └─ court_img.py            Court image rendering
│  │  ├─ trackers/
│  │  │  ├─ player.py               YOLO detection + ByteTrack tracking
│  │  │  └─ pose_estimator.py       Optional pose estimation overlay
│  │  ├─ utils/                     Video I/O, bounding boxes, drawing, diagnostics
│  │  ├─ weights/                   Cached YOLO model weights
│  │  ├─ tests/                     Pytest unit tests (FR5 / FR7)
│  │  └─ requirements.txt           Core Python dependencies
│  ├─ .env                          Backend env (DB, JWT, ports, storage path)
│  ├─ requirements.txt              Python runtime dependencies for the CV pipeline
│  ├─ package.json                  Backend scripts/deps (nodemon, jest, …)
│  └─ server.js                     Express app bootstrap
├─ CV-PIPELINE/                     Standalone CV prototype (not used by the web server)
├─ python/                          Additional prototypes/evaluation scripts
└─ docker-compose.yml               Local PostgreSQL 13 container
```

---

## Tech Stack

**Frontend (`client/`)**
- Next.js 16.1 (App Router), React 19, TypeScript
- Tailwind CSS 3.4, Radix UI primitives, `class-variance-authority`
- React Hook Form 7 + Zod 4 (form validation)
- Recharts 2 (analytics charts), Sonner (toast notifications), `next-themes` (dark mode)

**Backend (`server/`)**
- Node.js 18+ · Express 5.1
- PostgreSQL 13 (`pg`) — Docker-managed
- JWT authentication (`jsonwebtoken`) + password hashing (`bcrypt`)
- File uploads: Multer 2
- Video tooling: `fluent-ffmpeg` + `ffmpeg-static` + `@ffprobe-installer/ffprobe`
- Tests: Jest 29 + Supertest

**CV Pipeline (`server/python/`)**
- Ultralytics YOLO ≥ 8.0 (detection + ByteTrack tracking)
- OpenCV ≥ 4.7, NumPy ≥ 1.23
- Pandas (used in `court/homography.py` to read `court_points.csv` — install separately if not already present: `pip install pandas`)
- Tests: Pytest

---

## Prerequisites

| Requirement | Minimum | Notes |
|------------|---------|-------|
| Node.js | 18 LTS | 20 LTS recommended |
| Python | 3.10 | must be on PATH as `python` (spawned by the backend) |
| Docker + Docker Compose | any recent | required for the local PostgreSQL container |
| FFmpeg | any recent | bundled via `ffmpeg-static`; system FFmpeg not required |

---

## Installation & Setup

### 1. Clone the repository
```bash
git clone https://github.com/lzam0/Computer-Vision-Web-Application.git
cd Computer-Vision-Web-Application
```

### 2. Install dependencies

```bash
# Backend (Node)
cd server
npm install

# CV pipeline (Python)
pip install -r requirements.txt
pip install pandas          # required by server/python/court/homography.py

# Frontend (Next.js)
cd ../client
npm install
```

### 3. Start the database

```bash
cd server
npm run db
```

This script (1) resets `server/storage/`, (2) tears down any existing container, and (3) starts a fresh `cv-db` container initialised from `server/database/init.sql`.

### 4. Configure environment variables

**`server/.env`**

```env
# PostgreSQL
PGUSER=postgres
PGPASSWORD=password
PGDATABASE=cv-db
PGHOST=localhost
PGPORT=5432

# Server
UPLOAD_DIR=storage

JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=1d

FRONTEND_URL=http://localhost:3000
PORT=5000
```

| Variable | Description |
|----------|-------------|
| `PGUSER` | PostgreSQL username |
| `PGPASSWORD` | PostgreSQL password |
| `PGDATABASE` | PostgreSQL database name |
| `PGHOST` | PostgreSQL host |
| `PGPORT` | PostgreSQL port |
| `UPLOAD_DIR` | Storage directory for uploaded media (also served at `/storage`) |
| `JWT_SECRET` | Secret for signing/verifying JWTs |
| `JWT_EXPIRES_IN` | JWT expiry string |
| `FRONTEND_URL` | CORS allowlist origin |
| `PORT` | Express server port |
| `NODE_ENV` | `production` enables `secure: true` on cookies |

**`client/.env`**

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_API_URL` | Base URL for the backend API |

### 5. Run in development

Open two terminals:

```bash
# Terminal 1 — backend
cd server
npm run dev

# Terminal 2 — frontend
cd client
npm run dev
```

- Backend: `http://localhost:<PORT>` (default `5000`)
- Frontend: `http://localhost:3000`

---

## Running the Tests

```bash
# Node unit tests (FR1 authentication · FR2 upload · FR10 dashboard)
cd server
npm test

# Python unit tests (FR5 player detection · FR7 court mapping)
cd server/python
pip install -r tests/requirements-test.txt
pytest
```

---

## CV Pipeline

End-to-end flow triggered from the web UI:

1. **Upload** — frontend sends video to the backend; metadata written to the `files` table, file stored under `UPLOAD_DIR`.
2. **Annotation** — user clicks 10 court reference points on a video frame; coordinates written to the `court_points` table.
3. **Homography** — backend writes `court_points.csv` next to the video, then spawns `server/python/court/homography.py` which produces `homography.npy`.
4. **Detection + tracking** — backend spawns `server/python/main.py`; Ultralytics YOLO detects players and ByteTrack (`tracker="bytetrack.yaml"`) assigns persistent IDs across frames.
5. **2D court projection** — each tracked player's foot-anchor point is transformed to 2D court coordinates via the homography matrix.
6. **Results** — annotated output video and CSV(s) are written next to the source file; the backend records an `output_video` entry in `file_assets`; the frontend displays results in the gallery and dashboard.

You can also invoke the pipeline manually (requires `court_points.csv` and `homography.npy` alongside the video):

```bash
python server/python/main.py --video_path <PATH_TO_VIDEO> --model yolov11n --imgsz 640
```

Expected stdout: JSON progress lines (`video_init` → `processing` → `video_complete` → `complete`).

---

## Submission Structure

- **Source code** — frontend `client/`, backend `server/`, CV pipeline `server/python/`
- **Database schema** — `server/database/init.sql`
- **Tests** — Node (Jest) in `server/test/`, Python (Pytest) in `server/python/tests/`
- **Runnable locally** — follow **Installation & Setup** above
- **Production build** — `npm run build && npm start` in both `client/` and `server/`
