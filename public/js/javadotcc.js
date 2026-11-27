const API_BASE_URL = "https://circulariscompleto.onrender.com";
document.addEventListener("DOMContentLoaded", () => {
  const formCadastro = document.getElementById("formCadastro");
  const inputTelefone = document.getElementById("cadtelefone");
  const inputCNPJ = document.getElementById("cadcnpj");

  // Máscara de telefone em tempo real
  if (inputTelefone) {
    inputTelefone.addEventListener("input", (e) => mascaraTelefone(e.target));
  }

  // Busca automática de CNPJ no backend
  if (inputCNPJ) {
    inputCNPJ.addEventListener("input", buscarDadosCNPJ);
  }

  // Intercepta a submissão do formulário
  if (formCadastro) {
    formCadastro.addEventListener("submit", validarECadastrar);
  }
});
function redirecionarPerfil(event) {
  if (event) event.preventDefault();

  const tipoUsuario = localStorage.getItem("tipo_usuario");

  // Redirecionamento estrito por tipo
  if (tipoUsuario === "cooperativa") {
    window.location.href = "perfil-cooperativa.html";
  } else {
    window.location.href = "perfil.html"; // Perfil da Indústria
  }
}
/**
 * Máscara dinâmica de telefone: (XX) XXXXX-XXXX
 */
function mascaraTelefone(input) {
  let v = input.value.replace(/\D/g, "");
  if (v.length > 11) v = v.substring(0, 11);

  if (v.length > 10) {
    v = v.replace(/^(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3");
  } else if (v.length > 6) {
    v = v.replace(/^(\d{2})(\d{4})(\d{0,4})$/, "($1) $2-$3");
  } else if (v.length > 2) {
    v = v.replace(/^(\d{2})(\d{0,5})$/, "($1) $2");
  } else if (v.length > 0) {
    v = v.replace(/^(\d*)/, "($1");
  }
  input.value = v;
}

/**
 * Validação geral do formulário (Campos Vazios, Select, E-mail, Telefone e Senha)
 */
function validarECadastrar(event) {
  event.preventDefault();

  const tipoUsuario = document.getElementById("cadTipoUsuario").value; // Captura do Select
  const nome = document.getElementById("cadnome").value.trim();
  const email = document.getElementById("cadEmail").value.trim();
  const cnpj = document.getElementById("cadcnpj").value.trim();
  const localizacao = document.getElementById("cadlocalizacao").value.trim();
  const telefone = document.getElementById("cadtelefone").value.trim();
  const telefoneNumeros = telefone.replace(/\D/g, "");
  const descricao = document.getElementById("caddescricao").value.trim();
  const senha = document.getElementById("cadSenha").value;

  // 1. Validação de Campos Não Preenchidos (incluindo o tipoUsuario)
  if (
    !tipoUsuario ||
    !nome ||
    !email ||
    !cnpj ||
    !localizacao ||
    !telefone ||
    !descricao ||
    !senha
  ) {
    exibirMensagem(
      "Por favor, preencha todos os campos do formulário para prosseguir.",
      "erro",
    );
    return;
  }

  // 2. Validação de E-mail Completo
  const regexEmail = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!regexEmail.test(email)) {
    exibirMensagem(
      "Insira um endereço de e-mail válido (Ex: empresa@dominio.com).",
      "erro",
    );
    return;
  }

  // 3. Validação do Telefone (DDD + Números)
  if (telefoneNumeros.length < 10 || telefoneNumeros.length > 11) {
    exibirMensagem(
      "O telefone deve ser preenchido com um DDD válido e 8 ou 9 dígitos.",
      "erro",
    );
    return;
  }

  // 4. Validação de Senha Forte
  const regexSenha =
    /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$/;
  if (!regexSenha.test(senha)) {
    exibirMensagem(
      "A senha deve conter no mínimo 8 caracteres, com letras, números e 1 caractere especial (@, #, $, etc).",
      "erro",
    );
    return;
  }

  exibirMensagem("Processando cadastro, aguarde...", "info");

  // Executa a requisição ao servidor
  executarCadastroAPI();
}

/**
 * Atualiza e exibe o card estilizado abaixo do formulário
 */
function exibirMensagem(texto, tipo) {
  const msgElement = document.getElementById("mensagem");
  if (!msgElement) return;

  let icone = "⚠️";
  if (tipo === "sucesso") icone = "✅";
  if (tipo === "info") icone = "⏳";

  msgElement.className = `mensagem-box ${tipo}`;
  msgElement.innerHTML = `<span>${icone}</span> <span>${texto}</span>`;
}

/**
 * Envio dos dados para a rota POST /cadastrar
 */
async function executarCadastroAPI() {
  const cnpjComMascara = document.getElementById("cadcnpj").value;
  const cnpjApenasNumeros = cnpjComMascara.replace(/\D/g, "");

  const dados = {
    tipo_usuario: document.getElementById("cadTipoUsuario").value, // Envia 'industria' ou 'corporativa'
    nome_emp: document.getElementById("cadnome").value.trim(),
    email: document.getElementById("cadEmail").value.trim(),
    cnpj: cnpjApenasNumeros,
    localizacao: document.getElementById("cadlocalizacao").value.trim(),
    telefone: document.getElementById("cadtelefone").value.trim(),
    descricao: document.getElementById("caddescricao").value.trim(),
    senha: document.getElementById("cadSenha").value,
  };

  try {
    const response = await fetch(`${API_BASE_URL}/cadastrar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dados),
    });

    const resultado = await response.json();

    if (response.ok) {
      exibirMensagem(
        resultado.mensagem || "Empresa cadastrada com sucesso!",
        "sucesso",
      );
      setTimeout(() => {
        window.location.href = "login.html";
      }, 2000);
    } else {
      exibirMensagem(
        resultado.erro || resultado.mensagem || "Erro ao realizar o cadastro.",
        "erro",
      );
    }
  } catch (error) {
    console.error("Erro na requisição de cadastro:", error);
    exibirMensagem("Erro ao se conectar com o servidor.", "erro");
  }
}

/**
 * Consulta o CNPJ no Backend
 */
async function buscarDadosCNPJ() {
  const cnpjInput = document.getElementById("cadcnpj");
  const cnpjLimpo = cnpjInput.value.replace(/\D/g, "");

  if (cnpjLimpo.length === 14) {
    try {
      const response = await fetch(`${API_BASE_URL}/consultar-cnpj/${cnpjLimpo}`);

      if (response.ok) {
        const data = await response.json();

        if (data.nome) {
          document.getElementById("cadnome").value = data.nome;
        }
        if (data.localizacao) {
          document.getElementById("cadlocalizacao").value = data.localizacao;
        }
        if (data.descricao) {
          document.getElementById("caddescricao").value = data.descricao;
        }
      }
    } catch (error) {
      console.error("Erro ao consultar CNPJ:", error);
    }
  }
}
