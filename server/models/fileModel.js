const pool = require('../controllers/dbController');

class FileModel {
    // Get all files in the database
    static async getAllFiles(){
        const query = 'SELECT * FROM files ORDER BY uploaded_at DESC'
        const result = await pool.query(query);
        return result.rows;
    }
    
    // Get a file by its ID
    static async getFileById(id) {
        const query = 'SELECT * FROM files WHERE id = $1';
        const values = [id];
        const result = await pool.query(query, values);
        return result.rows[0]; // return a single file
}


    // Get all uploaded files for a specific user
    static async getFilesByUserId(userId) {
        const query = 'SELECT * FROM files WHERE user_id = $1';
        const values = [userId];
        const result = await pool.query(query, values);
        return result.rows;
    }

}

module.exports = FileModel;