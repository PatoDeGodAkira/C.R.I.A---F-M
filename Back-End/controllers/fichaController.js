// Back-End/controllers/fichaController.js

// 🚨 IMPORTAÇÕES ESSENCIAIS
const db = require('../db'); // Pool de conexões do MySQL
const FichaService = require('../services/FichaService'); // Importa o Service

// Nota: O FIELD_MAP e a função save estão definidos no FichaService e não precisam
// estar aqui, mas estou mantendo seu código original (apenas a função save)
// para compatibilidade, enquanto chamo o Service para listagem e exclusão.

// Mapeamento dos campos (Mantido para a função save interna, idealmente deve ser removido)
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
     * 🚨 NOTA: Este método deveria estar dentro do FichaService.js.
     * Estou mantendo-o aqui para evitar conflito com a estrutura que você me enviou.
     * @param {object} fichaData Dados da ficha vindos do Front-end
     * @param {object} connection Conexão ativa do MySQL
     * @param {number} userId ID do usuário logado (usado apenas no INSERT)
     * @returns {number} O ID da ficha salva/atualizada.
     */
    static async save(fichaData, connection, userId) {
        let fichaId = (typeof fichaData.id === 'string' && fichaData.id !== '') ? parseInt(fichaData.id) : null;
        const isUpdate = !!fichaId && fichaId !== 0;
        
        const dataForSQL = {}; 
        
        // Mapeamento dos campos e forçando números para atributos
        Object.keys(FIELD_MAP).forEach(key => {
            const value = fichaData[key];
            if (['level', 'attrFOR', 'attrDES', 'attrCOST', 'attrINT', 'attrPRE', 'moveM', 'vidaMax', 'vidaAtual', 'sanMax', 'sanAtual', 'eneMax', 'eneAtual', 'caOutros'].includes(key)) {
                dataForSQL[FIELD_MAP[key]] = (value === null || value === undefined || isNaN(value) || value === '') ? 0 : Number(value);
            } else {
                dataForSQL[FIELD_MAP[key]] = value || null;
            }
        });

        // 1. LÓGICA DA TABELA PRINCIPAL (fichas)
        if (!isUpdate) {
            // INSERT (Nova Ficha)
            dataForSQL.user_id = userId; // user_id apenas na criação
            dataForSQL.data_criacao = new Date(); 
            
            const columns = Object.keys(dataForSQL);
            const values = Object.values(dataForSQL);

            const placeholders = columns.map(() => '?').join(', ');
            const [result] = await connection.query(
                `INSERT INTO fichas (${columns.join(', ')}) VALUES (${placeholders})`,
                values
            );
            fichaId = result.insertId;

        } else {
            // UPDATE (Ficha Existente)
            
            // Remove o user_id (se existiu) e a data_criacao do update (eles não devem ser alterados)
            delete dataForSQL.user_id; 
            delete dataForSQL.data_criacao;

            const updateColumns = Object.keys(dataForSQL);
            const updateValues = Object.values(dataForSQL);

            if (updateColumns.length === 0) {
                console.log(`DEBUG: Nenhum campo para atualizar na tabela principal ficha_id: ${fichaId}`);
            } else {
                const updateSet = updateColumns.map(col => `${col} = ?`).join(', ');
                const queryValues = [...updateValues, fichaId]; 

                const [result] = await connection.query(
                    `UPDATE fichas SET ${updateSet} WHERE ficha_id = ?`,
                    queryValues
                );

                if (result.affectedRows === 0) {
                    throw new Error("Ficha não encontrada.");
                }
            }
        }

        // 2. LÓGICA DE ATAQUES (fichas_ataques)
        // 💡 NOTA: O FichaService lida com a lógica de ataques/perícias. 
        // Se você usar o FichaService.save(), você não precisa replicar essa lógica aqui.
        // Já que seu código original está aqui, mantive o padrão.
        try {
            console.log(`DEBUG: Tentando atualizar ataques para ficha ID ${fichaId}.`);
            await connection.query('DELETE FROM fichas_ataques WHERE ficha_id = ?', [fichaId]);
            
            if (fichaData.attacks && fichaData.attacks.length > 0) {
                const attackValues = fichaData.attacks.map(atk => [
                    fichaId, atk.name, atk.type, atk.damage, atk.bonus, atk.crit
                ]);
                const safeAttackValues = attackValues.map(arr => arr.map(val => val === undefined || val === null ? '' : val));

                const [insertAttackResult] = await connection.query(
                    `INSERT INTO fichas_ataques (ficha_id, nome_ataque, tipo_ataque, dano, bonus, critico) VALUES ?`,
                    [safeAttackValues]
                );
                console.log(`DEBUG: ${insertAttackResult.affectedRows} ataques inseridos com sucesso.`);
            } else {
                console.log(`DEBUG: Nenhum ataque para inserir.`);
            }
        } catch (error) {
            // Este console.error vai mostrar o erro do MySQL
            console.error(`❌ ERRO FATAL ao salvar Ataques para ficha ${fichaId}:`, error.message);
            // Relança o erro para que a transação possa ser revertida no updateFicha
            throw new Error(`Falha ao salvar ataques: ${error.message}`); 
        }

        // 3. LÓGICA DE PERÍCIAS (fichas_pericias)
        try {
            console.log(`DEBUG: Tentando atualizar perícias para ficha ID ${fichaId}.`);
            await connection.query('DELETE FROM fichas_pericias WHERE ficha_id = ?', [fichaId]);
            
            if (fichaData.pericias && fichaData.pericias.length > 0) {
                // 💡 CORREÇÃO: Usar o nome do campo correto (`outros_bonus`)
                const periciaValues = fichaData.pericias.map(p => [
                    fichaId, p.nome, p.treinado ? 1 : 0, p.outros || 0 
                ]);
                
                const [insertPericiaResult] = await connection.query(
                    `INSERT INTO fichas_pericias (ficha_id, nome_pericia, treinado, outros_bonus) VALUES ?`,
                    [periciaValues]
                );
                console.log(`DEBUG: ${insertPericiaResult.affectedRows} perícias inseridas com sucesso.`);
            } else {
                 console.log(`DEBUG: Nenhuma perícia para inserir.`);
            }
        } catch (error) {
            // Este console.error vai mostrar o erro do MySQL
            console.error(`❌ ERRO FATAL ao salvar Perícias para ficha ${fichaId}:`, error.message);
            // Relança o erro para que a transação possa ser revertida no updateFicha
            throw new Error(`Falha ao salvar perícias: ${error.message}`); 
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
            // MOCK de userId. Ajuste conforme sua lógica de autenticação.
            const userId = req.userId || 1; 
            
            connection = await db.getConnection();
            await connection.beginTransaction(); 
            
            const fichaId = await FichaController.save(req.body, connection, userId); // Chama o save interno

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
            const userId = req.userId || 1; 
            const fichaData = { ...req.body, id: fichaId };

            connection = await db.getConnection();
            await connection.beginTransaction(); 
            
            await FichaController.save(fichaData, connection, userId); // Chama o save interno

            await connection.commit(); 
            connection.release();
            res.status(200).json({ message: 'Ficha atualizada com sucesso.', id: fichaId });

        } catch (error) {
            console.error('❌ ERRO AO ATUALIZAR FICHA (CONTROLADOR):', error.message);
            if (connection) {
                await connection.rollback(); 
                connection.release();
            }
            // Verifica o erro para retornar o status correto
            const statusCode = error.message.includes("Ficha não encontrada") ? 404 : 500;
            res.status(statusCode).json({ error: 'Erro interno ao atualizar a ficha.', details: error.message });
        }
    }


    /**
     * Lista TODAS as fichas do banco de dados, aplicando filtros de busca.
     * Rota: GET /api/fichas?nome=...&classe=...&level=...
     */
    static async listAllFichas(req, res) {
        try {
            // 💡 MUDANÇA CRÍTICA: Captura os parâmetros de busca da query string.
            // O Front-End envia, por exemplo: req.query = { nome: 'Fulano', classe: 'Mago' }
            const filters = req.query; 

            // 🚀 Delega a lógica de busca dinâmica (com filtros) para o Service
            const fichas = await FichaService.listAllFichas(db, filters);
            
            res.status(200).json(fichas);
        } catch (error) {
            console.error('Erro ao listar fichas com filtros:', error);
            res.status(500).json({ error: 'Erro interno ao listar fichas.', details: error.message });
        }
    }

    /**
     * Carrega uma ficha específica.
     * Usada na rota GET /api/fichas/:id.
     */
    static async loadFicha(req, res) {
        const fichaId = parseInt(req.params.id);
        if (isNaN(fichaId)) {
            return res.status(400).json({ error: 'ID da ficha inválido.' });
        }
    
        try {
            // 🚀 Delega a lógica de carregamento completo para o Service
            const fichaCompleta = await FichaService.loadFicha(fichaId, db);
            
            if (!fichaCompleta) {
                return res.status(404).json({ error: 'Ficha não encontrada.' });
            }
            
            res.status(200).json(fichaCompleta);
    
        } catch (error) {
            console.error('Erro ao carregar ficha:', error);
            res.status(500).json({ error: 'Erro interno ao carregar a ficha.', details: error.message });
        }
    }

    /**
     * Deleta uma ficha específica.
     * Usada na rota DELETE /api/fichas/:id.
     */
    static async deleteFicha(req, res) {
        const fichaId = parseInt(req.params.id);
        if (isNaN(fichaId)) {
            return res.status(400).json({ error: 'ID da ficha inválido.' });
        }
        
        let connection;
        try {
            // 🚀 Delega a lógica de exclusão (com limpeza de dados relacionados) para o Service
            connection = await db.getConnection();
            await connection.beginTransaction(); 

            const deleted = await FichaService.deleteFicha(fichaId, connection);
            
            await connection.commit(); 
            connection.release();

            if (deleted) {
                res.status(200).json({ message: 'Ficha deletada com sucesso.' });
            } else {
                res.status(404).json({ error: 'Ficha não encontrada.' });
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