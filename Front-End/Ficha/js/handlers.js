/*
    handlers.js - Funções que lidam com os eventos e a interação do usuário
*/
import { $, $$, rollDie, parseDice, showRollToast, triggerKokusenIfNeeded, toast, formatSigned } from "./utils.js";
import { 
    updateVida, 
    updateEnergiaAmaldicoada, 
    updateMods, 
    updateHalfLevel,
    getPericiaTotal,
    modFromAttr // <--- Adicionado: Necessário para a rolagem de vida
} from "./calculations.js";
import { 
    renderAttacks, 
    renderPericias, 
    periciasBase, 
    refreshPericias 
} from "./render.js";
import { saveFicha, loadFicha } from "./api.js";

// Mapeamento de dado de vida por classe (mantido para a lógica de roll-hp-btn)
const dadosVidaPorClasse = {
    'Lutador': 10,
    'Especialista em Combate': 10,
    'Especialista em Tecnica': 8,
    'Controlador': 8,
    'Suporte': 8,
    'Restringido': 12,
    'Nenhum': 6
};

// --- NOVA FUNÇÃO: Lidar com a troca de imagem ---
/**
 * Lida com o evento de seleção de uma nova imagem de retrato.
 * Exibe a pré-visualização. O armazenamento é tratado no saveFicha.
 * @param {Event} e 
 */
function handleFichaImageChange(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(event) {
            // Pré-visualiza a imagem
            $(".portrait-image").src = event.target.result;
            
            // Notifica o usuário
            toast("Imagem de perfil atualizada. Clique em **Salvar Ficha** para persistir a alteração.", "success");
        };
        reader.readAsDataURL(file); // Lê o arquivo como Data URL (string base64) para salvar
    }
}

// --- Funções Principais de Handler ---

/**
 * Configura todos os event listeners da ficha.
 * @param {Array<object>} attacks - A array de ataques que será manipulada.
 */
export function setupEventListeners(attacks) {
    
    // --- NOVO BLOCO DE CORREÇÃO: Força o clique no input de arquivo ---
    const portraitContainer = $(".portrait-wrap"); 
    const fileInput = $("#fichaImage");
    
    if (portraitContainer && fileInput) {
        // Adiciona um listener ao contêiner visual (que engloba a imagem)
        portraitContainer.addEventListener("click", (e) => {
            // Garante que o clique não está vindo do input, se por algum motivo ele for visível
            if (e.target !== fileInput) { 
                fileInput.click(); 
            }
        });
    }
    // --- FIM DO BLOCO DE CORREÇÃO ---
    
    
    // --- Setup para Imagem ---
    // Este handler é chamado APENAS quando o arquivo é selecionado no fileInput
    $("#fichaImage")?.addEventListener("change", handleFichaImageChange); 

    // --- Setup para Origem (Visibilidade Condicional) ---
    const updateOrigemVisibility = () => {
        const origem = $("#origem").value;
        const origemOutroWrap = $("#origemOutroWrap");
        const herdadoWrap = $("#herdadoWrap");

        origemOutroWrap?.classList.toggle("hidden", origem !== "Outro…");
        herdadosWrap?.classList.toggle("hidden", origem !== "Herdado");
        
        // Atualiza a visibilidade do 'Outro' herdado
        const origemHerdado = $("#origemHerdado");
        const herdadoOutroWrap = $("#herdadoOutroWrap");
        if (origemHerdado && herdadoOutroWrap) {
            herdadoOutroWrap.classList.toggle("hidden", origem !== "Herdado" || origemHerdado.value !== "Outro…");
        }
    };
    
    $("#origem")?.addEventListener('change', updateOrigemVisibility);
    $("#origemHerdado")?.addEventListener("change", updateOrigemVisibility);
    
    // Chama ao iniciar para aplicar o estado inicial salvo
    updateOrigemVisibility(); 

    // --- Setup para Classe e Multiclasse ---
    $("#classe")?.addEventListener('change', () => {
        const classe = $("#classe").value;
        const multiclasseSelect = $("#multiclasse");
        
        multiclasseSelect.disabled = (classe === 'Restringido' || classe === '');
        multiclasseSelect.querySelectorAll('option').forEach(option => {
            option.disabled = (option.value === classe && classe !== '');
        });
        
        updateVida();
        updateEnergiaAmaldicoada();
    });

    // --- Setup para atualização de stats e nível ---
    $$(".attr-wheel input").forEach(input => input.addEventListener("input", updateMods));
    
    $("#level")?.addEventListener("input", () => {
        updateVida();
        updateEnergiaAmaldicoada();
        updateHalfLevel();
        refreshPericias();
    });
    
    $("#caOutros")?.addEventListener("input", updateMods);
    
    // Energia Amaldiçoada: Muda quando INT/PRE é selecionado
    $$('input[name="energia_attr"]').forEach(radio => radio.addEventListener("change", updateEnergiaAmaldicoada));

    // --- Setup para rolagem de Vida ---
    $("#roll-hp-btn")?.addEventListener("click", () => {
        const classe = $("#classe").value;
        const nivelAtual = Number($("#level").value) || 1;
        
        // Usando o modFromAttr, que é o correto
        const modCost = modFromAttr($("#attrCOST").value); 

        if (nivelAtual === 1) return toast("A rolagem de vida é para níveis acima do 1.");
        
        const dadoVida = dadosVidaPorClasse[classe];
        if (!dadoVida) return toast("Selecione uma classe válida para rolar vida.");
        
        // Rolagem de 1 dado de vida
        const rolagem = rollDie(dadoVida); 
        const vidaGanho = rolagem + modCost;
        const vidaAntiga = Number($("#vidaMax").value) || 0;
        const ganhoFinal = Math.max(1, vidaGanho); // Ganho mínimo de 1
        const vidaNova = vidaAntiga + ganhoFinal;
        
        $("#vidaMax").value = vidaNova;
        // Se a vida atual era igual à máxima, aumenta junto.
        if (Number($("#vidaAtual").value) === vidaAntiga) {
            $("#vidaAtual").value = vidaNova;
        }

        toast(`
            <div>Ganho de Vida (Nível ${nivelAtual}):</div>
            <div style="margin-top:4px">${rolagem} (Rolagem) ${formatSigned(modCost)} (Vigor) = <b>+${ganhoFinal}</b></div>
            <div>Vida Máxima Atualizada para <b>${vidaNova}</b></div>
        `);
    });
    
    // --- Setup para abas ---
    $$(".tab-btn").forEach(tab => { // Alterado de .side-tab para .tab-btn (conforme ficha.html)
        tab.addEventListener("click", () => {
            $$(".tab-btn").forEach(t => t.classList.remove("active"));
            $$(".content-pane").forEach(p => p.classList.remove("active")); // Alterado de .side-pane para .content-pane
            tab.classList.add("active");
            $(`#pane-${tab.dataset.pane}`).classList.add("active");
        });
    });

    // --- Setup para Ataques (Adicionar Novo) ---
    $("#btnNovoAtk")?.addEventListener("click", () => {
        // Usamos um objeto de dados completo, como no api.js (simples)
        attacks.push({ 
            id: Date.now(), // ID temporário
            name: "Novo Ataque", 
            type: "Ataque", 
            damage: "1d6 + FOR", 
            bonus: "+0", 
            crit: "20/x2" 
        });
        renderAttacks(attacks, $("#attacksList"));
    });

    // --- Setup para Ataques (Delegação de Eventos) ---
    $("#attacksList")?.addEventListener("click", (e) => {
        const rollBtn = e.target.closest(".roll-attack");
        const deleteBtn = e.target.closest(".delete-attack");
        
        if (rollBtn) {
            const index = rollBtn.dataset.index;
            const attack = attacks[index];
            
            // Aqui precisaria parsear o campo 'damage' (ex: "1d8 + DES + 1")
            // Por enquanto, faremos a rolagem de um d20 simples para o ataque.
            const parsed = parseDice("1d20"); 
            const results = rollDie(parsed.sides, parsed.count); // Corrigido a ordem dos parâmetros
            
            // Nota: O cálculo de dano é mais complexo, aqui apenas simulamos o d20 de acerto.
            triggerKokusenIfNeeded(results, "best"); 
            
            // Usando o bônus de ataque (+0 se não houver)
            const bonus = parseInt(attack.bonus) || 0; 
            showRollToast(results, "best", bonus, `Acerto: ${attack.name}`); 

        } else if (deleteBtn) {
            const index = deleteBtn.dataset.index;
            if (confirm("Tem certeza que deseja remover este ataque?")) {
                attacks.splice(index, 1);
                renderAttacks(attacks, $("#attacksList"));
            }
        }
        // Nota: Um botão 'edit-attack' deve ser adicionado para permitir a edição dos detalhes.
    });

    // --- Setup para rolagem de dados geral (Não existe no HTML atual, mas mantido a lógica) ---
    // (Apenas a lógica de perícias e ataques está disponível no HTML)

    // --- Setup para Perícias (Delegação de Eventos) ---
    const periciasTable = $("#tblPericias");
    if (periciasTable) {
        // Atualiza os totais das perícias ao alterar checkboxes ou inputs
        periciasTable.addEventListener("input", (e) => {
            if (e.target.classList.contains("pericia-treino") || e.target.classList.contains("pericia-outros")) {
                refreshPericias();
            }
        });
        
        // Rolagem de Perícias
        periciasTable.addEventListener("click", (e) => {
            if (e.target.closest(".roll-pericia")) {
                const btn = e.target.closest(".roll-pericia");
                // Os data-atributos vêm da markup manual no ficha.html
                const nome = btn.closest('tr').dataset.pericia;
                const atrElement = btn.closest('tr').querySelector('td:nth-child(2)');
                const atr = atrElement ? atrElement.textContent.trim() : null;
                
                if (!nome || !atr) {
                    return toast("Erro: Não foi possível identificar o nome ou atributo da perícia.");
                }
                
                // Pega o total atual calculado, que inclui Modificador + Bônus Treino + Outros
                const total = getPericiaTotal(nome, atr); 
                const mod = total - (Number($("#level").value) > 0 ? Number($("#trainBonusDisplay").value) : 0); // Correção aproximada para o bônus

                const results = rollDie(20, Number($("#diceCountPericia").value || 1)); // Rola 1d20
                triggerKokusenIfNeeded(results, "best");
                showRollToast(results, "best", mod, `Teste de ${nome}`);
            }
        });
    }

    // --- Setup para salvar a ficha ---
    $("#btnSalvar")?.addEventListener("click", () => saveFicha(attacks));
}

/**
 * Preenche a ficha com os dados do objeto carregado da API/localStorage.
 * @param {object} ficha - O objeto de dados da ficha.
 * @param {Array<object>} attacks - A array de ataques para preencher.
 */
export function fillFichaData(ficha, attacks) {
    if (!ficha || !ficha.id) return;

    // --- Dados Pessoais ---
    $("#fichaId").value = ficha.id || '';
    $("#nomePersonagem").value = ficha.nomePersonagem || '';
    $("#nomeJogador").value = ficha.nomeJogador || '';
    $("#origem").value = ficha.origem || '';
    $("#origemOutro").value = ficha.origemOutro || '';
    $("#origemHerdado").value = ficha.origemHerdado || '';
    $("#herdadoOutro").value = ficha.herdadoOutro || '';
    $("#classe").value = ficha.classe || '';
    $("#multiclasse").value = ficha.multiclasse || '';
    $("#level").value = ficha.level || 1;
    
    // Força o update dos seletores de classe/origem para aplicar a visibilidade condicional
    $("#origem")?.dispatchEvent(new Event('change'));
    $("#origemHerdado")?.dispatchEvent(new Event('change'));
    $("#classe")?.dispatchEvent(new Event('change'));
    
    // --- Atributos ---
    $("#attrFOR").value = ficha.attrFOR || 10;
    $("#attrDES").value = ficha.attrDES || 10;
    $("#attrCOST").value = ficha.attrCOST || 10;
    $("#attrINT").value = ficha.attrINT || 10;
    $("#attrPRE").value = ficha.attrPRE || 10;
    $("#moveM").value = ficha.moveM || 9; // Movimento

    // --- V/S/E ---
    $("#vidaMax").value = ficha.vidaMax || 10;
    $("#vidaAtual").value = ficha.vidaAtual || 10;
    $("#sanMax").value = ficha.sanMax || 10;
    $("#sanAtual").value = ficha.sanAtual || 10;
    $("#eneMax").value = ficha.eneMax || 0;
    $("#eneAtual").value = ficha.eneAtual || 0;
    
    // --- Defesas e Extras ---
    $("#caOutros").value = ficha.caOutros || 0;
    $("#extraNome").value = ficha.extraNome || '';
    $("#extraValor").value = ficha.extraValor || '';
    $("#protecao").value = ficha.protecao || '';
    $("#resistencias").value = ficha.resistencias || '';
    $("#proficiencias").value = ficha.proficiencias || '';

    // --- Descrição e Imagem ---
    $("#descricaoTxt").value = ficha.descricaoTxt || '';
    // Usa 'imagemUrl' (o campo do seu mock) e aplica a imagem
    if ($(".portrait-image") && ficha.imagemUrl) {
        $(".portrait-image").src = ficha.imagemUrl; 
    }
    
    // --- Perícias ---
    // Renderiza a tabela de perícias primeiro, passando os dados salvos
    renderPericias($("#tblPericias"), ficha.pericias); 
    
    // --- Ataques ---
    attacks.length = 0; // Limpa o array existente
    if (ficha.attacks && Array.isArray(ficha.attacks)) {
        attacks.push(...ficha.attacks);
    }
    renderAttacks(attacks, $("#attacksList"));

    // --- Dispara updates para atualizar modificadores, nível e totais ---
    updateMods();
    updateHalfLevel();
    refreshPericias();
}