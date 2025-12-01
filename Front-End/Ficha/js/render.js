/*
    render.js - Funções para renderizar partes da ficha
*/
// ATENÇÃO: getPericiaTotal é um CALCULO e deve ser importado de calculations.js
import { $, showRollToast, rollXdY, parseDice, formatSigned, toast } from "./utils.js";
import { getPericiaTotal } from "./calculations.js"; // Importa o cálculo real

// A lista de perícias base (imutável)
export const periciasBase = [
    ["Acrobacia", "DES"], ["Adestramento", "PRE"], ["Artes", "PRE"], ["Atletismo", "FOR"], ["Atualidades", "INT"],
    ["Ciências", "INT"], ["Crime", "DES"], ["Diplomacia", "PRE"], ["Enganação", "PRE"], ["Fortitude", "COST"],
    ["Furtividade", "DES"], ["Iniciativa", "DES"], ["Intimidação", "PRE"], ["Intuição", "PRE"], ["Investigação", "INT"],
    ["Luta", "FOR"], ["Medicina", "INT"], ["Ocultismo", "INT"], ["Percepção", "PRE"], ["Pilotagem", "DES"],
    ["Pontaria", "DES"], ["Profissão", "INT"], ["Reflexos", "DES"], ["Religião", "PRE"], ["Sobrevivência", "INT"],
    ["Tática", "INT"], ["Tecnologia", "INT"], ["Vontade", "PRE"]
];

// Mostra o overlay do Kokusen (Crítico)
export function triggerKokusenIfNeeded(results, mode) {
    // Para simplificar, consideramos "best" (melhor de N d20s) como a rolagem que pode gerar o Kokusen
    if (mode !== "best") return; 
    
    // Se a rolagem for apenas 1d20, o modo "best" é o próprio resultado.
    const best = Math.max(...results);
    
    // O Kokusen só acontece em um 20 natural em algumas rolagens importantes.
    // Usaremos a lógica de D&D/Pathfinder/Ordem (20 natural)
    if (best === 20) {
        const ov = $("#kokusenOverlay");
        if (ov) {
            ov.classList.remove("hidden");
            // Define a duração do GIF/efeito
            setTimeout(() => ov.classList.add("hidden"), 7000);
        }
    }
}

// Renderiza a lista de ataques
export function renderAttacks(attacks, attacksList) {
    if (!attacksList) return;
    attacksList.innerHTML = "";
    if (!attacks || !attacks.length) {
        attacksList.innerHTML = `<div class="placeholder">Você ainda não possui ataques</div>`;
        return;
    }
    
    attacks.forEach((a, idx) => {
        const card = document.createElement("div");
        card.className = "attack-card";
        
        // Adaptação da estrutura da card para ser mais funcional (adicionando os dados de ataque)
        card.innerHTML = `
            <div class="attack-meta">
                <div class="attack-header">
                    <b>${a.name || 'Novo Ataque'}</b>
                    <small>${a.type || 'Geral'}</small>
                </div>
                <div class="attack-details">
                    <span>Acerto: ${a.bonus || '+0'}</span>
                    <span>Dano: ${a.damage || '1d4'}</span>
                    <span>Crítico: ${a.crit || '20/x2'}</span>
                </div>
            </div>
            <div class="attack-actions">
                <button class="btn small roll-attack" data-index="${idx}"><i class='bx bx-dice-5'></i> Rolar</button>
                <button class="btn small ghost edit-attack" data-index="${idx}"><i class='bx bx-pencil'></i></button>
                <button class="btn small ghost delete-attack" data-index="${idx}"><i class='bx bx-trash'></i></button>
            </div>
        `;
        attacksList.appendChild(card);
    });
}

// Atualiza todos os valores de perícias na tabela existente
export function refreshPericias() {
    periciasBase.forEach(([nome, atr]) => {
        const spanTotal = $(`#perTotal-${nome}`);
        if (spanTotal) {
            // Usa o cálculo real do módulo calculations
            spanTotal.textContent = formatSigned(getPericiaTotal(nome, atr)); 
        }
    });
}

// Cria a tabela de perícias do zero (inclui os listeners de input no handlers.js)
export function renderPericias(perTBody, savedPericias = []) {
    if (!perTBody) return;
    perTBody.innerHTML = "";
    
    // Converte o array salvo em um mapa para fácil acesso: { "NomePericia": { treinado: true, outros: 5 } }
    const periciaMap = new Map(savedPericias.map(p => [p.nome, p]));

    periciasBase.forEach(([nome, atr]) => {
        const savedData = periciaMap.get(nome) || {};
        const isTreinado = savedData.treinado || false;
        const outrosValor = savedData.outros || 0;
        
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${nome}</td>
            <td>${atr}</td>
            <td><span id="perTotal-${nome}"></span></td>
            <td><input type="checkbox" id="perTreino-${nome}" class="pericia-checkbox" ${isTreinado ? 'checked' : ''}></td>
            <td><input type="number" id="perOutros-${nome}" value="${outrosValor}" style="width:50px" class="pericia-input"></td>
            <td><button class="btn small roll-pericia" data-nome="${nome}" data-atr="${atr}"><i class='bx bx-dice-5'></i></button></td>
        `;
        perTBody.appendChild(tr);
    });
    
    // Recalcula e exibe os totais após renderizar as linhas
    refreshPericias();
}