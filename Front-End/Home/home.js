// home.js (ou o arquivo de script da sua página inicial)

// URL base do seu backend e dados de autenticação
const API_BASE = "http://localhost:3001"; 
const userId = localStorage.getItem('userId');
const jwtToken = localStorage.getItem('jwt_token');

// Elementos da UI para manipulação
const displayUserId = document.getElementById('displayUserId');
const displayUserName = document.getElementById('displayUserName');
const logoutBtn = document.getElementById('logoutBtn');

// =========================================================
// LÓGICA DE LOGOUT
// =========================================================
if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
        // Remove os tokens de autenticação
        localStorage.removeItem('jwt_token');
        localStorage.removeItem('userId');
        // Redireciona para a página de login
        window.location.href = 'login.html'; 
    });
}

// =========================================================
// FUNÇÃO PARA BUSCAR O NOME DO USUÁRIO
// =========================================================
async function fetchUserName() {
    if (!jwtToken || !userId) {
        if (displayUserName) displayUserName.textContent = 'Erro de autenticação.';
        return;
    }

    // Configura o ID do usuário (mostrando um prefixo curto)
    if (displayUserId) {
        displayUserId.textContent = userId.substring(0, 8) + '...';
    }

    const endpoint = `/api/auth/me`; 
    
    try {
        const response = await fetch(`${API_BASE}${endpoint}`, {
            method: 'GET',
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${jwtToken}`, 
            }
        });

        if (response.status === 401) {
            if (displayUserName) displayUserName.textContent = 'Sessão expirada.';
            localStorage.removeItem('jwt_token');
            localStorage.removeItem('userId');
            setTimeout(() => window.location.href = 'login.html', 1500);
            return;
        }
        
        if (!response.ok) {
            throw new Error(`Erro ${response.status} ao buscar dados.`);
        }

        const user = await response.json();
        
        // Assume-se que o nome do usuário vem no campo 'nome'
        if (user && user.nome) {
            if (displayUserName) displayUserName.textContent = user.nome;
        } else {
            if (displayUserName) displayUserName.textContent = 'Nome não definido.';
        }

    } catch (error) {
        console.error("Erro ao buscar dados do usuário:", error);
        if (displayUserName) displayUserName.textContent = 'Falha na conexão com o servidor.';
    }
}


document.addEventListener('DOMContentLoaded', () => {
    // =========================================================
    // NOVO CÓDIGO: Inicia a busca pelo nome do usuário no backend
    // =========================================================
    fetchUserName();
    // =========================================================

    // CÓDIGO ORIGINAL DO CARROSSEL
    // 1. Seleciona todos os slides
    const slides = document.querySelectorAll('.hero-slide');
    let currentSlide = 0;
    const intervalTime = 5000; // Tempo em milissegundos (5 segundos)

    // Função para mostrar o slide atual
    function showSlide(index) {
        // Remove a classe 'active' de todos os slides
        slides.forEach(slide => {
            slide.classList.remove('active');
        });

        // Adiciona a classe 'active' ao slide desejado
        slides[index].classList.add('active');
    }

    // Função para avançar para o próximo slide
    function nextSlide() {
        // Incrementa o slide, e volta para 0 se for o último
        currentSlide = (currentSlide + 1) % slides.length; 
        showSlide(currentSlide);
    }

    // Inicia o carrossel: Mostra o primeiro slide e define o intervalo
    if (slides.length > 0) {
        // Inicializa o carrossel no primeiro slide
        showSlide(currentSlide); 
        
        // Define o intervalo de troca automática
        setInterval(nextSlide, intervalTime);
    }
    // FIM DO CÓDIGO ORIGINAL DO CARROSSEL
});