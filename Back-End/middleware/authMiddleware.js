// Back-End/middleware/authMiddleware.js
/**
 * Middleware de Autenticação Simulado (Mock)
 * Este middleware simula a verificação de um token JWT.
 * * Para fins de teste, ele verifica se o token começa com 'mock-jwt-token-user-'.
 * Em um cenário real, você faria a verificação real do JWT (ex: jwt.verify).
 */
const authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(401).json({ error: 'Token de autorização ausente.' });
    }

    // Espera-se o formato "Bearer [TOKEN]"
    const [scheme, token] = authHeader.split(' ');

    if (scheme !== 'Bearer' || !token) {
        return res.status(401).json({ error: 'Formato do token inválido.' });
    }

    // 💡 Lógica de Mock: Apenas verifica se o token é o nosso mock esperado
    if (token.startsWith('mock-jwt-token-user-')) {
        // Simula a extração do ID do usuário (em um ambiente real, viria do JWT)
        req.userId = 'TEST_USER_ID_FROM_TOKEN_123'; 
        return next(); // Autenticado com sucesso
    } else {
        return res.status(403).json({ error: 'Token inválido ou expirado.' });
    }
};

module.exports = authMiddleware;