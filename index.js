import dotenv from "dotenv";
dotenv.config();
import nodemailer from "nodemailer";

import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { neon } from "@neondatabase/serverless";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const sql = neon(process.env.DATABASE_URL);

// Cache do feed de empresas declarado no topo para evitar problemas de ordem
let feedCacheData = null;
let feedCacheTime = 0;
const CACHE_TTL_MS = 10000;

// Permite requisições do GitHub Pages e de ambiente local
const origensPermitidas = [
  "https://marianapires23.github.io",
  "http://localhost:3000",
  "http://localhost:5500",
  "http://127.0.0.1:5500",
];

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin) return callback(null, true);
      if (origensPermitidas.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Origem não permitida pelo CORS."));
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ limit: "15mb", extended: true }));
app.use(express.static(path.join(__dirname, "public")));

// Rota simples para testar rapidamente se o servidor está no ar
app.get("/api/health", (req, res) => {
  return res.json({ status: "ok", servico: "circularis-backend" });
});

// ==========================================
// FUNÇÃO AUXILIAR: BUSCAR PERFIL COMPLETO
// ==========================================
async function buscarPerfilCompleto(idUsu) {
  const idNum = parseInt(idUsu, 10);
  if (isNaN(idNum) || idNum <= 0) return null;

  const rows = await sql`
    SELECT
      c.id_usu,
      c.nome_emp,
      c.email,
      c.cnpj,
      c.telefone,
      c.localizacao,
      c.descricao,
      c.tipo_usuario,
      p.id_perfil,
      p.logo_empresa,
      p.lucro_est,
      p.lucro_est AS gasto,
      p.area_atuacao,
      p.area_atuacao AS atuacao_principal,
      p.info_add,
      p.info_add AS add_info,
      p.tipos_parceria_interesse
    FROM cadastro c
    LEFT JOIN perfil p ON c.id_usu = p.id_usu
    WHERE c.id_usu = ${idNum}
    LIMIT 1;
  `;

  return rows[0] || null;
}

// ==========================================
// ROTAS GET: PERFIL (POR QUERY E POR :ID)
// ==========================================
app.get("/api/perfil", async (req, res) => {
  try {
    const idUsu = req.query.id_usu;
    if (!idUsu) {
      return res.status(400).json({ erro: "Parâmetro id_usu obrigatório." });
    }

    const perfil = await buscarPerfilCompleto(idUsu);
    if (!perfil) {
      return res.status(404).json({ erro: "Perfil não encontrado." });
    }

    return res.json(perfil);
  } catch (err) {
    console.error("Erro em GET /api/perfil:", err);
    return res.status(500).json({ erro: "Erro interno ao consultar perfil." });
  }
});

app.get("/api/perfil/:id", async (req, res) => {
  try {
    const perfil = await buscarPerfilCompleto(req.params.id);
    if (!perfil) {
      return res.status(404).json({ erro: "Perfil não encontrado." });
    }

    return res.json(perfil);
  } catch (err) {
    console.error("Erro em GET /api/perfil/:id:", err);
    return res.status(500).json({ erro: "Erro interno ao consultar perfil." });
  }
});

// ==========================================
// ROTA PUT: PERFIL
// ==========================================
app.put("/api/perfil/:id", async (req, res) => {
  const idUsuario = parseInt(req.params.id, 10);
  if (isNaN(idUsuario) || idUsuario <= 0) {
    return res.status(400).json({ error: "ID de usuário inválido." });
  }

  const body = req.body || {};

  const logo_empresa = body.logo_empresa || null;
  const descricao = body.descricao || null;
  const localizacao = body.localizacao || null;
  const telefone = body.telefone || null;
  const email = body.email || null;

  const gastoBruto = body.gasto !== undefined && body.gasto !== null ? body.gasto : body.lucro_est;
  const lucro_est =
    gastoBruto !== undefined && gastoBruto !== null && String(gastoBruto).trim() !== ""
      ? parseFloat(gastoBruto) || 0
      : 0;

  const area_atuacao = body.atuacao_principal ?? body.area_atuacao ?? null;
  const info_add = body.add_info ?? body.info_add ?? null;
  const tipos_parceria_interesse = Array.isArray(body.tipos_parceria_interesse)
    ? body.tipos_parceria_interesse
    : [];

  try {
    await sql`
      UPDATE cadastro
      SET localizacao = COALESCE(${localizacao}, localizacao),
          descricao = COALESCE(${descricao}, descricao),
          telefone = COALESCE(${telefone}, telefone),
          email = COALESCE(${email}, email)
      WHERE id_usu = ${idUsuario};
    `;

    const checarPerfil = await sql`
      SELECT id_perfil FROM perfil WHERE id_usu = ${idUsuario};
    `;

    if (checarPerfil && checarPerfil.length > 0) {
      await sql`
        UPDATE perfil
        SET logo_empresa = COALESCE(${logo_empresa}, logo_empresa),
            lucro_est = ${lucro_est},
            area_atuacao = ${area_atuacao},
            info_add = ${info_add},
            tipos_parceria_interesse = ${tipos_parceria_interesse}
        WHERE id_usu = ${idUsuario};
      `;
    } else {
      await sql`
        INSERT INTO perfil (id_usu, logo_empresa, lucro_est, area_atuacao, info_add, tipos_parceria_interesse)
        VALUES (${idUsuario}, ${logo_empresa}, ${lucro_est}, ${area_atuacao}, ${info_add}, ${tipos_parceria_interesse});
      `;
    }

    feedCacheData = null;
    feedCacheTime = 0;

    return res.json({ message: "Perfil atualizado com sucesso!", lucro_est });
  } catch (err) {
    console.error("Erro ao salvar perfil:", err);
    return res.status(500).json({ error: `Erro ao salvar: ${err.message}` });
  }
});

// ==========================================
// ROTA GET: RESÍDUOS DO USUÁRIO
// ==========================================
app.get("/api/produtos/usuario/:id_usu", async (req, res) => {
  const idNum = parseInt(req.params.id_usu, 10);

  if (isNaN(idNum)) {
    return res.status(400).json({ error: "ID de usuário inválido." });
  }

  try {
    const meusProdutos = await sql`
      SELECT
        id_prodvenda, nome_prod, quantidade, negociacao, categoria,
        preco, freq_descarte, peso, foto, unidade_medida, localizacao
      FROM produtos_venda
      WHERE id_usu = ${idNum}
      ORDER BY id_prodvenda DESC;
    `;
    return res.json(meusProdutos);
  } catch (err) {
    console.error("Erro ao buscar resíduos do usuário:", err);
    return res
      .status(500)
      .json({ error: "Erro interno no servidor ao buscar resíduos." });
  }
});

// ==========================================
// ROTA POST: CHATBOT CIRCULAIA (OPENROUTER)
// ==========================================
app.post("/api/chat", async (req, res) => {
  const { mensagem } = req.body;

  if (!mensagem) {
    return res.status(400).json({ error: "A mensagem é obrigatória." });
  }

  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return res
      .status(500)
      .json({ error: "Chave OPENAI_API_KEY não configurada no .env" });
  }

  try {
    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "openai/gpt-4o-mini",
          messages: [
            {
              role: "system",
              content:
                "Você é a CirculaIA, assistente virtual estritamente focada em economia circular, intermediação de resíduos industriais, reciclagem e metas ESG do sistema CirculaRis. Se o usuário fizer perguntas fora desse contexto (como matemática, receitas, etc.), recuse educadamente e convide-o a falar sobre resíduos e sustentabilidade.",
            },
            { role: "user", content: mensagem },
          ],
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Erro retornado pelo OpenRouter:", data);
      return res
        .status(500)
        .json({ error: data.error?.message || "Erro na API do OpenRouter." });
    }

    if (data.choices && data.choices.length > 0) {
      return res.json({ resposta: data.choices[0].message.content });
    } else {
      return res.status(500).json({ error: "Erro ao obter resposta da IA." });
    }
  } catch (error) {
    console.error("Erro interno no servidor de chat:", error);
    return res.status(500).json({ error: "Erro interno no servidor de chat." });
  }
});

// ==========================================
// ROTA 1: CONSULTA DE CNPJ
// ==========================================
app.get("/consultar-cnpj/:cnpj", async (req, res) => {
  const cnpjLimpo = String(req.params.cnpj || "").replace(/\D/g, "");

  if (cnpjLimpo.length !== 14) {
    return res
      .status(400)
      .json({ erro: "CNPJ deve conter exatamente 14 dígitos numéricos." });
  }

  try {
    const resBrasilApi = await fetch(
      `https://brasilapi.com.br/api/cnpj/v1/${cnpjLimpo}`,
      {
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
      }
    );

    if (resBrasilApi.ok) {
      const data = await resBrasilApi.json();
      return res.json({
        nome: data.nome_fantasia || data.razao_social,
        localizacao: `${data.municipio} - ${data.uf}`,
        descricao: data.cnae_fiscal_descricao,
      });
    }

    const resReceitaWS = await fetch(
      `https://publica.cnpj.ws/cnpj/${cnpjLimpo}`
    );

    if (resReceitaWS.ok) {
      const data = await resReceitaWS.json();
      return res.json({
        nome: data.estabelecimento?.nome_fantasia || data.razao_social,
        localizacao: `${data.estabelecimento?.cidade?.nome || ""} - ${
          data.estabelecimento?.estado?.sigla || ""
        }`,
        descricao: data.estabelecimento?.atividade_principal?.descricao || "",
      });
    }

    return res
      .status(404)
      .json({ erro: "CNPJ não encontrado na Receita Federal." });
  } catch (err) {
    console.error("Erro ao consultar CNPJ:", err);
    return res
      .status(500)
      .json({ erro: "Erro ao comunicar com o serviço da Receita Federal." });
  }
});

// ==========================================
// ROTA 2: CADASTRO DE EMPRESA
// ==========================================
app.post("/cadastrar", async (req, res) => {
  const {
    nome_emp,
    email,
    cnpj,
    senha,
    telefone,
    localizacao,
    descricao,
    tipo_usuario,
  } = req.body;

  const cnpjLimpo = String(cnpj || "").replace(/\D/g, "");

  if (cnpjLimpo.length !== 14) {
    return res
      .status(400)
      .json({ erro: "CNPJ deve conter exatamente 14 dígitos numéricos." });
  }

  try {
    const empresaExistente = await sql`
      SELECT id_usu FROM cadastro WHERE cnpj = ${cnpjLimpo} OR email = ${email};
    `;

    if (empresaExistente.length > 0) {
      return res.status(400).json({
        erro: "Esta empresa (CNPJ ou E-mail) já está cadastrada no sistema!",
      });
    }

    const result = await sql`
      INSERT INTO cadastro (nome_emp, email, cnpj, senha, telefone, localizacao, descricao, tipo_usuario)
      VALUES (${nome_emp}, ${email}, ${cnpjLimpo}, ${senha}, ${telefone}, ${localizacao}, ${descricao}, ${tipo_usuario})
      RETURNING id_usu, nome_emp;
    `;

    return res.status(201).json({
      mensagem: "Empresa cadastrada com sucesso!",
      usuario: result[0],
    });
  } catch (error) {
    console.error("Erro no cadastro:", error);
    return res
      .status(500)
      .json({ erro: "Erro ao registrar empresa no banco de dados." });
  }
});

// ==========================================
// ROTA 3: LOGIN (BASEADO NO CAMPO tipo_usuario DA TABELA cadastro)
// ==========================================
app.post("/login", async (req, res) => {
  const { identificador, senha } = req.body;

  if (!identificador || !senha) {
    return res.status(400).json({ erro: "Preencha o e-mail/CNPJ e a senha." });
  }

  try {
    const identificadorLimpo = identificador.replace(/\D/g, "");

    const usuario = await sql`
      SELECT id_usu, nome_emp, email, cnpj, tipo_usuario
      FROM cadastro
      WHERE (email = ${identificador} OR cnpj = ${identificador} OR cnpj = ${identificadorLimpo})
        AND senha = ${senha};
    `;

    if (!Array.isArray(usuario) || usuario.length === 0) {
      return res.status(401).json({ erro: "E-mail/CNPJ ou senha incorretos." });
    }

    const dadosUsuario = usuario[0];
    const tipoBanco = String(dadosUsuario.tipo_usuario || "")
      .toLowerCase()
      .trim();

    const tipo_usuario =
      tipoBanco === "cooperativa" ? "cooperativa" : "industria";

    return res.status(200).json({
      mensagem: "Login realizado com sucesso!",
      usuario: {
        id: dadosUsuario.id_usu,
        nome: dadosUsuario.nome_emp,
        email: dadosUsuario.email,
        tipo_usuario: tipo_usuario,
      },
    });
  } catch (error) {
    console.error("Erro no servidor ao realizar login:", error);
    return res.status(500).json({ erro: "Erro ao processar o login." });
  }
});

// ==========================================
// ROTA 4: USUÁRIO LOGADO
// ==========================================
app.get("/api/usuario-logado", async (req, res) => {
  const id_usu = req.query.id_usu;

  if (!id_usu) {
    return res.status(400).json({ error: "ID do usuário não fornecido." });
  }

  try {
    const result =
      await sql`SELECT localizacao FROM cadastro WHERE id_usu = ${id_usu}`;

    if (result.length > 0) {
      return res.json({ localizacao: result[0].localizacao });
    } else {
      return res.status(404).json({ error: "Usuário não encontrado." });
    }
  } catch (error) {
    console.error("Erro ao buscar localização:", error);
    return res.status(500).json({ error: "Erro interno no servidor." });
  }
});

// ==========================================
// ROTA: FEED DINÂMICO (/api/feed)
// ==========================================
app.get("/api/feed", async (req, res) => {
  try {
    const idParam = req.query.id_usu;

    const idUsuarioLogado =
      idParam &&
      idParam !== "null" &&
      idParam !== "undefined" &&
      Number.isInteger(Number(idParam)) &&
      Number(idParam) > 0
        ? Number.parseInt(idParam, 10)
        : null;

    let produtos;

    if (idUsuarioLogado !== null) {
      produtos = await sql`
        SELECT
          p.*,
          p.foto AS imagem,
          c.nome_emp AS empresa
        FROM produtos_venda p
        JOIN cadastro c ON p.id_usu = c.id_usu
        WHERE p.id_usu <> ${idUsuarioLogado}
        ORDER BY p.id_prodvenda DESC
      `;
    } else {
      produtos = await sql`
        SELECT
          p.*,
          p.foto AS imagem,
          c.nome_emp AS empresa
        FROM produtos_venda p
        JOIN cadastro c ON p.id_usu = c.id_usu
        ORDER BY p.id_prodvenda DESC
      `;
    }

    return res.json(produtos);
  } catch (error) {
    console.error("Erro ao carregar o feed:", error);
    return res.status(500).json({
      error: "Erro interno no servidor ao carregar o feed.",
    });
  }
});

// ==========================================
// ROTA: MEUS PRODUTOS
// ==========================================
app.get("/api/meus-produtos", async (req, res) => {
  const idParam = req.query.id_usu;

  if (!idParam) {
    return res.status(400).json({ error: "ID do usuário não fornecido." });
  }

  try {
    const id_usu = parseInt(idParam, 10);

    const meusProdutos = await sql`
      SELECT p.*, c.nome_emp
      FROM produtos_venda p
      JOIN cadastro c ON p.id_usu = c.id_usu
      WHERE p.id_usu = ${id_usu}
      ORDER BY p.id_prodvenda DESC;
    `;

    return res.json(meusProdutos);
  } catch (error) {
    console.error("Erro ao carregar produtos do perfil:", error);
    return res.status(500).json({ error: "Erro interno no servidor." });
  }
});

// ==========================================
// ROTA 5: CADASTRAR PRODUTO
// ==========================================
app.post("/api/produtos", async (req, res) => {
  const {
    nome_prod,
    quantidade,
    categoria,
    freq_descarte,
    peso,
    preco,
    negociacao,
    foto,
    localizacao,
    id_usu,
  } = req.body;

  if (
    !nome_prod ||
    !categoria ||
    !freq_descarte ||
    quantidade === undefined ||
    peso === undefined ||
    preco === undefined ||
    negociacao === undefined ||
    !localizacao ||
    !id_usu
  ) {
    return res.status(400).json({
      erro: "Preencha todos os campos obrigatórios.",
    });
  }

  try {
    await sql`
      CALL sp_cadastrar_produto(
        ${String(nome_prod)},
        ${parseInt(quantidade, 10)},
        ${Boolean(negociacao)},
        ${String(categoria)},
        ${parseFloat(preco)},
        ${String(freq_descarte)},
        ${parseFloat(peso)},
        ${foto ? String(foto) : null},
        ${String(localizacao)},
        ${parseInt(id_usu)}
      )
    `;

    return res.status(201).json({
      mensagem: "Produto cadastrado com sucesso!",
    });
  } catch (error) {
    console.error("Erro detalhado no banco:", error);
    return res.status(500).json({
      erro: error.message || "Erro ao cadastrar produto no banco de dados.",
    });
  }
});

// ==========================================
// ROTAS DO CARRINHO
// ==========================================
app.post("/api/carrinho/adicionar", async (req, res) => {
  try {
    const { id_usu, id_prodvenda, quant_solicitacao, peso_solicitacao } =
      req.body;

    const resultado = await sql`
      SELECT * FROM fn_adicionar_carrinho(
        ${parseInt(id_usu, 10)},
        ${parseInt(id_prodvenda, 10)},
        ${quant_solicitacao ? parseInt(quant_solicitacao, 10) : null},
        ${peso_solicitacao ? parseFloat(peso_solicitacao) : null}
      );
    `;

    const linha = resultado[0] || {};
    const valorNumerico = parseFloat(linha.orcamento || 0);
    const valorFormatado = valorNumerico.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

    return res.status(200).json({
      mensagem: "Solicitação adicionada com sucesso!",
      orcamento: valorFormatado,
      id_solicitacao: linha.id_solicitacao,
    });
  } catch (error) {
    console.error("Erro na função:", error.message);
    return res.status(400).json({ error: error.message });
  }
});

app.delete("/api/carrinho/:id_solicitacao", async (req, res) => {
  const { id_solicitacao } = req.params;

  try {
    await sql`
      DELETE FROM solicitacao
      WHERE id_solicitacao = ${parseInt(id_solicitacao, 10)};
    `;

    return res.status(200).json({ mensagem: "Item removido com sucesso!" });
  } catch (error) {
    console.error("Erro ao remover item do carrinho:", error);
    return res.status(500).json({ error: "Erro ao remover item do carrinho." });
  }
});

app.get("/api/carrinho", async (req, res) => {
  const idParam = req.query.id_usu;

  if (
    !idParam ||
    idParam === "null" ||
    idParam === "undefined" ||
    isNaN(idParam)
  ) {
    return res
      .status(400)
      .json({ error: "ID do usuário não fornecido ou inválido." });
  }

  try {
    const id_usu = parseInt(idParam, 10);

    const itensCarrinho = await sql`
      SELECT
        s.id_solicitacao, s.quant_solicitacao, s.peso_solicitacao, s.orcamento,
        p.id_prodvenda, p.nome_prod AS titulo, p.categoria, p.preco,
        p.foto AS imagem, p.localizacao, c.nome_emp AS empresa
      FROM solicitacao s
      JOIN produtos_venda p ON s.id_prodvenda = p.id_prodvenda
      JOIN cadastro c ON p.id_usu = c.id_usu
      WHERE s.id_usu = ${id_usu}
      ORDER BY s.id_solicitacao DESC;
    `;

    return res.json(itensCarrinho);
  } catch (error) {
    console.error("Erro ao carregar o carrinho:", error);
    return res
      .status(500)
      .json({ error: "Erro interno no servidor ao carregar o carrinho." });
  }
});

// ==========================================
// PERFIL COOPERATIVA (BUSCA DO CADASTRO + PERFIL)
// ==========================================
app.get("/api/cooperativa/perfil", async (req, res) => {
  const { id_usu } = req.query;

  if (!id_usu || isNaN(parseInt(id_usu, 10))) {
    return res.status(400).json({ error: "ID de usuário inválido." });
  }

  const idNumerico = parseInt(id_usu, 10);

  try {
    const result = await sql`
      SELECT
        c.id_usu AS id_usuario,
        c.cnpj,
        COALESCE(NULLIF(p.nome_cooperativa, ''), c.nome_emp) AS nome_cooperativa,
        COALESCE(NULLIF(p.localizacao, ''), c.localizacao) AS localizacao,
        COALESCE(NULLIF(p.telefone, ''), c.telefone) AS telefone,
        COALESCE(NULLIF(p.email, ''), c.email) AS email,
        COALESCE(NULLIF(p.descricao, ''), c.descricao) AS descricao,
        p.foto_perfil,
        p.servicos,
        p.categoria_material,
        p.taxa_fixa,
        p.taxa_servico,
        p.tipo_taxa_servico,
        p.taxa_triagem,
        p.qtd_minima,
        p.qtd_maxima,
        p.peso_minimo,
        p.peso_maximo,
        p.logistica,
        p.info_adicionais,
        p.arquivos
      FROM cadastro c
      LEFT JOIN perfil_cooperativa p ON c.id_usu = p.id_usuario
      WHERE c.id_usu = ${idNumerico};
    `;

    if (result.length === 0) {
      return res.status(404).json({ error: "Cooperativa não encontrada no cadastro." });
    }

    return res.json(result[0]);
  } catch (err) {
    console.error("Erro ao carregar perfil:", err);
    return res.status(500).json({ error: "Erro ao carregar dados: " + err.message });
  }
});

app.post("/api/cooperativa/perfil", async (req, res) => {
  const {
    id_usuario,
    foto_perfil,
    nome_cooperativa,
    localizacao,
    telefone,
    email,
    descricao,
    servicos,
    categoria_material,
    taxa_fixa,
    taxa_servico,
    tipo_taxa_servico,
    taxa_triagem,
    qtd_minima,
    qtd_maxima,
    peso_minimo,
    peso_maximo,
    logistica,
    info_adicionais,
    arquivos,
  } = req.body;

  const toNum = (v) =>
    v !== "" && v !== null && v !== undefined && !isNaN(Number(v)) ? Number(v) : null;

  const categoriaFinal =
    categoria_material || (isNaN(Number(taxa_triagem)) ? taxa_triagem : null);

  try {
    await sql`
      INSERT INTO perfil_cooperativa (
        id_usuario, foto_perfil, nome_cooperativa, localizacao, telefone, email,
        descricao, servicos, categoria_material, taxa_fixa, taxa_servico,
        tipo_taxa_servico, taxa_triagem, qtd_minima, qtd_maxima,
        peso_minimo, peso_maximo, logistica, info_adicionais, arquivos
      ) VALUES (
        ${id_usuario}, ${foto_perfil}, ${nome_cooperativa}, ${localizacao}, ${telefone}, ${email},
        ${descricao}, ${servicos}, ${categoriaFinal || null}, ${toNum(taxa_fixa)}, ${toNum(taxa_servico)},
        ${tipo_taxa_servico || null}, ${toNum(taxa_triagem)}, ${toNum(qtd_minima)},
        ${toNum(qtd_maxima)}, ${toNum(peso_minimo)}, ${toNum(peso_maximo)},
        ${logistica}, ${info_adicionais}, ${JSON.stringify(arquivos || [])}
      )
      ON CONFLICT (id_usuario) DO UPDATE SET
        foto_perfil = EXCLUDED.foto_perfil,
        nome_cooperativa = EXCLUDED.nome_cooperativa,
        localizacao = EXCLUDED.localizacao,
        telefone = EXCLUDED.telefone,
        email = EXCLUDED.email,
        descricao = EXCLUDED.descricao,
        servicos = EXCLUDED.servicos,
        categoria_material = EXCLUDED.categoria_material,
        taxa_fixa = EXCLUDED.taxa_fixa,
        taxa_servico = EXCLUDED.taxa_servico,
        tipo_taxa_servico = EXCLUDED.tipo_taxa_servico,
        taxa_triagem = EXCLUDED.taxa_triagem,
        qtd_minima = EXCLUDED.qtd_minima,
        qtd_maxima = EXCLUDED.qtd_maxima,
        peso_minimo = EXCLUDED.peso_minimo,
        peso_maximo = EXCLUDED.peso_maximo,
        logistica = EXCLUDED.logistica,
        info_adicionais = EXCLUDED.info_adicionais,
        arquivos = EXCLUDED.arquivos,
        atualizado_em = CURRENT_TIMESTAMP;
    `;

    return res.json({ success: true, message: "Perfil salvo com sucesso!" });
  } catch (err) {
    console.error("Erro ao salvar no banco:", err);
    return res.status(500).json({
      error: "Erro interno ao salvar no banco de dados: " + err.message,
    });
  }
});

// ==========================================
// ROTA: CATEGORIAS
// ==========================================
app.get("/api/categorias", async (req, res) => {
  try {
    const result = await sql`
      SELECT id_cat, nome_cat FROM categorias ORDER BY nome_cat ASC
    `;
    res.json(result);
  } catch (err) {
    console.error("Erro ao buscar categorias:", err);
    res.status(500).json({ error: "Erro ao buscar categorias" });
  }
});

// ==========================================
// ROTA: FEED DE EMPRESAS (/api/feed/empresas)
// ==========================================
app.get("/api/feed/empresas", async (req, res) => {
  try {
    const agora = Date.now();
    if (feedCacheData && agora - feedCacheTime < CACHE_TTL_MS) {
      return res.json(feedCacheData);
    }

    const [cadastros, perfisCoop, perfisInd, produtos] = await Promise.all([
      sql`SELECT * FROM cadastro`,
      sql`SELECT * FROM perfil_cooperativa`.catch(() => []),
      sql`SELECT * FROM perfil`.catch(() => []),
      sql`SELECT * FROM produtos_venda`.catch(() => []),
    ]);

    const produtosPorUsuario = {};
    produtos.forEach((p) => {
      const fk = String(p.id_usu || "").trim();
      if (fk) {
        if (!produtosPorUsuario[fk]) produtosPorUsuario[fk] = [];
        produtosPorUsuario[fk].push(p);
      }
    });

    const resultadoFinal = cadastros.map((emp) => {
      const empId = String(emp.id_usu || "").trim();
      const coop =
        perfisCoop.find((c) => String(c.id_usuario || "").trim() === empId) ||
        {};
      const perfInd =
        perfisInd.find((p) => String(p.id_usu || "").trim() === empId) || {};

      const tipoDeclarado = String(emp.tipo_usuario || "")
        .toLowerCase()
        .trim();
      const ehCoop =
        tipoDeclarado === "cooperativa" ||
        tipoDeclarado.includes("coop") ||
        Boolean(coop.nome_cooperativa);

      return {
        ...emp,
        ...coop,
        ...perfInd,
        id: empId,
        id_usu: empId,
        tipo_usuario: ehCoop ? "cooperativa" : "industria",
        nome_emp:
          (ehCoop ? coop.nome_cooperativa || emp.nome_emp : emp.nome_emp) ||
          "Empresa",
        area_atuacao: perfInd.area_atuacao || "",
        atuacao_principal: perfInd.area_atuacao || "",
        info_add: perfInd.info_add || coop.info_adicionais || "",
        info_adicionais: perfInd.info_add || coop.info_adicionais || "",
        localizacao:
          (ehCoop ? coop.localizacao : null) ||
          emp.localizacao ||
          "Não informada",
        telefone: coop.telefone || emp.telefone || "",
        email: emp.email || coop.email || "",
        descricao: coop.descricao || emp.descricao || "",
        foto_perfil: perfInd.logo_empresa || coop.foto_perfil || "",
        produtos: empId ? produtosPorUsuario[empId] || [] : [],
      };
    });

    resultadoFinal.sort((a, b) => Number(b.id_usu || 0) - Number(a.id_usu || 0));

    feedCacheData = resultadoFinal;
    feedCacheTime = agora;

    return res.json(resultadoFinal);
  } catch (err) {
    console.error("Erro na rota /api/feed/empresas:", err.message);
    return res.status(500).json({ error: "Erro no servidor: " + err.message });
  }
});

app.post("/redefinir-senha-direta", async (req, res) => {
  try {
    const { email, novaSenha } = req.body;

    if (!email || !novaSenha) {
      return res.status(400).json({ erro: "E-mail e nova senha são obrigatórios." });
    }

    const emailLimpo = String(email).trim();
    const senhaLimpa = String(novaSenha).trim();

    const atualizado = await sql`
      UPDATE cadastro
      SET senha = ${senhaLimpa}
      WHERE LOWER(email) = LOWER(${emailLimpo})
      RETURNING id_usu;
    `;

    if (!Array.isArray(atualizado) || atualizado.length === 0) {
      return res.status(404).json({ erro: "E-mail não encontrado." });
    }

    return res.status(200).json({ mensagem: "Senha redefinida com sucesso!" });
  } catch (err) {
    console.error("Erro em /redefinir-senha-direta:", err);
    return res.status(500).json({ erro: "Erro interno ao redefinir a senha." });
  }
});

app.post("/api/classificar-residuo", async (req, res) => {
  try {
    const { imagemBase64 } = req.body;

    if (!imagemBase64) {
      return res.status(400).json({ erro: "Imagem não enviada." });
    }

    return res.status(200).json({
      categoria: "Plástico",
      confianca: 0.92,
    });
  } catch (err) {
    console.error("Erro em /api/classificar-residuo:", err);
    return res.status(500).json({ erro: "Erro ao classificar a imagem." });
  }
});

app.post("/api/metricas/enviar-email", async (req, res) => {
  try {
    const {
      idAlvo,
      destinatario,
      nomeEmpresa,
      nomeAlvo,
      gastoRealUsuario,
      valorEstimadoSistema,
      economiaCalculada,
      resumoMetricas,
    } = req.body || {};

    let emailFinal = destinatario ? String(destinatario).trim() : "";
    let nomeFinalAlvo = nomeAlvo || "Parceiro";

    const idNum = parseInt(idAlvo, 10);
    if (!Number.isNaN(idNum) && idNum > 0) {
      const rows = await sql`
        SELECT email, nome_emp
        FROM cadastro
        WHERE id_usu = ${idNum}
        LIMIT 1;
      `;
      if (rows.length > 0) {
        if (rows[0].email && String(rows[0].email).trim().includes("@")) {
          emailFinal = String(rows[0].email).trim();
        }
        if (rows[0].nome_emp) {
          nomeFinalAlvo = rows[0].nome_emp;
        }
      }
    }

    if (!emailFinal || !emailFinal.includes("@")) {
      return res.status(400).json({
        erro: "E-mail da indústria vinculada não encontrado ou inválido.",
      });
    }

    const resendApiKey = process.env.RESEND_API_KEY;
    if (!resendApiKey) {
      return res.status(500).json({
        erro: "Configure RESEND_API_KEY nas variáveis de ambiente do servidor.",
      });
    }

    const remetente =
      process.env.MAIL_FROM || "CirculaRis <onboarding@resend.dev>";

    const htmlEmail = `
      <div style="font-family: Arial, sans-serif; color: #0f172a; line-height: 1.5;">
        <h2>CirculaRis — Proposta e Relatório de Métricas</h2>
        <p><strong>Remetente:</strong> ${nomeEmpresa || "CirculaRis"}</p>
        <p><strong>Indústria / Parceiro:</strong> ${nomeFinalAlvo}</p>
        <p>${resumoMetricas || ""}</p>
        <p>
          <strong>Gasto no perfil:</strong> ${Number(gastoRealUsuario || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}<br>
          <strong>Novo gasto:</strong> ${Number(valorEstimadoSistema || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}<br>
          <strong>Economia:</strong> ${Number(economiaCalculada || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
        </p>
      </div>
    `;

    const respostaResend = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${resendApiKey}`,
      },
      body: JSON.stringify({
        from: remetente,
        to: [emailFinal],
        subject: `Proposta e Métricas - CirculaRis${nomeFinalAlvo ? ` & ${nomeFinalAlvo}` : ""}`,
        html: htmlEmail,
      }),
    });

    const dadosResend = await respostaResend.json().catch(() => ({}));

    if (!respostaResend.ok) {
      console.error("Erro retornado pelo Resend:", dadosResend);
      return res.status(500).json({
        erro: dadosResend.message || "Falha ao enviar e-mail pela API HTTPS.",
      });
    }

    return res.json({
      mensagem: `E-mail enviado para ${emailFinal}!`,
      id: dadosResend.id,
    });
  } catch (err) {
    console.error("Erro em POST /api/metricas/enviar-email:", err);
    return res
      .status(500)
      .json({ erro: err.message || "Erro interno ao enviar e-mail." });
  }
});

// ==========================================
// ROTA: TOTAL DE CONTAS CADASTRADAS (UNION)
// ==========================================
app.get("/api/contas/total", async (req, res) => {
  try {
    const rows = await sql`
      SELECT COUNT(DISTINCT id_usu)::int AS total
      FROM (
        SELECT id_usu FROM cadastro WHERE id_usu IS NOT NULL
        UNION
        SELECT id_usu FROM perfil WHERE id_usu IS NOT NULL
        UNION
        SELECT id_usuario AS id_usu FROM perfil_cooperativa WHERE id_usuario IS NOT NULL
      ) AS contas;
    `;

    const total = Number(rows?.[0]?.total ?? 0);
    return res.json({ total });
  } catch (err) {
    console.error("Erro em GET /api/contas/total:", err);
    return res.status(500).json({ erro: "Erro interno ao contar contas." });
  }
});

// ==========================================
// INICIALIZAÇÃO DO SERVIDOR
// ==========================================
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 Servidor CirculaRis rodando em: http://localhost:${PORT}`);
});