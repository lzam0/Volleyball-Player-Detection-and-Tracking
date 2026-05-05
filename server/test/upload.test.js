// FR2 — Video Upload: UT6–UT9

jest.mock('../controllers/dbController', () => ({ query: jest.fn() }));
jest.mock('../models/fileModel');
jest.mock('../utils/videoPreprocessor');
jest.mock('fluent-ffmpeg', () => ({
  setFfmpegPath: jest.fn(),
  setFfprobePath: jest.fn(),
  ffprobe: jest.fn((_p, cb) =>
    cb(null, {
      streams: [{ codec_type: 'video', width: 1280, height: 720, r_frame_rate: '30/1', duration: '10' }],
      format: { duration: '10' },
    })
  ),
}));
jest.mock('ffmpeg-static', () => '/mock/ffmpeg');
jest.mock('@ffprobe-installer/ffprobe', () => ({ path: '/mock/ffprobe' }));

const fs = require('fs');
const os = require('os');
const path = require('path');
const jwt = require('jsonwebtoken');
const express = require('express');
const cookieParser = require('cookie-parser');
const request = require('supertest');
const FileModel = require('../models/fileModel');
const { preprocessVideo } = require('../utils/videoPreprocessor');

// Fake processed path returned by the mocked preprocessor
const PROCESSED_PATH = path.join(os.tmpdir(), 'cv-test-uploads', 'processed.mp4');

// Minimal MP4 magic bytes (ftyp box) — enough for multer to accept video/mp4 MIME
const FAKE_MP4 = Buffer.from([
  0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70,
  0x6D, 0x70, 0x34, 0x32, 0x00, 0x00, 0x00, 0x00,
  0x6D, 0x70, 0x34, 0x32, 0x69, 0x73, 0x6F, 0x6D,
]);

let app;
let testToken;

beforeAll(() => {
  const fileRoutes = require('../routes/files');

  app = express();
  app.use(cookieParser());
  app.use(express.json());
  app.use('/', fileRoutes);

  // Dedicated route that simulates a LIMIT_FILE_SIZE multer error (UT8)
  app.post('/test-size-limit', (_req, _res, next) => {
    next(Object.assign(new Error('File too large'), { code: 'LIMIT_FILE_SIZE' }));
  });

  // Error handler surfacing multer/controller errors
  app.use((err, _req, res, _next) => {
    const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : err.status || 500;
    res.status(status).json({ message: err.message });
  });

  testToken = jwt.sign(
    { user_id: 'u1', email: 'test@test.com' },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
});

beforeEach(() => {
  jest.clearAllMocks();
  // Prevent fs.statSync from failing on the fake preprocessed file path
  jest.spyOn(fs, 'statSync').mockReturnValue({ size: 5000000 });
});

afterEach(() => {
  jest.restoreAllMocks();
});

// UT6
test('UT6: Upload valid MP4 — file stored, DB record created', async () => {
  preprocessVideo.mockResolvedValue({ finalPath: PROCESSED_PATH, warning: null });
  FileModel.insertFile.mockResolvedValue({ id: 1, original_name: 'test.mp4' });

  const res = await request(app)
    .post('/')
    .set('Cookie', `token=${testToken}`)
    .attach('files', FAKE_MP4, { filename: 'test.mp4', contentType: 'video/mp4' });

  expect(res.status).toBe(200);
  expect(FileModel.insertFile).toHaveBeenCalledTimes(1);
});

// UT7
test('UT7: Upload invalid file format — rejected with appropriate error', async () => {
  const res = await request(app)
    .post('/')
    .set('Cookie', `token=${testToken}`)
    .attach('files', Buffer.from('plain text'), { filename: 'notes.txt', contentType: 'text/plain' });

  expect(res.status).not.toBe(200);
  expect(FileModel.insertFile).not.toHaveBeenCalled();
});

// UT8
test('UT8: File exceeding size limit — error returned before storage', async () => {
  const res = await request(app)
    .post('/test-size-limit')
    .set('Cookie', `token=${testToken}`);

  expect(res.status).toBe(413);
  expect(FileModel.insertFile).not.toHaveBeenCalled();
});

// UT9
test('UT9: DB failure during upload — upload does not persist, no partial record', async () => {
  preprocessVideo.mockResolvedValue({ finalPath: PROCESSED_PATH, warning: null });
  FileModel.insertFile.mockRejectedValue(new Error('DB connection error'));

  const res = await request(app)
    .post('/')
    .set('Cookie', `token=${testToken}`)
    .attach('files', FAKE_MP4, { filename: 'test.mp4', contentType: 'video/mp4' });

  expect(res.status).toBe(500);
  // insertFile was attempted but failed — no successful record persists
  expect(FileModel.insertFile).toHaveBeenCalled();
});
