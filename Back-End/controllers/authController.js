// Back-End/controllers/authController.js
const db = require('../db'); // Pool de conexões MySQL
const jwt = require('jsonwebtoken'); // Para gerar tokens de sessão
const bcrypt = require('bcryptjs'); // Para criptografia de senhas

// Chave secreta deve ser carregada de variáveis de ambiente em produção!
const SECRET_KEY = process.env.JWT_SECRET || 'uma_chave_secreta_padrao_muito_segura'; 
const SALT_ROUNDS = 10; // Custo de processamento para bcrypt

/**
 * Registra um novo usuário no banco de dados.
 */
const register = async (req, res) => {
    // ... (restante da sua lógica de registro)
    const { nome, email, senha } = req.body;

    if (!nome || !email || !senha) {
        return res.status(400).json({ error: 'Todos os campos (nome, email, senha) são obrigatórios.' });
    }

    try {
        const [existingUser] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
        if (existingUser.length > 0) {
            return res.status(409).json({ error: 'Este email já está cadastrado.' });
        }

        const hashedPassword = await bcrypt.hash(senha, SALT_ROUNDS);

        const [result] = await db.query(
            'INSERT INTO users (nome, email, senha) VALUES (?, ?, ?)',
            [nome, email, hashedPassword]
        );

        const userId = result.insertId;
        const token = jwt.sign({ userId: userId, nome: nome }, SECRET_KEY, { expiresIn: '1d' });

        res.status(201).json({ 
            message: 'Usuário registrado com sucesso.', 
            token: token,
            userId: userId,
            nome: nome
        });

    } catch (error) {
        console.error('❌ ERRO NO REGISTRO DE USUÁRIO:', error.message);
        res.status(500).json({ 
            error: 'Erro interno no servidor ao tentar registrar o usuário.', 
            details: error.message 
        });
    }
};

/**
 * Loga um usuário, verificando as credenciais e retornando um token JWT.
 */
const login = async (req, res) => {
    // ... (restante da sua lógica de login)
    const { email, senha } = req.body;

    if (!email || !senha) {
        return res.status(400).json({ error: 'Email e senha são obrigatórios.' });
    }

    try {
        const [users] = await db.query('SELECT id, nome, senha FROM users WHERE email = ?', [email]);

        if (users.length === 0) {
            return res.status(401).json({ error: 'Credenciais inválidas (Email não encontrado).' });
        }

        const user = users[0];
        const isMatch = await bcrypt.compare(senha, user.senha);

        if (!isMatch) {
            return res.status(401).json({ error: 'Credenciais inválidas (Senha incorreta).' });
        }

        const token = jwt.sign({ userId: user.id, nome: user.nome }, SECRET_KEY, { expiresIn: '1d' });

        res.status(200).json({ 
            message: 'Login bem-sucedido.', 
            token: token,
            userId: user.id,
            nome: user.nome
        });

    } catch (error) {
        console.error('❌ ERRO NO LOGIN DE USUÁRIO:', error.message);
        res.status(500).json({ 
            error: 'Erro interno no servidor ao tentar logar.', 
            details: error.message 
        });
    }
};

/**
 * Middleware que verifica se um token válido foi fornecido no cabeçalho Authorization.
 * Injeta req.userId e req.userName na requisição.
 */
const authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        // Se o token estiver faltando, rejeita imediatamente (causa 'user_id cannot be null')
        return res.status(401).json({ error: 'Token de autorização ausente.' });
    }

    const [scheme, token] = authHeader.split(' ');

    if (scheme !== 'Bearer' || !token) {
        return res.status(401).json({ error: 'Formato do token inválido (Esperado: Bearer [TOKEN]).' });
    }

    try {
        const decoded = jwt.verify(token, SECRET_KEY);
        
        // 💡 INJETA O ID DO USUÁRIO NA REQUISIÇÃO
        req.userId = decoded.userId; 
        req.userName = decoded.nome; 
        
        next(); // Continua para o controller da ficha
    } catch (err) {
        return res.status(403).json({ error: 'Token inválido ou expirado.', details: err.message });
    }
};

// ⚠️ EXPORTAÇÃO CORRETA GARANTINDO QUE AS FUNÇÕES ESTÃO DISPONÍVEIS
module.exports = {
    register,
    login,
    authMiddleware, // O middleware de autenticação deve ser exportado corretamente
};