window.API_BASE_URL = window.API_BASE_URL || "https://circulariscompleto.onrender.com";document.addEventListener("DOMContentLoaded", () => {
  // 1. Recupera o usuário usando a chave padronizada "usuarioCirculaRis"
  const usuarioSalvo = localStorage.getItem("usuarioCirculaRis");

  if (!usuarioSalvo) {
    window.location.href = "login.html";
    return;
  }

  const usuario = JSON.parse(usuarioSalvo);

  // 2. Exibe o nome da empresa no topo da tela
  const elNome = document.getElementById("nomeUsuario");
  if (elNome) {
    elNome.innerText = usuario.nome || usuario.nome_emp;
  }

  // 3. Botão de Logout (Sair)
  const btnSair = document.getElementById("btnSair");
  if (btnSair) {
    btnSair.addEventListener("click", () => {
      localStorage.removeItem("usuarioCirculaRis");
      window.location.href = "login.html";
    });
  }

  // 4. Atualiza o contador real de contas e carrega o Feed
  atualizarTotalContas();
  carregarFeed();
});

// ==========================================
// FUNÇÃO PARA ATUALIZAR TOTAL DE CONTAS
// ==========================================
async function atualizarTotalContas() {
  const el = document.getElementById("totalContasSistema");
  if (!el) return;

  try {
    const resp = await fetch(`${API_BASE_URL}/api/contas/total`, { cache: "no-store" });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);

    const data = await resp.json();
    const total = Number(data.total);

    if (!Number.isNaN(total)) {
      el.textContent = total.toLocaleString("pt-BR");
    }
  } catch (e) {
    console.error("Não foi possível atualizar o total de contas:", e);
  }
}

// ==========================================
// FUNÇÃO PARA BUSCAR O FEED DO BANCO
// ==========================================
async function carregarFeed() {
  const sessao = localStorage.getItem("usuarioCirculaRis");
  let idUsuario = "";

  if (sessao) {
    const usuario = JSON.parse(sessao);
    idUsuario = usuario.id || usuario.id_usu;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/feed?id_usu=${idUsuario}`);
    const produtos = await response.json();

    const containerFeed =
      document.getElementById("containerFeed") || document.getElementById("feed");
    if (containerFeed) {
      containerFeed.innerHTML = "";

      if (!Array.isArray(produtos) || produtos.length === 0) {
        containerFeed.innerHTML = "<p>Nenhum resíduo disponível no momento.</p>";
        return;
      }

      produtos.forEach((prod) => {
        containerFeed.innerHTML += criarCardProduto(prod);
      });
    }
  } catch (error) {
    console.error("Erro ao carregar feed:", error);
  }
}

function criarCardProduto(produto) {
  const fotoSrc =
    produto.foto && produto.foto !== "null" && produto.foto.length > 10
      ? produto.foto
      : "https://via.placeholder.com/300x200?text=Sem+Foto";

  return `
    <div class="card-produto" style="border: 1px solid #ccc; border-radius: 8px; padding: 15px; margin-bottom: 15px; background: #fff;">
      <div class="card-img-container">
        <img src="${fotoSrc}" alt="${produto.nome_prod}" style="width: 100%; max-height: 200px; object-fit: cover; border-radius: 6px;" />
      </div>
      <div class="card-corpo" style="margin-top: 10px;">
        <h3 style="margin: 0 0 8px 0;">${produto.nome_prod}</h3>
        <p><strong>Empresa:</strong> ${produto.nome_emp || "Não informada"}</p>
        <p><strong>Categoria:</strong> ${produto.categoria}</p>
        <p><strong>Quantidade:</strong> ${produto.quantidade} | <strong>Peso:</strong> ${produto.peso}kg</p>
        <p><strong>Preço:</strong> R$ ${produto.preco}</p>
        <p><strong>Localização:</strong> ${produto.localizacao || "Não informada"}</p>
      </div>
    </div>
  `;
}