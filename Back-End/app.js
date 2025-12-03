// /backend/app.js (Modificado para remover a proteção da rota /api/fichas)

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
// ⚠️ ESSENCIAL: Adicionar middleware para lidar com formulários URL-encoded
app.use(express.urlencoded({ extended: true })); 

// Serve arquivos estáticos da pasta Front-End
// Permite que arquivos como CSS, JS e imagens sejam acessados
app.use(express.static(path.join(__dirname, '..', 'Front-End'))); 

// As rotas de fichas AGORA são públicas (sem middleware de autenticação):
// A rota base /api/fichas chama diretamente as rotas definidas em fichaRoutes.js
app.use('/api/fichas', fichaRoutes);

// 🔑 Rota de Autenticação (Aqui deve estar o POST de cadastro/login)
app.use('/api/auth', authRoutes);


// --- Rota de Cadastro/Login POST (Lida com o 'Cannot POST /') ---
// ⚠️ Esta rota é um paliativo se o seu formulário estiver POSTando para '/',
// mas a lógica real deve estar em authRoutes.js. 
// Se o seu formulário HTML de cadastro está postando para a raiz ('/'), 
// você precisa garantir que o authRoutes seja executado para a rota /auth/register.
// O ideal é configurar o formulário para POSTar diretamente para /api/auth/register.
app.post('/', (req, res) => {
    // Redireciona a requisição POST da raiz para a rota de autenticação
    // Isso é uma forma de garantir que o erro 'Cannot POST /' não ocorra
    // se o formulário do Front-End não tiver a action correta.
    // O authRoutes precisará processar o login ou cadastro.
    // ⚠️ ATENÇÃO: Verifique a rota correta de cadastro no seu authRoutes.js e ajuste a action do seu formulário HTML.
    res.redirect(307, '/api/auth/register'); 
});

// --- Rotas de Páginas (Views) ---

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