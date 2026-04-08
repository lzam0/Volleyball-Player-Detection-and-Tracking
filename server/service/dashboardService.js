const DashboardModel = require('../models/dashboardModel');

const STORAGE_QUOTA_BYTES = 10 * 1024 * 1024 * 1024; // 10 GB

const getDashboardStats = async (userId) => {
  const [
    storageRes,
    totalFilesRes,
    totalAnalysesRes,
    modelUsageRes,
    uploadsOverTimeRes,
    recentUploadsRes,
    fileTypeRes,
    profileRes,
    avgSizeRes,
    analysisMetaRes,
  ] = await Promise.all([
    DashboardModel.getStorageStats(userId),
    DashboardModel.getTotalFiles(userId),
    DashboardModel.getTotalAnalyses(userId),
    DashboardModel.getModelUsage(userId),
    DashboardModel.getUploadsOverTime(userId),
    DashboardModel.getRecentUploads(userId),
    DashboardModel.getFileTypeBreakdown(userId),
    DashboardModel.getUserProfile(userId),
    DashboardModel.getAvgFileSize(userId),
    DashboardModel.getAnalysisMetaStats(userId),
  ]);

  const storageUploads   = Number(storageRes.rows.find(r => r.type === 'uploads')?.total   || 0);
  const storageGenerated = Number(storageRes.rows.find(r => r.type === 'generated')?.total || 0);
  const ft      = fileTypeRes.rows[0];
  const profile = profileRes.rows[0] || {};
  const am      = analysisMetaRes.rows[0] || {};

  return {
    storageUploads,
    storageGenerated,
    totalStorage: storageUploads + storageGenerated,
    storageQuota: STORAGE_QUOTA_BYTES,
    totalFiles:    totalFilesRes.rows[0].count,
    totalAnalyses: totalAnalysesRes.rows[0].count,
    mostUsedModel: modelUsageRes.rows[0]?.model || null,
    modelUsage:       modelUsageRes.rows,
    uploadsOverTime:  uploadsOverTimeRes.rows,
    recentUploads:    recentUploadsRes.rows,
    fileTypeBreakdown: {
      images: { count: ft.image_count, storage: Number(ft.image_storage) },
      videos: { count: ft.video_count, storage: Number(ft.video_storage) },
    },
    userProfile: {
      firstName:   profile.first_name   || null,
      lastName:    profile.last_name    || null,
      memberSince: profile.member_since || null,
    },
    avgFileSize: Number(avgSizeRes.rows[0].avg_size),
    analysisStats: {
      avgProcessingTimeS: Number(am.avg_processing_time_s || 0),
      totalFramesProcessed: Number(am.total_frames_processed || 0),
      avgInferenceMs: Number(am.avg_inference_ms || 0),
    },
  };
};

module.exports = { getDashboardStats };
