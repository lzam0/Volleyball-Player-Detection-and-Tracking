const pool = require('../controllers/dbController');

class FileModel {

    // ── Media ─────────────────────────────────────────────────────────────────
    // Get all media
    static async getMedia() {
        const query = `
        SELECT * FROM media
        ORDER BY created_at DESC
        `;
        const result = await pool.query(query);
        return result.rows;
    }

    // Get media by type
    static async getMediaByType(type) {
        if (type === "all") {
            return this.getMedia();
        }
        const query = `
        SELECT *
        FROM media
        WHERE media_type = $1
        ORDER BY created_at DESC
    `;
        const result = await pool.query(query, [type]);
        return result.rows;
    }

    // ── Files ─────────────────────────────────────────────────────────────────
    // Get all files in the database - more for admin usage
    static async getAllFiles() {
        const query = `SELECT * FROM files ORDER BY uploaded_at DESC`;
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

    // Insert file into files table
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

    // Delete Court Points
    static async deleteCourtPoints(fileId) {
        const query = `DELETE FROM court_points WHERE file_id = $1 RETURNING *;`
        const result = await pool.query(query, [fileId]);
        return result.rows[0];
    }

    // ── File Assets ───────────────────────────────────────────────────────────
    // Get a single asset by its primary key (asset_id)
    static async getFileAssetById(assetId) {
        const query = `SELECT * FROM file_assets WHERE asset_id = $1`;
        const result = await pool.query(query, [assetId]);
        return result.rows[0];
    }

    // Add this for fetching a specific asset type
    static async getFileAssetByType(fileId, assetType) {
        const query = `SELECT * FROM file_assets WHERE file_id = $1 AND asset_type = $2`;
        const result = await pool.query(query, [fileId, assetType]);
        return result.rows; // array since output_video can have multiple
    }

    // Insert file asset
    static async insertFileAsset(fileId, assetType, path, {
        model = null,
        inputRes = null,
        poseModel = null,
        size = null,
        processingTimeS = null,
        framesProcessed = null,
        avgInferenceMs = null,
        avgConfidence = null,
        minConfidence = null,
        maxConfidence = null,
    } = {}) {
        const assetId = `asset_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const query = `
            INSERT INTO file_assets
                (asset_id, file_id, asset_type, path, model_used, input_res, size,
                 processing_time_s, frames_processed, avg_inference_ms,
                 avg_confidence, min_confidence, max_confidence, pose_model_active)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
            RETURNING *;
        `;
        const result = await pool.query(query, [
            assetId, fileId, assetType, path,
            model, inputRes, size, processingTimeS, framesProcessed, avgInferenceMs,
            avgConfidence, minConfidence, maxConfidence, poseModel !== null,
        ]);
        return result.rows[0];
    }

    // Delete file asset
    // Delete a specific asset by type (e.g. when re-generating a court_points csv)
    static async deleteFileAssetByType(fileId, assetType) {
        const query = `DELETE FROM file_assets WHERE file_id = $1 AND asset_type = $2 RETURNING *`;
        const result = await pool.query(query, [fileId, assetType]);
        return result.rows;
    }

    // Delete all assets for a file
    static async deleteFileAssets(fileId) {
        const query = `DELETE FROM file_assets WHERE file_id = $1 RETURNING *`;
        const result = await pool.query(query, [fileId]);
        return result.rows;
    }

    // Delete a single asset by its primary key
    static async deleteFileAssetById(assetId) {
        const query = `DELETE FROM file_assets WHERE asset_id = $1 RETURNING *`;
        const result = await pool.query(query, [assetId]);
        return result.rows[0];
    }

}

module.exports = FileModel;