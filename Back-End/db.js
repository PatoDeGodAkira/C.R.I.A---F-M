// Back-End/db.js

// Usamos 'mysql2/promise' para trabalhar com async/await e Pools de Conexão
const mysql = require('mysql2/promise');
const config = require('./config');

// --- Configuração do Pool de Conexões ---
// O Pool é a melhor prática para gerenciar múltiplas conexões no servidor web
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root', 
    password: 'ifsp', 
    database: 'rpg_database', // O nome do seu banco de dados
    waitForConnections: true, // Espera se todas as conexões estiverem em uso
    connectionLimit: 10,       // Limita o número máximo de conexões simultâneas
    queueLimit: 0              // Sem limite de fila
});

// Teste de Conexão (opcional, mas bom para logar no startup)
pool.getConnection()
    .then(connection => {
        console.log('✅ Conectado ao Pool de Conexões MySQL com sucesso.');
        connection.release(); // Libera a conexão de volta para o pool imediatamente
    })
    .catch(err => {
        // Se houver um erro aqui, verifique se o MySQL está rodando e se user/password estão corretos.
        console.error('❌ ERRO CRÍTICO ao conectar ao banco de dados:', err.message);
    });

// ⚠️ EXPORTAÇÃO CORRIGIDA: Exporta o pool, que tem os métodos .query() e .getConnection()
module.exports = pool;