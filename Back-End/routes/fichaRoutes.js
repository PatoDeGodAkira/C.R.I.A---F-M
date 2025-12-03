// Back-End/routes/fichaRoutes.js

const express = require('express');
const router = express.Router();

const FichaController = require('../controllers/fichaController'); 
// 🔥 REMOVIDA a importação de { protect }

// --- Rotas Abertas (Sem Token JWT) ---

// Rota GET para Listar todas as fichas (GET /api/fichas)
// 🔥 REMOVIDO o 'protect'
router.get('/', FichaController.listAllFichas);

// Rota GET para Carregar uma ficha específica por ID (GET /api/fichas/:id)
// 🔥 REMOVIDO o 'protect'
router.get('/:id', FichaController.loadFicha);

// Rota POST para Criar uma Nova Ficha (POST /api/fichas)
// 🔥 REMOVIDO o 'protect'
router.post('/', FichaController.createFicha); 

// Rota PUT para Atualizar uma Ficha Existente por ID (PUT /api/fichas/:id)
// 🔥 REMOVIDO o 'protect'
router.put('/:id', FichaController.updateFicha);

// Rota DELETE para Deletar uma ficha por ID (DELETE /api/fichas/:id)
// 🔥 REMOVIDO o 'protect'
router.delete('/:id', FichaController.deleteFicha);

module.exports = router;