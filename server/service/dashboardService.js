const pool = require('../controllers/dbController');

export const getDashboardStats = async (pool) => {

    // Total number of files uploaded
    const storageUsage = await pool.query(`
        SELECT 
    'uploads' as type,
    COALESCE(SUM(size),0) as total
FROM files
WHERE user_id = $1

UNION ALL

SELECT 
    'generated',
    COALESCE(SUM(fa.size),0)
FROM file_assets fa
JOIN files f ON f.id = fa.file_id
WHERE f.user_id = $1;`);

const filesUploaded = storageUsage.rows.find(row => row.type === 'uploads')?.total || 0;
const generatedStorage = storageUsage.rows.find(row => row.type === 'generated')?.total || 0;

const detectionsByModel = await pool.query(`
SELECT model_used, COUNT(*) as count
FROM file_assets fa
JOIN files f ON f.id = fa.file_id
WHERE f.user_id = $1 AND fa.asset_type = 'output_video'
GROUP BY model_used
ORDER BY count DESC
LIMIT 1;`);


  return {
    totalFiles: totalFiles.rows[0].count,
    totalDetections: totalDetections.rows[0].count,
    mostUsedModel: mostUsedModel.rows[0].model
  }
}