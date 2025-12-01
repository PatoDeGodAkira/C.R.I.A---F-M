// Back-End/routes/fichaRoutes.js

const express = require('express');
const router = express.Router();

// 💡 CORREÇÃO: Certificando-se de que a importação do Controller e do Middleware está correta.
// O caminho '../controllers/fichaController' deve ser usado, conforme a estrutura de pastas.
const FichaController = require('../controllers/fichaController'); 
const { authMiddleware } = require('../controllers/authController');

// --- Rotas Protegidas (Requerem Token JWT) ---

// Rota GET para Listar todas as fichas (GET /api/fichas)
// O authMiddleware injeta o req.userId para filtrar apenas as fichas do usuário.
router.get('/', authMiddleware, FichaController.listAllFichas);

// Rota GET para Carregar uma ficha específica por ID (GET /api/fichas/:id)
router.get('/:id', authMiddleware, FichaController.loadFicha);

// Rota POST para Criar uma Nova Ficha (POST /api/fichas)
router.post('/', authMiddleware, FichaController.createFicha); 

// Rota PUT para Atualizar uma Ficha Existente por ID (PUT /api/fichas/:id)
router.put('/:id', authMiddleware, FichaController.updateFicha);

// Rota DELETE para Deletar uma ficha por ID (DELETE /api/fichas/:id)
router.delete('/:id', authMiddleware, FichaController.deleteFicha);

module.exports = router;