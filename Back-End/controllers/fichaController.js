// Back-End/controllers/fichaController.js

const db = require('../db'); // Pool de conexões do MySQL

const FIELD_MAP = {
    nomePersonagem: 'nome_personagem', nomeJogador: 'nome_jogador', level: 'nivel',
    attrFOR: 'FORCA', attrDES: 'DESTREZA', attrCOST: 'COST', attrINT: 'INTELIGENCIA', attrPRE: 'PRESENCA',
    moveM: 'MOVIMENTO', vidaMax: 'PV_MAX', vidaAtual: 'PV_ATUAL', sanMax: 'SAN_MAX', sanAtual: 'SAN_ATUAL',
    eneMax: 'PE_MAX', eneAtual: 'PE_ATUAL', caOutros: 'CA_OUTROS', extraNome: 'extra_nome', extraValor: 'extra_valor',
    descricaoTxt: 'historia', imagemUrl: 'link_foto', origem: 'origem', origemOutro: 'origem_outro',
    origemHerdado: 'origem_herdado', herdadoOutro: 'herdado_outro', classe: 'classe', multiclasse: 'multiclase',
    protecao: 'protecao', resistencias: 'resistencias', proficiencias: 'proficiencias',
};

class FichaController {

    /**
     * Método principal para Salvar/Atualizar dados da ficha no banco.
     * @param {object} fichaData Dados da ficha vindos do Front-end
     * @param {object} connection Conexão ativa do MySQL
     * @param {number} userId ID do usuário logado, obtido via req.userId
     * @returns {number} O ID da ficha salva/atualizada.
     */
    static async save(fichaData, connection, userId) {
        let fichaId = (typeof fichaData.id === 'string' && fichaData.id !== '') ? parseInt(fichaData.id) : null;
        const isUpdate = !!fichaId && fichaId !== 0;
        
        const dataForSQL = { user_id: userId }; 
        
        // Mapeamento dos campos e forçando números para atributos
        Object.keys(FIELD_MAP).forEach(key => {
            const value = fichaData[key];
            if (['level', 'attrFOR', 'attrDES', 'attrCOST', 'attrINT', 'attrPRE', 'moveM', 'vidaMax', 'vidaAtual', 'sanMax', 'sanAtual', 'eneMax', 'eneAtual', 'caOutros'].includes(key)) {
                dataForSQL[FIELD_MAP[key]] = (value === null || value === undefined || isNaN(value) || value === '') ? 0 : Number(value);
            } else {
                dataForSQL[FIELD_MAP[key]] = value || null;
            }
        });

        const columns = Object.keys(dataForSQL);
        const values = Object.values(dataForSQL);

        // 1. LÓGICA DA TABELA PRINCIPAL (fichas)
        if (!isUpdate) {
            // INSERT (Nova Ficha)
            dataForSQL.data_criacao = new Date(); 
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
            // Inclui fichaId e userId como critérios de WHERE para garantir posse
            const updateValues = [...values, fichaId, userId]; 

            const [result] = await connection.query(
                `UPDATE fichas SET ${updateSet} WHERE ficha_id = ? AND user_id = ?`,
                updateValues
            );

            if (result.affectedRows === 0) {
                throw new Error("Ficha não encontrada ou não pertence ao usuário logado.");
            }
        }

        // 2. LÓGICA DE ATAQUES (fichas_ataques)
        await connection.query('DELETE FROM fichas_ataques WHERE ficha_id = ?', [fichaId]);
        if (fichaData.attacks && fichaData.attacks.length > 0) {
            const attackValues = fichaData.attacks.map(atk => [
                fichaId, atk.name, atk.type, atk.damage, atk.bonus, atk.crit
            ]);
            const safeAttackValues = attackValues.map(arr => arr.map(val => val === undefined || val === null ? '' : val));

            await connection.query(
                `INSERT INTO fichas_ataques (ficha_id, nome_ataque, tipo_ataque, dano, bonus, critico) VALUES ?`,
                [safeAttackValues]
            );
        }

        // 3. LÓGICA DE PERÍCIAS (fichas_pericias)
        await connection.query('DELETE FROM fichas_pericias WHERE ficha_id = ?', [fichaId]);
        if (fichaData.pericias && fichaData.pericias.length > 0) {
            const periciaValues = fichaData.pericias.map(p => [
                fichaId, p.nome, p.treinado ? 1 : 0, p.outros || 0
            ]);
            await connection.query(
                `INSERT INTO fichas_pericias (ficha_id, nome_pericia, treinado, outros_bonus) VALUES ?`,
                [periciaValues]
            );
        }

        return fichaId;
    }
    
    // =================================================================
    // MÉTODOS DE ROTA EXPRESS (Onde a requisição do Front-end bate)
    // =================================================================

    /**
     * Lida com a requisição POST (Nova Ficha).
     * Rota: POST /api/fichas
     */
    static async createFicha(req, res) {
        let connection;
        try {
            const userId = req.userId; // ID do usuário injetado pelo middleware
            
            connection = await db.getConnection();
            await connection.beginTransaction(); 
            
            const fichaId = await FichaController.save(req.body, connection, userId);

            await connection.commit(); 
            connection.release();
            res.status(201).json({ message: 'Ficha criada com sucesso.', id: fichaId });

        } catch (error) {
            console.error('❌ ERRO AO CRIAR FICHA (CONTROLADOR):', error.message);
            if (connection) {
                await connection.rollback(); 
                connection.release();
            }
            res.status(500).json({ error: 'Erro interno ao criar a ficha.', details: error.message });
        }
    }

    /**
     * Lida com a requisição PUT (Atualizar Ficha).
     * Rota: PUT /api/fichas/:id
     */
    static async updateFicha(req, res) {
        const fichaId = parseInt(req.params.id);
        if (isNaN(fichaId)) {
            return res.status(400).json({ error: 'ID da ficha inválido.' });
        }

        let connection;
        try {
            const userId = req.userId; // ID do usuário injetado pelo middleware
            const fichaData = { ...req.body, id: fichaId };

            connection = await db.getConnection();
            await connection.beginTransaction(); 
            
            await FichaController.save(fichaData, connection, userId);

            await connection.commit(); 
            connection.release();
            res.status(200).json({ message: 'Ficha atualizada com sucesso.', id: fichaId });

        } catch (error) {
            console.error('❌ ERRO AO ATUALIZAR FICHA (CONTROLADOR):', error.message);
            if (connection) {
                await connection.rollback(); 
                connection.release();
            }
            const statusCode = error.message.includes("Ficha não encontrada") ? 403 : 500;
            res.status(statusCode).json({ error: 'Erro interno ao atualizar a ficha.', details: error.message });
        }
    }


    /**
     * ✅ CORRIGIDO: Lista todas as fichas para o usuário logado.
     * Usada na rota GET /api/fichas.
     */
    static async listAllFichas(req, res) {
        try {
            // 🔑 Usamos o ID do usuário injetado pelo middleware para filtrar as fichas
            const userId = req.userId;
            
            // A query busca apenas as fichas onde o user_id é o ID do usuário logado
            const [rows] = await db.query(
                `SELECT ficha_id AS id, nome_personagem, origem, link_foto FROM fichas WHERE user_id = ?`,
                [userId] // Passa o userId como parâmetro seguro
            ); 
            
            // O Front-end espera um array de objetos. Se não houver fichas, retorna um array vazio.
            res.status(200).json(rows);
        } catch (error) {
            console.error('Erro ao listar fichas:', error);
            res.status(500).json({ error: 'Erro interno ao listar fichas.', details: error.message });
        }
    }

    /**
     * ✅ CORRIGIDO: Carrega uma ficha específica para o usuário logado.
     * Usada na rota GET /api/fichas/:id.
     */
    static async loadFicha(req, res) {
        const fichaId = parseInt(req.params.id);
        if (isNaN(fichaId)) {
            return res.status(400).json({ error: 'ID da ficha inválido.' });
        }
    
        try {
            // 🔑 Usamos o ID do usuário injetado pelo middleware
            const userId = req.userId; 
            
            // A busca garante que a ficha_id e o user_id correspondam
            const [fichaRows] = await db.query('SELECT * FROM fichas WHERE ficha_id = ? AND user_id = ?', [fichaId, userId]);
            if (fichaRows.length === 0) {
                return res.status(404).json({ error: 'Ficha não encontrada ou não pertence ao usuário logado.' });
            }
            
            const ficha = fichaRows[0];
            const [attacks] = await db.query('SELECT nome_ataque AS name, tipo_ataque AS type, dano, bonus, critico FROM fichas_ataques WHERE ficha_id = ?', [fichaId]);
            const [pericias] = await db.query('SELECT nome_pericia AS nome, treinado, outros_bonus AS outros FROM fichas_pericias WHERE ficha_id = ?', [fichaId]);

            // Mapeamento de volta para camelCase do Front-end
            const fichaCompleta = {
                id: ficha.ficha_id, 
                nomePersonagem: ficha.nome_personagem, nomeJogador: ficha.nome_jogador, level: ficha.nivel, 
                attrFOR: ficha.FORCA, attrDES: ficha.DESTREZA, attrCOST: ficha.COST, attrINT: ficha.INTELIGENCIA, attrPRE: ficha.PRESENCA, 
                moveM: ficha.MOVIMENTO, vidaMax: ficha.PV_MAX, vidaAtual: ficha.PV_ATUAL, sanMax: ficha.SAN_MAX, sanAtual: ficha.SAN_ATUAL, 
                eneMax: ficha.PE_MAX, eneAtual: ficha.PE_ATUAL, caOutros: ficha.CA_OUTROS, extraNome: ficha.extra_nome, extraValor: ficha.extra_valor, 
                descricaoTxt: ficha.historia, imagemUrl: ficha.link_foto, origem: ficha.origem, origemOutro: ficha.origem_outro,
                origemHerdado: ficha.origem_herdado, herdadoOutro: ficha.herdado_outro, classe: ficha.classe, multiclasse: ficha.multiclase,
                protecao: ficha.protecao, resistencias: ficha.resistencias, proficiencias: ficha.proficiencias,
                attacks: attacks.map(a => ({ name: a.nome_ataque, type: a.tipo_ataque, damage: a.dano, bonus: a.bonus, crit: a.critico })),
                pericias: pericias,
            };

            res.status(200).json(fichaCompleta);
    
        } catch (error) {
            console.error('Erro ao carregar ficha:', error);
            res.status(500).json({ error: 'Erro interno ao carregar a ficha.', details: error.message });
        }
    }

    /**
     * Deleta uma ficha específica. Usada na rota DELETE /api/fichas/:id.
     */
    static async deleteFicha(req, res) {
        const fichaId = parseInt(req.params.id);
        if (isNaN(fichaId)) {
            return res.status(400).json({ error: 'ID da ficha inválido.' });
        }
        
        let connection;
        try {
            const userId = req.userId;
            connection = await db.getConnection();
            await connection.beginTransaction(); 
            
            // Deleta a ficha apenas se ela pertencer ao usuário logado
            const [result] = await connection.query('DELETE FROM fichas WHERE ficha_id = ? AND user_id = ?', [fichaId, userId]);
            
            await connection.commit(); 
            connection.release();

            if (result.affectedRows > 0) {
                res.status(200).json({ message: 'Ficha deletada com sucesso.' });
            } else {
                res.status(404).json({ error: 'Ficha não encontrada ou não pertence ao usuário logado.' });
            }
        } catch (error) {
            console.error('Erro ao deletar ficha:', error);
            if (connection) {
                await connection.rollback();
                connection.release();
            }
            res.status(500).json({ error: 'Erro interno ao deletar a ficha.', details: error.message });
        }
    }
}

module.exports = FichaController;