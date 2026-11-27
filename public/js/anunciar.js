const API_BASE_URL = "https://circulariscompleto.onrender.com";
let streamCamera = null;
let fotoBase64Atual = "";

const CATEGORIAS_VALIDAS = [
  "Plástico",
  "Papelão",
  "Vidro",
  "Papel",
  "Madeira",
  "Borracha",
  "Metal",
];

function normalizarCategoria(categoriaBruta) {
  if (!categoriaBruta) return "";
  const limpa = String(categoriaBruta)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

  return (
    CATEGORIAS_VALIDAS.find((cat) => {
      const catLimpa = cat
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
      return catLimpa === limpa || limpa.includes(catLimpa);
    }) || ""
  );
}

// ==========================================
// CONTROLE DA CÂMERA DO DISPOSITIVO
// ==========================================
async function abrirCamera() {
  const video = document.getElementById("webcam");
  const btnCapturar = document.getElementById("btnCapturar");
  const imgPreview = document.getElementById("previewFoto");

  try {
    if (imgPreview) imgPreview.style.display = "none";

    streamCamera = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" },
      audio: false,
    });

    video.srcObject = streamCamera;
    video.style.display = "block";
    if (btnCapturar) btnCapturar.style.display = "inline-block";
  } catch (err) {
    console.error("Erro ao acessar a câmera:", err);
    alert("Não foi possível acessar a câmera do dispositivo. Você também pode usar o botão de arquivo para tirar foto no celular.");
  }
}

function tirarFoto() {
  const video = document.getElementById("webcam");
  const canvas = document.getElementById("canvasCamera");
  const imgPreview = document.getElementById("previewFoto");
  const btnCapturar = document.getElementById("btnCapturar");
  const inputFile = document.getElementById("imgFile");

  if (!video || !video.srcObject || !canvas) return;

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  const context = canvas.getContext("2d");
  context.drawImage(video, 0, 0, canvas.width, canvas.height);

  // Converte a foto capturada e guarda em memória para publicação e envio ao banco
  const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
  fotoBase64Atual = dataUrl;

  // Limpa qualquer arquivo selecionado anteriormente para evitar conflito
  if (inputFile) {
    inputFile.value = "";
  }

  if (imgPreview) {
    imgPreview.src = dataUrl;
    imgPreview.style.display = "block";
  }

  pararCamera();
  video.style.display = "none";
  if (btnCapturar) btnCapturar.style.display = "none";

  classificarNaApiPropria(dataUrl);
}

function pararCamera() {
  if (streamCamera) {
    streamCamera.getTracks().forEach((track) => track.stop());
    streamCamera = null;
  }
}

// ==========================================
// UPLOAD DE ARQUIVO DO DISPOSITIVO
// ==========================================
async function processarArquivoFoto(event) {
  const file = event.target.files[0];
  const imgPreview = document.getElementById("previewFoto");
  const video = document.getElementById("webcam");
  const btnCapturar = document.getElementById("btnCapturar");

  if (!file) return;

  pararCamera();
  if (video) video.style.display = "none";
  if (btnCapturar) btnCapturar.style.display = "none";

  const reader = new FileReader();
  reader.onload = function (e) {
    const dataUrl = e.target.result;
    fotoBase64Atual = dataUrl;

    if (imgPreview) {
      imgPreview.src = dataUrl;
      imgPreview.style.display = "block";
    }

    classificarNaApiPropria(dataUrl);
  };
  reader.readAsDataURL(file);
}

// ==========================================
// IDENTIFICAÇÃO DE CATEGORIA VIA API PRÓPRIA
// ==========================================
async function classificarNaApiPropria(imagemBase64) {
  const statusIA = document.getElementById("statusIA");
  const selectCategoria = document.getElementById("categoriaSelect");

  if (!imagemBase64) return;

  if (statusIA) {
    statusIA.style.color = "#0b5134";
    statusIA.innerText = "Enviando imagem para identificação da categoria...";
  }

  try {
    const resposta = await fetch(`${API_BASE_URL}/api/classificar-residuo`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imagemBase64 }),
    });

    const dados = await resposta.json();

    if (!resposta.ok) {
      throw new Error(dados.erro || "Falha ao identificar categoria.");
    }

    const categoriaMapeada = normalizarCategoria(dados.categoria);

    if (categoriaMapeada && selectCategoria) {
      selectCategoria.value = categoriaMapeada;
      const pct = dados.confianca !== undefined ? ` (${Math.round(Number(dados.confianca) * 100)}%)` : "";
      if (statusIA) {
        statusIA.style.color = "#15803d";
        statusIA.innerText = `✓ Categoria identificada: ${categoriaMapeada}${pct}`;
      }
    } else if (statusIA) {
      statusIA.style.color = "#b45309";
      statusIA.innerText = "Categoria não reconhecida automaticamente. Selecione manualmente.";
    }
  } catch (err) {
    console.error("Erro ao classificar imagem na API própria:", err);
    if (statusIA) {
      statusIA.style.color = "#b45309";
      statusIA.innerText = "Não foi possível identificar automaticamente. Selecione a categoria manualmente.";
    }
  }
}