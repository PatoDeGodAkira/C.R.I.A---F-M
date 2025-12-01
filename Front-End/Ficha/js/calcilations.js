/*
    calculations.js - Funções para calcular valores da ficha
*/
import { $, modFromAttr, formatSigned, trainBonusByLevel } from "./utils.js";
import { renderPericias } from "./render.js"; // Importado para re-renderizar a tabela de perícias
// NO SEU ARQUIVO js/calculations.js, adicione esta importação:
import { periciasBase } from "./render.js";
// --- Cálculos de Vida, Sanidade e Energia ---

// Calcula a vida máxima
export function updateVida() {
    const classe = $("#classe").value;
    const nivel = Number($("#level").value) || 1;
    const vigorMod = modFromAttr($("#attrCOST").value);

    let vidaMaxBase = 0;
    let dadoVida = 10; // Valor padrão

    switch (classe) {
        case 'Lutador':
        case 'Especialista em Combate':
            dadoVida = 12; // d12
            break;
        case 'Especialista em Tecnica':
        case 'Controlador':
        case 'Suporte':
            dadoVida = 10; // d10
            break;
        case 'Restringido':
            dadoVida = 16; // d16
            break;
        default:
            dadoVida = 10;
    }

    // A vida total é o DadoVida * Nível + (Modificador de Vigor * Nível)
    // Para simplificar, assumimos que no nível 1 é DadoVida + ModVigor, e depois 
    // DadoVida/2 + ModVigor para os níveis seguintes (Regra de Nível Padrão)
    // Se o sistema for D&D/Pathfinder, a regra para o Nível 1 é sempre o máximo.
    
    // Simplificando: Assumimos que a vida máxima é calculada em outro lugar (ex: no backend/rolagem)
    // E só atualizamos o Max/Atual se for o Nível 1 (para o valor padrão)
    
    // Apenas definimos o valor máximo, mas não o forçamos a um valor padrão para não apagar o input
    // de vidaMax do usuário, a não ser que seja um novo personagem.
    
    // REMOVIDA A LÓGICA DE CÁLCULO DE VIDA BASE PARA NÃO SOBRESCREVER A VIDA MÁXIMA
    // que seria preenchida manualmente ou por um botão de "Rolagem de Vida" (que você tem).
    // Deixamos a cargo da função 'updateMods' chamar a 'updateVida' para re-aplicar o ModVigor se necessário.

    // A única correção é garantir que a vida atual não exceda a máxima
    const vidaMax = Number($("#vidaMax").value);
    let vidaAtual = Number($("#vidaAtual").value);

    if (vidaAtual > vidaMax) {
        $("#vidaAtual").value = vidaMax;
    }
}

// Calcula a energia amaldiçoada
export function updateEnergiaAmaldicoada() {
    const classe = $("#classe").value;
    const nivel = Number($("#level").value) || 1;
    const intMod = modFromAttr($("#attrINT").value);
    const preMod = modFromAttr($("#attrPRE").value);

    let energiaMax = 0;
    const intPreRadioGroup = $(".int-pre-radio-group");
    
    // 1. Visibilidade do Rádio (apenas para Especialista em Técnica)
    intPreRadioGroup.classList.toggle("hidden", classe !== "Especialista em Tecnica");

    // 2. Cálculo do Máximo
    switch (classe) {
        case 'Lutador':
        case 'Especialista em Combate':
            energiaMax = 4 * nivel;
            break;
        case 'Especialista em Tecnica':
            const attrSelecionado = document.querySelector('input[name="energia_attr"]:checked')?.value || 'int';
            const mod = attrSelecionado === 'pre' ? preMod : intMod;
            energiaMax = (6 + mod) * nivel;
            break;
        case 'Controlador':
        case 'Suporte':
            energiaMax = (5 + preMod) * nivel;
            break;
        case 'Restringido':
            energiaMax = 0;
            break;
        default:
            energiaMax = 0;
    }
    
    // 3. Atualiza os campos Max e Atual (apenas se o atual for maior que o novo max)
    const energiaAtual = Number($("#eneAtual").value);
    
    $("#eneMax").value = energiaMax;
    // Evita que a energia atual seja reduzida se o jogador a definiu manualmente
    if (energiaAtual > energiaMax || energiaAtual === 0) {
        $("#eneAtual").value = energiaMax;
    }
}

// Atualiza todos os modificadores (FOR, DES, COST, INT, PRE) e a CA
export function updateMods(attrIds = ["FOR", "DES", "COST", "INT", "PRE"]) {
    attrIds.forEach(id => {
        const val = $(`#attr${id}`).value;
        $(`#mod${id}`).textContent = formatSigned(modFromAttr(val));
    });
    
    updateCA();
    updateVida(); // Re-calcula a vida (embora a lógica seja mínima, é bom manter)
    updateEnergiaAmaldicoada(); // Re-calcula energia se mudar INT/PRE
    
    // Re-renderiza as perícias, pois os modificadores de atributos mudaram
    renderPericias($("#tblPericias")); 
}

// Calcula e atualiza a CA (Classe de Armadura)
export function updateCA() {
    const des = modFromAttr($("#attrDES").value);
    const caOutros = $("#caOutros");
    const outros = Number(caOutros.value || 0);
    
    $("#caDes").textContent = formatSigned(des);
    
    const caTotal = 10 + des + outros;
    $("#caTotal").textContent = caTotal;
}

// Atualiza o nível de perícia, metade do nível e bônus de treino
export function updateHalfLevel() {
    const levelInput = $("#level");
    const nivel = Number(levelInput.value || 0);
    
    // ATENÇÃO: Corrigindo IDs para os novos elementos HTML do painel de Perícias
    const halfLevelDisplay = $("#halfLevelDisplay");
    const trainBonusDisplay = $("#trainBonusDisplay");
    
    // O nível das Perícias deve seguir o nível principal
    const levelPericiaInput = $("#levelPericia");
    if (levelPericiaInput) levelPericiaInput.value = nivel;

    // Atualiza os campos calculados
    if (halfLevelDisplay) halfLevelDisplay.value = Math.floor(nivel / 2);
    const trainBonus = trainBonusByLevel(nivel);
    if (trainBonusDisplay) trainBonusDisplay.value = trainBonus;
    
    // Re-renderiza as perícias, pois o nível/bônus de treino mudou
    renderPericias($("#tblPericias"));
}

// Calcula o valor total de uma perícia
// Nota: Esta função é usada em 'render.js' (que ainda não foi enviado)
export function getPericiaTotal(nome, atr) {
    const baseMod = modFromAttr($(`#attr${atr}`).value);
    const outros = Number($(`#perOutros-${nome}`).value || 0);
    const treinado = $(`#perTreino-${nome}`).checked;
    const lvl = Number($("#level").value || 1);

    let total = baseMod + outros;
    if (treinado) total += trainBonusByLevel(lvl);

    return total;
}