// =========================================================
// fichas-list.js (Versão Pública)
// Este código agora acessa a rota /api/fichas para listar TODAS as fichas.
// =========================================================

const API_BASE = "http://localhost:3001"; 

// ===========================
// FUNÇÕES AUXILIARES
// ===========================

// Função para exibir mensagens de notificação (Toast)
function showToast(message, type = 'success') {
    const toastContainer = document.getElementById('toastContainer');
    if (!toastContainer) return; 
    
    const toast = document.createElement('div');
    
    let bgColor = 'bg-green-600';
    let icon = '<i class="bx bx-check-circle mr-2"></i>';
    if (type === 'error') {
        bgColor = 'bg-danger';
        icon = '<i class="bx bx-error-circle mr-2"></i>';
    } else if (type === 'info') {
        bgColor = 'bg-primary';
        icon = '<i class="bx bx-info-circle mr-2"></i>';
    }

    toast.className = `flex items-center p-4 rounded-xl shadow-lg text-white ${bgColor} transition-opacity duration-300`;
    toast.innerHTML = `${icon}<span>${message}</span>`;
    
    toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 5000);
}


// wrapper central de chamadas da API (SIMPLIFICADO)
async function apiFetch(endpoint, options = {}) {
    const config = {
        headers: {
            "Content-Type": "application/json",
        },
        ...options
    };

    try {
        // 🔥 MODIFICAÇÃO CHAVE: Usamos o endpoint diretamente, sem adicionar userId
        const url = `${API_BASE}${endpoint}`;
        
        const response = await fetch(url, config);

        if (!response.ok) {
            const text = await response.text();
            let parsedError = `Erro na API (${response.status}): ${text}`;
            
            try {
                const errorJson = JSON.parse(text);
                if (errorJson && errorJson.error) {
                    parsedError = `Erro na API (${response.status}): ${errorJson.error}`;
                } else if (errorJson && errorJson.message) {
                    parsedError = `Erro na API (${response.status}): ${errorJson.message}`;
                }
            } catch (e) { /* Não é JSON */ }
            
            throw new Error(parsedError);
        }
        
        return response.status === 204 ? null : response.json();

    } catch (error) {
        console.error("Erro no apiFetch:", error.message);
        showToast(error.message, 'error');
        throw error;
    }
}


// ===========================
// ELEMENTOS DO DOM & MODAL
// ===========================
const listContainer = document.getElementById("fichas-container");
const fichaCountDisplay = document.getElementById("fichaCountDisplay");
const searchInput = document.getElementById("searchInput");
const logoutBtn = document.getElementById("logout-btn");
const toastContainer = document.getElementById('toastContainer'); 

// Elementos do Modal de Exclusão (Mantidos)
const deleteModal = document.getElementById("deleteModal");
const deleteConfirmInput = document.getElementById("deleteConfirmInput");
const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
const cancelDeleteBtn = document.getElementById("cancelDeleteBtn");
const fichaNomeExclusao = document.getElementById("fichaNomeExclusao"); // <--- O elemento que pode ser 'null'

let fichaParaExcluir = null;

// ===========================
// LÓGICA DO MODAL DE EXCLUSÃO (Corrigida)
// ===========================
function openDeleteModal(fichaId, nomePersonagem) {
    fichaParaExcluir = fichaId;
    
    // 🚨 LINHA 105 ORIGINAL CORRIGIDA: Verifica se o elemento existe
    if (fichaNomeExclusao) { 
        fichaNomeExclusao.textContent = nomePersonagem;
    } else {
        console.error("ERRO DE DOM: Elemento com ID 'fichaNomeExclusao' não encontrado.");
        // O código continua para que o modal possa ser aberto, mas o nome do personagem não será exibido.
    }
    
    deleteConfirmInput.value = '';
    toggleDeleteButton(false);
    
    if (deleteModal) {
        deleteModal.style.display = 'block';
    }
    
    deleteConfirmInput.focus();
}

function closeDeleteModal() {
    if (deleteModal) {
        deleteModal.style.display = 'none';
    }
    fichaParaExcluir = null;
    if (confirmDeleteBtn) {
        confirmDeleteBtn.removeAttribute('data-ficha-id');
    }
}

function toggleDeleteButton(enabled) {
    if (!confirmDeleteBtn) return; // Segurança
    if (enabled) {
        confirmDeleteBtn.classList.remove("opacity-50", "cursor-not-allowed");
        confirmDeleteBtn.disabled = false;
    } else {
        confirmDeleteBtn.classList.add("opacity-50", "cursor-not-allowed");
        confirmDeleteBtn.disabled = true;
    }
}

deleteConfirmInput?.addEventListener("input", (e) => {
    const isMatch = e.target.value.trim().toUpperCase() === "DELETAR";
    toggleDeleteButton(isMatch);
});

cancelDeleteBtn?.addEventListener("click", closeDeleteModal);

confirmDeleteBtn?.addEventListener("click", async () => {
    if (fichaParaExcluir && deleteConfirmInput.value.trim().toUpperCase() === "DELETAR") {
        try {
            await apiFetch(`/api/fichas/${fichaParaExcluir}`, { method: "DELETE" });

            closeDeleteModal();
            showToast(`Ficha #${fichaParaExcluir} excluída com sucesso.`, 'success');
            await carregarFichas();
        } catch (err) {
            console.error("Erro ao excluir ficha:", err);
            showToast("Falha ao excluir a ficha. Tente novamente.", 'error');
        }
    }
});

window.addEventListener('click', (event) => {
    if (event.target === deleteModal) {
        closeDeleteModal();
    }
});


// ===========================
// LOGOUT (Simplificado, apenas redireciona)
// ===================================
logoutBtn?.addEventListener("click", () => {
    console.log("Logout acionado. Limpando localStorage.");
    localStorage.removeItem("userId");
    localStorage.removeItem("token");
    localStorage.removeItem("jwt_token");
    window.location.replace("/login.html");
});


// ===========================
// BUSCAR FICHAS DO USUÁRIO
// ===========================
async function fetchFichas(search = "") {
    const safeSearch = String(search || "").trim();
    
    // 🔥 MODIFICAÇÃO CHAVE: A rota é apenas /api/fichas.
    // Adicionamos a busca como parâmetro, se houver.
    let endpoint = `/api/fichas`;
    if (safeSearch) {
        endpoint += `?search=${encodeURIComponent(safeSearch)}`;
    }
    
    return apiFetch(endpoint); 
}


// ===========================
// RENDERIZAÇÃO DAS FICHAS (LAYOUT COMPACTO APLICADO)
// ===========================
function renderFichas(lista) {
    if (!listContainer) return; 
    
    if(fichaCountDisplay) fichaCountDisplay.textContent = lista ? lista.length : 0;
    
    const loadingMessage = document.getElementById("loadingMessage");
    if (loadingMessage) loadingMessage.remove();

    listContainer.innerHTML = "";

    if (!lista || lista.length === 0) {
        listContainer.innerHTML = `
            <div class="col-span-full text-center py-10 bg-bg-light rounded-xl border border-gray-700">
                <i class="bx bx-box text-5xl text-gray-400"></i>
                <p class="text-xl text-gray-300 mt-2">Nenhuma ficha encontrada.</p>
                <p class="text-sm text-gray-500">Clique em "Nova Ficha" para criar seu primeiro personagem.</p>
            </div>
        `;
        return;
    }

    lista.forEach(ficha => {
        const card = document.createElement("div");
        
        const classePrincipal = ficha.classe || 'A definir';
        const nivel = ficha.nivel || 1;
        
        // 🚨 CORREÇÃO: Usar o campo 'link_foto' (retornado pelo Back-End)
        const fotoUrl = ficha.link_foto || ''; 
        
        const fichaId = ficha.id || ficha.ficha_id; 

        // 🖼️ LAYOUT DO CARD: Ajustado para ser mais compacto
        card.className = "p-3 bg-bg-light rounded-xl shadow-lg border border-gray-700 flex flex-col md:flex-row justify-between items-start md:items-center space-y-3 md:space-y-0 transition hover:bg-gray-800/50"; 
        card.setAttribute('data-id', fichaId);

        card.innerHTML = `
            <div class="flex items-start space-x-3 w-full md:w-auto">
                
                <div class="flex-shrink-0 w-14 h-14 bg-gray-700 border-2 border-red-500 rounded-lg overflow-hidden flex items-center justify-center">
                    ${fotoUrl 
                        ? `<img src="${fotoUrl}" alt="Foto de ${ficha.nome_personagem}" class="w-full h-full object-cover">`
                        : `<i class='bx bx-camera text-3xl text-gray-500'></i>` // Ícone placeholder
                    }
                </div>
                
                <div class="flex flex-col justify-center h-14">
                    <span class="text-lg font-extrabold text-white leading-tight">${ficha.nome_personagem}</span>
                    
                    <p class="text-xs text-gray-400 mt-1">
                        <span class="font-semibold text-accent">NÍVEL ${nivel}</span> 
                        | CLASSE: ${classePrincipal}
                        
                        ${ficha.multiclase && ficha.multiclase.trim() !== '' ? ` (+${ficha.multiclase})` : ''} 
                    </p>
                </div>
            </div>

            <div class="flex space-x-2 flex-shrink-0 mt-3 md:mt-0">
                <a href="/Ficha/ficha.html?id=${fichaId}" class="px-3 py-1.5 text-xs rounded-lg bg-primary hover:bg-indigo-700 text-white transition flex items-center font-semibold">
                    <i class="fas fa-edit mr-1"></i> Gerenciar
                </a>
                <button class="btn-excluir px-3 py-1.5 text-xs rounded-lg bg-danger hover:bg-red-700 text-white transition flex items-center font-semibold" 
                    data-id="${fichaId}" 
                    data-nome="${ficha.nome_personagem}">
                    <i class="fas fa-trash-alt mr-1"></i> Excluir
                </button>
            </div>
        `;

        listContainer.appendChild(card);
    });

    addActionListeners();
}


// ===========================
// AÇÕES & BUSCA (Mantidas)
// ===========================
function addActionListeners() {
    document.querySelectorAll(".btn-excluir").forEach(btn => {
        // 🚨 LINHA 274 ORIGINAL: Aqui a função openDeleteModal é chamada
        btn.addEventListener("click", () => {
            const id = btn.getAttribute("data-id");
            const nome = btn.getAttribute("data-nome");
            openDeleteModal(id, nome);
        });
    });
}

searchInput?.addEventListener("input", function() {
    if (this.debounceTimeout) {
        clearTimeout(this.debounceTimeout);
    }
    this.debounceTimeout = setTimeout(() => {
        const termo = this.value.trim();
        carregarFichas(termo);
    }, 500);
});


// ===========================
// CARREGAMENTO INICIAL
// ===========================
async function carregarFichas(searchTerm = "") {
    
    // 🔥 REMOVIDA A VERIFICAÇÃO DE userId
    
    try {
        if (!searchTerm) {
            if (listContainer) {
                listContainer.innerHTML = `<div id="loadingMessage" class="col-span-full text-center py-10 text-primary text-xl font-semibold">
                    Buscando fichas...
                    <i class='bx bx-loader-alt bx-spin ml-2'></i>
                </div>`;
            }
        }

        const lista = await fetchFichas(String(searchTerm));
        renderFichas(lista);
    } catch (err) {
        console.error("Falha ao carregar fichas:", err);
        if (listContainer) {
            listContainer.innerHTML = `<p class="col-span-full text-center py-10 text-danger text-lg">Erro ao carregar dados. ${err.message}.</p>`;
        }
        if(fichaCountDisplay) fichaCountDisplay.textContent = '0';
    }
}

// ===========================
// INÍCIO DO APP: Carregamento no DOM pronto
// ===========================
window.onload = () => {
    // 🔥 REMOVIDA A VERIFICAÇÃO DE userId
    carregarFichas();
};