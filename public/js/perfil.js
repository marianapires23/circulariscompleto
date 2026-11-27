const API_BASE_URL = "https://circulariscompleto.onrender.com";
document.addEventListener("DOMContentLoaded", async () => {
  // ==========================================
  // 1. RECUPERAÇÃO SEGURA DA SESSÃO
  // ==========================================
  let idUsuario = localStorage.getItem("id_usu");
  let nomeEmpresa = localStorage.getItem("nome_emp");

  if (!idUsuario || idUsuario === "null" || idUsuario === "undefined") {
    try {
      const sessao = JSON.parse(
        localStorage.getItem("usuarioCirculaRis") ||
        localStorage.getItem("usuario") ||
        "null"
      );
      if (sessao) {
        idUsuario = sessao.id || sessao.id_usu;
        nomeEmpresa = sessao.nome || sessao.nome_emp;
      }
    } catch (e) {
      console.error("Erro ao converter JSON de sessão:", e);
    }
  }

  if (!idUsuario || idUsuario === "null" || idUsuario === "undefined") {
    alert("Sessão não encontrada. Por favor, faça login novamente.");
    window.location.href = "login.html";
    return;
  }

  idUsuario = String(idUsuario).trim();
  window.idEmpresaLogada = parseInt(idUsuario, 10);

  function salvarCacheGastoUsuario(valor) {
    const num = Number(valor);
    if (!Number.isNaN(num) && num > 0) {
      localStorage.setItem(`gastoPerfilBanco_${idUsuario}`, String(num));
    }
  }

  function exibirPopupAtualizacao(config) {
    if (typeof window.abrirPopupInfoAtualizada === "function") {
      window.abrirPopupInfoAtualizada(config);
    } else {
      alert(config.titulo || "Informações do perfil salvas com sucesso!");
      if (config.aoFechar) config.aoFechar();
    }
  }

  // ==========================================
  // 2. CONTROLE DO SIDEBAR
  // ==========================================
  const hamburgerBtn = document.getElementById("hamburgerBtn");

  function atualizarBotaoMenu(aberto) {
    if (!hamburgerBtn) return;
    hamburgerBtn.setAttribute("aria-expanded", String(aberto));
  }
  function openSidebar() {
    if (window.innerWidth <= 768) {
      document.body.classList.add("sidebar-open");
      document.body.classList.remove("sidebar-collapsed");
    } else {
      document.body.classList.remove("sidebar-collapsed");
      document.body.classList.remove("sidebar-open");
    }
    atualizarBotaoMenu(true);
  }
  function closeSidebar() {
    if (window.innerWidth <= 768) {
      document.body.classList.remove("sidebar-open");
    } else {
      document.body.classList.add("sidebar-collapsed");
      document.body.classList.remove("sidebar-open");
    }
    atualizarBotaoMenu(false);
  }
  window.toggleSidebar = function () {
    if (document.body.classList.contains("sidebar-open") || !document.body.classList.contains("sidebar-collapsed")) {
      closeSidebar();
    } else {
      openSidebar();
    }
  };
  window.closeSidebar = closeSidebar;

  // ==========================================
  // 3. UPLOAD DE LOGO DA EMPRESA
  // ==========================================
  let imagemBase64 = null;
  let descricaoOriginalDoBanco = "";
  const logoInput = document.getElementById("logo-upload");
  const fileNameDisplay = document.getElementById("fileNameDisplay");
  const avatarImg = document.getElementById("companyAvatar");

  if (logoInput) {
    logoInput.addEventListener("change", function (e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) {
        alert("A imagem é muito grande. Escolha uma imagem de até 2MB.");
        logoInput.value = "";
        return;
      }
      if (fileNameDisplay) fileNameDisplay.textContent = file.name;
      const reader = new FileReader();
      reader.onload = function (event) {
        imagemBase64 = event.target.result;
        if (avatarImg) avatarImg.src = imagemBase64;
      };
      reader.readAsDataURL(file);
    });
  }

  // ==========================================
  // 4. CARREGAR PERFIL DO BACKEND
  // ==========================================
  async function carregarPerfil() {
    try {
      let response = await fetch(`${API_BASE_URL}/api/perfil/${encodeURIComponent(idUsuario)}`);
      if (!response.ok) {
        response = await fetch(`${API_BASE_URL}/api/perfil?id_usu=${encodeURIComponent(idUsuario)}`);
      }
      if (!response.ok) return;

      const dados = await response.json();
      console.log("Dados do perfil carregados:", dados);

      const nomeEl = document.getElementById("company-name");
      if (nomeEl) nomeEl.textContent = dados.nome_emp || nomeEmpresa || "Empresa sem Nome";

      descricaoOriginalDoBanco = dados.descricao || "";
      const descEl = document.getElementById("company-description");
      if (descEl) {
        descEl.textContent = descricaoOriginalDoBanco.trim() !== ""
          ? descricaoOriginalDoBanco
          : "Nenhuma descrição cadastrada.";
      }

      const cnpjEl = document.getElementById("info-cnpj");
      if (cnpjEl) cnpjEl.textContent = dados.cnpj || "Não informado";

      const telEl = document.getElementById("info-phone");
      if (telEl) telEl.textContent = dados.telefone || "Não informado";

      const emailEl = document.getElementById("info-email");
      if (emailEl) emailEl.textContent = dados.email || "Não informado";

      const locRegistrada = dados.localizacao || "";
      const locEl = document.getElementById("info-location");
      if (locEl) locEl.textContent = locRegistrada.trim() !== "" ? locRegistrada : "Não informada";

      const inputLoc = document.getElementById("location");
      if (inputLoc) inputLoc.value = locRegistrada;

      const valorGastoBanco = dados.lucro_est ?? dados.gasto ?? "";
      const inputGasto = document.getElementById("gasto");
      if (inputGasto) {
        inputGasto.value = valorGastoBanco;
      }
      salvarCacheGastoUsuario(valorGastoBanco);

      const inputAtuacao = document.getElementById("atuacao_principal");
      if (inputAtuacao) {
        inputAtuacao.value = dados.atuacao_principal ?? dados.area_atuacao ?? "";
      }

      const inputAddInfo = document.getElementById("add_info");
      if (inputAddInfo) {
        inputAddInfo.value = dados.add_info ?? dados.info_add ?? "";
      }

      if (dados.logo_empresa && avatarImg) avatarImg.src = dados.logo_empresa;
    } catch (error) {
      console.error("Erro ao carregar perfil:", error);
    }
  }

  // ==========================================
  // 5. EDIÇÃO DE INFORMAÇÕES CADASTRAIS (LÁPIS)
  // ==========================================
  const btnEditarCad = document.getElementById("btnEditarCadastrais");
  const btnCancelarCad = document.getElementById("btnCancelarCadastrais");
  const viewCad = document.getElementById("cadastraisView");
  const editCad = document.getElementById("cadastraisEdit");

  const infoLocation = document.getElementById("info-location");
  const infoPhone = document.getElementById("info-phone");
  const infoEmail = document.getElementById("info-email");

  const editLocation = document.getElementById("edit-location");
  const editPhone = document.getElementById("edit-phone");
  const editEmail = document.getElementById("edit-email");

  if (btnEditarCad) {
    btnEditarCad.addEventListener("click", (e) => {
      e.preventDefault();

      if (editLocation) {
        editLocation.value =
          infoLocation && infoLocation.textContent !== "Não informada" && infoLocation.textContent !== "--"
            ? infoLocation.textContent.trim()
            : "";
      }
      if (editPhone) {
        editPhone.value =
          infoPhone && infoPhone.textContent !== "Não informado" && infoPhone.textContent !== "--"
            ? infoPhone.textContent.trim()
            : "";
      }
      if (editEmail) {
        editEmail.value =
          infoEmail && infoEmail.textContent !== "Não informado" && infoEmail.textContent !== "--"
            ? infoEmail.textContent.trim()
            : "";
      }

      if (viewCad) viewCad.style.display = "none";
      if (editCad) editCad.style.display = "block";
    });
  }

  if (btnCancelarCad) {
    btnCancelarCad.addEventListener("click", (e) => {
      e.preventDefault();
      if (editCad) editCad.style.display = "none";
      if (viewCad) viewCad.style.display = "block";
    });
  }

  // ==========================================
  // 6. FUNÇÃO DE SALVAMENTO DO FORMULÁRIO
  // ==========================================
  async function salvarPerfilHandler(e) {
    if (e) e.preventDefault();

    const locEl = document.getElementById("location") || document.getElementById("edit-location");
    const gastoEl = document.getElementById("gasto");
    const atuacaoEl = document.getElementById("atuacao_principal");
    const addInfoEl = document.getElementById("add_info");

    const gastoNumerico = gastoEl && gastoEl.value !== "" ? parseFloat(gastoEl.value) : 0;

    const payload = {
      localizacao: locEl ? locEl.value.trim() : "",
      gasto: Number.isNaN(gastoNumerico) ? 0 : gastoNumerico,
      lucro_est: Number.isNaN(gastoNumerico) ? 0 : gastoNumerico,
      atuacao_principal: atuacaoEl ? atuacaoEl.value.trim() : "",
      add_info: addInfoEl ? addInfoEl.value.trim() : "",
      ...(editPhone && editPhone.value ? { telefone: editPhone.value.trim() } : {}),
      ...(editEmail && editEmail.value ? { email: editEmail.value.trim() } : {}),
      ...(imagemBase64 ? { logo_empresa: imagemBase64 } : {}),
    };

    console.log("Enviando dados do perfil para o banco:", payload);

    try {
      const response = await fetch(`${API_BASE_URL}/api/perfil/${encodeURIComponent(idUsuario)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (response.ok) {
        salvarCacheGastoUsuario(payload.gasto);

        const itensResumo = [];
        if (payload.localizacao) itensResumo.push({ label: "Localização", valor: payload.localizacao });
        if (payload.atuacao_principal) itensResumo.push({ label: "Área de Atuação", valor: payload.atuacao_principal });
        if (payload.gasto > 0) {
          itensResumo.push({
            label: "Estimativa Mensal",
            valor: payload.gasto.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
          });
        }
        if (payload.telefone) itensResumo.push({ label: "Telefone", valor: payload.telefone });
        if (payload.email) itensResumo.push({ label: "E-mail", valor: payload.email });

        const concluirAtualizacao = () => window.location.reload();

        exibirPopupAtualizacao({
          badge: "Dados Sincronizados",
          titulo: "Informações Atualizadas!",
          descricao: "As informações do seu perfil foram salvas com sucesso na plataforma Circularis.",
          itens: itensResumo,
          aoFechar: concluirAtualizacao,
        });

        const okBtn = document.getElementById("infoPopupOkBtn");
        const closeBtn = document.getElementById("infoPopupCloseBtn");
        const overlay = document.getElementById("infoAtualizadaModal");

        if (okBtn) {
          okBtn.addEventListener("click", concluirAtualizacao, { once: true });
        }
        if (closeBtn) {
          closeBtn.addEventListener("click", concluirAtualizacao, { once: true });
        }
        if (overlay) {
          overlay.addEventListener(
            "click",
            (ev) => {
              if (ev.target === overlay) concluirAtualizacao();
            },
            { once: true }
          );
        }
      } else {
        alert("Erro ao salvar: " + (data.error || "Tente novamente."));
      }
    } catch (error) {
      console.error("Erro ao salvar perfil:", error);
      alert("Erro de comunicação com o servidor.");
    }
  }

  const partnerForm = document.querySelector(".partner-form");
  if (partnerForm) {
    partnerForm.addEventListener("submit", salvarPerfilHandler);
  }

  const perfilForm = document.getElementById("perfil-form");
  if (perfilForm && perfilForm !== partnerForm) {
    perfilForm.addEventListener("submit", salvarPerfilHandler);
  }

  // ==========================================
  // 7. EDIÇÃO DA DESCRIÇÃO
  // ==========================================
  const btnEditarDesc = document.getElementById("btnEditarDescricao");
  const viewDesc = document.getElementById("descricaoView");
  const editDesc = document.getElementById("descricaoEdit");
  const inputDesc = document.getElementById("descricaoInput");
  const btnSalvarDesc = document.getElementById("btnSalvarDescricao");
  const btnCancelarDesc = document.getElementById("btnCancelarDescricao");
  const counterDesc = document.getElementById("descricaoCounter");

  if (btnEditarDesc && inputDesc && editDesc && viewDesc) {
    btnEditarDesc.addEventListener("click", () => {
      inputDesc.value = descricaoOriginalDoBanco || "";
      if (counterDesc) counterDesc.textContent = `${inputDesc.value.length}/500`;
      viewDesc.hidden = true;
      editDesc.hidden = false;
      btnEditarDesc.classList.add("is-hidden");
      inputDesc.focus();
    });
  }

  if (btnCancelarDesc && editDesc && viewDesc && btnEditarDesc) {
    btnCancelarDesc.addEventListener("click", () => {
      editDesc.hidden = true;
      viewDesc.hidden = false;
      btnEditarDesc.classList.remove("is-hidden");
    });
  }

  if (btnSalvarDesc && inputDesc) {
    btnSalvarDesc.addEventListener("click", async () => {
      const novoValor = inputDesc.value.trim();
      btnSalvarDesc.disabled = true;
      btnSalvarDesc.textContent = "Salvando...";

      try {
        const response = await fetch(`${API_BASE_URL}/api/perfil/${encodeURIComponent(idUsuario)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ descricao: novoValor }),
        });
        if (response.ok) {
          descricaoOriginalDoBanco = novoValor;
          const descEl = document.getElementById("company-description");
          if (descEl) descEl.textContent = novoValor || "Nenhuma descrição cadastrada.";
          editDesc.hidden = true;
          viewDesc.hidden = false;
          if (btnEditarDesc) btnEditarDesc.classList.remove("is-hidden");

          exibirPopupAtualizacao({
            badge: "Descrição Salva",
            titulo: "Descrição Atualizada!",
            descricao: "A descrição da sua empresa foi atualizada com sucesso.",
            itens: [
              {
                label: "Descrição",
                valor: novoValor || "Nenhuma descrição cadastrada.",
              },
            ],
          });
        } else {
          alert("Erro ao salvar descrição.");
        }
      } catch (err) {
        alert("Erro de comunicação.");
      } finally {
        btnSalvarDesc.disabled = false;
        btnSalvarDesc.textContent = "Salvar";
      }
    });
  }

  if (inputDesc && counterDesc) {
    inputDesc.addEventListener("input", () => {
      counterDesc.textContent = `${inputDesc.value.length}/500`;
    });
  }

  // ==========================================
  // 8. RESÍDUOS DO USUÁRIO
  // ==========================================
  async function carregarResiduosDoUsuario() {
    const container = document.querySelector(".products-grid");
    const countBadge = document.querySelector(".product-count");

    if (!container) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/produtos/usuario/${encodeURIComponent(idUsuario)}`);
      if (!response.ok) throw new Error(`Status ${response.status}`);

      const produtos = await response.json();

      if (countBadge) {
        countBadge.textContent = `${produtos.length} ${produtos.length === 1 ? "Item Cadastrado" : "Itens Cadastrados"}`;
      }

      if (produtos.length === 0) {
        container.innerHTML = `
          <div style="grid-column: 1 / -1; text-align: center; padding: 30px; color: var(--text-muted, #777);">
            <p>Você ainda não cadastrou nenhum resíduo.</p>
          </div>
        `;
        return;
      }

      container.innerHTML = produtos.map((prod) => {
        const eVenda = prod.negociacao === true || prod.negociacao === "true";
        const negociacaoTexto = eVenda ? "Venda" : "Doação / Troca";
        const badgeClass = eVenda ? "badge-venda" : "badge-doacao";

        const precoVal = parseFloat(prod.preco);
        const precoFormatado = !isNaN(precoVal) && precoVal > 0
          ? precoVal.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
          : "A negociar";

        const imagemSrc = prod.foto && prod.foto.length > 20 ? prod.foto : "img/LOGOOFC.png";

        return `
          <article class="product-card" data-id="${prod.id_prodvenda}">
            <div class="product-image-container">
              <img src="${imagemSrc}" alt="${prod.nome_prod}" class="product-image" onerror="this.src='img/LOGOOFC.png'" />
              <span class="badge ${badgeClass}">${negociacaoTexto}</span>
            </div>
            <div class="product-details">
              <span class="product-category">${prod.categoria || "Geral"}</span>
              <h3 class="product-title">${prod.nome_prod}</h3>
              <div class="product-metrics">
                <span class="metric-item"><span class="metric-label">Qtd:</span> ${prod.quantidade || 0} ${prod.unidade_medida || "un"}</span>
                <span class="metric-item"><span class="metric-label">Valor:</span> ${precoFormatado}</span>
                <span class="metric-item"><span class="metric-label">Local:</span> ${prod.localizacao || "Não informada"}</span>
              </div>
            </div>
          </article>
        `;
      }).join("");
    } catch (error) {
      console.error("Erro ao carregar resíduos:", error);
    }
  }

  // ==========================================
  // 9. INICIALIZAÇÃO DA PÁGINA
  // ==========================================
  await carregarPerfil();
  await carregarResiduosDoUsuario();
});