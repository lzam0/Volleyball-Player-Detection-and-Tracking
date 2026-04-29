-- Enable UUID support
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

---------------------------------------------------------
-- USERS TABLE
---------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    user_id UUID PRIMARY KEY DEFAULT uuid_generate_v4 (),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL
);

---------------------------------------------------------
-- PROFILE TABLE
---------------------------------------------------------
CREATE TABLE IF NOT EXISTS profile (
    profile_id SERIAL PRIMARY KEY,
    user_id UUID UNIQUE REFERENCES users (user_id) ON DELETE CASCADE,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

---------------------------------------------------------
-- FILES TABLE (uploaded videos or images)
---------------------------------------------------------
CREATE TABLE IF NOT EXISTS files (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users (user_id) ON DELETE CASCADE,
    filename VARCHAR(255) NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    path VARCHAR(500) NOT NULL,
    mime_type VARCHAR(100),
    size BIGINT,
    width INT,
    height INT,
    fps FLOAT,
    duration FLOAT,
    total_frames INT,
    title VARCHAR(255),
    footage_date DATE,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

---------------------------------------------------------
-- FILE ASSETS TABLE (generated files per video)
---------------------------------------------------------

CREATE TYPE asset_type AS ENUM ('court_points', 'homography_matrix', 'output_video');

CREATE TABLE IF NOT EXISTS file_assets (
    asset_id VARCHAR(50) PRIMARY KEY, -- custom asset id
    file_id INT REFERENCES files (id) ON DELETE CASCADE,
    asset_type asset_type NOT NULL,
    size BIGINT,
    path VARCHAR(500) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    model_used VARCHAR(100),          -- which YOLO model was used
    input_res INT,                    -- input resolution used during inference
    processing_time_s FLOAT,          -- total pipeline wall-clock time (seconds)
    frames_processed INT,             -- total frames written to output video
    avg_inference_ms FLOAT,           -- average YOLO inference time per inference call (ms)
    avg_confidence FLOAT,             -- mean YOLO detection confidence across all detections
    min_confidence FLOAT,             -- lowest single-detection confidence score
    max_confidence FLOAT,              -- highest single-detection confidence score
    pose_model_active BOOLEAN NOT NULL DEFAULT FALSE -- whether pose estimation model was active
);

---------------------------------------------------------
-- FRAMES TABLE (individual frames extracted from videos)
---------------------------------------------------------
CREATE TABLE IF NOT EXISTS frames (
    frame_id SERIAL PRIMARY KEY,
    file_id INT REFERENCES files (id) ON DELETE CASCADE,
    frame_number INT NOT NULL,
    image_path VARCHAR(500) NOT NULL,
    width INT,
    height INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

---------------------------------------------------------
-- COURT POINTS TABLE (key positions annotated on video)
---------------------------------------------------------
CREATE TABLE IF NOT EXISTS court_points (
    point_id SERIAL PRIMARY KEY,
    file_id INT REFERENCES files (id) ON DELETE CASCADE,
    user_id UUID REFERENCES users (user_id) ON DELETE CASCADE,
    point_index INT NOT NULL,
    x FLOAT NOT NULL,
    y FLOAT NOT NULL,
    description VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

---------------------------------------------------------
-- INSERT EXAMPLE USER
---------------------------------------------------------
INSERT INTO
    users (email, password_hash)
VALUES (
        'leihl@email.com',
        '$2b$10$rmHwvV23/JsZIaUaDKol6ecCCwwZuzNhNdneSpz/yqg8mXxRQz2Du'
    ) --- 123
ON CONFLICT DO NOTHING;

INSERT INTO
    profile (
        user_id,
        first_name,
        last_name,
        created_at,
        updated_at
    )
SELECT user_id, 'Leihl', 'Z', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM users
WHERE
    email = 'leihl@email.com'
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO
    users (email, password_hash)
VALUES (
        'admin@email.com',
        '$2b$10$rmHwvV23/JsZIaUaDKol6ecCCwwZuzNhNdneSpz/yqg8mXxRQz2Du'
    ) --- 123
ON CONFLICT DO NOTHING;

INSERT INTO
    profile (
        user_id,
        first_name,
        last_name,
        created_at,
        updated_at
    )
SELECT user_id, 'Admin', 'User', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM users
WHERE
    email = 'admin@email.com'
ON CONFLICT (user_id) DO NOTHING;

---

---------------------------------------------------------
-- MEDIA VIEW (Unified media gallery view)
---------------------------------------------------------

CREATE OR REPLACE VIEW media AS

-- Original uploaded files
SELECT
    f.id::text as media_id,
    f.id as file_id,
    f.user_id,
    f.title,
    f.original_name as display_name,
    f.filename,
    f.path,
    f.mime_type,
    f.size,
    f.width,
    f.height,
    f.fps,
    f.duration,
    f.total_frames,
    f.footage_date,
    f.uploaded_at as created_at,
    'uploaded' as media_type,
    'input' as media_role,
    NULL::varchar as model_used
FROM files f
UNION ALL

-- Generated output videos
SELECT
    fa.asset_id as media_id,
    fa.file_id,
    f.user_id,
    f.title,
    f.title || ' (Analysis)' as display_name,
    f.filename,
    fa.path,
    f.mime_type,
    f.size,
    f.width,
    f.height,
    f.fps,
    f.duration,
    f.total_frames,
    f.footage_date,
    fa.created_at,
    'result' as media_type,
    'output' as media_role,
    fa.model_used
FROM file_assets fa
    JOIN files f ON f.id = fa.file_id
WHERE
    fa.asset_type = 'output_video';