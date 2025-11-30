const pool = require('../controllers/dbController');

class UserModel {
    // Find user by email
    static async findByEmail(email) {
    const result = await pool.query(`SELECT * FROM users WHERE email = $1`, [email]);

    return result.rows[0];
    }

    // Create new user
    static async insertUser(email, passwordHash) {
    const result = await pool.query(`
        INSERT INTO users (email, password_hash)
        VALUES ($1, $2)
        RETURNING user_id, email, created_at
    `, [email, passwordHash]);
    return result.rows[0];
    }
}

module.exports = UserModel;