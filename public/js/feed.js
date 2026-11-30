const API_BASE_URL = "https://circulariscompleto.onrender.com";
let todasEmpresas = [];
const sidebar = document.getElementById("appSidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const hamburgerBtn = document.getElementById("hamburgerBtn");

function atualizarBotaoMenu(aberto) {
  if (!hamburgerBtn) return;
  hamburgerBtn.setAttribute("aria-expanded", String(aberto));
  hamburgerBtn.setAttribute("aria-label", aberto ? "Fechar menu" : "Abrir menu");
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

function toggleSidebar() {
  const mobile = window.innerWidth <= 768;
  const aberto = mobile
    ? document.body.classList.contains("sidebar-open")
    : !document.body.classList.contains("sidebar-collapsed");
  aberto ? closeSidebar() : openSidebar();
}

function redirecionarPerfil(event) {
  if (event) event.preventDefault();

  const tipoUsuario = localStorage.getItem('tipo_usuario');

  if (tipoUsuario === 'cooperativa') {
    window.location.href = 'perfil-cooperativa.html';
  } else if (tipoUsuario === 'industria') {
    window.location.href = 'perfil.html';
  } else {
    window.location.href = 'perfil.html';
  }
}

window.addEventListener("resize", () => {
  if (window.innerWidth > 768) {
    document.body.classList.remove("sidebar-open");
    atualizarBotaoMenu(!document.body.classList.contains("sidebar-collapsed"));
  } else {
    document.body.classList.remove("sidebar-collapsed");
    atualizarBotaoMenu(document.body.classList.contains("sidebar-open"));
  }
});

document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSidebar(); });

document.querySelectorAll(".sidebar-menu a, .sidebar-footer a").forEach((link) => {
  link.addEventListener("click", () => { if (window.innerWidth <= 768) closeSidebar(); });
});

atualizarBotaoMenu(
  window.innerWidth <= 768
    ? document.body.classList.contains("sidebar-open")
    : !document.body.classList.contains("sidebar-collapsed")
);

function obterVal(obj, ...chaves) {
  if (!obj) return null;
  for (const c of chaves) {
    if (obj[c] !== undefined && obj[c] !== null && String(obj[c]).trim() !== '') {
      return obj[c];
    }
  }
  return null;
}

function obterIdProdutoSeguro(prod) {
  const bruto = obterVal(prod, 'id_prodvenda', 'id', 'id_prod', 'produto_id', 'idProduto');
  if (bruto === null || bruto === undefined) return '';
  const limpo = String(bruto).trim();
  if (!limpo || limpo === 'undefined' || limpo === 'null') return '';
  return limpo;
}

function redirecionarParaProduto(event, idProduto) {
  if (event) event.stopPropagation();

  const idLimpo =
    idProduto && String(idProduto).trim() !== '' && idProduto !== 'undefined' && idProduto !== 'null'
      ? String(idProduto).trim()
      : '';

  if (idLimpo) {
    try {
      sessionStorage.setItem('produtoDestinoHome', idLimpo);
      localStorage.setItem('produtoDestinoHome', idLimpo);
    } catch (_) {}
    window.location.href = `home.html?id=${encodeURIComponent(idLimpo)}#produto-${encodeURIComponent(idLimpo)}`;
  } else {
    window.location.href = 'home.html';
  }
}

function formatarMoeda(val) {
  if (val === null || val === undefined) return 'A negociar';
  const strVal = String(val).trim();
  if (!strVal || strVal.toLowerCase() === 'a negociar') return 'A negociar';
  if (strVal.includes('R$')) return strVal;

  const numClean = parseFloat(strVal.replace('R$', '').replace(/\./g, '').replace(',', '.').trim());
  if (!isNaN(numClean)) {
    return numClean.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
  return strVal;
}

function formatarPesoProd(val) {
  if (val === null || val === undefined) return null;
  const str = String(val).trim();
  if (!str) return null;
  if (/[a-zA-Z]/.test(str)) return str;
  return `${str} kg`;
}

function formatarQtdProd(val) {
  if (val === null || val === undefined) return null;
  const str = String(val).trim();
  if (!str) return null;
  if (/[a-zA-Z]/.test(str)) return str;
  return `${str} un`;
}

function obterProdutosArray(produtos) {
  if (Array.isArray(produtos)) return produtos;
  if (typeof produtos === 'string' && produtos.trim() !== '') {
    try {
      const parsed = JSON.parse(produtos);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }
  return [];
}

function formatarExibicao(val, sufixo = '') {
  if (val !== null && val !== undefined && String(val).trim() !== '') {
    return `${val}${sufixo}`;
  }
  return 'Não informado';
}

function formatarDataParceria(dataStr) {
  if (!dataStr) return '';
  if (dataStr.includes('T')) {
    const dt = new Date(dataStr);
    if (!isNaN(dt.getTime())) return dt.toLocaleDateString('pt-BR');
  }
  const partes = String(dataStr).split('-');
  if (partes.length === 3) return `${partes[2]}/${partes[1]}/${partes[0]}`;
  return dataStr;
}

function obterDadosUsuarioLogado() {
  const chavesStorage = ['usuarioLogado', 'usuario', 'empresa', 'user', 'dadosUsuario', 'usuarioCirculaRis'];
  let userObj = {};

  for (const chave of chavesStorage) {
    try {
      const item = localStorage.getItem(chave) || sessionStorage.getItem(chave);
      if (item) {
        const parsed = JSON.parse(item);
        userObj = { ...userObj, ...(parsed.user || parsed.usuario || parsed.empresa || parsed) };
      }
    } catch (e) {}
  }

  const idsLogados = [
    userObj.id, userObj.id_empresa, userObj.id_usuario, userObj.id_emp, userObj.id_usu, userObj.user_id,
    localStorage.getItem('id_usu'), localStorage.getItem('empresaId'), localStorage.getItem('id_empresa'),
    localStorage.getItem('id_usuario'), localStorage.getItem('id')
  ].filter(v => v !== null && v !== undefined && String(v).trim() !== '' && String(v) !== 'undefined' && String(v) !== 'null')
   .map(String);

  const emailsLogados = [
    userObj.email, userObj.email_empresa, userObj.email_usuario,
    localStorage.getItem('userEmail'), localStorage.getItem('email')
  ].filter(v => v !== null && v !== undefined && String(v).trim() !== '' && String(v) !== 'undefined' && String(v) !== 'null')
   .map(e => String(e).toLowerCase().trim());

  const cnpjsLogados = [
    userObj.cnpj, userObj.cnpj_empresa,
    localStorage.getItem('cnpj')
  ].filter(v => v !== null && v !== undefined && String(v).trim() !== '' && String(v) !== 'undefined' && String(v) !== 'null')
   .map(c => String(c).replace(/\D/g, ''));

  const idPrincipal = idsLogados[0] || '';

  return { idPrincipal, idsLogados, emailsLogados, cnpjsLogados };
}

function chavePorConta(base) {
  const { idPrincipal } = obterDadosUsuarioLogado();
  return idPrincipal ? `${base}_${idPrincipal}` : `${base}_anonimo`;
}

(function higienizarStorageFeed() {
  const { idPrincipal } = obterDadosUsuarioLogado();
  if (!idPrincipal) return;

  const ownerAnterior = localStorage.getItem('metricas_owner_id');
  if (ownerAnterior && ownerAnterior !== idPrincipal) {
    localStorage.removeItem('cooperativasSelecionadasIds');
    localStorage.removeItem('solicitacoesEnviadas');
  }
  localStorage.setItem('metricas_owner_id', idPrincipal);
})();

function obterFavoritos() {
  try {
    return JSON.parse(localStorage.getItem(chavePorConta('favoritos_empresas_circularis')) || '[]');
  } catch (e) {
    return [];
  }
}

function salvarFavoritoStorage(idEmpresa) {
  const chaveFav = chavePorConta('favoritos_empresas_circularis');
  let favs = obterFavoritos();
  if (!favs.includes(idEmpresa)) {
    favs.push(idEmpresa);
  } else {
    favs = favs.filter(id => id !== idEmpresa);
  }
  localStorage.setItem(chaveFav, JSON.stringify(favs));
  return favs.includes(idEmpresa);
}

function obterParceriasConfirmadas() {
  const acumulador = [];
  const vistos = new Set();

  const adicionarLista = (lista) => {
    if (!Array.isArray(lista)) return;
    lista.forEach((p) => {
      if (!p || typeof p !== 'object') return;
      const chaveUnica = p.ts
        ? `ts_${p.ts}`
        : `${p.id || ''}_${p.empId || ''}_${(p.nome || '').toLowerCase()}_${p.dataConfirmacao || ''}`;
      if (!vistos.has(chaveUnica)) {
        vistos.add(chaveUnica);
        acumulador.push(p);
      }
    });
  };

  try {
    adicionarLista(JSON.parse(localStorage.getItem('parceriasFechadasQR') || '[]'));
    adicionarLista(JSON.parse(localStorage.getItem('parceriasConfirmadas') || '[]'));

    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('parceriasConfirmadas_')) {
        adicionarLista(JSON.parse(localStorage.getItem(k) || '[]'));
      }
    }
  } catch (_) {}

  return acumulador;
}

function normalizarTexto(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function obterParceriasDaEmpresa(emp) {
  const parcerias = obterParceriasConfirmadas();
  if (!parcerias.length) return [];

  const idsCard = [emp.id_usu, emp.id_usuario, emp.id, emp.id_empresa, emp.id_emp]
    .filter(v => v !== null && v !== undefined && String(v).trim() !== '')
    .map(String);

  const nomeEmpNorm = normalizarTexto(emp.nome_emp || emp.nome_cooperativa || emp.razao_social || '');
  const relacionadas = [];

  parcerias.forEach((p) => {
    const pEmpId = String(p.empId || (p.tipo === 'cooperativa' ? p.id : '') || '');
    const pNomeNorm = normalizarTexto(p.nome || '');
    const pSolId = String(p.solicitanteId || p.userId || '');
    const pSolNomeNorm = normalizarTexto(p.solicitanteNome || p.meuNome || '');

    const ehFornecedorOuCoop =
      (pEmpId && idsCard.includes(pEmpId)) ||
      (nomeEmpNorm && pNomeNorm && (nomeEmpNorm === pNomeNorm || nomeEmpNorm.includes(pNomeNorm) || pNomeNorm.includes(nomeEmpNorm)));

    const ehSolicitante =
      (pSolId && idsCard.includes(pSolId)) ||
      (nomeEmpNorm && pSolNomeNorm && nomeEmpNorm === pSolNomeNorm);

    if (ehFornecedorOuCoop) {
      relacionadas.push({
        parceiroNome: p.solicitanteNome || p.meuNome || 'Empresa Parceira',
        itemOuServico: p.produto || p.servico || (p.tipo === 'cooperativa' ? 'Coleta e Triagem' : 'Resíduo Industrial'),
        data: formatarDataParceria(p.dataConfirmacao || p.dataAgendada),
        tipo: p.tipo || 'industria'
      });
    } else if (ehSolicitante) {
      relacionadas.push({
        parceiroNome: p.nome || 'Parceiro Circularis',
        itemOuServico: p.produto || p.servico || (p.tipo === 'cooperativa' ? 'Coleta e Triagem' : 'Resíduo Industrial'),
        data: formatarDataParceria(p.dataConfirmacao || p.dataAgendada),
        tipo: p.tipo || 'industria'
      });
    }
  });

  return relacionadas;
}

function montarBlocoParceriasCardHTML(parceriasEmp) {
  if (!parceriasEmp || parceriasEmp.length === 0) return '';

  const agrupadas = [];
  const mapa = new Map();

  parceriasEmp.forEach((item) => {
    const chave = `${item.parceiroNome.toLowerCase()}|${item.itemOuServico.toLowerCase()}`;
    if (mapa.has(chave)) {
      const existente = mapa.get(chave);
      existente.qtd += 1;
      existente.pontos += 10;
      if (item.data) existente.ultimaData = item.data;
    } else {
      const novo = {
        parceiroNome: item.parceiroNome,
        itemOuServico: item.itemOuServico,
        ultimaData: item.data,
        qtd: 1,
        pontos: 10
      };
      mapa.set(chave, novo);
      agrupadas.push(novo);
    }
  });

  const totalConfirmacoes = parceriasEmp.length;
  const totalPontosQR = totalConfirmacoes * 10;

  return `
    <div class="qr-partnerships-detail" style="margin-top: 10px; background: #f0fdf4; border: 1px solid #bbf7d0; border-left: 4px solid #16a34a; border-radius: 10px; padding: 12px 14px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; gap: 8px; flex-wrap: wrap;">
        <span style="font-size: 0.72rem; font-weight: 800; color: #166534; text-transform: uppercase; letter-spacing: 0.4px;">
          <i class="fa-solid fa-qrcode"></i> Parcerias Fechadas via QR Code (${totalConfirmacoes})
        </span>
        <span style="background: #16a34a; color: #ffffff; font-size: 0.7rem; font-weight: 800; padding: 2px 8px; border-radius: 12px;">
          +${totalPontosQR} pts
        </span>
      </div>
      <div style="display: flex; flex-direction: column; gap: 6px;">
        ${agrupadas.map(p => `
          <div style="background: #ffffff; border: 1px solid #dcfce7; border-radius: 8px; padding: 8px 10px; font-size: 0.8rem; color: #1e293b; display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;">
            <div>
              <div style="font-weight: 700; color: #064e3b;">
                <i class="fa-solid fa-handshake" style="color: #16a34a;"></i> ${p.parceiroNome}
              </div>
              <div style="font-size: 0.75rem; color: #475569; margin-top: 2px;">
                <strong>Operação:</strong> ${p.itemOuServico}${p.ultimaData ? ` • <span>${p.ultimaData}</span>` : ''}
              </div>
            </div>
            <span style="background: #dcfce7; color: #15803d; font-weight: 800; font-size: 0.72rem; padding: 3px 8px; border-radius: 6px; white-space: nowrap;">
              ${p.qtd > 1 ? `${p.qtd}x validadas (+${p.pontos} pts)` : 'Validada (+10 pts)'}
            </span>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

window.addEventListener('storage', (e) => {
  if (e.key && (e.key.startsWith('parcerias') || e.key.startsWith('pontosEmpresas') || e.key.startsWith('cooperativasSelecionadasIds') || e.key.startsWith('solicitacoesEnviadas'))) {
    aplicarFiltrosEOrdenacao();
  }
});

try {
  const canalSyncFeed = new BroadcastChannel('circularis_sync');
  canalSyncFeed.onmessage = (event) => {
    if (event.data && event.data.evento === 'ENTREGA_CONFIRMADA') {
      let listaFeed = JSON.parse(localStorage.getItem('parceriasFechadasQR') || '[]');
      if (!Array.isArray(listaFeed)) listaFeed = [];
      if (!event.data.ts || !listaFeed.some(item => String(item.ts) === String(event.data.ts))) {
        listaFeed.push(event.data);
        localStorage.setItem('parceriasFechadasQR', JSON.stringify(listaFeed));
      }
      aplicarFiltrosEOrdenacao();
    }
  };
} catch (_) {}

document.addEventListener('DOMContentLoaded', () => {
  const selectTipo = document.getElementById('select-filtro-tipo');
  const selectOrdenacao = document.getElementById('select-filtro-ordenacao');
  const selectCategoria = document.getElementById('select-filtro-categoria');
  const selectLocalidade = document.getElementById('select-filtro-localidade');

  if (selectTipo) selectTipo.addEventListener('change', aplicarFiltrosEOrdenacao);
  if (selectOrdenacao) selectOrdenacao.addEventListener('change', aplicarFiltrosEOrdenacao);
  if (selectCategoria) selectCategoria.addEventListener('change', aplicarFiltrosEOrdenacao);
  if (selectLocalidade) selectLocalidade.addEventListener('change', aplicarFiltrosEOrdenacao);

  carregarFeedEmpresas();

  const modal = document.getElementById('companyModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const btnContact = document.getElementById('btnContact');

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', () => modal.classList.remove('active'));
  }

  window.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.remove('active');
  });

  if (btnContact) {
    btnContact.addEventListener('click', () => {
      const action = btnContact.getAttribute('data-action');

      if (action === 'redirect_metricas') {
        const coopIdAttr = btnContact.getAttribute('data-coop-id') || '';
        const empIndexAttr = btnContact.getAttribute('data-emp-index');
        const empObj = (empIndexAttr !== null && empIndexAttr !== undefined && todasEmpresas[Number(empIndexAttr)])
          ? todasEmpresas[Number(empIndexAttr)]
          : { id_usu: coopIdAttr, nome_cooperativa: btnContact.getAttribute('data-emp-nome') || 'Cooperativa' };

        const coopId = registrarSolicitacaoIndicadoresCoop(empObj) || coopIdAttr;
        if (coopId) {
          window.location.href = `metricas.html?coop_id=${encodeURIComponent(coopId)}`;
        } else {
          window.location.href = 'rae.html';
        }
      } else if (action === 'redirect') {
        const idProdModal = btnContact.getAttribute('data-prod-id');
        redirecionarParaProduto(null, idProdModal);
      } else if (action === 'email') {
        const emailEmp = btnContact.getAttribute('data-email');
        const nomeEmp = btnContact.getAttribute('data-emp-nome') || 'Indústria';

        if (!emailEmp || emailEmp === 'Não informado' || emailEmp.trim() === '') {
          alert('Esta indústria não possui um e-mail válido cadastrado no sistema.');
          return;
        }

        const assunto = encodeURIComponent(`Interesse em Parceria / Negociação — Plataforma Circularis`);
        const corpo = encodeURIComponent(`Olá, ${nomeEmp}!\n\nEncontrei o perfil da sua empresa na plataforma Circularis e gostaria de entrar em contato para conversar sobre parcerias.`);

        window.location.href = `mailto:${emailEmp}?subject=${assunto}&body=${corpo}`;
        modal.classList.remove('active');
      }
    });
  }
});

async function carregarFeedEmpresas() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/feed/empresas`);
    if (!response.ok) throw new Error('Erro ao buscar dados do servidor');

    const dadosBanco = await response.json();
    const { idsLogados, emailsLogados, cnpjsLogados } = obterDadosUsuarioLogado();

    todasEmpresas = dadosBanco.filter(emp => {
      const empIds = [emp.id, emp.id_empresa, emp.id_usuario, emp.id_emp, emp.id_usu, emp.user_id]
        .filter(v => v !== null && v !== undefined && String(v).trim() !== '')
        .map(String);

      const empEmails = [emp.email, emp.email_empresa, emp.email_usuario]
        .filter(v => v !== null && v !== undefined && String(v).trim() !== '')
        .map(e => String(e).toLowerCase().trim());

      const empCnpjs = [emp.cnpj, emp.cnpj_empresa]
        .filter(v => v !== null && v !== undefined && String(v).trim() !== '')
        .map(c => String(c).replace(/\D/g, ''));

      if (empIds.some(id => idsLogados.some(idLog => String(idLog) === String(id)))) return false;
      if (empEmails.some(email => emailsLogados.includes(email))) return false;
      if (empCnpjs.some(cnpj => cnpjsLogados.includes(cnpj))) return false;

      return true;
    });

    preencherOpcoesFiltros(todasEmpresas);
    aplicarFiltrosEOrdenacao();
  } catch (err) {
    console.error('Erro no feed:', err);
  }
}

function preencherOpcoesFiltros(empresas) {
  const selectLocal = document.getElementById('select-filtro-localidade');
  const selectCat = document.getElementById('select-filtro-categoria');

  if (selectLocal) {
    const localidades = new Set();
    empresas.forEach(emp => {
      const loc = emp.localizacao || emp.endereco;
      if (loc) localidades.add(String(loc).trim());
    });

    selectLocal.innerHTML = '<option value="">Todas as Localidades</option>' +
      Array.from(localidades).sort().map(loc => `<option value="${loc}">${loc}</option>`).join('');
  }

  if (selectCat) {
    const categorias = new Set();
    empresas.forEach(emp => {
      if (emp.categoria) categorias.add(String(emp.categoria).trim());
      const prods = obterProdutosArray(emp.produtos);
      prods.forEach(p => { if (p.categoria) categorias.add(String(p.categoria).trim()); });
    });

    selectCat.innerHTML = '<option value="">Todas as Categorias</option>' +
      Array.from(categorias).sort().map(cat => `<option value="${cat}">${cat}</option>`).join('');
  }
}

function aplicarFiltrosEOrdenacao() {
  const tipoVal = document.getElementById('select-filtro-tipo')?.value || 'todas';
  const ordenacaoVal = document.getElementById('select-filtro-ordenacao')?.value || 'padrao';
  const categoriaVal = document.getElementById('select-filtro-categoria')?.value || '';
  const localidadeVal = document.getElementById('select-filtro-localidade')?.value || '';

  const listaFavoritos = obterFavoritos();

  let resultado = todasEmpresas.filter(emp => {
    const realEmpIndex = todasEmpresas.indexOf(emp);
    const idEmpresaUnico = emp.id_usu || emp.id ? `emp_${emp.id_usu || emp.id}` : `emp_idx_${realEmpIndex}`;

    const t = String(emp.tipo_usuario || '').toLowerCase().trim();
    const ehCoop = t === 'cooperativa' || (t.includes('coop') && !t.includes('indus'));
    const ehInd = !ehCoop;

    if (tipoVal === 'industria' && !ehInd) return false;
    if (tipoVal === 'cooperativa' && !ehCoop) return false;
    if (ordenacaoVal === 'favoritos' && !listaFavoritos.includes(idEmpresaUnico)) return false;

    if (categoriaVal) {
      const catEmp = (emp.categoria || '').toLowerCase();
      const prods = obterProdutosArray(emp.produtos);
      const temProdCat = prods.some(p => (p.categoria || '').toLowerCase().includes(categoriaVal.toLowerCase()));
      if (!catEmp.includes(categoriaVal.toLowerCase()) && !temProdCat) return false;
    }

    if (localidadeVal) {
      const locEmp = (emp.localizacao || '').toLowerCase();
      if (!locEmp.includes(localidadeVal.toLowerCase())) return false;
    }

    return true;
  });

  if (ordenacaoVal === 'proximos') {
    resultado.sort((a, b) => (a.localizacao || '').localeCompare(b.localizacao || ''));
  } else {
    resultado.sort((a, b) => Number(b.id_usu || b.id || 0) - Number(a.id_usu || a.id || 0));
  }

  renderizarPostsEmpresas(resultado);
}

function obterArquivosCertificadosCoop(emp) {
  if (!emp || typeof emp !== 'object') return [];

  const listasCandidatas = [
    emp.arquivos,
    emp.certificados,
    emp.certificacoes,
    emp.documentos_certificados,
    emp.arquivos_certificados,
    emp.lista_certificados
  ];

  for (const lista of listasCandidatas) {
    let arr = lista;
    if (typeof lista === 'string' && lista.trim() !== '') {
      try {
        const parsed = JSON.parse(lista);
        arr = Array.isArray(parsed) ? parsed : lista.split(',').map(s => s.trim()).filter(Boolean);
      } catch (_) {
        arr = lista.split(',').map(s => s.trim()).filter(Boolean);
      }
    }

    if (Array.isArray(arr) && arr.length > 0) {
      return arr.filter(item => {
        if (!item) return false;
        if (typeof item === 'string') {
          const limpo = item.trim();
          return limpo !== '' && !['null', 'undefined', 'false'].includes(limpo.toLowerCase());
        }
        if (typeof item === 'object') {
          const nomeItem = String(item.nome || item.nome_arquivo || item.titulo || '').trim();
          const tipoMime = String(item.tipo || item.tipo_arquivo || item.categoria || '').toLowerCase();
          const temTamanhoOuMime = Boolean(item.tamanho || item.size || tipoMime);

          if (
            tipoMime.includes('perfil') ||
            tipoMime.includes('foto') ||
            tipoMime.includes('avatar') ||
            tipoMime.startsWith('image/')
          ) {
            return false;
          }

          return Boolean(
            nomeItem ||
            temTamanhoOuMime ||
            item.url || item.arquivo || item.certificado || item.id || item.caminho || item.file_url
          );
        }
        return true;
      });
    }
  }

  return [];
}

function obterQuantidadeCertificadosBanco(emp) {
  if (!emp || typeof emp !== 'object') return 0;

  const arquivosValidos = obterArquivosCertificadosCoop(emp);
  if (arquivosValidos.length > 0) return arquivosValidos.length;

  const camposContagem = [
    emp.qtd_certificados,
    emp.quantidade_certificados,
    emp.total_certificados,
    emp.certificados_count,
    emp.num_certificados
  ];
  for (const campo of camposContagem) {
    if (campo !== undefined && campo !== null && String(campo).trim() !== '') {
      const num = Number(campo);
      if (!Number.isNaN(num) && num > 0) return Math.floor(num);
    }
  }

  const camposUnicos = [
    emp.certificado,
    emp.certificado_url,
    emp.url_certificado,
    emp.arquivo_certificado,
    emp.certificado_arquivo,
    emp.possui_certificado
  ];
  for (const unico of camposUnicos) {
    if (unico === true) return 1;
    if (typeof unico === 'string') {
      const limpo = unico.trim();
      if (limpo && !['false', 'null', 'undefined', '0', 'nao', 'não'].includes(limpo.toLowerCase())) {
        return 1;
      }
    }
  }

  return 0;
}

function montarSeloCertificadoCoopHTML(emp, ehCooperativa) {
  if (!ehCooperativa) return '';

  const totalCertificados = obterQuantidadeCertificadosBanco(emp);
  if (totalCertificados <= 0) return '';

  const rotulo = totalCertificados > 2
    ? `Certificação atrelada • ${totalCertificados} certificados`
    : 'Certificação atrelada';

  return `
    <span class="badge-certificado-coop" style="background:#ecfdf5; color:#047857; border:1px solid #6ee7b7; padding:4px 10px; border-radius:20px; font-size:0.72rem; font-weight:800; display:inline-flex; align-items:center; gap:5px;">
      <i class="fa-solid fa-certificate"></i> ${rotulo}
    </span>
  `;
}

function montarBlocoCertificadoModalHTML(emp, ehCooperativa) {
  if (!ehCooperativa) return '';

  const arquivosValidos = obterArquivosCertificadosCoop(emp);
  const totalCertificados = obterQuantidadeCertificadosBanco(emp);
  if (totalCertificados <= 0) return '';

  const descricaoQtd = totalCertificados > 2
    ? `Esta cooperativa possui certificação atrelada com <strong>${totalCertificados} certificados</strong> registrados no banco.`
    : `Esta cooperativa possui <strong>certificação atrelada</strong> registrada no banco (${totalCertificados} ${totalCertificados === 1 ? 'arquivo' : 'arquivos'}).`;

  const nomesArquivos = arquivosValidos
    .map(a => typeof a === 'string' ? a : (a.nome || a.nome_arquivo || a.titulo || 'Documento'))
    .filter(Boolean);

  const listaNomesHTML = nomesArquivos.length > 0
    ? `<ul style="margin: 8px 0 0 18px; padding: 0; font-size: 0.78rem; color: #064e3b;">${nomesArquivos.map(n => `<li>${n}</li>`).join('')}</ul>`
    : '';

  return `
    <div style="margin-top: 10px; background: #ecfdf5; border: 1px solid #a7f3d0; border-left: 4px solid #059669; border-radius: 10px; padding: 12px 14px; font-size: 0.84rem; color: #065f46;">
      <div style="font-weight: 800; display: flex; align-items: center; gap: 6px; margin-bottom: 4px;">
        <i class="fa-solid fa-certificate"></i> CERTIFICAÇÃO ATRELADA
      </div>
      <div>${descricaoQtd}</div>
      ${listaNomesHTML}
    </div>
  `;
}

function obterCamposCompletosCoop(emp) {
  const taxaFixaVal = obterVal(emp, 'taxa_fixa', 'taxafixa', 'val_taxa_fixa');
  const taxaServicoVal = obterVal(emp, 'taxa_servico', 'taxaservico', 'taxa');
  const taxaTriagemVal = obterVal(emp, 'taxa_triagem', 'taxatriagem');
  const tipoTaxaVal = obterVal(emp, 'tipo_taxa_servico', 'tipotaxaservico', 'tipo_taxa');
  const categoriaMatVal = obterVal(emp, 'categoria_material', 'categoria');

  const qMinVal = obterVal(emp, 'qtd_minima', 'quant_min', 'qtd_min', 'quantidade_minima', 'coop_qmin');
  const qMaxVal = obterVal(emp, 'qtd_maxima', 'quant_max', 'qtd_max', 'quantidade_maxima', 'coop_qmax');
  const qGeral = obterVal(emp, 'quantidade', 'qtd', 'quant');

  const pMinVal = obterVal(emp, 'peso_minimo', 'peso_min', 'coop_pmin');
  const pMaxVal = obterVal(emp, 'peso_maximo', 'peso_max', 'coop_pmax');
  const pGeral = obterVal(emp, 'peso', 'peso_total');

  const servicosVal = obterVal(emp, 'servicos', 'servicos_prestados');
  const logisticaVal = obterVal(emp, 'logistica', 'capacidade_coleta');
  const atuacaoVal = obterVal(emp, 'atuacao_principal', 'area_atuacao');
  const infoAddVal = obterVal(emp, 'info_adicionais', 'info_add');

  let qtdTexto = 'Não informada';
  if (qMinVal !== null || qMaxVal !== null) {
    if (qMinVal !== null && qMaxVal !== null) qtdTexto = `${qMinVal} un - ${qMaxVal} un`;
    else if (qMinVal !== null) qtdTexto = `Mín: ${qMinVal} un`;
    else qtdTexto = `Máx: ${qMaxVal} un`;
  } else if (qGeral !== null) {
    qtdTexto = formatarQtdProd(qGeral) || `${qGeral}`;
  }

  let pesoTexto = 'Não informado';
  if (pMinVal !== null || pMaxVal !== null) {
    if (pMinVal !== null && pMaxVal !== null) pesoTexto = `${pMinVal} kg - ${pMaxVal} kg`;
    else if (pMinVal !== null) pesoTexto = `Mín: ${pMinVal} kg`;
    else pesoTexto = `Máx: ${pMaxVal} kg`;
  } else if (pGeral !== null) {
    pesoTexto = formatarPesoProd(pGeral) || `${pGeral}`;
  }

  return {
    taxaFixaVal,
    taxaServicoVal,
    taxaTriagemVal,
    tipoTaxaVal,
    categoriaMatVal,
    qtdTexto,
    pesoTexto,
    servicosVal,
    logisticaVal,
    atuacaoVal,
    infoAddVal
  };
}

function registrarSolicitacaoIndicadoresCoop(emp) {
  const coopId = String(obterVal(emp, 'id_usu', 'id_usuario', 'id', 'id_perfil_coop', 'id_empresa') || '').trim();
  const coopNome = String(obterVal(emp, 'nome_cooperativa', 'nome_emp', 'razao_social') || 'Cooperativa').trim();
  const { idPrincipal } = obterDadosUsuarioLogado();

  const chavesIds = ['cooperativasSelecionadasIds'];
  if (idPrincipal) {
    chavesIds.push(`cooperativasSelecionadasIds_${idPrincipal}`);
    localStorage.setItem('metricas_owner_id', idPrincipal);
  }

  if (coopId) {
    chavesIds.forEach((chave) => {
      try {
        let atual = JSON.parse(localStorage.getItem(chave) || '[]');
        if (!Array.isArray(atual)) atual = [];
        if (!atual.includes(coopId)) {
          atual.push(coopId);
        }
        localStorage.setItem(chave, JSON.stringify(atual));
      } catch (_) {}
    });
  }

  const registroSolicitacao = {
    id: coopId || `coop_${Date.now()}`,
    coopId: coopId || '',
    nome: coopNome,
    tipo: 'cooperativa',
    status: 'solicitado_indicadores',
    solicitanteId: idPrincipal || '',
    dataSolicitacao: new Date().toISOString()
  };

  const chavesSolicitacoes = ['solicitacoesEnviadas', 'cooperativasSolicitadas'];
  if (idPrincipal) {
    chavesSolicitacoes.push(`solicitacoesEnviadas_${idPrincipal}`);
    chavesSolicitacoes.push(`cooperativasSolicitadas_${idPrincipal}`);
  }

  chavesSolicitacoes.forEach((chave) => {
    try {
      let lista = JSON.parse(localStorage.getItem(chave) || '[]');
      if (!Array.isArray(lista)) lista = [];
      const jaExiste = lista.some(item =>
        item && (
          (coopId && String(item.coopId || item.id || '') === coopId) ||
          (String(item.nome || '').toLowerCase() === coopNome.toLowerCase())
        )
      );
      if (!jaExiste) {
        lista.push(registroSolicitacao);
        localStorage.setItem(chave, JSON.stringify(lista));
      }
    } catch (_) {}
  });

  try {
    const canal = new BroadcastChannel('circularis_sync');
    canal.postMessage({
      evento: 'COOPERATIVA_SOLICITADA_INDICADORES',
      ...registroSolicitacao
    });
  } catch (_) {}

  return coopId;
}

function solicitarIndicadoresCoopDireto(event, empIndex) {
  if (event) event.stopPropagation();
  const emp = todasEmpresas[empIndex];
  if (!emp) return;

  const coopId = registrarSolicitacaoIndicadoresCoop(emp);
  if (coopId) {
    window.location.href = `metricas.html?coop_id=${encodeURIComponent(coopId)}`;
  } else {
    window.location.href = 'rae.html';
  }
}

function renderizarPostsEmpresas(lista) {
  const feedGrid = document.getElementById('feedGridContainer') || document.querySelector('.feed-grid');
  if (!feedGrid) return;

  if (!lista || lista.length === 0) {
    feedGrid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 2.5rem;">
        <p style="color: #a3c4b0; font-size: 1.1rem; font-weight: 600;">Nenhum anúncio encontrado com os filtros selecionados.</p>
      </div>
    `;
    return;
  }

  feedGrid.innerHTML = '';
  const listaFavoritos = obterFavoritos();

  lista.forEach((emp) => {
    const realEmpIndex = todasEmpresas.indexOf(emp);
    const cardEmpresa = document.createElement('article');
    cardEmpresa.className = 'main-company-post';

    const fotoLogo = emp.foto_perfil || 'img/circularis.png';
    const nomeEmpresa = emp.nome_emp || emp.nome_cooperativa || emp.razao_social || 'Empresa';
    const local = emp.localizacao || 'Não informada';
    const descEmpresa = emp.descricao || 'Sem descrição cadastrada.';

    const t = String(emp.tipo_usuario || '').toLowerCase().trim();
    const ehCooperativa = t === 'cooperativa' || (t.includes('coop') && !t.includes('indus'));
    const tipoFormatado = ehCooperativa ? 'Cooperativa' : 'Indústria';

    const atuacao = emp.atuacao_principal || emp.area_atuacao || '';
    const infoAdd = emp.info_adicionais || emp.info_add || '';

    const subheadAtuacao = atuacao
      ? `<div style="font-size: 0.78rem; font-weight: 700; color: #166534; margin-top: 2px;"><i class="fa-solid fa-briefcase"></i> ${atuacao}</div>`
      : '';

    const produtosArray = obterProdutosArray(emp.produtos);
    const carouselId = `carousel_${realEmpIndex}`;
    const temMaisDeUm = produtosArray.length > 1;

    const empId = emp.id_usu || emp.id;
    const idEmpresaUnico = empId ? `emp_${empId}` : `emp_idx_${realEmpIndex}`;
    const isFavorito = listaFavoritos.includes(idEmpresaUnico);

    const parceriasEmp = obterParceriasDaEmpresa(emp);
    const possuiParceria = parceriasEmp.length > 0;
    const detalheParceriasHTML = montarBlocoParceriasCardHTML(parceriasEmp);

    const seloParceriaHeader = possuiParceria
      ? `<span style="background:#dcfce7; color:#166534; border:1px solid #86efac; padding:4px 10px; border-radius:20px; font-size:0.72rem; font-weight:800; display:inline-flex; align-items:center; gap:5px;">
           <i class="fa-solid fa-handshake"></i> ${parceriasEmp.length > 1 ? `${parceriasEmp.length} PARCERIAS QR` : 'PARCERIA ATIVA'}
         </span>`
      : '';

    const seloCertificadoCoop = montarSeloCertificadoCoopHTML(emp, ehCooperativa);

    let subpostsHTML = '';

    if (ehCooperativa) {
      const infoCoop = obterCamposCompletosCoop(emp);
      subpostsHTML = `
        <div class="subposts-section">
          <span class="subposts-section-title">INFORMAÇÕES REGISTRADAS DA COOPERATIVA:</span>
          <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap:8px; margin:8px 0 10px 0; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:10px 12px; font-size:0.78rem; color:#1e293b;">
            <div><strong>Serviços:</strong> ${formatarExibicao(infoCoop.servicosVal)}</div>
            <div><strong>Logística:</strong> ${formatarExibicao(infoCoop.logisticaVal)}</div>
            <div><strong>Peso:</strong> ${infoCoop.pesoTexto}</div>
            <div><strong>Quantidade:</strong> ${infoCoop.qtdTexto}</div>
            <div><strong>Taxa Fixa:</strong> ${formatarMoeda(infoCoop.taxaFixaVal)}</div>
            <div><strong>Taxa Serviço:</strong> ${formatarMoeda(infoCoop.taxaServicoVal)}</div>
            ${infoCoop.taxaTriagemVal !== null && infoCoop.taxaTriagemVal !== undefined ? `<div><strong>Taxa Triagem:</strong> ${formatarMoeda(infoCoop.taxaTriagemVal)}</div>` : ''}
            ${infoCoop.categoriaMatVal ? `<div><strong>Material:</strong> ${infoCoop.categoriaMatVal}</div>` : ''}
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn-info-empresa-action" onclick="abrirModalSubproduto(${realEmpIndex}, null)">
              <i class="fa-solid fa-address-card"></i> Ver Informações Completas
            </button>
            <button type="button" class="btn-info-empresa-action" onclick="solicitarIndicadoresCoopDireto(event, ${realEmpIndex})">
              <i class="fa-solid fa-chart-line"></i> Solicitar / Ir para Indicadores
            </button>
          </div>
        </div>
      `;
    } else if (produtosArray.length > 0) {
      subpostsHTML = `
        <div class="subposts-section">
          <div class="subposts-header-row">
            <span class="subposts-section-title">PRODUTOS / RESÍDUOS OFERTADOS:</span>
            <span class="subposts-count-tag">${produtosArray.length} item(ns)</span>
          </div>

          <div class="subposts-carousel-container">
            ${temMaisDeUm ? `<button type="button" class="carousel-btn prev-btn" onclick="moverCarrossel('${carouselId}', -1)"><i class="fa-solid fa-chevron-left"></i></button>` : ''}

            <div class="subposts-carousel-track" id="carousel-track-${carouselId}">
              ${produtosArray.map((p, pIndex) => {
                const fotoProd = p.foto || p.imagem || 'img/circularis.png';
                const nomeProd = p.nome_prod || p.nome || 'Produto Sem Nome';
                const prodId = obterIdProdutoSeguro(p);

                const qtdP = obterVal(p, 'quantidade', 'qtd', 'quant');
                const pesoP = obterVal(p, 'peso', 'peso_total', 'peso_kg');
                const precoP = obterVal(p, 'preco', 'valor');

                const qtdTxt = formatarQtdProd(qtdP);
                const pesoTxt = formatarPesoProd(pesoP);
                const precoProd = formatarMoeda(precoP);

                let badgeTxt = 'Consulte';
                if (qtdTxt && pesoTxt) badgeTxt = `${qtdTxt} | ${pesoTxt}`;
                else if (qtdTxt) badgeTxt = qtdTxt;
                else if (pesoTxt) badgeTxt = pesoTxt;

                return `
                  <div class="product-subpost-card" onclick="abrirModalSubproduto(${realEmpIndex}, ${pIndex})">
                    <div class="subpost-thumb-wrapper">
                      <img src="${fotoProd}" alt="${nomeProd}" class="subpost-img" onerror="this.src='img/circularis.png'">
                      <span class="subpost-qty-badge">${badgeTxt}</span>
                    </div>
                    <div class="subpost-info">
                      <h4 class="subpost-title">${nomeProd}</h4>
                      <span class="subpost-price">${precoProd}</span>
                      
                      <button type="button" class="subpost-action-btn" onclick="redirecionarParaProduto(event, '${prodId}')">
                        Ver Detalhes do Produto <i class="fa-solid fa-chevron-right"></i>
                      </button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>

            ${temMaisDeUm ? `<button type="button" class="carousel-btn next-btn" onclick="moverCarrossel('${carouselId}', 1)"><i class="fa-solid fa-chevron-right"></i></button>` : ''}
          </div>
        </div>
      `;
    } else {
      subpostsHTML = `
        <div class="subposts-section">
          <span class="subposts-section-title">INFORMAÇÕES DA EMPRESA:</span>
          <p style="font-size:0.8rem; color:#64748b; margin-top:2px; margin-bottom:6px;">Sem publicações ativas de produtos no momento.</p>
          <button type="button" class="btn-info-empresa-action" onclick="abrirModalSubproduto(${realEmpIndex}, null)">
            <i class="fa-solid fa-address-card"></i> Ver Informações Registradas
          </button>
        </div>
      `;
    }

    cardEmpresa.innerHTML = `
      <header class="main-post-header">
        <div class="company-brand-info">
          <img src="${fotoLogo}" alt="${nomeEmpresa}" class="company-main-logo" onerror="this.src='img/circularis.png'">
          <div class="company-text-meta">
            <h2 class="company-post-title">${nomeEmpresa}</h2>
            <span class="company-post-location"><i class="fa-solid fa-location-dot"></i> ${local}</span>
            ${subheadAtuacao}
          </div>
        </div>
        
        <div class="company-header-actions">
          ${seloCertificadoCoop}
          ${seloParceriaHeader}
          <span class="company-category-badge">${tipoFormatado.toUpperCase()}</span>
          <button type="button" class="btn-favorito-empresa ${isFavorito ? 'favoritado' : ''}" onclick="toggleFavoritoEmpresa(event, this, '${idEmpresaUnico}')">
            <i class="${isFavorito ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
          </button>
        </div>
      </header>

      <p class="company-post-description">${descEmpresa}</p>
      ${infoAdd ? `<p style="font-size:0.8rem; color:#475569; font-style:italic; margin-top:-4px;"> <strong>Obs:</strong> ${infoAdd}</p>` : ''}

      ${subpostsHTML}

      ${detalheParceriasHTML}

      <footer class="main-post-footer">
        <span class="subposts-count-indicator" style="${possuiParceria ? 'color:#15803d; font-weight:800;' : ''}">
          ${possuiParceria
            ? `🤝 ${parceriasEmp.length} Parceria(s) Validada(s) via QR Code (+${parceriasEmp.length * 10} pts)`
            : (ehCooperativa ? 'Cooperativa Credenciada' : 'Anúncio Oficial Fornecedor')}
        </span>
      </footer>
    `;

    feedGrid.appendChild(cardEmpresa);
  });
}

function toggleFavoritoEmpresa(event, btnElement, idEmpresa) {
  event.stopPropagation();
  const ehFav = salvarFavoritoStorage(idEmpresa);
  const icone = btnElement.querySelector('i');
  btnElement.classList.toggle('favoritado', ehFav);
  icone.className = ehFav ? 'fa-solid fa-heart' : 'fa-regular fa-heart';
}

function moverCarrossel(carouselId, direcao) {
  const track = document.getElementById(`carousel-track-${carouselId}`);
  if (track) track.scrollBy({ left: direcao * track.clientWidth, behavior: 'smooth' });
}

function abrirModalSubproduto(empIndex, prodIndex) {
  const modal = document.getElementById('companyModal');
  if (!modal) return;

  const emp = todasEmpresas[empIndex];
  if (!emp) return;

  const empId = emp.id_usu || emp.id;
  const t = String(emp.tipo_usuario || '').toLowerCase().trim();
  const ehCooperativa = t === 'cooperativa' || (t.includes('coop') && !t.includes('indus'));

  const produtosArray = obterProdutosArray(emp.produtos);
  const prod = (prodIndex !== null && prodIndex !== undefined) ? produtosArray[prodIndex] : null;

  const btnContact = document.getElementById('btnContact');
  if (btnContact) {
    if (prod) {
      const prodId = obterIdProdutoSeguro(prod);
      btnContact.setAttribute('data-action', 'redirect');
      btnContact.setAttribute('data-prod-id', prodId);
      btnContact.innerHTML = `<i class="fa-solid fa-cart-shopping"></i> Ir para Negociação / Cotação`;
    } else if (ehCooperativa) {
      const idCoopModal = obterVal(emp, 'id_usu', 'id_usuario', 'id', 'id_perfil_coop', 'id_empresa') || '';
      const nomeCoopModal = obterVal(emp, 'nome_cooperativa', 'nome_emp', 'razao_social') || 'Cooperativa';
      btnContact.setAttribute('data-action', 'redirect_metricas');
      btnContact.setAttribute('data-coop-id', String(idCoopModal));
      btnContact.setAttribute('data-emp-index', String(empIndex));
      btnContact.setAttribute('data-emp-nome', String(nomeCoopModal));
      btnContact.innerHTML = `<i class="fa-solid fa-calculator"></i> Simular & Comparar Custos nas Métricas`;
    } else {
      const emailEmp = obterVal(emp, 'email', 'email_empresa');
      btnContact.setAttribute('data-action', 'email');
      btnContact.setAttribute('data-email', emailEmp || '');
      btnContact.setAttribute('data-emp-nome', emp.nome_emp || 'Indústria');
      btnContact.innerHTML = `<i class="fa-solid fa-envelope"></i> Enviar E-mail para ${emp.nome_emp || 'Indústria'}`;
    }
  }

  document.getElementById('modalName').textContent = prod ? (prod.nome_prod || prod.nome) : (emp.nome_emp || emp.nome_cooperativa || 'Empresa');
  document.getElementById('modalBadge').textContent = (prod ? (prod.categoria || 'Resíduo') : (ehCooperativa ? 'Cooperativa' : 'Indústria')).toUpperCase();
  document.getElementById('modalLocation').innerHTML = `<i class="fa-solid fa-location-dot"></i> ${emp.localizacao || 'Não informada'}`;
  document.getElementById('modalDesc').textContent = prod ? (prod.descricao || 'Sem descrição.') : (emp.descricao || 'Sem descrição.');

  const parceriasEmp = obterParceriasDaEmpresa(emp);
  const blocoParceriasModal = montarBlocoParceriasCardHTML(parceriasEmp);

  const tagsContainer = document.getElementById('modalTags');
  if (tagsContainer) {
    if (prod) {
      const qtdVal = obterVal(prod, 'quantidade', 'qtd', 'quant');
      const pesoVal = obterVal(prod, 'peso', 'peso_total', 'peso_kg');
      const precoVal = obterVal(prod, 'preco', 'valor');

      tagsContainer.innerHTML = `
        <div style="background:#f0fdf4; padding:16px; border-radius:12px; border:1px solid #bbf7d0; width:100%;">
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; font-size:0.9rem;">
            <div><strong>Quantidade:</strong> ${formatarExibicao(formatarQtdProd(qtdVal))}</div>
            <div><strong>Peso:</strong> ${formatarExibicao(formatarPesoProd(pesoVal))}</div>
            <div><strong>Preço:</strong> ${formatarMoeda(precoVal)}</div>
          </div>
        </div>
        ${blocoParceriasModal}
      `;
    } else if (ehCooperativa) {
      const infoCoop = obterCamposCompletosCoop(emp);

      tagsContainer.innerHTML = `
        <div style="background:#f8fafc; padding:18px; border-radius:12px; border:1px solid #e2e8f0; width:100%;">
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:14px; font-size:0.88rem; color:#1e293b;">
            <div><span style="font-size:0.72rem; font-weight:800; color:#64748b;">TAXA FIXA</span><div style="font-weight:700; color:#15803d;">${formatarMoeda(infoCoop.taxaFixaVal)}</div></div>
            <div><span style="font-size:0.72rem; font-weight:800; color:#64748b;">TAXA DE SERVIÇO</span><div style="font-weight:700; color:#15803d;">${formatarMoeda(infoCoop.taxaServicoVal)}</div></div>
            <div><span style="font-size:0.72rem; font-weight:800; color:#64748b;">TAXA DE TRIAGEM</span><div style="font-weight:700; color:#15803d;">${formatarMoeda(infoCoop.taxaTriagemVal)}</div></div>
            <div><span style="font-size:0.72rem; font-weight:800; color:#64748b;">CATEGORIA / MATERIAL</span><div style="font-weight:700; color:#334155;">${formatarExibicao(infoCoop.categoriaMatVal)}</div></div>
            <div style="grid-column: span 2;"><span style="font-size:0.72rem; font-weight:800; color:#64748b;">TIPO DE COBRANÇA</span><div style="font-weight:700; color:#334155;">${formatarExibicao(infoCoop.tipoTaxaVal)}</div></div>
            <div><span style="font-size:0.72rem; font-weight:800; color:#64748b;">QUANTIDADE</span><div style="font-weight:700; color:#334155;">${infoCoop.qtdTexto}</div></div>
            <div><span style="font-size:0.72rem; font-weight:800; color:#64748b;">FAIXA DE PESO</span><div style="font-weight:700; color:#334155;">${infoCoop.pesoTexto}</div></div>
            <div style="grid-column: span 2;"><span style="font-size:0.72rem; font-weight:800; color:#64748b;">ATUAÇÃO PRINCIPAL</span><div style="font-weight:700; color:#334155;">${formatarExibicao(infoCoop.atuacaoVal)}</div></div>
            <div style="grid-column: span 2;"><span style="font-size:0.72rem; font-weight:800; color:#64748b;">SERVIÇOS PRESTADOS</span><div style="font-weight:700; color:#334155;">${formatarExibicao(infoCoop.servicosVal)}</div></div>
            <div style="grid-column: span 2;"><span style="font-size:0.72rem; font-weight:800; color:#64748b;">LOGÍSTICA & COLETA</span><div style="font-weight:700; color:#334155;">${formatarExibicao(infoCoop.logisticaVal)}</div></div>
            <div style="grid-column: span 2;"><span style="font-size:0.72rem; font-weight:800; color:#64748b;">INFORMAÇÕES ADICIONAIS</span><div style="font-weight:700; color:#334155;">${formatarExibicao(infoCoop.infoAddVal)}</div></div>
          </div>
        </div>
        ${montarBlocoCertificadoModalHTML(emp, true)}
        ${blocoParceriasModal}
      `;
    } else {
      const atuacaoVal = obterVal(emp, 'atuacao_principal', 'area_atuacao');
      const infoAddVal = obterVal(emp, 'info_adicionais', 'info_add');

      tagsContainer.innerHTML = `
        <div style="background:#f8fafc; padding:18px; border-radius:12px; border:1px solid #e2e8f0; width:100%;">
          <div style="display:grid; grid-template-columns: 1fr; gap:12px; font-size:0.88rem; color:#1e293b;">
            <div><span style="font-size:0.72rem; font-weight:800; color:#64748b;">ATUAÇÃO PRINCIPAL</span><div style="font-weight:700; color:#334155;">${formatarExibicao(atuacaoVal)}</div></div>
            <div><span style="font-size:0.72rem; font-weight:800; color:#64748b;">INFORMAÇÕES ADICIONAIS</span><div style="font-weight:700; color:#334155;">${formatarExibicao(infoAddVal)}</div></div>
          </div>
        </div>
        ${blocoParceriasModal}
      `;
    }
  }

  const cnpjEl = document.getElementById('modalCnpj');
  const phoneEl = document.getElementById('modalPhone');
  const emailEl = document.getElementById('modalEmail');

  if (cnpjEl) cnpjEl.textContent = formatarExibicao(obterVal(emp, 'cnpj', 'cnpj_empresa'));
  if (phoneEl) phoneEl.textContent = formatarExibicao(obterVal(emp, 'telefone', 'tel', 'celular', 'telefone_empresa'));
  if (emailEl) emailEl.textContent = formatarExibicao(obterVal(emp, 'email', 'email_empresa', 'email_usuario'));

  modal.classList.add('active');
}