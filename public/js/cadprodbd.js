const API_BASE_URL = "https://circulariscompleto.onrender.com";
const MODEL_URL = "https://teachablemachine.withgoogle.com/models/dLYznee4Q/";

let model = null;
let streamWebcam = null;

// ==========================================
// INICIALIZAÇÃO DA PÁGINA
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
    initIA();
    carregarLocalizacaoUsuario();

    const formAnunciar = document.getElementById("formAnuncio") || document.querySelector("form");
    if (formAnunciar) {
        formAnunciar.addEventListener("submit", cadastrarAnuncio);
    }
});

// ==========================================
// 1. INTELIGÊNCIA ARTIFICIAL
// ==========================================
async function initIA() {
    const statusIA = document.getElementById("statusIA");

    try {
        const modelURL = MODEL_URL + "model.json";
        const metadataURL = MODEL_URL + "metadata.json";

        model = await tmImage.load(modelURL, metadataURL);

        if (statusIA) {
            statusIA.textContent = "IA de classificação pronta!";
        }
        console.log("Modelo de IA carregado com sucesso.");
    } catch (error) {
        console.error("Erro ao carregar modelo IA:", error);
        if (statusIA) {
            statusIA.textContent = "Não foi possível carregar a IA de classificação.";
        }
    }
}

async function classificarImagemElemento(imgElement) {
    const statusIA = document.getElementById("statusIA");
    const categoriaSelect = document.getElementById("categoriaSelect") || document.getElementById("categoria");

    if (!model) {
        if (statusIA) statusIA.textContent = "IA ainda não está pronta...";
        return;
    }

    if (statusIA) statusIA.textContent = "Analisando imagem com a IA...";

    try {
        const predictions = await model.predict(imgElement);
        let melhorClasse = "";
        let maiorProb = 0;

        for (let i = 0; i < predictions.length; i++) {
            if (predictions[i].probability > maiorProb) {
                maiorProb = predictions[i].probability;
                melhorClasse = predictions[i].className;
            }
        }

        if (categoriaSelect && melhorClasse) {
            categoriaSelect.value = melhorClasse;
        }

        if (statusIA) {
            statusIA.textContent = `Identificado: ${melhorClasse} (${(maiorProb * 100).toFixed(0)}% de certeza)`;
        }
    } catch (error) {
        console.error("Erro na predição da IA:", error);
        if (statusIA) statusIA.textContent = "Erro ao identificar o resíduo na foto.";
    }
}

// ==========================================
// 2. COMPRESSÃO E SELEÇÃO DE FOTO
// ==========================================
function comprimirImagem(imgElement, larguraMax = 600, qualidade = 0.7) {
    if (!imgElement || !imgElement.src || imgElement.style.display === "none") {
        return null;
    }

    const canvas = document.createElement("canvas");
    let largura = imgElement.naturalWidth || imgElement.width || 400;
    let altura = imgElement.naturalHeight || imgElement.height || 300;

    if (largura > larguraMax) {
        altura = Math.round((altura * larguraMax) / largura);
        largura = larguraMax;
    }

    canvas.width = largura;
    canvas.height = altura;

    const ctx = canvas.getContext("2d");
    ctx.drawImage(imgElement, 0, 0, largura, altura);

    return canvas.toDataURL("image/jpeg", qualidade);
}

function processarArquivoFoto(event) {
    const preview = document.getElementById("previewFoto");
    const file = event.target.files && event.target.files[0];

    if (!file) {
        if (preview) {
            preview.src = "";
            preview.style.display = "none";
        }
        return;
    }

    const reader = new FileReader();
    reader.onload = function (e) {
        if (preview) {
            preview.src = e.target.result;
            preview.style.display = "block";
            preview.onload = function () {
                if (typeof classificarImagemElemento === "function") {
                    classificarImagemElemento(preview);
                }
            };
        }
    };
    reader.readAsDataURL(file);
}

// ==========================================
// 3. CÂMERA
// ==========================================
async function abrirCamera() {
    const video = document.getElementById("webcam");
    const btnCapturar = document.getElementById("btnCapturar");
    const preview = document.getElementById("previewFoto");

    try {
        if (preview) preview.style.display = "none";

        streamWebcam = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "environment" },
            audio: false
        });

        if (video) {
            video.srcObject = streamWebcam;
            video.style.display = "block";
        }
        if (btnCapturar) btnCapturar.style.display = "inline-block";
    } catch (error) {
        console.error("Erro ao acessar a câmera:", error);
        if (typeof mostrarPopupLote === "function") {
            mostrarPopupLote({
                tipo: "warning",
                titulo: "Câmera indisponível",
                mensagem: "Não foi possível acessar a câmera do dispositivo. Verifique as permissões do navegador.",
                mostrarSecundario: false,
                textoBotaoPrimario: "Entendi"
            });
        } else {
            alert("Não foi possível acessar a câmera do dispositivo.");
        }
    }
}

function tirarFoto() {
    const video = document.getElementById("webcam");
    const canvas = document.getElementById("canvasCamera");
    const preview = document.getElementById("previewFoto");
    const btnCapturar = document.getElementById("btnCapturar");

    if (!streamWebcam || !video || !canvas) {
        if (typeof mostrarPopupLote === "function") {
            mostrarPopupLote({
                tipo: "warning",
                titulo: "Câmera não iniciada",
                mensagem: "A câmera não está pronta para captura no momento.",
                mostrarSecundario: false,
                textoBotaoPrimario: "Entendi"
            });
        } else {
            alert("A câmera não está pronta.");
        }
        return;
    }

    canvas.width = video.videoWidth || 400;
    canvas.height = video.videoHeight || 300;

    const context = canvas.getContext("2d");
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.7);

    if (preview) {
        preview.src = dataUrl;
        preview.style.display = "block";
        preview.onload = function () {
            classificarImagemElemento(preview);
        };
    }

    pararCamera();
    if (video) video.style.display = "none";
    if (btnCapturar) btnCapturar.style.display = "none";
}

function pararCamera() {
    if (streamWebcam) {
        streamWebcam.getTracks().forEach(track => track.stop());
        streamWebcam = null;
    }
}

// ==========================================
// 4. CARREGAR LOCALIZAÇÃO DO USUÁRIO
// ==========================================
async function carregarLocalizacaoUsuario() {
    let idUsuario = localStorage.getItem("id_usu");

    if (!idUsuario || idUsuario === "null" || idUsuario === "undefined") {
        try {
            const sessao = JSON.parse(
                localStorage.getItem("usuarioCirculaRis") ||
                localStorage.getItem("usuario") ||
                "null"
            );
            if (sessao) {
                idUsuario = sessao.id || sessao.id_usu;
            }
        } catch (e) {
            console.error("Erro ao converter JSON de sessão:", e);
        }
    }

    if (!idUsuario || idUsuario === "null" || idUsuario === "undefined") {
        console.warn("Localização não carregada: ID do usuário ausente.");
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/api/usuario-logado?id_usu=${idUsuario}`);
        const data = await response.json();

        if (response.ok && data.localizacao) {
            const inputLocalizacao = document.getElementById("localizacaoInput") ||
                document.getElementById("localizacao") ||
                document.querySelector('[name="localizacao"]');
            if (inputLocalizacao) {
                inputLocalizacao.value = data.localizacao;
            }
        }
    } catch (error) {
        console.error("Erro ao carregar a localização da empresa:", error);
    }
}

// ==========================================
// 5. CADASTRAR PRODUTO (ENVIO UNIFICADO)
// ==========================================
function converterPesoParaKg(valor, unidade) {
    if (unidade === "g") return valor / 1000;
    if (unidade === "t") return valor * 1000;
    return valor;
}

async function cadastrarAnuncio(event) {
    event.preventDefault();

    let idUsuario = localStorage.getItem("id_usu");

    if (!idUsuario || idUsuario === "null" || idUsuario === "undefined") {
        try {
            const sessao = JSON.parse(
                localStorage.getItem("usuarioCirculaRis") ||
                localStorage.getItem("usuario") ||
                "null"
            );
            if (sessao) {
                idUsuario = sessao.id || sessao.id_usu;
            }
        } catch (e) {
            console.error("Erro ao converter sessão do localStorage:", e);
        }
    }

    if (!idUsuario || idUsuario === "null" || idUsuario === "undefined") {
        if (typeof mostrarPopupLote === "function") {
            mostrarPopupLote({
                tipo: "warning",
                titulo: "Sessão expirada",
                mensagem: "Sua sessão expirou. Faça login novamente para continuar.",
                mostrarSecundario: false,
                textoBotaoPrimario: "Ir para o Login",
                redirectUrl: "login.html"
            });
        } else {
            alert("Sessão expirada. Faça login novamente.");
            window.location.href = "login.html";
        }
        return;
    }

    const imgPreview = document.getElementById("previewFoto");
    const fotoBase64 = comprimirImagem(imgPreview);

    const quantidadeVal = parseInt(
        document.getElementById("quantidadeInput")?.value || document.getElementById("quantidade")?.value,
        10
    ) || 0;
    const pesoBruto = parseFloat(
        document.getElementById("pesoInput")?.value || document.getElementById("peso")?.value
    ) || 0;
    const unidadePeso = document.getElementById("unidadeMedidaSelect")?.value || "kg";
    const pesoVal = converterPesoParaKg(pesoBruto, unidadePeso);
    const precoVal = parseFloat(
        document.getElementById("precoInput")?.value ||
        document.getElementById("valor")?.value ||
        document.getElementById("preco")?.value
    ) || 0;
    const localizacaoVal = document.getElementById("localizacaoInput")?.value ||
        document.getElementById("localizacao")?.value;
    const negociacaoSelect = document.getElementById("abertoNegociacaoSelect")?.value ||
        document.getElementById("negociacao")?.value;
    const negociacaoVal = negociacaoSelect === "true" || negociacaoSelect === "sim";

    const tituloLote = document.getElementById("nomeLote")?.value ||
        document.getElementById("titulo")?.value ||
        document.getElementById("nome_prod")?.value;
    const categoriaLote = document.getElementById("categoriaSelect")?.value ||
        document.getElementById("categoria")?.value;

    const dadosLote = {
        nome_prod: tituloLote,
        categoria: categoriaLote,
        freq_descarte: document.getElementById("frequenciaSelect")?.value ||
            document.getElementById("frequencia")?.value,
        quantidade: quantidadeVal,
        peso: pesoVal,
        preco: precoVal,
        negociacao: negociacaoVal,
        localizacao: localizacaoVal,
        foto: fotoBase64,
        id_usu: parseInt(idUsuario, 10)
    };

    console.log("Enviando dados do anúncio (com foto):", dadosLote);

    try {
        const response = await fetch(`${API_BASE_URL}/api/produtos`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(dadosLote)
        });

        const resultado = await response.json();

        if (response.ok) {
            if (typeof mostrarPopupLote === "function") {
                mostrarPopupLote({
                    tipo: "success",
                    titulo: "Lote publicado com sucesso!",
                    mensagem: "Seu lote já foi cadastrado e está disponível na rede Circularis.",
                    detalhes: {
                        titulo: tituloLote,
                        categoria: categoriaLote,
                        quantidade: quantidadeVal,
                        peso: pesoBruto,
                        unidade: unidadePeso,
                        preco: precoVal
                    },
                    mostrarSecundario: true,
                    textoBotaoSecundario: "Anunciar outro lote",
                    textoBotaoPrimario: "Ir para o Início",
                    redirectUrl: "home.html",
                    resetarFormulario: true
                });
            } else {
                alert("🎉 Lote publicado com sucesso!");
                window.location.href = "home.html";
            }
        } else {
            const msgErro = resultado.erro || "Verifique os dados preenchidos e tente novamente.";
            if (typeof mostrarPopupLote === "function") {
                mostrarPopupLote({
                    tipo: "warning",
                    titulo: "Não foi possível publicar o lote",
                    mensagem: msgErro,
                    mostrarSecundario: false,
                    textoBotaoPrimario: "Revisar dados"
                });
            } else {
                alert(`Erro ao publicar: ${msgErro}`);
            }
        }
    } catch (error) {
        console.error("Erro ao enviar requisição:", error);
        if (typeof mostrarPopupLote === "function") {
            mostrarPopupLote({
                tipo: "warning",
                titulo: "Erro de conexão",
                mensagem: "Não foi possível conectar ao servidor para salvar o anúncio. Tente novamente.",
                mostrarSecundario: false,
                textoBotaoPrimario: "Entendi"
            });
        } else {
            alert("Erro de conexão ao salvar o anúncio.");
        }
    }
}
