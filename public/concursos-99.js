const HORARIOS_PADRAO = [
  '08:10', '09:10', '10:10', '11:10', '12:10', '13:10',
  '14:10', '15:10', '16:10', '17:10', '18:10', '19:10',
  '19:45', '20:50', '21:10'
];

const AGENTE_AQUECIMENTO_ATIVO = true;

const cicloDataLabelEl = document.getElementById('ciclo-data-label');
const trilhoEl = document.getElementById('carrossel-trilho');
const dotsEl = document.getElementById('carrossel-dots');
const contadorEl = document.getElementById('carrossel-contador');
const btnPrevEl = document.getElementById('btn-carrossel-prev');
const btnNextEl = document.getElementById('btn-carrossel-next');
const proximoTextoEl = document.getElementById('proximo-concurso-texto');

const inputBuscaIdEl = document.getElementById('input-consulta-id');
const btnConsultarIdEl = document.getElementById('btn-consultar-id');
const resultadoConsultaIdEl = document.getElementById('resultado-consulta-id');
const btnAbrirConsultaTopEl = document.getElementById('btn-abrir-consulta-top');

const btnCopiarLinkEl = document.getElementById('btn-copiar-link');
const qrConviteAmigosEl = document.getElementById('qr-convite-amigos');
const qrFallbackBoxEl = document.getElementById('qr-fallback-box');
const qrLinkDiretoEl = document.getElementById('qr-link-direto');

const modalConcursoEl = document.getElementById('modal-concurso');
const btnFecharModalEl = document.getElementById('btn-fechar-modal');
const modalCodigoEl = document.getElementById('modal-concurso-codigo');
const modalTituloEl = document.getElementById('modal-concurso-titulo');
const modalCronometroEl = document.getElementById('modal-cronometro');
const modalStatusBadgeEl = document.getElementById('modal-status-badge');
const modalResultadoConteudoEl = document.getElementById('modal-resultado-conteudo');
const slotAgentesEl = document.getElementById('slot-agentes-futuro');

const gradeDezenasEl = document.getElementById('grade-dezenas');
const btnSurpresinhaEl = document.getElementById('btn-surpresinha');
const dezenaDisplayEl = document.getElementById('dezena-selecionada-display');
const formReservaEl = document.getElementById('form-reserva-bilhete');
const inputNomeEl = document.getElementById('input-nome-participante');
const inputContatoEl = document.getElementById('input-contato-participante');
const btnConfirmarReservaEl = document.getElementById('btn-confirmar-reserva');

const modalPixEl = document.getElementById('modal-pix-provisorio');
const btnFecharPixEl = document.getElementById('btn-fechar-pix');
const btnConcluirPixEl = document.getElementById('btn-concluir-pix');
const pixDetalhesEl = document.getElementById('pix-detalhes-bilhete');
const pixQrImagemEl = document.getElementById('pix-qr-imagem');
const pixQrFallbackEl = document.getElementById('pix-qr-fallback');
const pixChaveTextoEl = document.getElementById('pix-chave-texto');
const btnCopiarPixEl = document.getElementById('btn-copiar-pix');
const pixRecebedorInfoEl = document.getElementById('pix-recebedor-info');
const btnConsultarCriadoEl = document.getElementById('btn-consultar-bilhete-criado');

let concursosAtivos = [];
let resultadosPorHorario = {};
let configPixProvisorio = { chavePix: '', recebedor: '99 da sorte', cidade: 'Sao Paulo' };
let configAgentes = {
  ativoGlobal: true,
  intervaloMinSegundos: 8,
  intervaloMaxSegundos: 16,
  agentes: [
    { id: 'AGT-01', nome: 'Lucas M.', regiao: 'Zona Sul', dezenasPreferidas: ['27', '07', '77'], ativo: true },
    { id: 'AGT-02', nome: 'Camila R.', regiao: 'Centro', dezenasPreferidas: ['14', '24', '88'], ativo: true },
    { id: 'AGT-03', nome: 'Rafael S.', regiao: 'Zona Leste', dezenasPreferidas: ['03', '33', '69'], ativo: true },
    { id: 'AGT-04', nome: 'Beatriz F.', regiao: 'Zona Norte', dezenasPreferidas: ['19', '45', '00'], ativo: true }
  ]
};

let indiceAtual = 0;
let concursoAtivo = null;
let dezenaSelecionada = '';
let ultimoBilheteCriado = null;
let timerAgentes = null;
let ultimoAgenteId = '';
let ultimaDezenaAgente = '';

function obterDataCicloHoje() {
  try {
    const partes = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date());
    const ano = partes.find(p => p.type === 'year')?.value || '2026';
    const mes = partes.find(p => p.type === 'month')?.value || '01';
    const dia = partes.find(p => p.type === 'day')?.value || '01';
    return `${ano}-${mes}-${dia}`;
  } catch (_) {
    return new Date().toISOString().slice(0, 10);
  }
}

function formatarDataBr(isoDate) {
  const partes = String(isoDate || '').split('-');
  if (partes.length === 3) return `${partes[2]}/${partes[1]}/${partes[0]}`;
  return isoDate || '--/--/----';
}

function normalizarHorario(h) {
  const m = String(h || '').trim().match(/(\d{1,2}:\d{2})/);
  if (!m) return String(h || '').trim();
  const [hh, mm] = m[1].split(':');
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function extrairNumeroConcurso(concurso, idxFallback = 0) {
  if (concurso && Number.isFinite(Number(concurso.numero))) {
    return Number(concurso.numero);
  }
  const mId = String(concurso?.id || '').match(/(\d+)/);
  if (mId) return Number(mId[1]);
  const mCod = String(concurso?.codigo || '').match(/(\d+)/);
  if (mCod) return Number(mCod[1]);
  const hNorm = normalizarHorario(concurso?.horario);
  const idxH = HORARIOS_PADRAO.indexOf(hNorm);
  if (idxH >= 0) return idxH + 1;
  return idxFallback + 1;
}

function construirConcursosPadrao() {
  return HORARIOS_PADRAO.map((horario, idx) => ({
    id: `CONC-${String(idx + 1).padStart(2, '0')}`,
    numero: idx + 1,
    codigo: `CONCURSO #${idx + 1}`,
    horario,
    titulo: `Edição ${horario}`,
    valorBilhete: 2.5,
    ativo: true
  }));
}

function calcularProximoConcurso(lista) {
  const agora = new Date();
  const minutosAgora = agora.getHours() * 60 + agora.getMinutes();
  for (const c of lista) {
    const [hh, mm] = normalizarHorario(c.horario).split(':').map(Number);
    if (!Number.isNaN(hh) && !Number.isNaN(mm)) {
      const totalMin = hh * 60 + mm;
      if (totalMin >= minutosAgora) {
        return { concurso: c, encerradoHoje: false };
      }
    }
  }
  return { concurso: lista[0] || null, encerradoHoje: true };
}

function formatarCronometro(horarioStr) {
  const agora = new Date();
  const [hh, mm] = normalizarHorario(horarioStr).split(':').map(Number);
  if (Number.isNaN(hh) || Number.isNaN(mm)) return '--:--:--';

  const alvo = new Date(agora);
  alvo.setHours(hh, mm, 0, 0);
  if (alvo.getTime() < agora.getTime()) {
    alvo.setDate(alvo.getDate() + 1);
  }
  const diffSeg = Math.max(0, Math.floor((alvo.getTime() - agora.getTime()) / 1000));
  const h = Math.floor(diffSeg / 3600);
  const m = Math.floor((diffSeg % 3600) / 60);
  const s = diffSeg % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatarTextoResultado(res) {
  if (!res) return 'Aguardando apuração...';
  const dezena = res.dezena || res.numero || res.resultado || '--';
  const grupo = res.grupo ? ` • Grupo ${res.grupo}` : '';
  return `Dezena sorteada: ${dezena}${grupo}`;
}

function renderizarCarrossel() {
  if (!trilhoEl) return;
  const lista = concursosAtivos.length ? concursosAtivos : construirConcursosPadrao();
  concursosAtivos = lista;

  const { concurso: proximo, encerradoHoje } = calcularProximoConcurso(lista);
  if (proximoTextoEl && proximo) {
    proximoTextoEl.textContent = encerradoHoje
      ? `${proximo.horario} (próximo ciclo)`
      : `${proximo.horario}`;
  }

  trilhoEl.innerHTML = '';
  if (dotsEl) dotsEl.innerHTML = '';

  lista.forEach((c, idx) => {
    const horarioNorm = normalizarHorario(c.horario);
    const numConc = extrairNumeroConcurso(c, idx);
    const resObj = resultadosPorHorario[horarioNorm] || null;
    const isDestaque = proximo && normalizarHorario(proximo.horario) === horarioNorm;

    const card = document.createElement('article');
    card.className = `concurso-card${isDestaque ? ' destaque' : ''}`;
    card.setAttribute('role', 'listitem');
    card.dataset.index = String(idx);

    const textoRes = resObj
      ? `Resultado: <strong>${resObj.dezena || resObj.numero || '--'}</strong>${resObj.grupo ? ` (Grupo ${resObj.grupo})` : ''}`
      : 'Resultado: <strong>Aguardando apuração</strong>';

    card.innerHTML = `
      <div class="card-top-row">
        <span class="tag-neon">CONCURSO #${numConc}</span>
        <span class="card-pill${encerradoHoje && idx === 0 ? ' encerrado' : ''}">ABERTO</span>
      </div>
      <div class="card-hora">${horarioNorm}</div>
      <div class="card-cronometro" data-cronometro-horario="${horarioNorm}">Sorteio em ${formatarCronometro(horarioNorm)}</div>
      <div class="card-resultado-linha">${textoRes}</div>
      <div class="card-cta">Selecionar dezena →</div>
    `;

    card.addEventListener('click', () => abrirModalConcurso({ ...c, numero: numConc, horario: horarioNorm }));
    trilhoEl.appendChild(card);

    if (dotsEl) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = `carousel-dot${idx === indiceAtual ? ' ativo' : ''}`;
      dot.setAttribute('aria-label', `Ir para concurso ${idx + 1}`);
      dot.addEventListener('click', () => irParaSlide(idx));
      dotsEl.appendChild(dot);
    }
  });

  atualizarContadorCarrossel();
}

function atualizarContadorCarrossel() {
  const total = concursosAtivos.length || 15;
  if (contadorEl) {
    contadorEl.textContent = `${String(indiceAtual + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
  }
  if (dotsEl) {
    [...dotsEl.children].forEach((dot, i) => {
      dot.classList.toggle('ativo', i === indiceAtual);
    });
  }
}

function irParaSlide(novoIdx) {
  const total = concursosAtivos.length || 15;
  indiceAtual = ((novoIdx % total) + total) % total;
  atualizarContadorCarrossel();
  if (trilhoEl) {
    const alvoCard = trilhoEl.children[indiceAtual];
    if (alvoCard) {
      trilhoEl.scrollTo({ left: alvoCard.offsetLeft - trilhoEl.offsetLeft, behavior: 'smooth' });
    }
  }
}

function atualizarCronometros() {
  document.querySelectorAll('[data-cronometro-horario]').forEach(el => {
    const h = el.getAttribute('data-cronometro-horario');
    el.textContent = `Sorteio em ${formatarCronometro(h)}`;
  });
  if (concursoAtivo && modalCronometroEl && !modalConcursoEl?.hidden) {
    modalCronometroEl.textContent = formatarCronometro(concursoAtivo.horario);
  }
}

function montarGradeDezenas() {
  if (!gradeDezenasEl) return;
  gradeDezenasEl.innerHTML = '';
  const dezenas = [];
  for (let i = 1; i <= 99; i++) dezenas.push(String(i).padStart(2, '0'));
  dezenas.push('00');

  dezenas.forEach(dz => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dezena-btn';
    btn.textContent = dz;
    btn.dataset.dezena = dz;
    btn.addEventListener('click', () => selecionarDezena(dz));
    gradeDezenasEl.appendChild(btn);
  });
}

function selecionarDezena(dz) {
  dezenaSelecionada = String(dz || '').padStart(2, '0');
  if (dezenaDisplayEl) dezenaDisplayEl.textContent = dezenaSelecionada;
  if (gradeDezenasEl) {
    gradeDezenasEl.querySelectorAll('.dezena-btn').forEach(btn => {
      btn.classList.toggle('selecionada', btn.dataset.dezena === dezenaSelecionada);
    });
  }
}

function sortearSurpresinha() {
  const n = Math.floor(Math.random() * 100);
  const dz = n === 0 ? '00' : String(n).padStart(2, '0');
  selecionarDezena(dz);
}

function pararAgentesModal() {
  if (timerAgentes) {
    clearTimeout(timerAgentes);
    timerAgentes = null;
  }
}

function dispararBalaoAgente(concurso) {
  if (!slotAgentesEl || !AGENTE_AQUECIMENTO_ATIVO || !configAgentes.ativoGlobal) return;
  const ativos = (configAgentes.agentes || []).filter(a => a && a.ativo !== false);
  if (!ativos.length) return;

  let candidatos = ativos.filter(a => a.id !== ultimoAgenteId);
  if (!candidatos.length) candidatos = ativos;
  const escolhido = candidatos[Math.floor(Math.random() * candidatos.length)];

  let dz = '';
  const prefs = Array.isArray(escolhido.dezenasPreferidas) ? escolhido.dezenasPreferidas : [];
  if (prefs.length && Math.random() < 0.7) {
    const opcoes = prefs.filter(d => d !== ultimaDezenaAgente);
    dz = opcoes.length ? opcoes[Math.floor(Math.random() * opcoes.length)] : prefs[0];
  } else {
    const r = Math.floor(Math.random() * 100);
    dz = r === 0 ? '00' : String(r).padStart(2, '0');
  }

  ultimoAgenteId = escolhido.id;
  ultimaDezenaAgente = dz;

  const balao = document.createElement('div');
  balao.className = 'agente-balao';
  balao.textContent = `${escolhido.nome} (${escolhido.regiao || 'Circuito'}) reservou a dezena ${dz} para ${normalizarHorario(concurso.horario)}`;

  slotAgentesEl.innerHTML = '';
  slotAgentesEl.appendChild(balao);
}

function agendarProximoBalao(concurso) {
  pararAgentesModal();
  if (!modalConcursoEl || modalConcursoEl.hidden || document.hidden) return;
  if (!AGENTE_AQUECIMENTO_ATIVO || !configAgentes.ativoGlobal) return;

  const minS = Math.max(4, Number(configAgentes.intervaloMinSegundos) || 8);
  const maxS = Math.max(minS + 1, Number(configAgentes.intervaloMaxSegundos) || 16);
  const esperaMs = (minS + Math.random() * (maxS - minS)) * 1000;

  timerAgentes = setTimeout(() => {
    dispararBalaoAgente(concurso);
    agendarProximoBalao(concurso);
  }, esperaMs);
}

function iniciarAgentesModal(concurso) {
  pararAgentesModal();
  if (!slotAgentesEl) return;
  slotAgentesEl.innerHTML = '';
  if (!AGENTE_AQUECIMENTO_ATIVO || !configAgentes.ativoGlobal) return;
  dispararBalaoAgente(concurso);
  agendarProximoBalao(concurso);
}

function abrirModalConcurso(concurso) {
  if (!modalConcursoEl) return;
  concursoAtivo = concurso;
  dezenaSelecionada = '';
  if (dezenaDisplayEl) dezenaDisplayEl.textContent = '--';
  if (gradeDezenasEl) {
    gradeDezenasEl.querySelectorAll('.dezena-btn').forEach(b => b.classList.remove('selecionada'));
  }

  const hNorm = normalizarHorario(concurso.horario);
  const numConc = extrairNumeroConcurso(concurso);
  if (modalCodigoEl) modalCodigoEl.textContent = `CONCURSO #${numConc}`;
  if (modalTituloEl) modalTituloEl.textContent = `Horário ${hNorm}`;
  if (modalCronometroEl) modalCronometroEl.textContent = formatarCronometro(hNorm);
  if (modalStatusBadgeEl) modalStatusBadgeEl.textContent = 'ABERTO';

  const res = resultadosPorHorario[hNorm];
  if (modalResultadoConteudoEl) {
    modalResultadoConteudoEl.textContent = formatarTextoResultado(res);
  }

  modalConcursoEl.hidden = false;
  iniciarAgentesModal(concurso);
}

function fecharModalConcurso() {
  pararAgentesModal();
  concursoAtivo = null;
  if (modalConcursoEl) modalConcursoEl.hidden = true;
}

function configurarQrConvite() {
  const urlAtual = window.location.href;
  if (qrLinkDiretoEl) qrLinkDiretoEl.href = urlAtual;

  if (qrConviteAmigosEl) {
    if (qrFallbackBoxEl) qrFallbackBoxEl.hidden = true;
    qrConviteAmigosEl.onerror = () => {
      qrConviteAmigosEl.hidden = true;
      if (qrFallbackBoxEl) qrFallbackBoxEl.hidden = false;
    };
    qrConviteAmigosEl.onload = () => {
      qrConviteAmigosEl.hidden = false;
      if (qrFallbackBoxEl) qrFallbackBoxEl.hidden = true;
    };
    qrConviteAmigosEl.src = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(urlAtual)}`;
  }
}

function abrirModalPixProvisorio(bilhete, concurso) {
  if (!modalPixEl) return;
  ultimoBilheteCriado = bilhete || null;

  const idBilhete = bilhete?.id || bilhete?.codigo || 'RESERVA-PENDENTE';
  const dz = bilhete?.selecao || bilhete?.dezena || dezenaSelecionada || '--';
  const horario = bilhete?.horarioConcurso || bilhete?.horario || concurso?.horario || '--:--';
  const chave = bilhete?.pixCopiaCola || configPixProvisorio.chavePix || 'Chave Pix configurada no Painel ADM';

  if (pixDetalhesEl) {
    pixDetalhesEl.innerHTML = `
      <div><strong>ID do Bilhete:</strong> ${idBilhete}</div>
      <div><strong>Concurso / Horário:</strong> ${horario}</div>
      <div><strong>Dezena escolhida:</strong> ${dz}</div>
      <div><strong>Status:</strong> ${bilhete?.statusPagamento || bilhete?.status || 'PENDENTE'}</div>
    `;
  }

  if (pixChaveTextoEl) pixChaveTextoEl.value = chave;
  if (pixRecebedorInfoEl) {
    pixRecebedorInfoEl.textContent = `Recebedor: ${configPixProvisorio.recebedor || '99 da sorte'} • ${configPixProvisorio.cidade || 'Sao Paulo'}`;
  }

  if (pixQrImagemEl) {
    const dadoQr = bilhete?.pixCopiaCola || configPixProvisorio.chavePix;
    if (dadoQr) {
      if (pixQrFallbackEl) pixQrFallbackEl.hidden = true;
      pixQrImagemEl.onerror = () => {
        pixQrImagemEl.hidden = true;
        if (pixQrFallbackEl) pixQrFallbackEl.hidden = false;
      };
      pixQrImagemEl.onload = () => {
        pixQrImagemEl.hidden = false;
        if (pixQrFallbackEl) pixQrFallbackEl.hidden = true;
      };
      pixQrImagemEl.src = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(dadoQr)}`;
    } else {
      pixQrImagemEl.hidden = true;
      if (pixQrFallbackEl) pixQrFallbackEl.hidden = false;
    }
  }

  modalPixEl.hidden = false;
}

async function consultarBilhetePorId(idInformado) {
  const idBusca = String(idInformado || inputBuscaIdEl?.value || '').trim();
  if (!resultadoConsultaIdEl) return;
  if (!idBusca) {
    resultadoConsultaIdEl.textContent = 'Digite um ID de bilhete para consultar.';
    return;
  }

  resultadoConsultaIdEl.textContent = 'Consultando bilhete...';
  try {
    const res = await fetch(`/api/bilhete/${encodeURIComponent(idBusca)}`, { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok) {
      resultadoConsultaIdEl.textContent = data.erro || 'Bilhete não encontrado.';
      return;
    }
    const b = data.bilhete || data;
    const horarioExibido = b.horarioConcurso || b.horario || (b.concurso && b.concurso.horario) || '--:--';
    const dezenaExibida = b.selecao || b.dezena || '--';
    const statusExibido = b.statusPagamento || b.status || 'PENDENTE';
    resultadoConsultaIdEl.innerHTML = `
      <strong>ID:</strong> ${b.id || idBusca} • <strong>Status:</strong> ${statusExibido}<br/>
      <strong>Horário:</strong> ${horarioExibido} • <strong>Dezena:</strong> ${dezenaExibida} • <strong>Apuração:</strong> ${b.statusApuracao || b.resultadoStatus || 'Aguardando'}
    `;
  } catch (_) {
    resultadoConsultaIdEl.textContent = 'Erro ao consultar o bilhete no servidor.';
  }
}

async function sincronizarDadosIniciais() {
  const hoje = obterDataCicloHoje();
  if (cicloDataLabelEl) cicloDataLabelEl.textContent = formatarDataBr(hoje);

  try {
    const resConcursos = await fetch('/api/concursos/ativos', { cache: 'no-store' });
    if (resConcursos.ok) {
      const data = await resConcursos.json();
      const lista = Array.isArray(data) ? data : (data.concursos || data.ativos || []);
      if (lista.length) concursosAtivos = lista;
    }
  } catch (_) {
    concursosAtivos = construirConcursosPadrao();
  }

  try {
    const resResultados = await fetch(`/api/resultados?data=${encodeURIComponent(hoje)}`, { cache: 'no-store' });
    if (resResultados.ok) {
      const dataRes = await resResultados.json();
      const mapa = {};
      if (dataRes.ultimoPorHorario && typeof dataRes.ultimoPorHorario === 'object') {
        Object.entries(dataRes.ultimoPorHorario).forEach(([h, v]) => {
          mapa[normalizarHorario(h)] = v;
        });
      }
      if (Array.isArray(dataRes.resultados)) {
        dataRes.resultados.forEach(r => {
          if (r && r.horario) mapa[normalizarHorario(r.horario)] = r;
        });
      }
      resultadosPorHorario = mapa;
    }
  } catch (_) {}

  try {
    const resPix = await fetch('/api/pix-provisorio', { cache: 'no-store' });
    if (resPix.ok) {
      const dataPix = await resPix.json();
      configPixProvisorio = { ...configPixProvisorio, ...(dataPix.config || dataPix || {}) };
    }
  } catch (_) {}

  try {
    const resAgentes = await fetch('/api/agentes', { cache: 'no-store' });
    if (resAgentes.ok) {
      const dataAg = await resAgentes.json();
      configAgentes = { ...configAgentes, ...(dataAg || {}) };
    }
  } catch (_) {}

  renderizarCarrossel();
}

if (btnPrevEl) btnPrevEl.addEventListener('click', () => irParaSlide(indiceAtual - 1));
if (btnNextEl) btnNextEl.addEventListener('click', () => irParaSlide(indiceAtual + 1));

if (trilhoEl) {
  trilhoEl.addEventListener('scroll', () => {
    const cards = [...trilhoEl.children];
    if (!cards.length) return;
    const scrollLeft = trilhoEl.scrollLeft;
    let melhorIdx = 0;
    let menorDist = Infinity;
    cards.forEach((card, i) => {
      const dist = Math.abs(card.offsetLeft - trilhoEl.offsetLeft - scrollLeft);
      if (dist < menorDist) {
        menorDist = dist;
        melhorIdx = i;
      }
    });
    if (melhorIdx !== indiceAtual) {
      indiceAtual = melhorIdx;
      atualizarContadorCarrossel();
    }
  }, { passive: true });
}

if (btnSurpresinhaEl) btnSurpresinhaEl.addEventListener('click', sortearSurpresinha);
if (btnFecharModalEl) btnFecharModalEl.addEventListener('click', fecharModalConcurso);

if (modalConcursoEl) {
  modalConcursoEl.addEventListener('click', e => {
    if (e.target === modalConcursoEl) fecharModalConcurso();
  });
}

if (formReservaEl) {
  formReservaEl.addEventListener('submit', async e => {
    e.preventDefault();
    if (!concursoAtivo) return;
    if (!dezenaSelecionada) {
      alert('Escolha uma dezena de 01 a 99 ou 00 antes de reservar.');
      return;
    }
    const nome = String(inputNomeEl?.value || '').trim();
    const contato = String(inputContatoEl?.value || '').trim();
    if (!nome || !contato) {
      alert('Preencha seu nome e WhatsApp/telefone.');
      return;
    }

    const concursoAtual = concursoAtivo;
    const hNorm = normalizarHorario(concursoAtual.horario);
    const numConc = extrairNumeroConcurso(concursoAtual);

    if (btnConfirmarReservaEl) btnConfirmarReservaEl.disabled = true;
    try {
      const payload = {
        concursoId: concursoAtual.id || `CONC-${String(numConc).padStart(2, '0')}`,
        concursoNumero: numConc,
        horario: hNorm,
        horarioConcurso: hNorm,
        dataCiclo: obterDataCicloHoje(),
        modalidade: 'DZ',
        dezena: dezenaSelecionada,
        selecao: dezenaSelecionada,
        valor: Number(concursoAtual.valorBilhete) || 2.5,
        origem: 'landing',
        nome,
        contato,
        telefone: contato,
        whatsapp: contato,
        lead: {
          nome,
          contato,
          telefone: contato,
          whatsapp: contato
        }
      };

      const res = await fetch('/api/reservar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.erro || 'Não foi possível registrar a reserva.');
        return;
      }
      fecharModalConcurso();
      abrirModalPixProvisorio(data.bilhete || data, concursoAtual);
    } catch (_) {
      alert('Erro de comunicação ao registrar o bilhete. Tente novamente.');
    } finally {
      if (btnConfirmarReservaEl) btnConfirmarReservaEl.disabled = false;
    }
  });
}

if (btnFecharPixEl) btnFecharPixEl.addEventListener('click', () => { if (modalPixEl) modalPixEl.hidden = true; });
if (btnConcluirPixEl) btnConcluirPixEl.addEventListener('click', () => { if (modalPixEl) modalPixEl.hidden = true; });

if (btnCopiarPixEl) {
  btnCopiarPixEl.addEventListener('click', async () => {
    const val = pixChaveTextoEl?.value || '';
    if (!val) return;
    try {
      await navigator.clipboard.writeText(val);
      btnCopiarPixEl.textContent = 'COPIADO ✓';
      setTimeout(() => { btnCopiarPixEl.textContent = 'COPIAR PIX'; }, 1800);
    } catch (_) {
      alert(val);
    }
  });
}

if (btnConsultarCriadoEl) {
  btnConsultarCriadoEl.addEventListener('click', () => {
    const id = ultimoBilheteCriado?.id || ultimoBilheteCriado?.codigo || '';
    if (modalPixEl) modalPixEl.hidden = true;
    if (inputBuscaIdEl && id) inputBuscaIdEl.value = id;
    consultarBilhetePorId(id);
    if (resultadoConsultaIdEl) {
      resultadoConsultaIdEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });
}

if (btnConsultarIdEl) btnConsultarIdEl.addEventListener('click', () => consultarBilhetePorId());
if (inputBuscaIdEl) {
  inputBuscaIdEl.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      consultarBilhetePorId();
    }
  });
}
if (btnAbrirConsultaTopEl && inputBuscaIdEl) {
  btnAbrirConsultaTopEl.addEventListener('click', () => {
    inputBuscaIdEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    inputBuscaIdEl.focus();
  });
}

if (btnCopiarLinkEl) {
  btnCopiarLinkEl.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      btnCopiarLinkEl.textContent = 'LINK COPIADO ✓';
      setTimeout(() => { btnCopiarLinkEl.textContent = 'COPIAR LINK DE CONVITE'; }, 1800);
    } catch (_) {
      alert(window.location.href);
    }
  });
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pararAgentesModal();
  } else if (concursoAtivo && modalConcursoEl && !modalConcursoEl.hidden) {
    iniciarAgentesModal(concursoAtivo);
  }
});

montarGradeDezenas();
configurarQrConvite();
sincronizarDadosIniciais();
atualizarCronometros();
setInterval(atualizarCronometros, 1000);
