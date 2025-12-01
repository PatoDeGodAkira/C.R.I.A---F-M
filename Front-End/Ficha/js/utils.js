/*
    utils.js - Funções de utilidade e helpers
*/

// Funções de utilidade
export const $ = (q) => document.querySelector(q);
export const $$ = (q) => Array.from(document.querySelectorAll(q));
export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

// Converte um valor de atributo para modificador
export const modFromAttr = (n) => Math.floor((Number(n || 0) - 10) / 2);

// Calcula o bônus de treino por nível
export function trainBonusByLevel(n) {
    n = Number(n || 0);
    if (n >= 20) return 6;
    if (n >= 11) return 5;
    if (n >= 10) return 4;
    if (n >= 5) return 3;
    return 2;
}

// Cria uma notificação "toast"
export function toast(html) {
    const box = $("#toast");
    const el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = html;
    box.appendChild(el);
    setTimeout(() => {
        el.remove();
    }, 6000);
}

// Adiciona o sinal de + ou -
export function formatSigned(n) {
    n = Number(n || 0);
    return (n >= 0 ? "+" : "") + n;
}

// Analisa uma expressão de dado "xDy"
export function parseDice(expr) {
    const m = String(expr).trim().match(/^(\d+)\s*[dD]\s*(\d+)$/);
    if (!m) return null;
    const count = Math.max(1, parseInt(m[1], 10));
    const sides = Math.max(1, parseInt(m[2], 10));
    return { count, sides };
}

// Rola um dado de N lados
export function rollDie(sides) {
    return Math.floor(Math.random() * sides) + 1;
}

// Rola X dados de Y lados
export function rollXdY(count, sides) {
    return Array.from({ length: count }, () => rollDie(sides));
}

// Exibe o resultado da rolagem no toast
export function showRollToast(results, mode, bonus = 0, title = "Rolagem") {
    const best = Math.max(...results);
    const sum = results.reduce((a, b) => a + b, 0);
    const main = (mode === "best" ? best : sum) + Number(bonus || 0);

    const formattedResults = results.map(v => v === best ? `<b>${v}</b>` : `<span class="muted">${v}</span>`).join(" · ");
    toast(`
        <div><b>${title}</b></div>
        <div style="margin-top:6px">Resultados: ${formattedResults}</div>
        <div style="margin-top:6px"><b>Total:</b> ${main}</div>
    `);
}