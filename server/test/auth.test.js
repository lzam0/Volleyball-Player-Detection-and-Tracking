// FR1 — User Authentication: UT1–UT5

jest.mock('../models/userModel');
jest.mock('bcrypt');
jest.mock('jsonwebtoken');
jest.mock('../controllers/dbController', () => ({ query: jest.fn() }));

const AuthController = require('../controllers/authController');
const UserModel = require('../models/userModel');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.cookie = jest.fn().mockReturnValue(res);
  res.clearCookie = jest.fn().mockReturnValue(res);
  return res;
}

beforeEach(() => jest.clearAllMocks());

// UT1
test('UT1: Register valid user — account created successfully', async () => {
  UserModel.findByEmail.mockResolvedValue(null);
  UserModel.insertUser.mockResolvedValue({ user_id: 'u1', email: 'test@test.com' });
  UserModel.insertProfile.mockResolvedValue({});
  jwt.sign.mockReturnValue('mock-token');

  const req = { body: { email: 'test@test.com', password: 'Pass123!', firstName: 'Jane', lastName: 'Doe' } };
  const res = mockRes();

  await AuthController.signup(req, res);

  expect(res.status).toHaveBeenCalledWith(201);
  expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ message: 'Signup successful' }));
});

// UT2
test('UT2: Register duplicate email — handled error returned (not 500)', async () => {
  UserModel.findByEmail.mockResolvedValue({ user_id: 'u1', email: 'test@test.com' });

  const req = { body: { email: 'test@test.com', password: 'Pass123!', firstName: 'Jane', lastName: 'Doe' } };
  const res = mockRes();

  await AuthController.signup(req, res);

  expect(res.status).toHaveBeenCalledWith(400);
  expect(res.status).not.toHaveBeenCalledWith(500);
  expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ message: 'User already exists' }));
});

// UT3
test('UT3: Login with correct credentials — authenticated and token returned', async () => {
  UserModel.findByEmail.mockResolvedValue({
    user_id: 'u1', email: 'test@test.com',
    password_hash: 'hashed', first_name: 'Jane', last_name: 'Doe',
  });
  bcrypt.compare.mockResolvedValue(true);
  jwt.sign.mockReturnValue('mock-token');

  const req = { body: { email: 'test@test.com', password: 'Pass123!' } };
  const res = mockRes();

  await AuthController.login(req, res);

  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ token: 'mock-token' }));
  expect(res.cookie).toHaveBeenCalledWith('token', 'mock-token', expect.any(Object));
});

// UT4
test('UT4: Login with wrong password — error returned, not authenticated', async () => {
  UserModel.findByEmail.mockResolvedValue({
    user_id: 'u1', email: 'test@test.com', password_hash: 'hashed',
  });
  bcrypt.compare.mockResolvedValue(false);

  const req = { body: { email: 'test@test.com', password: 'WrongPass' } };
  const res = mockRes();

  await AuthController.login(req, res);

  expect(res.status).toHaveBeenCalledWith(401);
  expect(res.cookie).not.toHaveBeenCalled();
});

// UT5
test('UT5: Logout — token cookie cleared', () => {
  const req = {};
  const res = mockRes();

  AuthController.logout(req, res);

  expect(res.clearCookie).toHaveBeenCalledWith('token', expect.any(Object));
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ message: 'Logged out successfully' }));
});
