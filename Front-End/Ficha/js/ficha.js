// Front-End/js/fichas.js

// 💡 IMPORTAÇÃO CRÍTICA: Importa as funções de API que tratam da autenticação (incluindo o bypass)
import { saveFicha, loadFicha, listAllFichas } from './api.js'; 

// Lista de IDs dos campos simples para preenchimento fácil
const SIMPLE_FIELDS = [
    'fichaId', 'nomePersonagem', 'nomeJogador', 'level', 'classe', 'multiclase', 
    'origem', 'origemOutro', 'origemHerdado', 'herdadoOutro', 'descricaoTxt', 'imagemUrl',
    // Atributos
    'attrFOR', 'attrDES', 'attrCOST', 'attrINT', 'attrPRE', 
    // V/S/E e Movimento
    'moveM', 'vidaMax', 'vidaAtual', 'sanMax', 'sanAtual', 'eneMax', 'eneAtual', 'caOutros',
    // Outros Detalhes
    'extraNome', 'extraValor', 'protecao', 'resistencias', 'proficiencias'
];

// Função utilitária para exibir toasts (mensagens flutuantes)
function toast(message, type = 'default') {
    console.log("TOAST:", message);
    const toastContainer = document.getElementById('toastContainer');
    if (!toastContainer) {
        console.error("Container de toast não encontrado. Mensagem:", message);
        return; 
    }

    const newToast = document.createElement('div');
    let colorClass = 'bg-gray-800';

    if (type === 'success') {
        colorClass = 'bg-green-600';
    } else if (type === 'error') {
        colorClass = 'bg-red-600';
    }
    
    newToast.className = `${colorClass} text-white p-3 rounded-lg shadow-xl mb-2 transition-opacity duration-300 opacity-100`;
    newToast.innerHTML = message;

    // Adiciona no topo da lista
    if (toastContainer.firstChild) {
        toastContainer.insertBefore(newToast, toastContainer.firstChild);
    } else {
        toastContainer.appendChild(newToast);
    }

    // Remove após 4 segundos
    setTimeout(() => {
        newToast.style.opacity = '0';
        setTimeout(() => {
            newToast.remove();
        }, 300);
    }, 4000);
}

// --- Funções de Coleta/Preenchimento de Dados ---

/**
 * Coleta todos os dados do formulário e os formata como um objeto JSON.
 * @returns {object} O objeto fichaData.
 */
function collectFichaData() {
    const data = {};
    const getVal = (id, fallback = '') => document.getElementById(id) ? document.getElementById(id).value : fallback;
    const getIntVal = (id, fallback = 0) => parseInt(getVal(id, fallback)) || fallback;

    // Campos Simples
    SIMPLE_FIELDS.forEach(id => {
        const element = document.getElementById(id);
        if (id === 'fichaId') {
            const value = getVal(id, '0');
            // Anexa 'id' apenas se for um valor válido (diferente de '0')
            if (value && value !== '0') { 
                // Usamos parseFloat/Int, pois IDs em MongoDB são strings, mas aqui queremos apenas o valor
                data.id = isNaN(parseInt(value)) ? value : parseInt(value); 
            }
            return;
        }

        data[id] = getVal(id);
    });
    
    // Ajusta Inteiros
    data.level = getIntVal("level", 1);
    data.attrFOR = getIntVal("attrFOR", 10);
    data.attrDES = getIntVal("attrDES", 10);
    data.attrCOST = getIntVal("attrCOST", 10); 
    data.attrINT = getIntVal("attrINT", 10);
    data.attrPRE = getIntVal("attrPRE", 10); 
    data.moveM = getIntVal("moveM", 9);
    data.vidaMax = getIntVal("vidaMax", 10);
    data.vidaAtual = getIntVal("vidaAtual", 10);
    data.sanMax = getIntVal("sanMax", 10);
    data.sanAtual = getIntVal("sanAtual", 10);
    data.eneMax = getIntVal("eneMax", 0);
    data.eneAtual = getIntVal("eneAtual", 0);
    data.caOutros = getIntVal("caOutros", 0);

    // Coleta Ataques
    data.attacks = [];
    document.querySelectorAll('#attacksContainer .attack-item').forEach(item => {
        const nameInput = item.querySelector('[name="attackName"]');
        const typeInput = item.querySelector('[name="attackType"]');
        const damageInput = item.querySelector('[name="attackDamage"]');
        const bonusInput = item.querySelector('[name="attackBonus"]');
        const critInput = item.querySelector('[name="attackCrit"]');

        data.attacks.push({
            name: nameInput ? nameInput.value : '',
            type: typeInput ? typeInput.value : '',
            damage: damageInput ? damageInput.value : '',
            bonus: bonusInput ? bonusInput.value : '',
            crit: critInput ? critInput.value : '',
        });
    });

    // Coleta Perícias
    data.pericias = [];
    document.querySelectorAll('#tblPericias tr[data-pericia]').forEach(row => {
        const nomePericia = row.dataset.pericia;
        const treinadoCheckbox = row.querySelector('.pericia-treino');
        const outrosInput = row.querySelector('.pericia-outros');

        if (nomePericia && treinadoCheckbox && outrosInput) {
            data.pericias.push({
                nome: nomePericia, 
                treinado: treinadoCheckbox.checked,
                // Correto: Usa parseInt para garantir que o Back-End receba um número
                outros: parseInt(outrosInput.value) || 0, 
            });
        }
    });

    return data;
}

function fillFormWithData(data) {
    if (!data) return;
    SIMPLE_FIELDS.forEach(id => {
        const element = document.getElementById(id);
        const dataKey = id === 'fichaId' ? 'id' : id; 
        
        if (element && data[dataKey] !== undefined) {
            element.value = data[dataKey];
        } else if (element && data[id] !== undefined) {
            element.value = data[id];
        }
    });

    if (data.attacks && Array.isArray(data.attacks)) {
        renderAttacks(data.attacks);
    }
    
    if (data.pericias && Array.isArray(data.pericias)) {
        renderPericias(data.pericias);
    }
}

function renderAttacks(attacks) {
    const container = document.getElementById('attacksContainer');
    if (!container) return;
    container.innerHTML = ''; 
    attacks.forEach(attack => {
        const attackItem = createAttackItem(attack);
        container.appendChild(attackItem);
    });
}

function createAttackItem(attack = {}) {
    const item = document.createElement('div');
    item.className = 'attack-item flex flex-wrap gap-2 p-2 border border-gray-600 rounded-md bg-gray-700 mb-2';
    item.innerHTML = `
        <input name="attackName" type="text" placeholder="Nome do Ataque" value="${attack.name || ''}" class="flex-1 min-w-[150px] p-1 bg-gray-800 border border-gray-600 rounded text-sm text-white">
        <input name="attackType" type="text" placeholder="Tipo" value="${attack.type || ''}" class="w-20 p-1 bg-gray-800 border border-gray-600 rounded text-sm text-white">
        <input name="attackDamage" type="text" placeholder="Dano" value="${attack.damage || ''}" class="w-20 p-1 bg-gray-800 border border-gray-600 rounded text-sm text-white">
        <input name="attackBonus" type="number" placeholder="Bônus" value="${attack.bonus || 0}" class="w-20 p-1 bg-gray-800 border border-gray-600 rounded text-sm text-white">
        <input name="attackCrit" type="text" placeholder="Crítico" value="${attack.crit || '20'}" class="w-20 p-1 bg-gray-800 border border-gray-600 rounded text-sm text-white">
        <button type="button" class="btn-remove-attack bg-red-600 hover:bg-red-700 text-white font-bold py-1 px-2 rounded text-sm">X</button>
    `;
    item.querySelector('.btn-remove-attack').addEventListener('click', () => {
        item.remove();
    });
    return item;
}

/**
 * Preenche os campos de perícia com os dados carregados da ficha.
 * @param {Array<object>} pericias - Lista de perícias da ficha carregada.
 */
function renderPericias(pericias) {
    // 🔴 DEBUG CRÍTICO: Loga os dados que o Back-End enviou.
    console.log("DADOS DE PERÍCIA RECEBIDOS DO BACK-END:", pericias);
    
    pericias.forEach(periciaData => {
        // 🔴 DEBUG CRÍTICO: Loga o nome que está sendo usado para procurar a linha no HTML.
        console.log(`Procurando linha para a perícia: ${periciaData.nome}`); 
        const row = document.querySelector(`#tblPericias tr[data-pericia="${periciaData.nome}"]`);
        
        if (row) {
            // 🟢 DEBUG: Se encontrou, loga para confirmar e mostra os valores.
            console.log(`✅ Linha encontrada para ${periciaData.nome}. Treinado: ${periciaData.treinado}, Outros: ${periciaData.outros}`);
            
            const treinadoCheckbox = row.querySelector('.pericia-treino');
            const outrosInput = row.querySelector('.pericia-outros');

            if (treinadoCheckbox) {
                // O Back-End garante que 'treinado' é um booleano (true/false)
                treinadoCheckbox.checked = periciaData.treinado || false;
            }
            if (outrosInput) {
                // CORREÇÃO: Lendo o campo 'outros' que o Back-End envia.
                // Se o Back-End já está enviando um número (devido à correção em FichaService),
                // o navegador irá preencher corretamente o campo de input.
                outrosInput.value = periciaData.outros || 0;
            }
        } else {
             // ❌ DEBUG: Se não encontrou, loga o erro.
            console.error(`❌ Linha NÃO encontrada para a perícia: ${periciaData.nome}. Verifique o HTML e o atributo data-pericia.`);
        }
    });
}

// --- Lógica de Salvar (CORRIGIDA para confiar em api.js para POST/PUT) ---

async function handleSaveFicha(event) {
    event.preventDefault(); 
    
    const saveButton = document.getElementById('btnSalvar');
    const originalText = saveButton.textContent;
    saveButton.disabled = true;
    saveButton.textContent = 'Salvando...';

    console.log("🚀 Tentativa de Salvar Ficha...");

    try {
        const fichaData = collectFichaData();
        const isEditing = !!fichaData.id && fichaData.id !== 0; // Verifica se é edição

        console.log(`DADOS ENVIADOS (ID: ${fichaData.id || 'NOVA'}):`, JSON.stringify(fichaData));

        // saveFicha (no api.js) decide entre POST ou PUT
        const result = await saveFicha(fichaData); 

        if (!isEditing && result && (result.id || result._id)) {
            const newId = result.id || result._id; // Pega o ID da resposta (pode ser 'id' ou '_id')

            // Se foi uma NOVA CRIAÇÃO, atualiza o campo ID do formulário
            const fichaIdInput = document.getElementById("fichaId");
            if (fichaIdInput) {
                fichaIdInput.value = newId;
            } 
            
            // E ATUALIZA A URL para o modo de EDIÇÃO (para que próximos saves sejam PUT)
            const newUrl = window.location.pathname + `?id=${newId}`;
            window.history.pushState(null, '', newUrl);

            toast("✅ Nova ficha criada com sucesso!", 'success');

        } else if (isEditing) {
             // Se foi uma EDIÇÃO
             toast("✅ Ficha atualizada com sucesso!", 'success');
        } else {
            // Se houve save e não foi nova criação (PUT)
            toast("✅ Ficha salva com sucesso!", 'success');
        }

    } catch (error) {
        console.error("❌ ERRO NO PROCESSO DE SALVAR (FRONT-END):", error);
        toast(`❌ Falha ao salvar: ${error.message || error}`, 'error');
    } finally {
        saveButton.disabled = false;
        saveButton.textContent = originalText;
    }
}


// --- Funções de Gerenciamento de Fichas (Mantidas) ---

/**
 * Lida com o clique no botão "Gerenciar Fichas", chama a API para listar
 * e exibe os resultados em um modal/área específica.
 */
async function handleManageFichas() {
    // 💡 Redireciona para a página de listagem
    window.location.href = '/list';
}


/**
 * Função para criar e exibir um modal/área com a lista de fichas.
 * ⚠️ Essa função agora só serve para fins de debug, já que o botão Gerenciar
 * redireciona para a página /list. 
 * @param {Array<object>} fichas - Lista de fichas
 */
function displayFichasList(fichas) {
    const modal = document.getElementById('manageFichasModal');
    const listBody = document.getElementById('fichasListBody');
    
    if (!modal || !listBody) {
        // Fallback: Exibe no console se o HTML não tiver o modal
        console.table(fichas);
        alert(`Fichas carregadas. Olhe o console. Total: ${fichas.length}. (Faltam IDs HTML: manageFichasModal e fichasListBody)`);
        return; 
    }

    listBody.innerHTML = ''; // Limpa a lista anterior

    fichas.forEach(ficha => {
        const row = document.createElement('tr');
        row.className = 'border-b border-gray-700 hover:bg-gray-700 cursor-pointer';
        
        row.innerHTML = `
            <td class="px-4 py-2 text-sm">${ficha.id}</td>
            <td class="px-4 py-2 font-bold">${ficha.nomePersonagem || 'Sem Nome'}</td>
            <td class="px-4 py-2 text-sm">${ficha.classe || 'N/A'} (Nv ${ficha.level || 1})</td>
            <td class="px-4 py-2">
                <button class="btn-load-ficha bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-xs" data-id="${ficha.id}">Abrir</button>
            </td>
        `;
        
        // Adiciona listener para carregar a ficha ao clicar no botão "Abrir"
        row.querySelector('.btn-load-ficha').addEventListener('click', (e) => {
            const fichaId = e.target.dataset.id;
            // Redireciona para a página da ficha, simulando o carregamento
            window.location.href = window.location.pathname + `?id=${fichaId}`;
            modal.classList.add('hidden'); // Oculta o modal
        });

        listBody.appendChild(row);
    });
    
    modal.classList.remove('hidden'); // Torna o modal visível
}

// Função para fechar o modal de gerenciamento (Assumindo um botão/div de fechar com ID 'btnCloseManageModal')
function handleCloseManageModal() {
    const modal = document.getElementById('manageFichasModal');
    if (modal) {
        modal.classList.add('hidden');
    }
}


// --- Lógica de Carregamento e Inicialização (Ajustada) ---

async function init() {
    // É uma boa prática adicionar um container de toast no HTML para que as mensagens funcionem.
    let toastContainer = document.getElementById('toastContainer');
    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.id = 'toastContainer';
        toastContainer.className = 'fixed bottom-5 right-5 z-50 flex flex-col items-end space-y-2';
        document.body.appendChild(toastContainer);
    }

    const urlParams = new URLSearchParams(window.location.search);
    const fichaId = urlParams.get('id');
    const fichaIdInput = document.getElementById("fichaId");

    // 1. ANEXA OS EVENT LISTENERS DE FORMULÁRIO
    const saveButton = document.getElementById('btnSalvar');
    if (saveButton) {
        saveButton.removeEventListener('click', handleSaveFicha); 
        saveButton.addEventListener('click', handleSaveFicha);
        console.log("Event Listener do botão Salvar anexado.");
    }
    
    const addAttackButton = document.getElementById('btnAddAttack');
    if (addAttackButton) {
        addAttackButton.addEventListener('click', () => {
            document.getElementById('attacksContainer').appendChild(createAttackItem());
        });
    }

    // 2. 🟢 ANEXA O EVENT LISTENER DO BOTÃO GERENCIAR
    const manageButton = document.getElementById('btnGerenciar');
    if (manageButton) {
        // Agora, o botão Gerenciar redireciona para a página /list
        manageButton.removeEventListener('click', handleManageFichas); 
        manageButton.addEventListener('click', handleManageFichas);
        console.log("Event Listener do botão Gerenciar anexado (Redirecionamento para /list).");
    }

    // 3. 🟢 ANEXA O EVENT LISTENER DO FECHAR MODAL (Se existir)
    const closeModalButton = document.getElementById('btnCloseManageModal');
    if (closeModalButton) {
        closeModalButton.addEventListener('click', handleCloseManageModal);
        console.log("Event Listener do botão Fechar Modal anexado.");
    }


    if (fichaId) {
        if (fichaIdInput) {
            fichaIdInput.value = fichaId;
        }
        
        console.log(`Carregando ficha ID: ${fichaId}`);
        try {
            const fichaData = await loadFicha(fichaId);
            if (fichaData) {
                fillFormWithData(fichaData);
                toast(`Ficha ID ${fichaId} carregada com sucesso!`, 'success');
                
            } else {
                toast(`❌ Ficha ID ${fichaId} não encontrada.`, 'error');
                if (fichaIdInput) {
                    fichaIdInput.value = '0';
                }
                window.history.pushState(null, '', window.location.pathname);
            }
        } catch (error) {
            toast(`❌ Erro ao carregar ficha: ${error.message}`, 'error');
            console.error("Erro ao carregar ficha:", error);
        }
    } else {
        console.log("Modo: Nova Ficha (ID: 0)");
        if (fichaIdInput) {
            fichaIdInput.value = '0';
        }
        if (document.querySelectorAll('#attacksContainer .attack-item').length === 0) {
            document.getElementById('attacksContainer').appendChild(createAttackItem());
        }
    }
}

// Inicializa a aplicação quando o DOM estiver completamente carregado
document.addEventListener('DOMContentLoaded', init);