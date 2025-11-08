const pool = require('../controllers/dbController');

class UserModel {

    // This content is not too important currently but will be useful later for user authentication login feature.
    static async findByUsername(username) {
        const result = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
        return result.rows[0];
    }

    // Get all uploaded files for a specific user
    static async getFilesByUserId(userId) {
        const query = 'SELECT * FROM files WHERE user_id = $1';
        const values = [userId];
        const result = await pool.query(query, values);
        return result.rows;
    }
}

module.exports = UserModel;