import { saveFicha, loadFicha } from './api.js';

// Lista de IDs dos campos simples para preenchimento fácil
const SIMPLE_FIELDS = [
    'fichaId', 'nomePersonagem', 'nomeJogador', 'level', 'classe', 'multiclasse', 
    'origem', 'origemOutro', 'origemHerdado', 'herdadoOutro', 'descricaoTxt', 'imagemUrl',
    // Atributos
    'attrFOR', 'attrDES', 'attrCOST', 'attrINT', 'attrPRE', 
    // V/S/E e Movimento
    'moveM', 'vidaMax', 'vidaAtual', 'sanMax', 'sanAtual', 'eneMax', 'eneAtual', 'caOutros',
    // Outros Detalhes
    'extraNome', 'extraValor', 'protecao', 'resistencias', 'proficiencias'
];

// Função utilitária para exibir toasts (mensagens flutuantes)
function toast(message) {
    console.log("TOAST:", message);
    const toastContainer = document.getElementById('toastContainer');
    if (!toastContainer) {
        return; 
    }

    const newToast = document.createElement('div');
    newToast.className = 'bg-gray-800 text-white p-3 rounded-lg shadow-xl mb-2';
    newToast.innerHTML = message;

    toastContainer.appendChild(newToast);

    setTimeout(() => {
        newToast.remove();
    }, 4000);
}

// --- Funções de Coleta de Dados (Mantidas como antes) ---

/**
 * Coleta todos os dados do formulário e os formata como um objeto JSON.
 * @returns {object} O objeto fichaData.
 */
function collectFichaData() {
    const data = {};
    
    // Funções auxiliares para evitar o uso de ?.
    const getVal = (id, fallback = '') => document.getElementById(id) ? document.getElementById(id).value : fallback;
    const getIntVal = (id, fallback = 0) => parseInt(getVal(id, fallback)) || fallback;

    // Campos Simples
    SIMPLE_FIELDS.forEach(id => {
        data[id] = getVal(id);
    });
    
    // Ajusta IDs e Inteiros
    data.id = getVal("fichaId", '0');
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
                outros_bonus: parseInt(outrosInput.value) || 0, 
            });
        }
    });

    return data;
}


// --- Funções de Preenchimento de Dados (NOVO) ---

/**
 * Preenche o formulário com dados carregados.
 * @param {object} data - O objeto fichaData carregado.
 */
function fillFormWithData(data) {
    if (!data) return;

    // 1. Preenche Campos Simples
    SIMPLE_FIELDS.forEach(id => {
        const element = document.getElementById(id);
        if (element && data[id] !== undefined) {
            element.value = data[id];
        }
    });

    // 2. Preenche Ataques
    if (data.attacks && Array.isArray(data.attacks)) {
        renderAttacks(data.attacks);
    }
    
    // 3. Preenche Perícias
    if (data.pericias && Array.isArray(data.pericias)) {
        renderPericias(data.pericias);
    }
}

/**
 * Renderiza a lista de ataques no container, substituindo o conteúdo existente.
 * @param {Array<object>} attacks - Lista de objetos de ataque.
 */
function renderAttacks(attacks) {
    const container = document.getElementById('attacksContainer');
    if (!container) return;

    // Limpa o conteúdo existente, mas mantém o botão de adicionar
    container.innerHTML = ''; 

    attacks.forEach(attack => {
        const attackItem = createAttackItem(attack);
        container.appendChild(attackItem);
    });
}

/**
 * Cria um elemento HTML para um ataque.
 * @param {object} attack - Dados do ataque.
 * @returns {HTMLElement} O novo item de ataque.
 */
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
    // Adiciona o listener para remover
    item.querySelector('.btn-remove-attack').addEventListener('click', () => {
        item.remove();
    });
    return item;
}

/**
 * Preenche os checkboxes e inputs de "outros" nas perícias.
 * @param {Array<object>} pericias - Lista de objetos de perícia.
 */
function renderPericias(pericias) {
    pericias.forEach(periciaData => {
        const row = document.querySelector(`#tblPericias tr[data-pericia="${periciaData.nome}"]`);
        if (row) {
            const treinadoCheckbox = row.querySelector('.pericia-treino');
            const outrosInput = row.querySelector('.pericia-outros');

            if (treinadoCheckbox) {
                treinadoCheckbox.checked = periciaData.treinado || false;
            }
            if (outrosInput) {
                outrosInput.value = periciaData.outros_bonus || 0;
            }
        }
    });
}


// --- Lógica de Salvar ---

async function handleSaveFicha(event) {
    event.preventDefault(); 
    
    const saveButton = document.getElementById('btnSalvar');
    saveButton.disabled = true;
    saveButton.textContent = 'Salvando...';

    console.log("🚀 Tentativa de Salvar Ficha...");

    try {
        const fichaData = collectFichaData();
        console.log("DADOS ENVIADOS:", JSON.stringify(fichaData));

        // A função saveFicha (no api.js) decide entre POST e PUT
        const result = await saveFicha(fichaData, toast);

        // 2. Atualiza a URL e o ID se for um novo cadastro (INSERT)
        if (fichaData.id === '0' && result && result.id) {
            const fichaIdInput = document.getElementById("fichaId");
            if (fichaIdInput) {
                fichaIdInput.value = result.id;
            } 
            
            const newUrl = window.location.pathname + `?id=${result.id}`;
            // Usa window.history.pushState para atualizar a URL sem recarregar
            window.history.pushState(null, '', newUrl);
        }
        toast("✅ Ficha salva com sucesso!");


    } catch (error) {
        // 3. FORÇA LOG DE ERRO NO CONSOLE
        console.error("❌ ERRO NO PROCESSO DE SALVAR (FRONT-END):", error);
        toast(`❌ Falha ao salvar: ${error.message || error}`);
    } finally {
        saveButton.disabled = false;
        saveButton.textContent = 'Salvar Ficha';
    }
}


// --- Lógica de Carregamento e Inicialização ---

async function init() {
    // Carrega o token de autenticação (APENAS PARA TESTES LOCAIS!)
    // Em um ambiente real, o token viria do processo de login/auth.
    if (!localStorage.getItem('authToken')) {
        console.warn("Token de autenticação não encontrado. Usando token de teste.");
        localStorage.setItem('authToken', 'TEST_TOKEN_12345'); 
    }

    const urlParams = new URLSearchParams(window.location.search);
    const fichaId = urlParams.get('id');
    const fichaIdInput = document.getElementById("fichaId");

    // 1. ANEXA OS EVENT LISTENERS
    const saveButton = document.getElementById('btnSalvar');
    if (saveButton) {
        saveButton.addEventListener('click', handleSaveFicha);
    }
    const addAttackButton = document.getElementById('btnAddAttack');
    if (addAttackButton) {
        addAttackButton.addEventListener('click', () => {
            document.getElementById('attacksContainer').appendChild(createAttackItem());
        });
    }

    if (fichaId) {
        if (fichaIdInput) {
            fichaIdInput.value = fichaId;
        }
        
        console.log(`Carregando ficha ID: ${fichaId}`);
        try {
            const fichaData = await loadFicha(fichaId);
            if (fichaData) {
                // *** CHAMA A FUNÇÃO IMPLEMENTADA PARA PREENCHER O FORMULÁRIO ***
                fillFormWithData(fichaData);
                toast(`Ficha ID ${fichaId} carregada com sucesso!`);
                
            } else {
                toast(`❌ Ficha ID ${fichaId} não encontrada.`);
                if (fichaIdInput) {
                    fichaIdInput.value = '0';
                }
                // Limpa a URL se a ficha não existir
                window.history.pushState(null, '', window.location.pathname);
            }
        } catch (error) {
            toast(`❌ Erro ao carregar ficha: ${error.message}`);
            console.error("Erro ao carregar ficha:", error);
        }
    } else {
        console.log("Modo: Nova Ficha (ID: 0)");
        if (fichaIdInput) {
            fichaIdInput.value = '0';
        }
        // Garante que pelo menos um item de ataque esteja visível ao iniciar uma nova ficha
        if (document.querySelectorAll('#attacksContainer .attack-item').length === 0) {
            document.getElementById('attacksContainer').appendChild(createAttackItem());
        }
    }
}

// Inicializa a aplicação quando o DOM estiver completamente carregado
document.addEventListener('DOMContentLoaded', init);