// Back-End/services/FichaService.js

// Mapeamento dos campos do Front-end (camelCase) para o MySQL (snake_case/UPPERCASE)
const FIELD_MAP = {
    nomePersonagem: 'nome_personagem', nomeJogador: 'nome_jogador', level: 'nivel',
    attrFOR: 'FORCA', attrDES: 'DESTREZA', attrCOST: 'COST', attrINT: 'INTELIGENCIA', attrPRE: 'PRESENCA',
    moveM: 'MOVIMENTO', vidaMax: 'PV_MAX', vidaAtual: 'PV_ATUAL', sanMax: 'SAN_MAX', sanAtual: 'SAN_ATUAL',
    eneMax: 'PE_MAX', eneAtual: 'PE_ATUAL', caOutros: 'CA_OUTROS', extraNome: 'extra_nome', extraValor: 'extra_valor',
    descricaoTxt: 'historia', imagemUrl: 'link_foto', origem: 'origem', origemOutro: 'origem_outro',
    origemHerdado: 'origem_herdado', herdadoOutro: 'herdado_outro', classe: 'classe', multiclasse: 'multiclase',
    protecao: 'protecao', resistencias: 'resistencias', proficiencias: 'proficiencias',
    // OBS: O campo 'user_id' e 'data_criacao' serão tratados diretamente no serviço
};

class FichaService {

    /**
     * Salva (INSERT) ou Atualiza (UPDATE) a ficha e seus dados relacionados.
     * @param {object} fichaData Dados da ficha vindos do Front-end
     * @param {object} connection Conexão ativa do MySQL
     */
    static async save(fichaData, connection) {
        let fichaId = (typeof fichaData.id === 'string' && fichaData.id !== '') ? parseInt(fichaData.id) : null;
        const isUpdate = !!fichaId && fichaId !== 0;
        
        // Mock de User ID (Ajuste isso se tiver lógica de autenticação real)
        const dataForSQL = { user_id: 1 }; 
        
        // Mapeamento dos campos e forçando números para atributos
        Object.keys(FIELD_MAP).forEach(key => {
            const value = fichaData[key];
            if (['level', 'attrFOR', 'attrDES', 'attrCOST', 'attrINT', 'attrPRE', 'moveM', 'vidaMax', 'vidaAtual', 'sanMax', 'sanAtual', 'eneMax', 'eneAtual', 'caOutros'].includes(key)) {
                // Força 0 se for nulo, indefinido, vazio ou não um número
                dataForSQL[FIELD_MAP[key]] = (value === null || value === undefined || isNaN(value) || value === '') ? 0 : value;
            } else {
                dataForSQL[FIELD_MAP[key]] = value || null;
            }
        });

        const columns = Object.keys(dataForSQL);
        const values = Object.values(dataForSQL);

        // 1. LÓGICA DA TABELA PRINCIPAL (fichas)
        if (!isUpdate) {
            // INSERT (Nova Ficha)
            dataForSQL.data_criacao = new Date(); // Adiciona data de criação
            columns.push('data_criacao');
            values.push(dataForSQL.data_criacao);
            
            const placeholders = columns.map(() => '?').join(', ');
            const [result] = await connection.query(
                `INSERT INTO fichas (${columns.join(', ')}) VALUES (${placeholders})`,
                values
            );
            fichaId = result.insertId;
        } else {
            // UPDATE (Ficha Existente)
            const updateSet = columns.map(col => `${col} = ?`).join(', ');
            const updateValues = [...values, fichaId]; // Valores + o ID no final

            await connection.query(
                `UPDATE fichas SET ${updateSet} WHERE ficha_id = ?`,
                updateValues
            );
        }

        // 2. LÓGICA DE ATAQUES (fichas_ataques)
        await connection.query('DELETE FROM fichas_ataques WHERE ficha_id = ?', [fichaId]);
        if (fichaData.attacks && fichaData.attacks.length > 0) {
            const attackValues = fichaData.attacks.map(atk => [
                fichaId, atk.name, atk.type, atk.damage, atk.bonus, atk.crit
            ]);
            await connection.query(
                `INSERT INTO fichas_ataques (ficha_id, nome_ataque, tipo_ataque, dano, bonus, critico) VALUES ?`,
                [attackValues]
            );
        }

        // 3. LÓGICA DE PERÍCIAS (fichas_pericias)
        await connection.query('DELETE FROM fichas_pericias WHERE ficha_id = ?', [fichaId]);
        if (fichaData.pericias && fichaData.pericias.length > 0) {
            const periciaValues = fichaData.pericias.map(p => [
                fichaId, 
                p.nome, 
                p.treinado ? 1 : 0, 
                // Garante que o valor enviado para o DB é uma string (MySQL VARCHAR/TEXT) 
                // ou 0 (se for nulo), como esperado.
                String(p.outros || '0').trim()
            ]);
            await connection.query(
                `INSERT INTO fichas_pericias (ficha_id, nome_pericia, treinado, outros_bonus) VALUES ?`,
                [periciaValues]
            );
        }

        return fichaId;
    }
    
    // --- Funções de Leitura, Listagem e Deleção ---

    /**
     * Lista todas as fichas, aplicando filtros de busca avançada se fornecidos.
     * @param {object} db Conexão ativa do MySQL
     * @param {object} filters Objeto com os filtros (ex: { nome: 'Fulano', classe: 'Guerreiro' })
     */
    static async listAllFichas(db, filters = {}) {
        let sql = `SELECT ficha_id AS id, nome_personagem, nome_jogador, classe, nivel, multiclasse, origem, link_foto FROM fichas WHERE 1=1`;
        const params = [];

        // 🚨 LÓGICA DE FILTRAGEM DINÂMICA (Adicionada para pesquisa avançada)
        
        // 1. Filtro por Nome/Palavra-chave (nome_personagem OU nome_jogador)
        if (filters.nome) {
            sql += ` AND (nome_personagem LIKE ? OR nome_jogador LIKE ?)`;
            params.push(`%${filters.nome}%`);
            params.push(`%${filters.nome}%`);
        }
        
        // 2. Filtro por Classe (classe OU multiclasse)
        if (filters.classe) {
            sql += ` AND (classe LIKE ? OR multiclasse LIKE ?)`;
            params.push(`%${filters.classe}%`);
            params.push(`%${filters.classe}%`);
        }

        // 3. Filtro por Nível Mínimo
        if (filters.level) {
            const minLevel = parseInt(filters.level);
            if (!isNaN(minLevel) && minLevel >= 1) {
                sql += ` AND nivel >= ?`;
                params.push(minLevel);
            }
        }
        
        // Adiciona ORDER BY
        sql += ` ORDER BY nome_personagem ASC`;

        console.log(`SQL de Busca: ${sql} | Parâmetros: ${params}`);

        const [rows] = await db.query(sql, params);
        return rows;
    }

    static async loadFicha(fichaId, db) {
        const [fichaRows] = await db.query('SELECT * FROM fichas WHERE ficha_id = ?', [fichaId]);
        if (fichaRows.length === 0) return null;
        
        const ficha = fichaRows[0];

        const [attacks] = await db.query('SELECT nome_ataque AS name, tipo_ataque AS type, dano, bonus, critico AS crit FROM fichas_ataques WHERE ficha_id = ?', [fichaId]);
        const [periciasRows] = await db.query('SELECT nome_pericia AS nome, treinado, outros_bonus AS outros FROM fichas_pericias WHERE ficha_id = ?', [fichaId]);
        
        // 🚨 CORREÇÃO CRÍTICA: Mapeamento e Conversão para Número
        const periciasMapeadas = periciasRows.map(p => ({
            nome: p.nome,
            treinado: p.treinado === 1, // Converte 1 para true, qualquer outro valor (0) para false
            // 💡 Agora, garantimos que o valor de 'outros' é um número
            outros: parseInt(p.outros) || 0 
        }));

        const fichaCompleta = {
            id: ficha.ficha_id, 
            nomePersonagem: ficha.nome_personagem, 
            nomeJogador: ficha.nome_jogador, 
            level: ficha.nivel, 
            attrFOR: ficha.FORCA, 
            attrDES: ficha.DESTREZA, 
            attrCOST: ficha.COST, 
            attrINT: ficha.INTELIGENCIA, 
            attrPRE: ficha.PRESENCA, 
            moveM: ficha.MOVIMENTO,
            vidaMax: ficha.PV_MAX,
            vidaAtual: ficha.PV_ATUAL,
            sanMax: ficha.SAN_MAX,
            sanAtual: ficha.SAN_ATUAL,
            eneMax: ficha.PE_MAX,
            eneAtual: ficha.PE_ATUAL,
            caOutros: ficha.CA_OUTROS,
            extraNome: ficha.extra_nome,
            extraValor: ficha.extra_valor,
            descricaoTxt: ficha.historia,
            imagemUrl: ficha.link_foto, 
            origem: ficha.origem, 
            origemOutro: ficha.origem_outro,
            origemHerdado: ficha.origem_herdado, 
            herdadoOutro: ficha.herdado_outro, 
            classe: ficha.classe, 
            multiclase: ficha.multiclase,
            protecao: ficha.protecao, 
            resistencias: ficha.resistencias, 
            proficiencias: ficha.proficiencias,
            
            attacks: attacks.map(a => ({ name: a.name, type: a.type, dano: a.dano, bonus: a.bonus, crit: a.crit })),
            pericias: periciasMapeadas, // Usa o array mapeado corretamente
        };

        return fichaCompleta;
    }

    /**
     * Deleta a ficha e todos os seus dados relacionados (ataques, perícias).
     * @param {number} fichaId ID da ficha a ser deletada
     * @param {object} db Conexão ativa do MySQL
     */
    static async deleteFicha(fichaId, db) {
        const safeId = parseInt(fichaId);
        if (isNaN(safeId) || safeId <= 0) {
            throw new Error("ID de ficha inválido para exclusão.");
        }
        
        // 1. Deleta os Ataques relacionados (limpeza de dados)
        await db.query(
            'DELETE FROM fichas_ataques WHERE ficha_id = ?', 
            [safeId]
        );
        
        // 2. Deleta as Perícias relacionadas (limpeza de dados)
        await db.query(
            'DELETE FROM fichas_pericias WHERE ficha_id = ?', 
            [safeId]
        );

        // 3. Deleta a Ficha principal
        const [result] = await db.query(
            'DELETE FROM fichas WHERE ficha_id = ?', 
            [safeId]
        );
        
        return result.affectedRows > 0;
    }
}

module.exports = FichaService;