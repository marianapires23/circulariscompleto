// 1. CARREGAMENTO DE VARIÁVEIS DE AMBIENTE E MÓDULOS
require('dotenv').config();
const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();

// 2. MIDDLEWARES DA APLICAÇÃO
app.use(cors());
app.use(express.json());

// 3. CONEXÃO COM O BANCO DE DADOS NEON (POSTGRESQL)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

pool.connect((err, client, release) => {
  if (err) {
    return console.error('Erro ao conectar ao banco Neon:', err.stack);
  }
  console.log('Conectado com sucesso ao banco de dados Neon!');
  release();
});

// 4. ROTAS DA APLICAÇÃO

// ROTA GET: Perfil da Empresa
app.get('/api/perfil/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const query = `
      SELECT 
        c.nome_emp, c.descricao, c.cnpj, c.telefone, c.email, c.localizacao,
        p.logo_empresa, p.raio_atuacao_km
      FROM cadastro c
      LEFT JOIN perfil p ON c.id_usu = p.id_usu
      WHERE c.id_usu = $1
    `;
    
    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Empresa não encontrada.' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Erro ao consultar banco:', err);
    res.status(500).json({ error: 'Erro interno no servidor.' });
  }
});

// ROTA PUT: Atualizar Perfil
app.put('/api/perfil/:id', async (req, res) => {
  const { id } = req.params;
  const { descricao, localizacao, raio_atuacao_km, logo_empresa } = req.body;

  try {
    if (descricao !== undefined || localizacao !== undefined) {
      const setsCadastro = [];
      const valuesCadastro = [];
      let i = 1;

      if (descricao !== undefined) { setsCadastro.push(`descricao = $${i++}`); valuesCadastro.push(descricao); }
      if (localizacao !== undefined) { setsCadastro.push(`localizacao = $${i++}`); valuesCadastro.push(localizacao); }

      valuesCadastro.push(id);
      await pool.query(
        `UPDATE cadastro SET ${setsCadastro.join(", ")} WHERE id_usu = $${i}`,
        valuesCadastro
      );
    }

    if (raio_atuacao_km !== undefined || logo_empresa !== undefined) {
      const checkPerfil = await pool.query('SELECT id_perfil FROM perfil WHERE id_usu = $1', [id]);
      
      if (checkPerfil.rows.length === 0) {
        await pool.query(
          `INSERT INTO perfil (id_usu, logo_empresa, raio_atuacao_km) VALUES ($1, $2, $3)`,
          [id, logo_empresa || null, raio_atuacao_km || null]
        );
      } else {
        const setsPerfil = [];
        const valuesPerfil = [];
        let i = 1;

        if (logo_empresa !== undefined) { setsPerfil.push(`logo_empresa = $${i++}`); valuesPerfil.push(logo_empresa); }
        if (raio_atuacao_km !== undefined) { setsPerfil.push(`raio_atuacao_km = $${i++}`); valuesPerfil.push(raio_atuacao_km); }

        if (setsPerfil.length > 0) {
          valuesPerfil.push(id);
          await pool.query(
            `UPDATE perfil SET ${setsPerfil.join(", ")} WHERE id_usu = $${i}`,
            valuesPerfil
          );
        }
      }
    }

    res.json({ message: 'Dados atualizados com sucesso!' });
  } catch (err) {
    console.error('Erro ao atualizar banco de dados:', err);
    res.status(500).json({ error: 'Erro interno no servidor.' });
  }
});

// ROTA GET: Resíduos Anunciados pelo Usuário (produtos_vendas)
app.get('/api/produtos/usuario/:id_usu', async (req, res) => {
  const { id_usu } = req.params;

  try {
    const query = `
      SELECT 
        id_prodvenda, 
        nome_prod, 
        quantidade, 
        negociacao, 
        categoria, 
        preco, 
        freq_descarte, 
        peso, 
        foto, 
        unidade_medida, 
        localizacao
      FROM produtos_vendas
      WHERE id_usu = $1
      ORDER BY id_prodvenda DESC
    `;

    const result = await pool.query(query, [id_usu]);
    res.json(result.rows);
  } catch (err) {
    console.error('Erro ao buscar resíduos do usuário:', err);
    res.status(500).json({ error: 'Erro interno no servidor ao buscar resíduos.' });
  }
});

// 5. INICIALIZAÇÃO DO SERVIDOR
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});