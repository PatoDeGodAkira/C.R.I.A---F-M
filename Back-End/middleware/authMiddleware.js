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

    const [scheme, token] = authHeader.split(' ');

    if (scheme !== 'Bearer' || !token) {
        return res.status(401).json({ error: 'Formato do token inválido.' });
    }

    // Aqui aceitamos QUALQUER token por enquanto (normal para dev)
    req.userId = "USER_FROM_TOKEN_MOCK";
    next();
};

module.exports = authMiddleware;