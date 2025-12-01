const pool = require('../controllers/dbController');

class UserModel {
    // Find user by email
    static async findByEmail(email) {
    const query = `
        SELECT u.user_id, u.email, u.password_hash, p.first_name, p.last_name
        FROM users u
        LEFT JOIN profile p ON u.user_id = p.user_id
        WHERE u.email = $1
    `;
    const { rows } = await pool.query(query, [email]);
    return rows[0]; // returns user object with first_name & last_name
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