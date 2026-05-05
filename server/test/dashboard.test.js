// FR10 — Dashboard: UT17–UT19

jest.mock('../models/dashboardModel');
jest.mock('../controllers/dbController', () => ({ query: jest.fn() }));

const DashboardModel = require('../models/dashboardModel');
const { getDashboardStats } = require('../service/dashboardService');

function rows(data) {
  return Promise.resolve({ rows: data });
}

function setupMocks(overrides = {}) {
  const defaults = {
    getStorageStats:      [{ type: 'uploads', total: 0 }, { type: 'generated', total: 0 }],
    getTotalFiles:        [{ count: 0 }],
    getTotalAnalyses:     [{ count: 0 }],
    getModelUsage:        [],
    getUploadsOverTime:   [],
    getRecentUploads:     [],
    getFileTypeBreakdown: [{ image_count: 0, video_count: 0, image_storage: 0, video_storage: 0 }],
    getUserProfile:       [],
    getAvgFileSize:       [{ avg_size: 0 }],
    getAnalysisMetaStats: [{}],
  };

  const merged = { ...defaults, ...overrides };
  Object.entries(merged).forEach(([method, data]) => {
    DashboardModel[method].mockImplementation(() => rows(data));
  });
}

beforeEach(() => jest.clearAllMocks());

// UT17
test('UT17: User with uploaded videos — list of videos returned', async () => {
  setupMocks({
    getRecentUploads: [
      { id: 1, original_name: 'match1.mp4', title: 'Match 1', size: 500000, mime_type: 'video/mp4', uploaded_at: new Date() },
      { id: 2, original_name: 'match2.mp4', title: 'Match 2', size: 600000, mime_type: 'video/mp4', uploaded_at: new Date() },
    ],
    getTotalFiles: [{ count: 2 }],
  });

  const stats = await getDashboardStats('user-1');

  expect(Array.isArray(stats.recentUploads)).toBe(true);
  expect(stats.recentUploads.length).toBeGreaterThanOrEqual(1);
  expect(stats.recentUploads[0]).toHaveProperty('original_name');
});

// UT18
test('UT18: User with processed videos — metrics object returned with expected fields', async () => {
  setupMocks({
    getTotalAnalyses: [{ count: 3 }],
    getAnalysisMetaStats: [{
      avg_processing_time_s: 45.5,
      total_frames_processed: 15000,
      avg_inference_ms: 120.3,
    }],
    getModelUsage: [{ model: 'yolo11n', count: 3 }],
  });

  const stats = await getDashboardStats('user-1');

  expect(stats).toHaveProperty('analysisStats');
  expect(stats.analysisStats).toHaveProperty('avgProcessingTimeS');
  expect(stats.analysisStats).toHaveProperty('totalFramesProcessed');
  expect(stats.analysisStats).toHaveProperty('avgInferenceMs');
  expect(typeof stats.analysisStats.avgProcessingTimeS).toBe('number');
});

// UT19
test('UT19: New user with no data — empty/zero state returned, no error', async () => {
  setupMocks(); // all defaults are zero/empty

  const stats = await getDashboardStats('brand-new-user');

  expect(stats.recentUploads).toEqual([]);
  expect(Number(stats.totalFiles)).toBe(0);
  expect(stats.totalAnalyses).toBe(0);
  expect(stats.storageUploads).toBe(0);
});
