window.API_BASE_URL = window.API_BASE_URL || "https://circulariscompleto.onrender.com";document.addEventListener("DOMContentLoaded", () => {
  const btnOpenChat = document.getElementById("btnOpenChat");
  const btnCloseChat = document.getElementById("btnCloseChat");
  const chatContainer = document.getElementById("chatContainer");
  const chatForm = document.getElementById("chatForm");
  const chatInput = document.getElementById("chatInput");
  const chatMessages = document.getElementById("chatMessages");

  let msgCounter = 0;

  // ==========================================
  // REDIMENSIONAMENTO E POSICIONAMENTO DAS BORDAS
  // ==========================================
  if (chatContainer) {
    const margin = 10; // Zona de captura da borda em pixéis
    let isResizing = false;
    let currentDir = "";
    let startX = 0,
      startY = 0;
    let startWidth = 0,
      startHeight = 0;
    let startLeft = 0,
      startTop = 0;

    // 1. Atualiza o cursor do rato ao passar pelas bordas
    chatContainer.addEventListener("mousemove", (e) => {
      if (isResizing) return;

      const rect = chatContainer.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const nearRight = x >= rect.width - margin;
      const nearBottom = y >= rect.height - margin;
      const nearLeft = x <= margin;
      const nearTop = y <= margin;

      if ((nearRight && nearBottom) || (nearLeft && nearTop)) {
        chatContainer.style.cursor = "nwse-resize";
        currentDir = nearRight && nearBottom ? "se" : "nw";
      } else if ((nearRight && nearTop) || (nearLeft && nearBottom)) {
        chatContainer.style.cursor = "nesw-resize";
        currentDir = nearRight && nearTop ? "ne" : "sw";
      } else if (nearBottom || nearTop) {
        chatContainer.style.cursor = "ns-resize";
        currentDir = nearBottom ? "s" : "n";
      } else if (nearRight || nearLeft) {
        chatContainer.style.cursor = "ew-resize";
        currentDir = nearRight ? "e" : "w";
      } else {
        chatContainer.style.cursor = "default";
        currentDir = "";
      }
    });

    // 2. Inicia o redimensionamento apenas ao clicar na borda
    chatContainer.addEventListener("mousedown", (e) => {
      if (!currentDir) return;
      isResizing = true;
      startX = e.clientX;
      startY = e.clientY;

      const rect = chatContainer.getBoundingClientRect();
      startWidth = rect.width;
      startHeight = rect.height;
      startLeft = rect.left;
      startTop = rect.top;

      // Fixa as coordenadas em pixéis apenas quando o utilizador começa o arraste
      chatContainer.style.left = startLeft + "px";
      chatContainer.style.top = startTop + "px";
      chatContainer.style.bottom = "auto";
      chatContainer.style.right = "auto";

      e.preventDefault();
    });

    // 3. Aplica a nova dimensão durante o movimento do rato
    window.addEventListener("mousemove", (e) => {
      if (!isResizing) return;

      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      const minW = 280,
        maxW = window.innerWidth * 0.9;
      const minH = 350,
        maxH = window.innerHeight * 0.85;

      if (currentDir.includes("e")) {
        const newW = Math.min(Math.max(startWidth + dx, minW), maxW);
        chatContainer.style.width = newW + "px";
      }
      if (currentDir.includes("s")) {
        const newH = Math.min(Math.max(startHeight + dy, minH), maxH);
        chatContainer.style.height = newH + "px";
      }
      if (currentDir.includes("w")) {
        const newW = Math.min(Math.max(startWidth - dx, minW), maxW);
        chatContainer.style.width = newW + "px";
        chatContainer.style.left = startLeft + (startWidth - newW) + "px";
      }
      if (currentDir.includes("n")) {
        const newH = Math.min(Math.max(startHeight - dy, minH), maxH);
        chatContainer.style.height = newH + "px";
        chatContainer.style.top = startTop + (startHeight - newH) + "px";
      }
    });

    window.addEventListener("mouseup", () => {
      if (isResizing) {
        isResizing = false;
      }
    });
  }

  // 1. ABRIR JANELA DO CHAT (Garante posição no canto inferior direito)
  if (btnOpenChat) {
    btnOpenChat.addEventListener("click", (e) => {
      e.preventDefault();
      if (chatContainer) {
        chatContainer.style.position = "fixed";
        chatContainer.style.bottom = "80px";
        chatContainer.style.right = "20px";
        chatContainer.style.left = "auto";
        chatContainer.style.top = "auto";
        chatContainer.style.display = "flex";
      }
    });
  }

  // 2. FECHAR JANELA DO CHAT
  if (btnCloseChat) {
    btnCloseChat.addEventListener("click", (e) => {
      e.preventDefault();
      if (chatContainer) chatContainer.style.display = "none";
    });
  }

  // 3. ENVIAR PERGUNTA PARA O BACKEND
  if (chatForm) {
    chatForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const texto = chatInput.value.trim();
      if (!texto) return;

      adicionarMensagem(texto, "user");
      chatInput.value = "";

      const botMsgId = adicionarMensagem("Processando...", "bot");

      try {
        const res = await fetch(`${API_BASE_URL}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mensagem: texto }),
        });

        const data = await res.json();
        const msgElement = document.getElementById(botMsgId);

        if (msgElement) {
          if (res.ok && data.resposta) {
            msgElement.textContent = data.resposta;
          } else {
            msgElement.textContent =
              data.error || "Erro ao obter resposta da IA.";
          }
        }
      } catch (err) {
        console.error("Erro ao enviar mensagem para o chatbot:", err);
        const msgElement = document.getElementById(botMsgId);
        if (msgElement) {
          msgElement.textContent = "Erro de conexão com o servidor de chat.";
        }
      }
    });
  }

  function adicionarMensagem(texto, tipo) {
    msgCounter++;
    const msgDiv = document.createElement("div");
    const id =
      "msg-chat-" + msgCounter + "-" + Math.random().toString(36).substr(2, 4);
    msgDiv.id = id;

    msgDiv.classList.add("message", tipo);
    msgDiv.textContent = texto;

    if (chatMessages) {
      chatMessages.appendChild(msgDiv);
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }
    return id;
  }
});