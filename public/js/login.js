const API_BASE_URL = "https://circulariscompleto.onrender.com";
document.addEventListener("DOMContentLoaded", () => {
  // Referências dos formulários
  const formLogin = document.getElementById("formLogin");
  const formRedefinir = document.getElementById("formRedefinirSenha");

  // Referências do Modal
  const btnEsqueci = document.getElementById("btnEsqueciSenha");
  const modal = document.getElementById("modalEsqueciSenha");
  const btnFechar = document.getElementById("btnFecharModal");

  // Referências do Olhinho (Modal e Login)
  const btnToggleRedefinir = document.getElementById("btnToggleSenhaRedefinir");
  const novaSenhaInput = document.getElementById("novaSenhaRedefinir");
  const iconeOlhoRedefinir = document.getElementById("iconeOlhoRedefinir");

  const btnToggleLogin = document.getElementById("btnToggleSenhaLogin");
  const loginSenhaInput = document.getElementById("loginSenha");
  const iconeOlhoLogin = document.getElementById("iconeOlhoLogin");

  function alternarVisibilidade(inputEl, iconeEl) {
    if (!inputEl) return;
    const estaOculta = inputEl.type === "password";
    inputEl.type = estaOculta ? "text" : "password";
    if (iconeEl) {
      iconeEl.classList.toggle("fa-eye", !estaOculta);
      iconeEl.classList.toggle("fa-eye-slash", estaOculta);
    }
  }

  function resetarOlhinhoRedefinir() {
    if (novaSenhaInput) novaSenhaInput.type = "password";
    if (iconeOlhoRedefinir) {
      iconeOlhoRedefinir.classList.remove("fa-eye-slash");
      iconeOlhoRedefinir.classList.add("fa-eye");
    }
  }

  if (btnToggleRedefinir && novaSenhaInput) {
    btnToggleRedefinir.addEventListener("click", () => {
      alternarVisibilidade(novaSenhaInput, iconeOlhoRedefinir);
    });
  }

  if (btnToggleLogin && loginSenhaInput) {
    btnToggleLogin.addEventListener("click", () => {
      alternarVisibilidade(loginSenhaInput, iconeOlhoLogin);
    });
  }

  // 1. ABRIR E FECHAR MODAL
  if (btnEsqueci && modal) {
    btnEsqueci.addEventListener("click", (e) => {
      e.preventDefault();
      modal.style.setProperty("display", "flex", "important");
    });
  }

  if (btnFechar && modal) {
    btnFechar.addEventListener("click", () => {
      resetarOlhinhoRedefinir();
      modal.style.setProperty("display", "none", "important");
    });
  }

  window.addEventListener("click", (e) => {
    if (e.target === modal) {
      resetarOlhinhoRedefinir();
      modal.style.setProperty("display", "none", "important");
    }
  });

  // 2. SUBMIT DO LOGIN
  if (formLogin) {
    formLogin.addEventListener("submit", async (e) => {
      e.preventDefault();

      const identificadorInput = document.getElementById("loginIdentificador");
      const senhaInput = document.getElementById("loginSenha");

      const identificador = identificadorInput
        ? identificadorInput.value.trim()
        : "";
      const senha = senhaInput ? senhaInput.value.trim() : "";

      if (!identificador || !senha) {
        exibirMsgLogin("Por favor, preencha todos os campos.", "erro");
        return;
      }

      exibirMsgLogin("Autenticando...", "info");

      try {
        const response = await fetch(`${API_BASE_URL}/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ identificador, senha }),
        });

        const textoResposta = await response.text();
        let data = {};
        try {
          data = JSON.parse(textoResposta);
        } catch {
          throw new Error(`Servidor retornou resposta inválida (HTTP ${response.status}).`);
        }

        if (response.ok) {
          localStorage.setItem("id_usu", data.usuario.id);
          localStorage.setItem("nome_emp", data.usuario.nome);
          localStorage.setItem("tipo_usuario", data.usuario.tipo_usuario);

          exibirMsgLogin("Login realizado! Redirecionando...", "sucesso");
          setTimeout(() => {
            window.location.href = "home.html";
          }, 600);
        } else {
          exibirMsgLogin(data.erro || "E-mail/CNPJ ou senha incorretos.", "erro");
        }
      } catch (error) {
        console.error("Erro no login:", error);
        exibirMsgLogin(error.message || "Erro ao se conectar com o servidor.", "erro");
      }
    });
  }

  // 3. SUBMIT REDEFINIR SENHA
  if (formRedefinir) {
    formRedefinir.addEventListener("submit", async (e) => {
      e.preventDefault();

      const emailInput = document.getElementById("emailRedefinir");
      const novaSenhaAtual = document.getElementById("novaSenhaRedefinir");

      const email = emailInput ? emailInput.value.trim() : "";
      const novaSenha = novaSenhaAtual ? novaSenhaAtual.value.trim() : "";

      if (!email || !novaSenha) {
        exibirMsgModal("Preencha o e-mail e a nova senha.", "erro");
        return;
      }

      exibirMsgModal("Atualizando senha...", "info");

      try {
        const response = await fetch(`${API_BASE_URL}/redefinir-senha-direta`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, novaSenha }),
        });

        const textoResposta = await response.text();
        let data = {};
        try {
          data = JSON.parse(textoResposta);
        } catch {
          throw new Error(`Servidor retornou resposta inválida (HTTP ${response.status}).`);
        }

        if (response.ok) {
          exibirMsgModal(
            data.mensagem || "Senha redefinida com sucesso!",
            "sucesso",
          );
          setTimeout(() => {
            formRedefinir.reset();
            resetarOlhinhoRedefinir();
            modal.style.setProperty("display", "none", "important");
          }, 1500);
        } else {
          exibirMsgModal(data.erro || "E-mail não encontrado.", "erro");
        }
      } catch (error) {
        console.error("Erro na redefinição:", error);
        exibirMsgModal(error.message || "Erro ao se conectar com o servidor.", "erro");
      }
    });
  }
});

function aplicarEstiloMensagem(msg, texto, tipo) {
  if (!msg) return;

  const limpo = (texto || "").trim();
  if (!limpo) {
    msg.className = "mensagem-box";
    msg.innerHTML = "";
    msg.style.display = "none";
    return;
  }

  const estado =
    tipo === "info" || tipo === "loading"
      ? "is-loading"
      : tipo === "sucesso" || tipo === "success"
        ? "is-success"
        : "is-error";

  const icone =
    estado === "is-loading"
      ? '<i class="fa-solid fa-circle-notch fa-spin" aria-hidden="true"></i>'
      : estado === "is-success"
        ? '<i class="fa-solid fa-circle-check" aria-hidden="true"></i>'
        : '<i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>';

  msg.className = `mensagem-box ${tipo || ""} is-visible ${estado}`;
  msg.innerHTML = `${icone} <span>${limpo}</span>`;
  msg.style.display = "flex";
}

function exibirMsgLogin(texto, tipo) {
  aplicarEstiloMensagem(document.getElementById("mensagemLogin"), texto, tipo);
}

function exibirMsgModal(texto, tipo) {
  aplicarEstiloMensagem(document.getElementById("msgModal"), texto, tipo);
}