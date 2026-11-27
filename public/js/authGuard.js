document.addEventListener("DOMContentLoaded", () => {
    // 1. Recupera o ID e o Nome diretamente das chaves do localStorage
    let idUsuario = localStorage.getItem("id_usu");
    let nomeEmpresa = localStorage.getItem("nome_emp");

    // Fallback: Tenta buscar dentro de um objeto JSON antigo se necessário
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

    const elemSaudacao = document.getElementById("saudacaoEmpresa");
    const btnSair = document.getElementById("btnSair");

    // 2. Verifica se existe sessão ativa com um ID válido
    if (!idUsuario || idUsuario === "null" || idUsuario === "undefined") {
        alert("Você precisa estar logado para acessar esta página.");
        window.location.href = "login.html";
        return;
    }

    // 3. Atualiza a saudação com o nome da empresa
    if (elemSaudacao) {
        elemSaudacao.innerText = `Olá, ${nomeEmpresa || "Empresa"}!`;
    }

    // 4. Configura o botão Sair para limpar todas as chaves
    if (btnSair) {
        btnSair.style.display = "inline-block";
        btnSair.addEventListener("click", () => {
            localStorage.clear(); // Limpa a sessão por completo
            window.location.href = "login.html";
        });
    }

    // Define a variável global do ID para consultas no banco
    window.idEmpresaLogada = parseInt(idUsuario, 10);
});