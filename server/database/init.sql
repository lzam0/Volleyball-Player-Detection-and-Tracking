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
-- LABEL CLASSES TABLE (YOLO classes)
---------------------------------------------------------
CREATE TABLE IF NOT EXISTS label_classes (
    class_id SERIAL PRIMARY KEY,
    class_name VARCHAR(100) UNIQUE NOT NULL
);

---------------------------------------------------------
-- ANNOTATIONS TABLE (bounding boxes)
---------------------------------------------------------
CREATE TABLE IF NOT EXISTS annotations (
    annotation_id SERIAL PRIMARY KEY,
    frame_id INT REFERENCES frames(frame_id) ON DELETE CASCADE,
    class_id INT REFERENCES label_classes(class_id) ON DELETE SET NULL,

-- YOLO-normalized bbox values
x_center FLOAT NOT NULL,
y_center FLOAT NOT NULL,
width FLOAT NOT NULL,
height FLOAT NOT NULL,

-- pixel bounding box (optional)
x_min INT,
    y_min INT,
    x_max INT,
    y_max INT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

---------------------------------------------------------
-- INSERT DEFAULT LABEL CLASSES
---------------------------------------------------------
INSERT INTO
    label_classes (class_name)
VALUES ('ball'),
    ('close_player'),
    ('far_player'),
    ('left_player'),
    ('right_player')
ON CONFLICT (class_name) DO NOTHING;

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