// --- CONFIGURAÇÃO E AUTENTICAÇÃO ---
// 🚨 IMPORTANTE: Ajustado para a porta 3001 conforme seu código.
const API_BASE_URL = 'http://localhost:3001/api'; 
const authToken = localStorage.getItem('authToken'); 

// Variáveis de estado
let allFichas = [];
let fichaIdToDelete = null;

// --- UTILS (Toast e API Fetch) ---

/**
 * Função utilitária para fazer requisições HTTP autenticadas (Substitui o fetch direto do seu código).
 */
async function apiFetch(endpoint, options = {}) {
    if (!authToken) {
        throw new Error("Token de autenticação não encontrado. Por favor, faça login.");
    }
    
    const defaultHeaders = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`, // Usa o token no cabeçalho
    };

    const finalOptions = {
        ...options,
        headers: {
            ...defaultHeaders,
            ...options.headers,
        },
    };

    const url = `${API_BASE_URL}${endpoint}`;
    
    try {
        const response = await fetch(url, finalOptions);
        
        if (!response.ok) {
            if (response.status === 401 || response.status === 403) {
                // Se não autorizado, forçamos o erro de login
                throw new Error("Sessão expirada ou não autorizada. Faça o login novamente.");
            }
            const errorBody = await response.json();
            throw new Error(errorBody.message || `Erro HTTP: ${response.status} - ${response.statusText}`);
        }

        const contentType = response.headers.get("content-type");
        if (contentType && contentType.indexOf("application/json") !== -1) {
            return response.json();
        }
        return {}; 

    } catch (error) {
        console.error("Erro na chamada API:", error);
        throw error;
    }
}

/**
 * Exibe uma mensagem de notificação (Toast, substitui o alert()).
 */
function toast(message, type = 'info') {
    const toastContainer = document.getElementById('toastContainer');
    if (!toastContainer) return; 

    const baseClasses = 'p-3 rounded-lg shadow-xl mb-2 flex items-center space-x-2';
    let typeClasses = '';

    switch(type) {
        case 'success':
            typeClasses = 'bg-green-600 text-white';
            break;
        case 'error':
            typeClasses = 'bg-red-600 text-white';
            break;
        case 'info':
        default:
            typeClasses = 'bg-gray-700 text-white';
            break;
    }

    const newToast = document.createElement('div');
    newToast.className = `${baseClasses} ${typeClasses}`;
    newToast.innerHTML = `
        <i class='bx ${type === 'success' ? 'bx-check-circle' : type === 'error' ? 'bx-error-circle' : 'bx-info-circle'} text-xl'></i>
        <span>${message}</span>
    `;

    toastContainer.appendChild(newToast);

    setTimeout(() => {
        newToast.remove();
    }, 5000);
}


// --- LÓGICA PRINCIPAL DA LISTAGEM E RENDERIZAÇÃO ---

const listContainer = document.getElementById('fichasListContainer');
const searchForm = document.getElementById('searchForm');
const searchInput = document.getElementById('searchInput');
const fichaCountDisplay = document.getElementById('fichaCountDisplay');

// Elementos do Modal de Deleção
const deleteModal = document.getElementById('deleteModal');
const deleteConfirmInput = document.getElementById('deleteConfirmInput');
const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');


/**
 * 1. Busca e renderiza as fichas.
 */
async function fetchAndRenderFichas(searchTerm = '') {
    
    listContainer.innerHTML = '<div id="loadingMessage" class="col-span-full text-center py-10 text-primary text-xl font-semibold"><i class="bx bx-loader-alt bx-spin mr-2"></i>Carregando fichas...</div>';
    fichaCountDisplay.textContent = '...';

    if (!authToken) {
        listContainer.innerHTML = `<div class="col-span-full text-center py-10 bg-red-900/30 border border-red-700 text-red-500 rounded-xl shadow-lg">
            <p class="text-xl font-bold mb-2">Acesso Negado. Faça Login.</p>
            <p>O token de autenticação não foi encontrado. Você precisa estar logado para ver suas fichas.</p>
        </div>`;
        toast('❌ Erro: Token de autenticação ausente.', 'error');
        return;
    }

    try {
        // Usa a rota /fichas/user (filtrada pelo BE) e envia o termo de busca como query param
        const url = `/fichas/user?search=${encodeURIComponent(searchTerm)}`;
        
        // Assumindo que a API retorna { total: N, fichas: [...] } ou diretamente a lista [...]
        const response = await apiFetch(url, { method: 'GET' });
        
        const fichas = response.fichas || response; // Adaptação para diferentes retornos
        const total = response.total || fichas.length;

        allFichas = fichas; 
        fichaCountDisplay.textContent = total; 
        
        renderFichas(fichas);
        toast(`Lista de ${fichas.length} fichas carregada.`, 'success');

    } catch (error) {
        listContainer.innerHTML = `<div class="col-span-full text-center py-10 bg-red-900/30 border border-red-700 text-red-500 rounded-xl shadow-lg">
            <p class="text-xl font-bold mb-2">Erro ao carregar fichas.</p>
            <p>${error.message}</p>
        </div>`;
        toast(`❌ Falha ao carregar fichas: ${error.message}`, 'error');
    }
}

/**
 * 2. Desenha os cards na tela.
 */
function renderFichas(fichas) {
    listContainer.innerHTML = ''; 

    if (fichas.length === 0) {
        listContainer.innerHTML = `
            <div class="col-span-full text-center py-10 bg-bg-light rounded-xl shadow-lg text-gray-400 border border-gray-700">
                <i class='bx bx-ghost text-5xl mb-3 text-primary'></i>
                <p class="text-2xl font-semibold mb-2 text-white">Nenhuma ficha encontrada.</p>
                <p>Ajuste o termo de busca ou crie um novo Feiticeiro.</p>
            </div>
        `;
        return;
    }

    fichas.forEach(ficha => {
        const card = createFichaCard(ficha);
        listContainer.appendChild(card);
    });
}

/**
 * Cria o elemento HTML de um Card de Ficha usando Tailwind.
 */
function createFichaCard(ficha) {
    const card = document.createElement('div');
    // Mapeando seus campos para a estrutura
    const imageUrl = ficha.link_foto || "https://placehold.co/80x80/0f172a/4f46e5?text=P";
    const date = new Date(ficha.data_criacao);
    const formattedDate = date.toLocaleDateString('pt-BR');

    card.className = 'card-ficha relative flex flex-col rounded-xl shadow-xl border border-gray-700 p-4';
    card.setAttribute('data-ficha-id', ficha.id);
    
    card.innerHTML = `
        <div class="flex items-start space-x-4 mb-4">
            <img src="${imageUrl}" alt="${ficha.nome_personagem}" 
                 class="w-16 h-16 rounded-full object-cover border-2 border-primary flex-shrink-0">
            <div class="flex-grow">
                <h2 class="text-xl font-extrabold text-white mb-0 leading-tight">${ficha.nome_personagem}</h2>
                <p class="text-xs text-gray-400">JOGADOR: ${ficha.nome_jogador || 'N/A'}</p>
            </div>
        </div>
        
        <div class="flex-grow space-y-1 text-sm text-gray-300">
            <p><span class="font-medium text-accent">Nível:</span> ${ficha.level || 1}</p>
            <p><span class="font-medium text-accent">Classe:</span> ${ficha.classe || 'N/A'}</p>
            <p><span class="font-medium text-accent">Origem:</span> ${ficha.origem || 'N/A'}</p>
        </div>

        <div class="mt-4 pt-3 border-t border-gray-700 flex justify-between items-center">
            <div class="text-xs text-gray-500">
                Criado em: ${formattedDate}
            </div>
            
            <div class="relative flex space-x-2">
                <!-- Botão de Ações (Cog) -->
                <button class="config-btn p-2 rounded-full text-gray-400 hover:text-white hover:bg-gray-700 transition" 
                        data-ficha-id="${ficha.id}" data-action="toggle-menu">
                    <i class='bx bx-cog text-xl'></i>
                </button>
                
                <!-- Menu de Ações (Escondido por padrão) -->
                <div class="action-menu absolute right-0 top-full mt-2 w-40 bg-bg-light border border-primary rounded-lg shadow-xl z-20 hidden" id="menu-${ficha.id}">
                    <a href="#" data-action="duplicate" class="block px-4 py-2 text-sm text-gray-300 hover:bg-primary/50 transition">Duplicar</a>
                    <a href="#" data-action="share" class="block px-4 py-2 text-sm text-gray-300 hover:bg-primary/50 transition">Compartilhar</a>
                    <a href="#" data-action="delete" data-id="${ficha.id}" class="block px-4 py-2 text-sm text-danger hover:bg-danger/50 rounded-b-lg transition">Deletar</a>
                </div>
                
                <!-- Botão de Acesso -->
                <a href="/ficha.html?id=${ficha.id}" 
                   class="btn access-btn bg-primary hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-lg transition text-sm">
                    Acessar
                </a>
            </div>
        </div>
    `;

    return card;
}

// --- LÓGICA DE AÇÕES E MODAL ---

/**
 * Função para mostrar/esconder o menu de ações (delegada)
 */
function toggleMenu(fichaId) {
    // 1. Fecha todos os menus, exceto o atual
    document.querySelectorAll('.action-menu').forEach(menu => {
        if (menu.id !== `menu-${fichaId}`) {
            menu.classList.add('hidden');
        }
    });

    // 2. Alterna o menu atual
    const menu = document.getElementById(`menu-${fichaId}`);
    if (menu) {
        menu.classList.toggle('hidden');
    }
}

/**
 * Abre o modal de deleção e configura o ID.
 */
function openDeleteModal(id) {
    fichaIdToDelete = id;
    deleteModal.style.display = 'flex'; // Usando flex para centralizar
    deleteConfirmInput.value = '';
    checkDeleteInput(); // Garante que o botão esteja desabilitado
    deleteConfirmInput.focus();
}

/**
 * Fecha o modal de deleção.
 */
function closeDeleteModal() {
    deleteModal.style.display = 'none';
    fichaIdToDelete = null;
    document.querySelectorAll('.action-menu').forEach(menu => menu.classList.add('hidden')); // Fecha menus
}

/**
 * Verifica o input do modal de exclusão para habilitar o botão.
 */
function checkDeleteInput() {
    const isMatch = deleteConfirmInput.value.toUpperCase() === 'DELETAR';
    confirmDeleteBtn.disabled = !isMatch;
    if (isMatch) {
        confirmDeleteBtn.classList.remove('opacity-50', 'cursor-not-allowed');
    } else {
        confirmDeleteBtn.classList.add('opacity-50', 'cursor-not-allowed');
    }
}

/**
 * Função que chama o DELETE no Backend
 */
async function deleteFicha() {
    if (!fichaIdToDelete) return;

    try {
        toast('Deletando ficha...', 'info');
        
        await apiFetch(`/fichas/${fichaIdToDelete}`, {
            method: 'DELETE'
        });

        toast('Ficha deletada com sucesso!', 'success');
        closeDeleteModal();
        fetchAndRenderFichas(); // Recarrega a lista

    } catch (error) {
        toast(`Falha ao deletar ficha: ${error.message}`, 'error');
        console.error('Erro de deleção:', error);
        closeDeleteModal();
    }
}


// --- INICIALIZAÇÃO E LISTENERS DE EVENTOS ---

document.addEventListener('DOMContentLoaded', () => {
    // Inicia o carregamento das fichas
    fetchAndRenderFichas();
    
    // --- Lógica de Busca ---
    searchForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const searchTerm = searchInput.value.trim();
        fetchAndRenderFichas(searchTerm);
    });

    // --- Delegação de Eventos para Cards ---
    listContainer.addEventListener('click', (event) => {
        const target = event.target.closest('button[data-action="toggle-menu"]');
        if (target) {
            event.stopPropagation(); // Impede o fechamento imediato
            const fichaId = target.dataset.fichaId;
            toggleMenu(fichaId);
        }

        const deleteAction = event.target.closest('a[data-action="delete"]');
        if (deleteAction) {
            event.preventDefault();
            const fichaId = deleteAction.dataset.id;
            openDeleteModal(fichaId);
        }
        
        // Clicks em Duplicar/Compartilhar (apenas feedback de toast)
        const otherAction = event.target.closest('a[data-action="duplicate"], a[data-action="share"]');
        if (otherAction) {
            event.preventDefault();
            const actionName = otherAction.dataset.action === 'duplicate' ? 'Duplicar' : 'Compartilhar';
            toast(`Funcionalidade de ${actionName} ainda não implementada.`, 'info');
            document.querySelectorAll('.action-menu').forEach(menu => menu.classList.add('hidden'));
        }
    });

    // Fecha o menu de ações ao clicar fora
    document.addEventListener('click', () => {
        document.querySelectorAll('.action-menu').forEach(menu => menu.classList.add('hidden'));
    });

    // --- Listeners do Modal ---
    cancelDeleteBtn.addEventListener('click', closeDeleteModal);
    confirmDeleteBtn.addEventListener('click', deleteFicha);
    deleteConfirmInput.addEventListener('input', checkDeleteInput);

    // Fechar modal clicando fora
    deleteModal.addEventListener('click', (event) => {
        if (event.target === deleteModal) {
            closeDeleteModal();
        }
    });
});