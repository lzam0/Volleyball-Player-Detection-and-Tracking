const pool = require('../controllers/dbController');

const getDashboardStats = async (userId) => {

  // Storage used by uploaded files vs generated files
  const storageResult = await pool.query(`
    SELECT 'uploads' as type, COALESCE(SUM(size), 0)::bigint as total
    FROM files
    WHERE user_id = $1
    UNION ALL
    SELECT 'generated', COALESCE(SUM(fa.size), 0)::bigint
    FROM file_assets fa
    JOIN files f ON f.id = fa.file_id
    WHERE f.user_id = $1
  `, [userId]);

  const storageUploads = Number(storageResult.rows.find(r => r.type === 'uploads')?.total || 0);
  const storageGenerated = Number(storageResult.rows.find(r => r.type === 'generated')?.total || 0);

  // Total uploaded files
  const totalFilesResult = await pool.query(
    'SELECT COUNT(*)::int as count FROM files WHERE user_id = $1',
    [userId]
  );
  const totalFiles = totalFilesResult.rows[0].count;

  // Total analyses run (output_video assets)
  const totalAnalysesResult = await pool.query(`
    SELECT COUNT(*)::int as count
    FROM file_assets fa
    JOIN files f ON f.id = fa.file_id
    WHERE f.user_id = $1 AND fa.asset_type = 'output_video'
  `, [userId]);
  const totalAnalyses = totalAnalysesResult.rows[0].count;

  // Model usage breakdown
  const modelUsageResult = await pool.query(`
    SELECT model_used as model, COUNT(*)::int as count
    FROM file_assets fa
    JOIN files f ON f.id = fa.file_id
    WHERE f.user_id = $1 AND fa.asset_type = 'output_video' AND model_used IS NOT NULL
    GROUP BY model_used
    ORDER BY count DESC
  `, [userId]);
  const modelUsage = modelUsageResult.rows;
  const mostUsedModel = modelUsage[0]?.model || null;

  // Uploads over time — last 8 weeks grouped by week
  const uploadsOverTimeResult = await pool.query(`
    SELECT
      TO_CHAR(DATE_TRUNC('week', uploaded_at), 'Mon DD') as week,
      COUNT(*)::int as count
    FROM files
    WHERE user_id = $1 AND uploaded_at >= NOW() - INTERVAL '8 weeks'
    GROUP BY DATE_TRUNC('week', uploaded_at)
    ORDER BY DATE_TRUNC('week', uploaded_at)
  `, [userId]);
  const uploadsOverTime = uploadsOverTimeResult.rows;

  // Recent uploads — last 5 files
  const recentUploadsResult = await pool.query(`
    SELECT id, original_name, title, size, mime_type, uploaded_at
    FROM files
    WHERE user_id = $1
    ORDER BY uploaded_at DESC
    LIMIT 5
  `, [userId]);
  const recentUploads = recentUploadsResult.rows;

  return {
    storageUploads,
    storageGenerated,
    totalStorage: storageUploads + storageGenerated,
    totalFiles,
    totalAnalyses,
    mostUsedModel,
    modelUsage,
    uploadsOverTime,
    recentUploads,
  };
};

module.exports = { getDashboardStats };
