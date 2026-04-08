const pool = require('../controllers/dbController');

const getStorageStats = (userId) => pool.query(`
  SELECT 'uploads' as type, COALESCE(SUM(size), 0)::bigint as total
  FROM files WHERE user_id = $1
  UNION ALL
  SELECT 'generated', COALESCE(SUM(fa.size), 0)::bigint
  FROM file_assets fa JOIN files f ON f.id = fa.file_id WHERE f.user_id = $1
`, [userId]);

const getTotalFiles = (userId) => pool.query(
  'SELECT COUNT(*)::int as count FROM files WHERE user_id = $1',
  [userId]
);

const getTotalAnalyses = (userId) => pool.query(`
  SELECT COUNT(*)::int as count
  FROM file_assets fa JOIN files f ON f.id = fa.file_id
  WHERE f.user_id = $1 AND fa.asset_type = 'output_video'
`, [userId]);

const getModelUsage = (userId) => pool.query(`
  SELECT model_used as model, COUNT(*)::int as count
  FROM file_assets fa JOIN files f ON f.id = fa.file_id
  WHERE f.user_id = $1 AND fa.asset_type = 'output_video' AND model_used IS NOT NULL
  GROUP BY model_used ORDER BY count DESC
`, [userId]);

const getUploadsOverTime = (userId) => pool.query(`
  SELECT TO_CHAR(DATE_TRUNC('week', uploaded_at), 'Mon DD') as week, COUNT(*)::int as count
  FROM files WHERE user_id = $1 AND uploaded_at >= NOW() - INTERVAL '8 weeks'
  GROUP BY DATE_TRUNC('week', uploaded_at) ORDER BY DATE_TRUNC('week', uploaded_at)
`, [userId]);

const getRecentUploads = (userId) => pool.query(`
  SELECT id, original_name, title, size, mime_type, uploaded_at
  FROM files WHERE user_id = $1 ORDER BY uploaded_at DESC LIMIT 5
`, [userId]);

const getFileTypeBreakdown = (userId) => pool.query(`
  SELECT
    COUNT(*) FILTER (WHERE mime_type LIKE 'image/%')::int  AS image_count,
    COUNT(*) FILTER (WHERE mime_type LIKE 'video/%')::int  AS video_count,
    COALESCE(SUM(size) FILTER (WHERE mime_type LIKE 'image/%'), 0)::bigint AS image_storage,
    COALESCE(SUM(size) FILTER (WHERE mime_type LIKE 'video/%'), 0)::bigint AS video_storage
  FROM files WHERE user_id = $1
`, [userId]);

const getUserProfile = (userId) => pool.query(`
  SELECT first_name, last_name, created_at AS member_since
  FROM profile WHERE user_id = $1
`, [userId]);

const getAvgFileSize = (userId) => pool.query(
  'SELECT COALESCE(AVG(size), 0)::bigint AS avg_size FROM files WHERE user_id = $1',
  [userId]
);

// Aggregate processing stats across all analyses for a user
const getAnalysisMetaStats = (userId) => pool.query(`
  SELECT
    COALESCE(AVG(fa.processing_time_s), 0)::float   AS avg_processing_time_s,
    COALESCE(SUM(fa.frames_processed), 0)::bigint   AS total_frames_processed,
    COALESCE(AVG(fa.avg_inference_ms), 0)::float    AS avg_inference_ms
  FROM file_assets fa
  JOIN files f ON f.id = fa.file_id
  WHERE f.user_id = $1
    AND fa.asset_type = 'output_video'
    AND fa.processing_time_s IS NOT NULL
`, [userId]);

module.exports = {
  getStorageStats,
  getTotalFiles,
  getTotalAnalyses,
  getModelUsage,
  getUploadsOverTime,
  getRecentUploads,
  getFileTypeBreakdown,
  getUserProfile,
  getAvgFileSize,
  getAnalysisMetaStats,
};
