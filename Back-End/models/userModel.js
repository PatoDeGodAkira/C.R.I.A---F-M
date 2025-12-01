const db = require('../db'); // Importa a conexão do DB (mysql2/promise)

const UserModel = {
    /**
     * Cria um novo usuário. Usa Promises/async.
     * @param {string} nome
     * @param {string} email
     * @param {string} senhaHash - Senha já hasheada com bcrypt.
     * @returns {Promise<object>} Objeto de resultado do MySQL (com insertId).
     */
    async create(nome, email, senhaHash) {
        // Colunas: nome, email, senha (Conforme seu schema SQL)
        const sql = 'INSERT INTO users (nome, email, senha) VALUES (?, ?, ?)';
        
        // db.query retorna [results, fields] em mysql2/promise
        const [result] = await db.query(sql, [nome, email, senhaHash]);
        return result;
    },

    /**
     * Busca um usuário pelo email. Usa Promises/async.
     * @param {string} email
     * @returns {Promise<object | null>} Objeto do usuário ou null se não encontrado.
     */
    async findByEmail(email) {
        const sql = 'SELECT * FROM users WHERE email = ?';
        
        // result[0] contém as linhas (rows)
        const [rows] = await db.query(sql, [email]);
        
        // Retorna o primeiro usuário encontrado ou null
        return rows.length > 0 ? rows[0] : null;
    }
};

module.exports = UserModel;