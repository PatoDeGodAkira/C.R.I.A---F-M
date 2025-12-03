/**
 * Arquivo de configuração central do Back-End.
 * * Este arquivo lê variáveis de ambiente (process.env) para configurações de produção 
 * e fornece valores padrão para desenvolvimento local.
 * * Para Desenvolvimento Local:
 * - Crie um arquivo .env na raiz do Back-End e adicione as variáveis (ex: DB_HOST=localhost).
 */

const config = {
    // --- 1. CONFIGURAÇÃO DE AMBIENTE ---
    // Determina o ambiente atual, padrão para 'development'
    env: process.env.NODE_ENV || 'development',
    
    // Porta em que o servidor Express irá rodar
    port: process.env.PORT || 3001,

    // --- 2. CHAVES SECRETAS E AUTENTICAÇÃO ---
    
    // Chave secreta usada para assinar tokens JWT (JSON Web Tokens)
    // ESSENCIAL: Mude esta chave em um ambiente de produção!
    jwtSecret: process.env.JWT_SECRET || 'chave_secreta_muito_forte_e_aleatoria_para_fichas',

    // ID de Usuário fixo para o modo de desenvolvimento/bypass de autenticação.
    // O middleware de autenticação irá ler este token de bypass do header 
    // e setar o req.userId para este valor, simulando um usuário logado.
    debugAuthToken: "DEBUG_TOKEN_FIXO_PARA_DESENVOLVIMENTO_12345",
    debugUserId: 1, // ID do usuário que será fixado quando o token de debug for usado

    // --- 3. CONFIGURAÇÃO DO BANCO DE DADOS (MySQL) ---
    // Os parâmetros de conexão do MySQL devem ser lidos do ambiente ou usar fallbacks.
    // Estes valores são lidos pelo 'db.js' para configurar o 'mysql2/promise' Pool.
    database: {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root', 
        password: process.env.DB_PASSWORD || 'ifsp', 
        database: process.env.DB_NAME || 'rpg_database', 
        
        // Configurações do Pool de Conexões
        waitForConnections: true, 
        connectionLimit: 10,
        queueLimit: 0,
        
        // Não usamos Knex aqui, mas Knex usaria esta estrutura. 
        // Estamos apenas centralizando as credenciais.
    },

    // --- 4. CORS (Cross-Origin Resource Sharing) ---
    // Lista de domínios permitidos para fazer requisições ao Back-End.
    cors: {
        origin: process.env.CORS_ORIGIN || 'http://localhost:3001', // Ex: URL do seu Front-End
        methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
        preflightContinue: false,
        optionsSuccessStatus: 204
    }
};

module.exports = config;