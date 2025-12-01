// /backend/app.js

// Importa os módulos essenciais
const express = require('express');
const path = require('path');
const cors = require('cors');

// Importa a conexão do DB (para garantir que ela inicialize)
require('./db');

// Importa os módulos de rotas da API
const fichaRoutes = require('./routes/fichaRoutes');
const authRoutes = require('./routes/authRoutes');

const app = express();
const PORT = 3001;

app.use(cors()); // Middleware: Permite requisições de outras origens
app.use(express.json()); // Middleware: Transforma o corpo das req em JSON

// Serve arquivos estáticos da pasta Front-End
// Permite que arquivos como CSS, JS e imagens sejam acessados
app.use(express.static(path.join(__dirname, '..', 'Front-End'))); 

// --- Configuração das Rotas da API ---
// Todas as rotas definidas em fichaRoutes serão prefixadas com /api/fichas
app.use('/api/fichas', fichaRoutes); // Rota de Fichas
app.use('/api/auth', authRoutes);     // Rota de Autenticação

// --- Rotas de Páginas (Views) ---
// Mantenha as rotas de página organizadas no final

// A rota raiz (http://localhost:3000) vai pro login
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'Front-End', 'Login', 'index.html'));
});

// A rota /list vai pra página da lista de fichas
app.get('/list', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'Front-End', 'List', 'list.html'));
});

// A rota /ficha vai pra página de uma ficha específica (criação/edição)
app.get('/ficha', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'Front-End', 'Ficha', 'ficha.html'));
});

// A rota /inicio vai pra Home
app.get('/inicio', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'Front-End', 'Home', 'home.html'));
});


// Inicia o servidor e avisa qual porta tá rodando
app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
});