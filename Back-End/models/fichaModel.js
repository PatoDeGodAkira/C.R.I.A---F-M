const db = require('../db');

const FichaModel = {
    /**
     * Inicia uma transação, cria a ficha principal e tenta salvar os dados relacionados (perícias).
     * @param {object} dadosFicha - Dados principais da ficha.
     * @param {Array<object>} pericias - Lista de perícias a serem salvas.
     * @returns {Promise<number>} O ID da ficha criada.
     */
    async createFicha(dadosFicha, pericias) {
        let connection;
        try {
            connection = await db.getConnection();
            await connection.beginTransaction();

            // 1. Inserir a Ficha Principal
            const sqlFicha = `
                INSERT INTO fichas (
                    nomePersonagem, nomeJogador, level, classe, multClasse,
                    origem, origemOutra, descricaoTxt, imagemUrl, attrFOR, attrDES,
                    attrCON, attrINT, attrSAB, attrCAR, pvMax, pvAtual, 
                    peMax, peAtual, sanMax, sanAtual, eneMax, eneAtual, 
                    caOutros, extraValor, protecao, resistencias, proficiencias, 
                    movimento, id_usuario
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `;

            const valuesFicha = [
                dadosFicha.nomePersonagem, dadosFicha.nomeJogador, dadosFicha.level, dadosFicha.classe, dadosFicha.multClasse,
                dadosFicha.origem, dadosFicha.origemOutra, dadosFicha.descricaoTxt, dadosFicha.imagemUrl, dadosFicha.attrFOR, dadosFicha.attrDES,
                dadosFicha.attrCON, dadosFicha.attrINT, dadosFicha.attrSAB, dadosFicha.attrCAR, dadosFicha.pvMax, dadosFicha.pvAtual, 
                dadosFicha.peMax, dadosFicha.peAtual, dadosFicha.sanMax, dadosFicha.sanAtual, dadosFicha.eneMax, dadosFicha.eneAtual, 
                dadosFicha.caOutros, dadosFicha.extraValor, dadosFicha.protecao, dadosFicha.resistencias, dadosFicha.proficiencias, 
                dadosFicha.movimento, dadosFicha.id_usuario // id_usuario vindo do Controller
            ];

            const [resultFicha] = await connection.query(sqlFicha, valuesFicha);
            // Assumimos que a chave primária da tabela 'fichas' é 'ficha_id' ou 'id'
            const fichaId = resultFicha.insertId;

            // 2. Inserir as Perícias (Se existirem) usando a nova função
            if (pericias && pericias.length > 0) {
                await FichaModel.savePericias(fichaId, pericias, connection);
            }

            // 3. Commit da Transação
            await connection.commit();
            
            return fichaId;

        } catch (error) {
            // Rollback em caso de erro na ficha ou nas perícias
            if (connection) {
                await connection.rollback();
            }
            console.error('Erro ao criar ficha e perícias:', error);
            throw error;
        } finally {
            if (connection) {
                connection.release();
            }
        }
    },
    
    /**
     * Salva ou atualiza as perícias de uma ficha (dentro de uma transação).
     * Usa a tabela 'fichas_pericias' e as colunas 'nome_pericia', 'treinado', 'outros_bonus'.
     * @param {number} fichaId - ID da ficha principal.
     * @param {Array<object>} pericias - Lista de perícias ({nome, treinado, outros_bonus}).
     * @param {object} connection - Conexão de transação do MySQL.
     * @returns {Promise<void>}
     */
    async savePericias(fichaId, pericias, connection) {
        if (!pericias || pericias.length === 0) {
            return;
        }

        // 1. Deletar as perícias antigas para simplificar a atualização (re-inserção)
        // Usando o nome da tabela do seu SQL: fichas_pericias
        const sqlDelete = 'DELETE FROM fichas_pericias WHERE ficha_id = ?';
        await connection.query(sqlDelete, [fichaId]);

        // 2. SQL para inserção em massa. 
        // As colunas devem bater com os dados que virão do Front-End.
        const sqlInsert = 'INSERT INTO fichas_pericias (ficha_id, nome_pericia, treinado, outros_bonus) VALUES ?';
        
        // Mapeia o array de objetos para um array de arrays, na ordem correta das colunas
        const values = pericias.map(p => [
            fichaId, 
            p.nome, 
            p.treinado ? 1 : 0, // MySQL armazena BOOLEAN como 1 ou 0
            p.outros_bonus
        ]);

        // 3. Executa a inserção em massa
        await connection.query(sqlInsert, [values]);
    },

    // ----------------------------------------------------
    // Outras funções CRUD (A serem desenvolvidas)
    // ----------------------------------------------------
    // ... Funções listAllFichas, loadFicha, updateFicha, deleteFicha permanecem inalteradas
    async loadFicha(id) {
        const sql = 'SELECT * FROM fichas WHERE id = ?';
        const [rows] = await db.query(sql, [id]);
        return rows[0];
    },

    async updateFicha(id, dadosFicha) {
        console.log('Update Ficha not yet implemented.');
        return { message: 'Update not implemented' };
    },

    async deleteFicha(id) {
        console.log('Delete Ficha not yet implemented.');
        return { message: 'Delete not implemented' };
    },

    async listAllFichas() {
        const sql = 'SELECT id, nomePersonagem, nomeJogador, level, classe FROM fichas';
        const [rows] = await db.query(sql);
        return rows;
    }
};

module.exports = FichaModel;