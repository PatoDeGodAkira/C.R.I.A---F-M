-- Criação do banco de dados geral
CREATE DATABASE IF NOT EXISTS `rpg_database`;
-- IF NOT EXISTS é bom pra não dar erro se o banco já existir.

-- Usa o banco de dados
USE `rpg_database`;

-- Tabela para armazenar as fichas dos personagens
CREATE TABLE fichas (
    ID INTEGER PRIMARY KEY auto_increment, -- ID é a chave primária e vai se autoincrementar sozinho
    nome_personagem VARCHAR(255) NOT NULL, -- O nome não pode ser nulo, é obrigatório.
    nome_jogador VARCHAR(255),
    imagem_url VARCHAR(255),
    origem VARCHAR(50),
    classe VARCHAR(50),
    multiclasse VARCHAR(50), -- Deixei pra caso o jogador tenha duas classes.
    level INTEGER,
    nex INTEGER, -- Nível de Exposição, vou precisar disso pra mecânica de sanidade.
    attrFOR INTEGER, -- Atributos principais
    attrDES INTEGER,
    attrCOST INTEGER,
    attrINT INTEGER,
    attrPRE INTEGER,
    vida_atual INTEGER,
    vida_max INTEGER,
    sanidade_atual INTEGER,
    sanidade_max INTEGER,
    energia_atual INTEGER,
    energia_max INTEGER,
    ca_outros INTEGER, -- Defesa, só o valor base
    move_m INTEGER,
    proficiencias TEXT,
    habilidades TEXT,
    descricao TEXT,
    inventario TEXT,
    arma1_nome VARCHAR(255), -- Colunas pra armas, pode ser um JSON no futuro se tiver muitas.
    arma1_dano VARCHAR(255),
    arma1_tipo VARCHAR(50),
    arma1_critico VARCHAR(50),
    arma2_nome VARCHAR(255),
    arma2_dano VARCHAR(255),
    arma2_tipo VARCHAR(50),
    arma2_critico VARCHAR(50),
    ultima_salvacao DATETIME, -- Pra saber quando a ficha foi atualizada pela última vez.
    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP -- Pra registrar a data de criação.
);

-- Mais pra frente, posso adicionar outras tabelas, tipo uma pra guardar as 'Maldições' e outra pra 'Itens' e fazer a relação com as fichas.