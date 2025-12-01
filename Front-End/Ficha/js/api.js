// Front-End/js/api.js

const API_BASE_URL = 'http://localhost:3001/api';

/**
 * 💡 NOVO MÉTODO: Função que busca o token JWT no localStorage.
 * O Front-End deve salvar o token no login/registro assim: 
 * localStorage.setItem('jwt_token', data.token);
 */
const getAuthHeaders = () => {
    const token = localStorage.getItem('jwt_token');
    if (token) {
        return {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}` // ANEXA O TOKEN AQUI
        };
    }
    return {
        'Content-Type': 'application/json'
    };
};

/**
 * Função genérica para realizar chamadas API.
 * @param {string} endpoint - O caminho da API (ex: '/fichas' ou '/auth/login').
 * @param {string} method - O método HTTP (GET, POST, PUT, DELETE).
 * @param {object} data - Dados a serem enviados no corpo da requisição (POST/PUT).
 * @param {boolean} requiresAuth - Indica se deve adicionar o cabeçalho de autenticação.
 */
export const apiFetch = async (endpoint, method = 'GET', data = null, requiresAuth = true) => {
    const url = `${API_BASE_URL}${endpoint}`;
    
    // Escolhe os headers com ou sem autenticação
    const headers = requiresAuth ? getAuthHeaders() : { 'Content-Type': 'application/json' };

    const config = {
        method,
        headers,
        body: data ? JSON.stringify(data) : null,
    };

    try {
        const response = await fetch(url, config);

        // Se a resposta for 401 ou 403, forçar logout/redirecionar (opcional, mas bom)
        if (response.status === 401 || response.status === 403) {
            console.error('🚫 Autenticação Falhou ou Token Inválido/Expirado.');
            // Implemente aqui o redirecionamento para o login, se necessário
            // window.location.href = '/login.html';
        }

        if (!response.ok) {
            // Tenta ler o corpo da resposta para obter o erro detalhado do servidor
            const errorBody = await response.json().catch(() => ({ 
                error: `Erro do servidor (${response.status})`, 
                details: 'Resposta não é um JSON válido.' 
            }));
            
            // Lança um erro personalizado com os detalhes do servidor
            throw new Error(`Erro do servidor (${response.status}): ${errorBody.details || errorBody.error}`);
        }

        // Se o método for DELETE e não houver conteúdo, retorna sucesso sem tentar JSON
        if (method === 'DELETE' && response.status === 204) {
            return { message: 'Deletado com sucesso' };
        }
        
        // Tenta retornar o JSON da resposta. Retorna um objeto vazio se a resposta for 204 (No Content)
        const text = await response.text();
        return text ? JSON.parse(text) : {};

    } catch (error) {
        console.error(`Erro na chamada API (${method} ${endpoint}):`, error);
        // Garante que a exceção seja propagada para o código de chamada (ex: saveFicha)
        throw error;
    }
};

// ===============================================
// Funções de Ficha - USAM requiresAuth = true
// ===============================================

/**
 * Salva ou atualiza uma ficha.
 * @param {object} fichaData - Dados da ficha.
 */
export const saveFicha = async (fichaData) => {
    console.log('Dados da Ficha Coletados:', fichaData);
    if (fichaData.id && fichaData.id !== 0) {
        // UPDATE (PUT)
        const endpoint = `/fichas/${fichaData.id}`;
        console.log('API CHAMADA: PUT', endpoint);
        return apiFetch(endpoint, 'PUT', fichaData);
    } else {
        // CREATE (POST)
        const endpoint = '/fichas';
        console.log('API CHAMADA: POST', endpoint);
        return apiFetch(endpoint, 'POST', fichaData);
    }
};

/**
 * ✅ FUNÇÃO CHAVE: Lista todas as fichas do usuário logado.
 */
export const listAllFichas = () => {
    console.log('API CHAMADA: GET /fichas (Listagem)');
    // Deve usar requiresAuth=true para pegar apenas as fichas do usuário
    return apiFetch('/fichas', 'GET', null, true); 
};

/**
 * Carrega uma ficha específica.
 */
export const loadFicha = (fichaId) => {
    console.log(`API CHAMADA: GET /fichas/${fichaId}`);
    return apiFetch(`/fichas/${fichaId}`, 'GET');
};

/**
 * Deleta uma ficha.
 */
export const deleteFicha = (fichaId) => {
    console.log(`API CHAMADA: DELETE /fichas/${fichaId}`);
    return apiFetch(`/fichas/${fichaId}`, 'DELETE');
};

// ===============================================
// Funções de Autenticação - USAM requiresAuth = false
// ===============================================

export const registerUser = (data) => {
    return apiFetch('/auth/register', 'POST', data, false); // Não requer auth
};

export const loginUser = (data) => {
    return apiFetch('/auth/login', 'POST', data, false); // Não requer auth
};