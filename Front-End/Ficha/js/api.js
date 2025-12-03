// Front-End/js/api.js
// Este arquivo lida com todas as chamadas à API do Back-End.

const API_BASE_URL = 'http://localhost:3001/api';

// ⚠️ CONFIGURAÇÃO DE BYPASS DE AUTENTICAÇÃO (Modo Desenvolvedor)
// Mantenha IS_DEBUG_MODE como true para ignorar o login e usar o token fixo.
// MUDE para FALSE quando o sistema de login estiver funcionando.
const IS_DEBUG_MODE = false; 

// Token fixo que DEVE ser o mesmo definido no authController.js do Back-End.
const DEBUG_TOKEN = "DEBUG_TOKEN_FIXO_PARA_DESENVOLVIMENTO_12345"; 

/**
 * Retorna os cabeçalhos de autenticação, priorizando o token de debug se o modo estiver ativo.
 * @returns {Object} Os cabeçalhos HTTP necessários.
 */
const getAuthHeaders = () => {
    // 1. Prioridade: Modo Debug (Envia o cabeçalho customizado)
    if (IS_DEBUG_MODE) {
        console.warn('⚠️ Modo DEBUG ativo. Usando token fixo de bypass. O userId no Back-End será fixado em 1.');
        return {
            'Content-Type': 'application/json',
            // Envia o token fixo no cabeçalho customizado que o Middleware do Back-End reconhece
            'X-Debug-Bypass-Token': DEBUG_TOKEN
        };
    }

    // 2. Modo Normal (Envia o token JWT do localStorage)
    const token = localStorage.getItem('jwt_token');
    if (token) {
        return {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}` 
        };
    }
    
    // 3. Sem autenticação
    return { 'Content-Type': 'application/json' };
};

/**
 * Função genérica para fazer chamadas à API.
 * @param {string} endpoint - O caminho da rota (ex: '/fichas').
 * @param {string} method - O método HTTP (ex: 'GET', 'POST').
 * @param {Object} data - O corpo da requisição (para POST/PUT).
 * @param {boolean} requiresAuth - Se a rota exige autenticação (padrão true).
 * @returns {Promise<Object>} Os dados retornados da API.
 */
export const apiFetch = async (endpoint, method = 'GET', data = null, requiresAuth = true) => {
    const url = `${API_BASE_URL}${endpoint}`;
    
    // Configura os headers de autenticação se necessário
    const headers = requiresAuth ? getAuthHeaders() : { 'Content-Type': 'application/json' };

    const config = {
        method,
        headers,
        body: data ? JSON.stringify(data) : null,
    };

    try {
        const response = await fetch(url, config);

        if (response.status === 401 || response.status === 403) {
            console.error('🚫 Autenticação Falhou. Token inválido/expirado.');
            
            // Em modo DEBUG, não redireciona para evitar loops.
            if (!IS_DEBUG_MODE) {
                window.location.href = '/Login/login.html'; 
            }
            throw new Error('Sessão expirada ou não autorizada. Verifique se o modo DEBUG está ativado ou se o token real é válido.');
        }

        if (!response.ok) {
            // Tenta ler o corpo da resposta para obter mais detalhes do erro
            const errorBody = await response.json().catch(() => ({ 
                error: `Erro do servidor (${response.status})`, 
                details: 'Resposta não é um JSON válido ou servidor retornou HTML.' 
            }));
            
            throw new Error(`Erro do servidor (${response.status}): ${errorBody.details || errorBody.error || response.statusText}`);
        }

        const text = await response.text();
        // A API pode retornar 204 (No Content) em DELETE ou PUT.
        return text ? JSON.parse(text) : {}; 

    } catch (error) {
        console.error(`Erro na chamada API (${method} ${endpoint}):`, error);
        throw error;
    }
};

// ===============================================
// Funções de Ficha Específicas
// ===============================================

export const saveFicha = async (fichaData) => {
    // Cria uma cópia dos dados para não modificar o objeto original
    const dataToSend = { ...fichaData };

    if (dataToSend.id && dataToSend.id !== 0) {
        const fichaId = dataToSend.id;
        delete dataToSend.id; // Remove o ID do corpo (já está na URL)

        // Atualiza (PUT)
        return apiFetch(`/fichas/${fichaId}`, 'PUT', dataToSend);
    } else {
        // Cria (POST)
        // Garante que o ID não está no corpo se for POST (apenas por segurança)
        delete dataToSend.id; 
        return apiFetch('/fichas', 'POST', dataToSend);
    }
};

/**
 * Lista todas as fichas do usuário logado (protegida por autenticação).
 * No modo debug, o middleware do back-end ignora a autenticação.
 */
export const listAllFichas = () => {
    // Por conta do back-end ter tornado essa rota pública, podemos usar requiresAuth = false 
    // ou manter true e confiar que o middleware vai ignorar no modo debug. 
    // Vamos manter TRUE para rotas que DEVERIAM ser privadas no futuro.
    return apiFetch('/fichas', 'GET', null, true); 
};

export const loadFicha = (fichaId) => {
    return apiFetch(`/fichas/${fichaId}`, 'GET');
};

export const deleteFicha = (fichaId) => {
    return apiFetch(`/fichas/${fichaId}`, 'DELETE');
};

// ===============================================
// Funções de Autenticação (Não exigem autenticação)
// ===============================================

export const registerUser = (userData) => {
    return apiFetch('/auth/register', 'POST', userData, false);
};

export const loginUser = (loginData) => {
    return apiFetch('/auth/login', 'POST', loginData, false);
};