// /backend/routes/authRoutes.js

const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/authController');

router.post('/register', AuthController.register); // Rota para /api/auth/register (Cadastro)
router.post('/login', AuthController.login);     // Rota para /api/auth/login (Login)

module.exports = router;