const pool = require('../controllers/dbController');

class FileModel {

    // ── Files ─────────────────────────────────────────────────────────────────

    // Get all files in the database
    static async getAllFiles() {
        const query = `
            SELECT f.*, fa.output_video 
            FROM files f
            LEFT JOIN file_assets fa ON f.id = fa.file_id
            ORDER BY f.uploaded_at DESC
        `;
        const result = await pool.query(query);
        return result.rows;
    }

    // Get all analysed files
    static async getAnalysedFiles() {
        const query = `
            SELECT f.*, fa.output_video
            FROM files f
            JOIN file_assets fa ON f.id = fa.file_id
            WHERE fa.output_video IS NOT NULL
            ORDER BY f.uploaded_at DESC
        `;
        const result = await pool.query(query);
        return result.rows;
    }

    // Get a file by its ID
    static async getFileById(id) {
        const query = 'SELECT * FROM files WHERE id = $1';
        const values = [id];
        const result = await pool.query(query, values);
        return result.rows[0]; // return a single file
    }

    // Get all uploaded files for a specific user
    static async getFilesByUserId(userId) {
        const query = 'SELECT * FROM files WHERE user_id = $1';
        const values = [userId];
        const result = await pool.query(query, values);
        return result.rows;
    }

    // Insert file
    static async insertFile({
        user_id = null,
        filename,
        original_name,
        file_path,
        mime_type,
        size,
        width = null,
        height = null,
        fps = null,
        duration = null,
        total_frames = null,
        title = null,
        footage_date = null
    }) {
        const query = `
            INSERT INTO files 
            (user_id, filename, original_name, path, mime_type, size, width, height, fps, duration, total_frames, title, footage_date)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
            RETURNING *;
        `;

        const values = [
            user_id,
            filename,
            original_name,
            file_path,
            mime_type,
            size,
            width,
            height,
            fps,
            duration,
            total_frames,
            title,
            footage_date
        ];

        const result = await pool.query(query, values);
        return result.rows[0];
    }

    // Delete file and its assets
    static async deleteFile(id) {
        const query = `DELETE FROM files WHERE id = $1 RETURNING *;`
        const result = await pool.query(query, [id]);
        return result.rows[0];
    }

    // ── Court Points ──────────────────────────────────────────────────────────

    // Get court points for a file
    static async getCourtPoints(fileId) {
        const query = 'SELECT * FROM court_points WHERE file_id = $1 ORDER BY point_index ASC';
        const result = await pool.query(query, [fileId]);
        return result.rows;
    }

    // Insert Court Points into Database
    static async insertCourtPoints(fileId, userId, pointNumber, x, y, description) {
        const query = `
            INSERT INTO court_points (file_id, user_id, point_index, x, y, description)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *;
        `;
        const values = [fileId, userId, pointNumber, x, y, description];
        const result = await pool.query(query, values);
        return result.rows[0];
    }

    // Insert annotated court points to database
    static async insertAnnotatedPoints(fileId, points) {
        const query = `
            INSERT INTO court_points (file_id, points)
            VALUES ($1, $2)
            RETURNING *;
        `;
        const values = [fileId, points];
        const result = await pool.query(query, values);
        return result.rows[0];
    }

    // Delete Court Points
    static async deleteCourtPoints(fileId) {
        const query = `DELETE FROM court_points WHERE file_id = $1 RETURNING *;`
        const result = await pool.query(query, [fileId]);
        return result.rows[0];
    }

    // ── File Assets ───────────────────────────────────────────────────────────

    // Get file asset
    // This is used to get the file asset - court points, homography matrix, output video
    static async getFileAsset(fileId) {
        const query = `SELECT * FROM file_assets WHERE file_id = $1`;
        const result = await pool.query(query, [fileId]);
        return result.rows[0]; // returns the asset object or undefined
    }

    // Upsert file assets
    // This is used to update the file assets - court points, homography matrix, output video
    static async upsertFileAsset(fileId, { courtPointsCsv = null, homographyMatrix = null, outputVideo = null }) {
        // Check if an asset already exists
        const existingQuery = 'SELECT * FROM file_assets WHERE file_id = $1';
        const existing = await pool.query(existingQuery, [fileId]);

        if (existing.rows.length) {
            // Update existing asset
            const updateQuery = `
                UPDATE file_assets
                SET court_points_csv = COALESCE($1, court_points_csv),
                    homography_matrix = COALESCE($2, homography_matrix),
                    output_video = COALESCE($3, output_video),
                    updated_at = CURRENT_TIMESTAMP
                WHERE file_id = $4
                RETURNING *;
            `;
            const values = [courtPointsCsv, homographyMatrix, outputVideo, fileId];
            const result = await pool.query(updateQuery, values);
            return result.rows[0];
        } else {
            // Insert new asset
            const query = `
                INSERT INTO file_assets (file_id, court_points_csv, homography_matrix, output_video)
                VALUES ($1, $2, $3, $4)
                RETURNING *;
            `;
            const values = [fileId, courtPointsCsv, homographyMatrix, outputVideo];
            const result = await pool.query(query, values);
            return result.rows[0];
        }
    }

    // Delete file asset
    // Delete existing points for this file first (re-annotating replaces it)
    static async deleteFileAsset(fileId) {
        const deleteQuery = `DELETE FROM court_points WHERE file_id = $1`;
        const result = await pool.query(deleteQuery, [fileId]);
        return result.rows[0];
    }

}

module.exports = FileModel;