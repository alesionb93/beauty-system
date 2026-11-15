/* ============================================================
   SCRIPT.JS — VERSÃO v5-realtime-toast-som  (build 2026-04-29)
   Se você NÃO vê o log "✅ SCRIPT.JS v5 INICIOU" no console,
   significa que o navegador/servidor está entregando uma versão
   ANTIGA em cache. Force reload (Ctrl+F5) ou suba CACHE_VERSION
   no service-worker.js.
   ============================================================ */
window.__SCRIPT_JS_VERSION__ = 'v16-limite-usuarios-dinamico-2026-07-30';
console.log('%c✅ SCRIPT.JS v16 INICIOU — limite de usuários 100% dinâmico (tenants.max_active_users)', 'background:#16a34a;color:#fff;padding:4px 8px;border-radius:4px;font-weight:700', window.__SCRIPT_JS_VERSION__);
try { document.documentElement.setAttribute('data-script-version', window.__SCRIPT_JS_VERSION__); } catch(_) {}
try {
  if (/icons\/Beauti-System/i.test(location.pathname)) {
    console.warn('[DEPRECATED PATH] Página servida de icons/Beauti-System (pasta removida). Use a raiz do projeto.');
  }
} catch (e) {}

(function () {
  function cleanAssetPath(file) {
    return String(file || '').replace(/^\/+/, '');
  }
  window.__beautyAssetUrl = window.__beautyAssetUrl || function (file) {
    try {
      var clean = cleanAssetPath(file);
      var current = document.currentScript && document.currentScript.src ? document.currentScript.src : '';
      var scriptTag = current ? null : document.querySelector('script[src$="/script.js"],script[src="script.js"],script[src$="script.js"]');
      var base = window.__BEAUTY_ASSET_BASE__ || (current ? current.replace(/[^/]*$/, '') : (scriptTag && scriptTag.src ? scriptTag.src.replace(/[^/]*$/, '') : '/'));
      return new URL(clean, base).href;
    } catch (e) {
      return '/' + cleanAssetPath(file);
    }
  };
})();

/* ============================================================
   SIDEBAR THEME RGB SYNC (v1)
   Lê --gold e --sidebar-bg do :root, converte HEX/rgb()→"r,g,b"
   e expõe como --gold-rgb / --sidebar-bg-rgb para usar em
   rgba(var(--gold-rgb), 0.x). Reage a mudanças de tema.
   ============================================================ */
(function () {
  function hexToRgbStr(input) {
    if (!input) return null;
    var v = String(input).trim();
    // rgb()/rgba()
    var m = v.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (m) return m[1] + ',' + m[2] + ',' + m[3];
    // #rgb / #rrggbb
    v = v.replace('#','');
    if (v.length === 3) v = v.split('').map(function(c){return c+c;}).join('');
    if (!/^[0-9a-f]{6}$/i.test(v)) return null;
    var n = parseInt(v, 16);
    return ((n>>16)&255) + ',' + ((n>>8)&255) + ',' + (n&255);
  }
  function readVar(name) {
    try { return getComputedStyle(document.documentElement).getPropertyValue(name); }
    catch(e){ return ''; }
  }
  function applySidebarThemeRGB() {
    var root = document.documentElement;
    var gold = hexToRgbStr(readVar('--gold')) || hexToRgbStr(readVar('--primary'));
    var sbg  = hexToRgbStr(readVar('--sidebar-bg'));
    if (gold) root.style.setProperty('--gold-rgb', gold);
    if (sbg)  root.style.setProperty('--sidebar-bg-rgb', sbg);
  }
  // expõe global para chamar manualmente após salvar tema
  window.applySidebarThemeRGB = applySidebarThemeRGB;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applySidebarThemeRGB);
  } else {
    applySidebarThemeRGB();
  }
  // Reaplica quando o <html> ou <body> trocam style/class (ex: trocar tema)
  try {
    var mo = new MutationObserver(function(){ applySidebarThemeRGB(); });
    mo.observe(document.documentElement, { attributes:true, attributeFilter:['style','class','data-theme'] });
    if (document.body) mo.observe(document.body, { attributes:true, attributeFilter:['style','class','data-theme'] });
  } catch(e){}
})();


/* ============================================================
   FALLBACKS EARLY — showToast / playAppointmentSound
   Garantem que o callback do Realtime SEMPRE ache as funções,
   mesmo antes das versões "ricas" definidas mais abaixo.
   As versões abaixo (function declarations) farão hoist e
   sobrescreverão estas — mas se algo quebrar, estas continuam.
   ============================================================ */
(function () {
  if (typeof window.showToast !== 'function') {
    window.showToast = function (msg, type) {
      try {
        type = type || 'success';
        var colors = { success: '#16a34a', error: '#dc2626', warning: '#d97706', info: '#2563eb' };
        var bg = colors[type] || colors.success;
        var prev = document.querySelector('.toast-fallback');
        if (prev) prev.remove();
        var div = document.createElement('div');
        div.className = 'toast-fallback';
        div.textContent = String(msg == null ? '' : msg);
        div.style.cssText =
          'position:fixed;top:24px;left:50%;transform:translateX(-50%) translateY(-20px);' +
          'background:' + bg + ';color:#fff;border-radius:10px;padding:14px 22px;' +
          'font:500 0.95rem system-ui,-apple-system,sans-serif;z-index:99999;opacity:0;' +
          'transition:opacity .25s ease, transform .25s ease;' +
          'box-shadow:0 10px 30px rgba(0,0,0,.18);max-width:calc(100vw - 32px);';
        (document.body || document.documentElement).appendChild(div);
        requestAnimationFrame(function () {
          div.style.opacity = '1';
          div.style.transform = 'translateX(-50%) translateY(0)';
        });
        setTimeout(function () {
          div.style.opacity = '0';
          div.style.transform = 'translateX(-50%) translateY(-20px)';
          setTimeout(function () { div.remove(); }, 300);
        }, 3000);
      } catch (e) { console.warn('[toast-fallback] erro:', e); }
    };
  }

  // ----- Som -----
  var __earlyAudio = null;
  var __earlyAudioUnlocked = false;
  var __lastSoundAt = 0;

  function ensureAudio() {
    if (!__earlyAudio) {
      try {
        __earlyAudio = new Audio(window.__beautyAssetUrl ? window.__beautyAssetUrl('sounds/appointment.mp3') : '/sounds/appointment.mp3');
        __earlyAudio.volume = 0.5;
        __earlyAudio.preload = 'auto';
      } catch (e) { console.warn('[som] new Audio falhou:', e); }
    }
    return __earlyAudio;
  }

  // Desbloqueia o autoplay na primeira interação real do usuário
  function unlockAudio() {
    if (__earlyAudioUnlocked) return;
    var a = ensureAudio();
    if (!a) return;
    try {
      a.muted = true;
      var p = a.play();
      if (p && typeof p.then === 'function') {
        p.then(function () {
          a.pause(); a.currentTime = 0; a.muted = false;
          __earlyAudioUnlocked = true;
          console.log('[som] autoplay desbloqueado');
        }).catch(function () { a.muted = false; });
      } else {
        a.pause(); a.currentTime = 0; a.muted = false;
        __earlyAudioUnlocked = true;
      }
    } catch (e) { /* noop */ }
  }
  ['click', 'keydown', 'touchstart', 'pointerdown'].forEach(function (ev) {
    window.addEventListener(ev, unlockAudio, { once: false, passive: true });
  });

  if (typeof window.playAppointmentSound !== 'function') {
    window.playAppointmentSound = function () {
      try {
        var now = Date.now();
        if (now - __lastSoundAt < 1500) return; // debounce
        __lastSoundAt = now;
        var a = ensureAudio();
        if (!a) return;
        a.currentTime = 0;
        var p = a.play();
        if (p && typeof p.catch === 'function') {
          p.catch(function (err) {
            console.warn('[som] bloqueado/autoplay — clique em qualquer lugar para liberar:', err && err.name);
          });
        }
      } catch (e) { console.warn('[som] erro:', e); }
    };
  }
})();

/* ===== DATA (agora dinâmico — carregado do Supabase) ===== */
var professionals = {};
var servicePrices = {};
var allServicos = [];
var allProfissionais = [];

/* ===== CORES DINÂMICAS (carregadas do Supabase) ===== */
var coresPorServico = {};
var corConfigPorServico = {};
var colorOptions = [];
var pigmentOptions = [];
var professionalAvatars = {};

var clients = [];
var appointments = [];
var bloqueios = []; // Lista de bloqueios de horário do tenant

/* ============================================================
   STATUS DE AGENDAMENTOS (v2 — sem Auto Buffer)
   O BANCO É A ÚNICA FONTE DA VERDADE.
   Um atendimento só é 'concluido' quando o pagamento é confirmado
   (fluxo "Confirmar e concluir" do modal de pagamento), momento em
   que gravamos status='concluido', concluded_at e conclusion_type.
   NÃO existe mais conclusão derivada de horário/duração/buffer.
   ============================================================ */

function getAppointmentTotalDuration(a) {
  if (!a) return 30;
  var svcs = (a.servicos && a.servicos.length > 0) ? a.servicos : null;
  if (!svcs) {
    var sp = (typeof servicePrices !== 'undefined' && a.servico) ? servicePrices[a.servico] : null;
    return (sp && sp.duracao) ? sp.duracao : 30;
  }
  var total = 0;
  svcs.forEach(function(s) {
    var d = parseInt(s.duracao, 10);
    if (!d || isNaN(d)) {
      var sp2 = (typeof servicePrices !== 'undefined' && s.servico) ? servicePrices[s.servico] : null;
      d = (sp2 && sp2.duracao) ? sp2.duracao : 30;
    }
    total += d;
  });
  return total > 0 ? total : 30;
}

// 🟣 Identifica agendamentos do tipo "venda de produto sem serviço prestado"
// (foram cancelados, mas o cliente levou produtos). Ficam persistidos como
// status='concluido' + conclusion_type='cancelado_com_venda' apenas para
// alimentar o histórico/estoque/faturamento DE PRODUTOS — porém, para todos
// os outros efeitos (calendário, dashboard de serviço, ocupação de horário)
// devem ser tratados como cancelados.
function isCanceladoComVenda(a) {
  if (!a) return false;
  return String(a.conclusion_type || '').trim().toLowerCase() === 'cancelado_com_venda';
}

function isAppointmentCancelled(a) {
  if (!a) return false;
  var s = String(a.status || '').trim().toLowerCase();
  if (s === 'excluido' || s === 'excluído' || s === 'cancelado' || s === 'desmarcado') return true;
  // Trata "cancelado_com_venda" como cancelado para liberar horário e
  // impedir que o serviço (não prestado) entre no faturamento.
  if (isCanceladoComVenda(a)) return true;
  return false;
}

// 🟣 Indica se o agendamento BLOQUEIA o horário na agenda.
// "cancelado_com_venda" NUNCA bloqueia (o serviço não foi prestado),
// mesmo que `status === 'concluido'` esteja persistido para fins de
// faturamento de produto. Use esta função em qualquer detecção de
// conflito/ocupação de slot.
function isAppointmentSlotBlocking(a) {
  if (!a) return false;
  if (isCanceladoComVenda(a)) return false;
  if (isAppointmentCancelled(a)) return false;
  return true;
}

// Fim REAL do atendimento (início + duração dos serviços). Uso puramente
// visual/informativo — não determina conclusão.
function getAppointmentEndDate(a) {
  if (!a || !a.data || !a.hora) return null;
  var dParts = String(a.data).split('-');
  var hParts = String(a.hora).split(':');
  if (dParts.length < 3 || hParts.length < 2) return null;
  var dt = new Date(
    parseInt(dParts[0], 10),
    parseInt(dParts[1], 10) - 1,
    parseInt(dParts[2], 10),
    parseInt(hParts[0], 10),
    parseInt(hParts[1], 10),
    0, 0
  );
  if (isNaN(dt.getTime())) return null;
  var totalMin = getAppointmentTotalDuration(a);
  dt.setMinutes(dt.getMinutes() + totalMin);
  return dt;
}

// 🟢 ÚNICA definição de "concluído": status persistido no banco.
// (gravado somente pela confirmação de pagamento — ver
//  concluirAtendimentoAposPagamento)
function isAppointmentCompleted(a) {
  if (!a) return false;
  if (isAppointmentCancelled(a)) return false;
  var st = String(a.status || '').trim().toLowerCase();
  return st === 'concluido' || st === 'concluído';
}

// Status para UI/cálculos: 'cancelado' | 'concluido' | 'agendado'
function getAppointmentStatus(a) {
  if (isAppointmentCancelled(a)) return 'cancelado';
  if (isAppointmentCompleted(a)) return 'concluido';
  return 'agendado';
}

// Exposição global explícita (usada por pagamentos.js / desconto-financeiro.js)
window.isAppointmentCompleted = isAppointmentCompleted;
window.getAppointmentStatus   = getAppointmentStatus;

var editingAppointmentId = null;
var editingClientId = null;
var pendingClienteFromIdentificacao = null;
var currentUser = { nome: '', role: '', tenantId: null, profissionalId: null, profissionalNome: null };
var activeFilters = [];
var pendingBaseCallback = null;
var pendingPigmentoCallback = null;

var MONTHS = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];

var today = new Date();
var currentMonth = today.getMonth();
var currentYear = today.getFullYear();
var selectedDay = today.getDate();

/* ===== HORÁRIO COMERCIAL (carregado de tenant_settings) =====
   Agora suportamos horário POR DIA DA SEMANA.
   BUSINESS_HOURS_BY_DAY[0..6]:
     - 0 = domingo, 1 = segunda, ..., 6 = sábado (igual a Date#getDay())
     - { ativo:true, inicio:'09:00', fim:'18:00' }  ou  { ativo:false }
   BUSINESS_HOUR_START/END continuam existindo como "envelope" do
   intervalo (mínimo de abertura — máximo de fechamento entre os dias
   ativos). São usados pelos selects de hora do modal de novo agendamento
   para oferecer todas as horas possíveis na semana. A validação real
   por dia acontece no save. */
var DEFAULT_HORARIO_DIA = { ativo: true, inicio: '07:00', fim: '21:00' };
var BUSINESS_HOURS_BY_DAY = [
  Object.assign({}, DEFAULT_HORARIO_DIA), // 0 dom
  Object.assign({}, DEFAULT_HORARIO_DIA), // 1 seg
  Object.assign({}, DEFAULT_HORARIO_DIA), // 2 ter
  Object.assign({}, DEFAULT_HORARIO_DIA), // 3 qua
  Object.assign({}, DEFAULT_HORARIO_DIA), // 4 qui
  Object.assign({}, DEFAULT_HORARIO_DIA), // 5 sex
  Object.assign({}, DEFAULT_HORARIO_DIA)  // 6 sab
];
var BUSINESS_HOUR_START = 7;
var BUSINESS_HOUR_END = 21;

/* ============================================================
   INTERVALO DOS AGENDAMENTOS (tenant_settings.appointment_interval_minutes)
   Fonte única para geração de horários (interno + externo).
   Valores aceitos: 15 (padrão) | 30. Fallback: 15.
   ============================================================ */
var APPOINTMENT_INTERVAL = 15;
function getAppointmentInterval() {
  var v = parseInt(APPOINTMENT_INTERVAL, 10);
  return (v === 15 || v === 30) ? v : 15;
}
function setAppointmentInterval(v) {
  var n = parseInt(v, 10);
  APPOINTMENT_INTERVAL = (n === 30) ? 30 : 15;
  try { populateAllMinuteSelects(); } catch(_) {}
  try { renderIntervalPreview(); } catch(_) {}
}
/* Preenche um <select> de minutos conforme o intervalo atual, preservando valor. */
function populateMinuteSelect(selEl, preferValue) {
  if (!selEl) return;
  var step = getAppointmentInterval();
  var prev = (preferValue != null) ? String(preferValue) : selEl.value;
  var html = '';
  for (var m = 0; m < 60; m += step) {
    var mm = (m < 10 ? '0' : '') + m;
    html += '<option value="' + mm + '">' + mm + '</option>';
  }
  selEl.innerHTML = html;
  // Se o valor anterior ainda é válido, mantém; senão cai para 00.
  var keep = false;
  for (var i = 0; i < selEl.options.length; i++) {
    if (selEl.options[i].value === prev) { keep = true; break; }
  }
  selEl.value = keep ? prev : '00';
}
function populateAllMinuteSelects() {
  ['ag-minuto','bloq-hora-ini-m','bloq-hora-fim-m'].forEach(function(id){
    var el = document.getElementById(id);
    if (el) populateMinuteSelect(el, el.value || '00');
  });
}
/* Renderiza o preview visual no modal Horário Comercial. */
function renderIntervalPreview() {
  var host = document.getElementById('hc-interval-preview-slots');
  if (!host) return;
  var step = getAppointmentInterval();
  var slots = [];
  // 6 primeiros slots começando 09:00 (apenas ilustrativo)
  var totalMin = 9 * 60;
  for (var i = 0; i < 6; i++) {
    var h = Math.floor(totalMin / 60), m = totalMin % 60;
    slots.push(((h<10?'0':'')+h) + ':' + ((m<10?'0':'')+m));
    totalMin += step;
  }
  var html = slots.map(function(s){ return '<span class="pv-slot">'+s+'</span>'; }).join('');
  html += '<span class="pv-more">...</span>';
  host.innerHTML = html;
}
/* Handler do <select> de intervalo no modal Horário Comercial. */
function onAppointmentIntervalChange(v) {
  setAppointmentInterval(v);
}

/* Mapeia chave textual <-> índice Date#getDay() */
var DIA_KEYS = ['domingo','segunda','terca','quarta','quinta','sexta','sabado'];
var DIA_LABELS = ['Domingo','Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado'];

/* Recalcula o "envelope" global a partir da configuração semanal */
function recomputeBusinessEnvelope() {
  var minH = null, maxH = null;
  for (var i = 0; i < 7; i++) {
    var d = BUSINESS_HOURS_BY_DAY[i];
    if (!d || !d.ativo) continue;
    var hi = parseInt(String(d.inicio || '07:00').split(':')[0], 10);
    var hfStr = String(d.fim || '21:00').split(':');
    var hf = parseInt(hfStr[0], 10);
    var mf = parseInt(hfStr[1] || '0', 10);
    if (mf > 0) hf = hf + 1;
    if (isNaN(hi) || isNaN(hf)) continue;
    if (minH === null || hi < minH) minH = hi;
    if (maxH === null || hf > maxH) maxH = hf;
  }
  if (minH === null) { minH = 7; maxH = 21; } // tudo fechado → fallback p/ select
  BUSINESS_HOUR_START = Math.max(0, Math.min(23, minH));
  BUSINESS_HOUR_END   = Math.max(BUSINESS_HOUR_START, Math.min(23, maxH));
}

/* Retorna a config do dia para uma data (Date ou 'YYYY-MM-DD') */
function getHorarioDoDia(dateOrStr) {
  var dt;
  if (dateOrStr instanceof Date) {
    dt = dateOrStr;
  } else if (typeof dateOrStr === 'string') {
    var p = dateOrStr.split('-');
    dt = new Date(parseInt(p[0],10), parseInt(p[1],10) - 1, parseInt(p[2],10));
  } else {
    dt = new Date();
  }
  var idx = dt.getDay();
  return BUSINESS_HOURS_BY_DAY[idx] || Object.assign({}, DEFAULT_HORARIO_DIA);
}

/* Normaliza um payload jsonb vindo do banco em um array indexado 0..6 */
function parseHorariosSemanais(jsonb, fallbackInicio, fallbackFim) {
  var fb = {
    ativo: true,
    inicio: (fallbackInicio && String(fallbackInicio).slice(0,5)) || '07:00',
    fim:    (fallbackFim    && String(fallbackFim).slice(0,5))    || '21:00'
  };
  var arr = [];
  for (var i = 0; i < 7; i++) {
    var key = DIA_KEYS[i];
    var src = jsonb && jsonb[key];
    if (!src) {
      arr.push(Object.assign({}, fb));
    } else {
      arr.push({
        ativo: src.ativo !== false,
        inicio: src.inicio ? String(src.inicio).slice(0,5) : fb.inicio,
        fim:    src.fim    ? String(src.fim).slice(0,5)    : fb.fim
      });
    }
  }
  return arr;
}

var profColors = {};
var profColorPalette = ['#5bc0de', '#9b59b6', '#e91e90', '#2ecc71', '#e67e22', '#3498db', '#e74c3c', '#1abc9c', '#f39c12', '#8e44ad'];

/* ===== MULTI-TENANT: Funções de Role e Tenant (SEMPRE do banco) ===== */

function resolveUserRoleRows(roleRows, tenantId) {
  if (!roleRows || roleRows.length === 0) return 'colaborador';

  if (roleRows.some(function(row) { return row.role === 'master_admin'; })) {
    return 'master_admin';
  }

  if (tenantId) {
    if (roleRows.some(function(row) { return row.tenant_id === tenantId && row.role === 'admin'; })) {
      return 'admin';
    }
    if (roleRows.some(function(row) { return row.tenant_id === tenantId && row.role === 'colaborador'; })) {
      return 'colaborador';
    }
  }

  if (roleRows.some(function(row) { return row.role === 'admin'; })) {
    return 'admin';
  }

  if (roleRows.some(function(row) { return row.role === 'colaborador'; })) {
    return 'colaborador';
  }

  return roleRows[0].role || 'colaborador';
}

async function getUserRole() {
  var sessionResp = await supabaseClient.auth.getSession();
  var session = sessionResp.data.session;
  if (!session) return 'colaborador';

  var tenantId = localStorage.getItem('currentTenantId');
  if (!tenantId) {
    tenantId = await getUserTenant();
  }

  var resp = await supabaseClient.from('user_roles').select('role, tenant_id').eq('user_id', session.user.id);
  if (resp.error) {
    console.error('Erro ao buscar roles:', resp.error);
    return 'colaborador';
  }

  return resolveUserRoleRows(resp.data || [], tenantId);
}

async function getUserTenant() {
  var { data: { session } } = await supabaseClient.auth.getSession();
  if (!session) return null;
  var resp = await supabaseClient.from('usuarios').select('tenant_id').eq('id', session.user.id).single();
  if (resp.data) return resp.data.tenant_id;
  return null;
}

function getCurrentTenantId() {
  return localStorage.getItem('currentTenantId') || currentUser.tenantId;
}

/* ============================================================
   REALTIME + REFETCH ON FOCUS (v4 - isolado e estável)
   ------------------------------------------------------------
   Objetivos desta versão:
   - Inicializar cedo, sem depender do final do script.js.
   - Não quebrar a UI caso realtime falhe.
   - Não envolver o script global em try/catch amplo.
   - Emitir logs obrigatórios e motivos claros quando não iniciar.
   ============================================================ */
(function beautyAgendaRealtimeModule() {
  'use strict';

  if (window.__BEAUTY_AGENDA_REALTIME_V4__) return;
  window.__BEAUTY_AGENDA_REALTIME_V4__ = true;

  console.log('[realtime] módulo carregado');

  var channel = null;
  var subscribedTenantId = null;
  var dependencyTimer = null;
  var reconnectTimer = null;
  var refetchTimer = null;
  var focusListenersBound = false;
  var lastFocusRefetchAt = 0;
  var lastDependencyLogAt = 0;

  function logRealtimeError(err) {
    console.error('[realtime] erro', err);
  }

  function getRealtimeClient() {
    try {
      if (typeof supabaseClient !== 'undefined' && supabaseClient && typeof supabaseClient.channel === 'function') {
        return supabaseClient;
      }
      if (window.supabaseClient && typeof window.supabaseClient.channel === 'function') {
        return window.supabaseClient;
      }
    } catch (err) {
      logRealtimeError(err);
    }
    return null;
  }

  function getRealtimeTenantId() {
    try {
      var tenantId = null;
      if (typeof getCurrentTenantId === 'function') tenantId = getCurrentTenantId();
      if (!tenantId && typeof currentUser !== 'undefined' && currentUser) tenantId = currentUser.tenantId;
      if (!tenantId) tenantId = localStorage.getItem('currentTenantId');
      tenantId = tenantId == null ? '' : String(tenantId).trim();
      return tenantId || null;
    } catch (err) {
      logRealtimeError(err);
      return null;
    }
  }

  function logMissingDependencies(tenantId, client) {
    var now = Date.now();
    if (now - lastDependencyLogAt < 5000) return;
    lastDependencyLogAt = now;
    console.warn(
      '[realtime] aguardando dependências',
      'tenantId=' + (tenantId ? 'ok' : 'ausente'),
      'supabaseClient=' + (client ? 'ok' : 'ausente')
    );
  }

  function clearReconnectTimer() {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  }

  function teardownChannel() {
    clearReconnectTimer();
    if (!channel) {
      subscribedTenantId = null;
      return;
    }

    var oldChannel = channel;
    channel = null;
    subscribedTenantId = null;

    try {
      var client = getRealtimeClient();
      if (client && typeof client.removeChannel === 'function') {
        client.removeChannel(oldChannel);
      }
    } catch (err) {
      logRealtimeError(err);
    }
  }

  function renderAgendaAfterRefetch() {
    // [realtime] Re-render completo após refetch — usa funções REAIS do projeto.
    // renderAgenda() não existe; as views ativas da agenda são:
    //   renderCalendar    -> grade do mês
    //   renderDayDetail   -> detalhe do dia (que internamente chama renderMultiAgenda)
    try { if (typeof renderCalendar === 'function') renderCalendar(); } catch (err) { logRealtimeError(err); }
    try { if (typeof renderDayDetail === 'function') renderDayDetail(); } catch (err) { logRealtimeError(err); }
    // Dispara evento global para qualquer outra view interessada
    try { window.dispatchEvent(new CustomEvent('agenda:updated')); } catch (err) {}
    console.log('[realtime] UI re-renderizada');
  }

  function refetchAgenda(reason) {
    try {
      if (typeof AgendaTrace !== 'undefined') {
        AgendaTrace.log('realtime:event', { reason: reason });
      }
    } catch (err) {}

    if (refetchTimer) clearTimeout(refetchTimer);

    refetchTimer = setTimeout(function () {
      refetchTimer = null;

      try {
        if (typeof loadAppointments !== 'function') {
          logRealtimeError(new Error('loadAppointments indisponível para refetch: ' + reason));
          return;
        }

        Promise.resolve(loadAppointments())
          .then(function () {
            if (typeof loadBloqueios === 'function') return loadBloqueios();
          })
          .then(renderAgendaAfterRefetch)
          .catch(function (err) {
            logRealtimeError(err);
          });
      } catch (err) {
        logRealtimeError(err);
      }
    }, 350);
  }

  function scheduleReconnect(reason) {
    teardownChannel();
    if (reconnectTimer) return;

    reconnectTimer = setTimeout(function () {
      reconnectTimer = null;
      startRealtime();
    }, 5000);

    if (reason) {
      logRealtimeError(reason instanceof Error ? reason : new Error(String(reason)));
    }
  }

  function bindFocusRefetch() {
    if (focusListenersBound) return;
    focusListenersBound = true;

    function refetchOnReturn(reason) {
      var now = Date.now();
      if (now - lastFocusRefetchAt < 10000) return;
      lastFocusRefetchAt = now;

      var currentTenant = getRealtimeTenantId();
      if (currentTenant && subscribedTenantId && currentTenant !== subscribedTenantId) {
        teardownChannel();
        startRealtime();
      }
      refetchAgenda(reason);
    }

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') refetchOnReturn('visibilitychange');
    });

    window.addEventListener('focus', function () {
      refetchOnReturn('focus');
    });

    window.addEventListener('online', function () {
      refetchAgenda('online');
      startRealtime();
    });

    window.addEventListener('storage', function (event) {
      if (event && event.key === 'currentTenantId') {
        teardownChannel();
        startRealtime();
      }
    });
  }

  function startDependencyLoop() {
    if (dependencyTimer) return;
    dependencyTimer = setInterval(function () {
      if (startRealtime()) {
        clearInterval(dependencyTimer);
        dependencyTimer = null;
      }
    }, 1000);
  }



  // ============================================================
  // [v10] NOTIFICAÇÃO IMEDIATA + BROADCAST ENTRE ABAS + POLLING SAFETY NET
  // ============================================================
  var __notifyDedup = Object.create(null);
  function notifyNovoAgendamento(nomeCli, agId, origem) {
    // Dedup por id (mesmo evento pode chegar via Realtime + BroadcastChannel).
    var key = String(agId || ('anon:' + Date.now()));
    var now = Date.now();
    if (__notifyDedup[key] && (now - __notifyDedup[key]) < 5000) {
      console.log('[realtime] notify dedup ignorado', key, origem);
      return;
    }
    __notifyDedup[key] = now;

    var msg = nomeCli ? ('Novo agendamento: ' + nomeCli) : 'Novo agendamento recebido';
    console.log('[realtime] notificando UI (' + origem + '):', msg,
      '| showToast?', typeof window.showToast,
      '| playSound?', typeof window.playAppointmentSound);

    // Toast e som são independentes: falha em um nunca bloqueia o outro.
    try {
      if (typeof window.showToast === 'function') window.showToast(msg, 'success');
    } catch (errToast) {
      console.error('[realtime] showToast falhou:', errToast);
    }
    try {
      if (typeof window.playAppointmentSound === 'function') window.playAppointmentSound();
    } catch (errSound) {
      console.error('[realtime] playAppointmentSound falhou:', errSound);
    }
  }
  // expor globalmente para o agendamento-cliente.js (mesma origem) e debug
  window.notifyNovoAgendamento = notifyNovoAgendamento;

  function refetchAgendaNow(reason) {
    // Versão sem debounce — usada para INSERT (precisa aparecer já).
    try {
      if (typeof loadAppointments !== 'function') {
        logRealtimeError(new Error('loadAppointments indisponível p/ refetchNow: ' + reason));
        return;
      }
      Promise.resolve(loadAppointments())
        .then(function () {
          if (typeof loadBloqueios === 'function') return loadBloqueios();
        })
        .then(renderAgendaAfterRefetch)
        .catch(function (err) { logRealtimeError(err); });
    } catch (err) {
      logRealtimeError(err);
    }
  }
  window.refetchAgendaNow = refetchAgendaNow;

  function handleNovoAgendamentoEvent(data, origem) {
    if (!data || data.type !== 'novo-agendamento') return;
    var meuTenant = getRealtimeTenantId();
    if (data.tenantId && meuTenant && String(data.tenantId) !== String(meuTenant)) {
      console.log('[' + origem + '] ignorado (outro tenant)');
      return;
    }
    console.log('🔔 EVENTO BRUTO (' + origem + '):', data);
    notifyNovoAgendamento(data.cliente_nome, data.agendamento_id, origem);
    refetchAgendaNow(origem + ':novo-agendamento');
  }
  window.handleNovoAgendamentoEvent = handleNovoAgendamentoEvent;

  // ---- BroadcastChannel (mesma origem, abas diferentes) ----
  // Garante toast/som/refetch INSTANTÂNEO mesmo se o Realtime do Supabase
  // atrasar ou descartar o evento por RLS no broadcast.
  var __bc = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      __bc = new BroadcastChannel('beauty-agenda');
      __bc.onmessage = function (ev) {
        handleNovoAgendamentoEvent(ev && ev.data, 'bcast');
      };
      console.log('[realtime] BroadcastChannel "beauty-agenda" ativo');
    }
  } catch (e) {
    console.warn('[realtime] BroadcastChannel indisponível:', e);
  }

  // Fallback por localStorage: cobre navegadores/ambientes onde BroadcastChannel falha.
  try {
    window.addEventListener('storage', function (event) {
      if (!event || event.key !== 'beauty-agenda:last-event' || !event.newValue) return;
      try {
        handleNovoAgendamentoEvent(JSON.parse(event.newValue), 'storage');
      } catch (err) {
        console.warn('[realtime] storage event inválido:', err);
      }
    });
  } catch (e) {
    console.warn('[realtime] fallback storage indisponível:', e);
  }

  // ---- Polling safety net (25s, só com aba visível) ----
  // Última linha de defesa: se Realtime cair sem CHANNEL_ERROR e o BroadcastChannel
  // não estiver disponível (ex.: outra máquina), garante que a agenda não fique
  // congelada por mais de ~25s. Custo: 1 SELECT pequeno por tenant.
  setInterval(function () {
    try {
      if (document.visibilityState !== 'visible') return;
      if (typeof loadAppointments !== 'function') return;
      Promise.resolve(loadAppointments())
        .then(function () { if (typeof loadBloqueios === 'function') return loadBloqueios(); })
        .then(renderAgendaAfterRefetch)
        .catch(function (err) { console.warn('[realtime] polling falhou:', err); });
    } catch (err) { console.warn('[realtime] polling erro:', err); }
  }, 25000);

  // ---- Re-subscribe automático quando tenant aparecer ----
  // Se a página carregou ANTES do login resolver currentUser.tenantId,
  // o startRealtime cai no dependencyLoop. Esse loop já tenta a cada 1s,
  // então ok. Mas ALÉM disso, escutamos eventos de auth.
  try {
    if (typeof supabaseClient !== 'undefined' && supabaseClient && supabaseClient.auth
        && typeof supabaseClient.auth.onAuthStateChange === 'function') {
      supabaseClient.auth.onAuthStateChange(function (event) {
        console.log('[realtime] auth event:', event);
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
          // Pequeno delay p/ currentUser.tenantId terminar de popular
          setTimeout(function () {
            teardownChannel();
            startRealtime();
          }, 800);
        }
      });
    }
  } catch (e) { console.warn('[realtime] auth listener falhou:', e); }

  function startRealtime() {
    var client = getRealtimeClient();
    var tenantId = getRealtimeTenantId();

    if (!client || !tenantId) {
      logMissingDependencies(tenantId, client);
      startDependencyLoop();
      return false;
    }

    bindFocusRefetch();

    if (channel && subscribedTenantId === tenantId) return true;
    if (channel && subscribedTenantId !== tenantId) teardownChannel();

    console.log('[realtime] iniciando subscribe', tenantId);

    try {
      channel = client.channel('beauty-agenda-' + tenantId);

      // ✅ FIX v9: SEM filter server-side (causava descarte silencioso de eventos
      // por mismatch de tipo/RLS no Realtime). Filtramos client-side abaixo.
      // Segurança: RLS continua aplicando no SELECT do refetchAgenda.
      function matchesTenant(payload) {
        try {
          var rec = (payload && (payload.new || payload.old)) || null;
          if (!rec) return true;
          if (!rec.tenant_id) return true;
          return String(rec.tenant_id) === String(tenantId);
        } catch (e) { return true; }
      }

      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'agendamentos' },
        function (payload) {
          console.log('🔔 EVENTO BRUTO:', payload && payload.eventType, 'agendamentos', payload);
          if (!matchesTenant(payload)) {
            console.log('[realtime] evento ignorado (outro tenant)');
            return;
          }
          console.log('🔥 EVENTO RECEBIDO REALTIME:', payload);

          if (payload && payload.eventType === 'INSERT') {
            var rec = payload && payload.new ? payload.new : null;
            var nomeCli = rec ? (rec.cliente_nome || rec.nome_cliente || rec.cliente || '') : '';
            notifyNovoAgendamento(nomeCli, rec && rec.id, 'realtime');
            // INSERT: refetch IMEDIATO (sem debounce) — UI precisa refletir já
            refetchAgendaNow('agendamentos:INSERT');
            return;
          }

          refetchAgenda('agendamentos:' + ((payload && payload.eventType) || 'unknown'));
        }
      );

      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'agendamento_servicos' },
        function (payload) {
          console.log('🔔 EVENTO BRUTO:', payload && payload.eventType, 'agendamento_servicos', payload);
          if (!matchesTenant(payload)) return;
          console.log('🔥 EVENTO RECEBIDO REALTIME:', payload);
          refetchAgenda('agendamento_servicos:' + ((payload && payload.eventType) || 'unknown'));
        }
      );

      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'agenda_bloqueios' },
        function (payload) {
          console.log('🔔 EVENTO BRUTO:', payload && payload.eventType, 'agenda_bloqueios', payload);
          if (!matchesTenant(payload)) return;
          console.log('🔥 EVENTO RECEBIDO REALTIME:', payload);
          refetchAgenda('agenda_bloqueios:' + ((payload && payload.eventType) || 'unknown'));
        }
      );

      channel.subscribe(function (status, err) {
        console.log('[realtime] status:', status);
        if (err) console.error('[realtime] subscribe error:', err);

        if (status === 'SUBSCRIBED') {
          subscribedTenantId = tenantId;
          console.log('[realtime] agenda conectada', tenantId);
          return;
        }

        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          scheduleReconnect(err || status);
        }
      });

      subscribedTenantId = tenantId;
      return true;
    } catch (err) {
      logRealtimeError(err);
      scheduleReconnect(err);
      return false;
    }
  }


  setTimeout(startRealtime, 0);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startRealtime);
  } else {
    setTimeout(startRealtime, 0);
  }
  window.addEventListener('load', startRealtime);
})();


async function applyPermissions() {
  var role = await getUserRole();
  currentUser.role = role;

  if (role === 'master_admin') {
    // master_admin: tenant vem do localStorage (selecionado na tela de tenant)
    currentUser.tenantId = localStorage.getItem('currentTenantId') || null;
    if (!currentUser.tenantId) {
      window.location.href = 'select-tenant.html';
      return false;
    }
  } else {
    /* ============================================================
       MULTI-TENANT (v2 - 2026-06-18 - via tenant_groups)
       admin/colaborador:
         1) Tenant principal = usuarios.tenant_id (fallback: 1º user_roles)
         2) Se principal está em tenant_group_tenants -> usa todos
            os tenants do grupo
         3) Senão -> retrocompat: lista de user_roles
         4) Decide igual antes: 0/1 entra direto, 2+ vai p/ select-unidade
       ============================================================ */
    var sess = await supabaseClient.auth.getSession();
    var sessionObj = sess && sess.data ? sess.data.session : null;
    var rolesRows = [];
    var principalTenantId = null;

    if (sessionObj) {
      var userResp = await supabaseClient
        .from('usuarios')
        .select('tenant_id')
        .eq('id', sessionObj.user.id)
        .maybeSingle();
      if (userResp.data && userResp.data.tenant_id) {
        principalTenantId = userResp.data.tenant_id;
      }

      var rolesResp = await supabaseClient
        .from('user_roles')
        .select('tenant_id')
        .eq('user_id', sessionObj.user.id);
      if (!rolesResp.error && rolesResp.data) rolesRows = rolesResp.data;

      if (!principalTenantId) {
        for (var i = 0; i < rolesRows.length; i++) {
          if (rolesRows[i] && rolesRows[i].tenant_id) { principalTenantId = rolesRows[i].tenant_id; break; }
        }
      }
    }

    var tenantIdsDoUsuario = [];

    // v3: usa RPC SECURITY DEFINER para expandir tenants via grupo
    if (sessionObj) {
      var rpcResp = await supabaseClient.rpc('get_user_tenant_ids', { _user_id: sessionObj.user.id });
      if (!rpcResp.error && Array.isArray(rpcResp.data)) {
        rpcResp.data.forEach(function(row) {
          var tid = row && (row.tenant_id || row.TENANT_ID);
          if (tid && tenantIdsDoUsuario.indexOf(tid) === -1) tenantIdsDoUsuario.push(tid);
        });
      } else if (rpcResp.error) {
        console.warn('[multi-tenant] RPC get_user_tenant_ids falhou, usando fallback:', rpcResp.error);
      }
    }

    // Fallback retrocompatível (RPC indisponível): user_roles + principal
    if (tenantIdsDoUsuario.length === 0) {
      rolesRows.forEach(function(r) {
        if (r && r.tenant_id && tenantIdsDoUsuario.indexOf(r.tenant_id) === -1) {
          tenantIdsDoUsuario.push(r.tenant_id);
        }
      });
      if (principalTenantId && tenantIdsDoUsuario.indexOf(principalTenantId) === -1) {
        tenantIdsDoUsuario.push(principalTenantId);
      }
    }

    window.__userTenantIds = tenantIdsDoUsuario.slice();

    var storedTenant = localStorage.getItem('currentTenantId');
    var tenantEscolhido = null;

    if (tenantIdsDoUsuario.length >= 2) {
      if (storedTenant && tenantIdsDoUsuario.indexOf(storedTenant) !== -1) {
        tenantEscolhido = storedTenant;
      } else {
        window.location.href = 'select-unidade.html';
        return false;
      }
    } else if (tenantIdsDoUsuario.length === 1) {
      tenantEscolhido = tenantIdsDoUsuario[0];
    } else {
      // Retrocompat total: nem grupo nem user_roles -> usa principal
      tenantEscolhido = principalTenantId || (await getUserTenant());
    }

    currentUser.tenantId = tenantEscolhido;
    localStorage.setItem('currentTenantId', tenantEscolhido || '');
  }

  // Aplicar visibilidade dos elementos admin-only
  if (!isAdmin()) {
    document.querySelectorAll('.admin-only, .nav-admin-only').forEach(function(el) {
      el.style.display = 'none';
    });
    // [v15] Colaborador: ocultar abas de Configurações restritas a admin
    // e forçar a aba "Meu Perfil" como única acessível.
    document.querySelectorAll('.config-tab.admin-only-tab').forEach(function(el) {
      el.style.display = 'none';
      el.classList.remove('active');
    });
    document.querySelectorAll('#page-configuracoes .config-panel').forEach(function(p) {
      p.classList.remove('active');
    });
    var meuPerfilTab = document.querySelector('.config-tab[data-config-tab="meu-perfil"]');
    var meuPerfilPanel = document.getElementById('config-meu-perfil');
    if (meuPerfilTab) meuPerfilTab.classList.add('active');
    if (meuPerfilPanel) meuPerfilPanel.classList.add('active');
  } else {
    var btnGerenciar = document.getElementById('btn-gerenciar-servicos');
    if (btnGerenciar) btnGerenciar.style.display = '';
    var btnAddProf = document.getElementById('btn-add-profissional');
    if (btnAddProf) btnAddProf.style.display = '';
  }

  // Mostrar botão "Trocar Tenant" para master_admin
  if (role === 'master_admin') {
    var navArea = document.querySelector('.sidebar-nav');
    if (navArea && !document.getElementById('btn-trocar-tenant')) {
      var btn = document.createElement('button');
      btn.className = 'nav-btn';
      btn.id = 'btn-trocar-tenant';
      btn.innerHTML = '<i class="fa-solid fa-building"></i> Trocar Tenant';
      btn.onclick = function() {
        window.location.href = 'select-tenant.html';
      };
      navArea.appendChild(btn);
    }
    // Mostrar nome do tenant na sidebar
    var tenantNome = localStorage.getItem('currentTenantNome') || '';
    if (tenantNome) {
      var brand = document.querySelector('.sidebar-header .brand p');
      if (brand) brand.textContent = tenantNome;
    }
  }

  /* ============================================================
     MULTI-TENANT (v1 - 2026-06-18)
     Para admin/colaborador com 2+ unidades: adicionar opção
     "Trocar Unidade" no menu (sem necessidade de logout).
     ============================================================ */
  if (role !== 'master_admin') {
    var multiTenants = (window.__userTenantIds || []);
    if (multiTenants.length >= 2) {
      var navArea2 = document.querySelector('.sidebar-nav');
      if (navArea2 && !document.getElementById('btn-trocar-unidade')) {
        var btn2 = document.createElement('button');
        btn2.className = 'nav-btn';
        btn2.id = 'btn-trocar-unidade';
        btn2.innerHTML = '<i class="fa-solid fa-shop"></i> Trocar Unidade';
        btn2.onclick = function() {
          // Limpa apenas o tenant ativo; sessão de auth permanece intacta.
          try { localStorage.removeItem('currentTenantId'); } catch (e) {}
          try { localStorage.removeItem('currentTenantNome'); } catch (e) {}
          window.location.href = 'select-unidade.html';
        };
        navArea2.appendChild(btn2);
      }
      // Exibe o nome da unidade atual na sidebar, se disponível
      var tenantNome2 = localStorage.getItem('currentTenantNome') || '';
      if (tenantNome2) {
        var brand2 = document.querySelector('.sidebar-header .brand p');
        if (brand2) brand2.textContent = tenantNome2;
      }
    }
  }

  // [role-visibility] Aplica a visibilidade dos itens de menu conforme a role.
  if (typeof window.applyMenuRoleVisibility === 'function') window.applyMenuRoleVisibility();

  // Mostrar/ocultar elementos master-only (ex: Tema da Agenda)
  document.querySelectorAll('.master-only-tab, .master-only-panel').forEach(function(el) {
    el.style.display = isMasterAdmin() ? '' : 'none';
  });

  return true;
}

/* ===== SUPABASE HELPERS (COM tenant_id) ===== */
async function loadClients() {
  var tenantId = getCurrentTenantId();
  // 🔒 FIX LIMITE DE 1000 LINHAS: o Supabase/PostgREST devolve no máximo 1000
  // linhas por resposta. Sem paginar, tenants com mais de 1000 clientes
  // perdiam os últimos da ordem alfabética (ex.: nomes de T a Z) — que então
  // não apareciam na lista nem na busca do agendamento. Pagina em blocos de
  // 1000, com ordem estável (nome, id), até esgotar.
  var PAGE = 1000, from = 0, rows = [];
  while (true) {
    var query = supabaseClient.from('clientes').select('*').order('nome', { ascending: true }).order('id', { ascending: true });
    if (tenantId) query = query.eq('tenant_id', tenantId);
    var resp = await query.range(from, from + PAGE - 1);
    if (resp.error) { console.error('Erro clientes:', resp.error); return; }
    var chunk = resp.data || [];
    rows = rows.concat(chunk);
    if (chunk.length < PAGE) break;
    from += PAGE;
  }
  clients = rows.map(function(c) {
    return { id: c.id, nome: c.nome, telefone: c.telefone, nascimento: c.nascimento || '' };
  });
}

/* ============================================================================
   AGENDA TRACE — rastreamento do ciclo de vida dos agendamentos (foco em
   origem='externo', mas cobre todos).
   Registra em console E em localStorage (sobrevive a reload):
     1) fetch:start              -> disparo de uma busca de agendamentos
     2) fetch:error              -> busca falhou (com motivo possível)
     3) fetch:stale-discarded    -> resposta chegou fora de ordem e foi
                                     ignorada de propósito (ver FIX RACE
                                     CONDITION abaixo)
     4) fetch:applied            -> uma resposta foi de fato aplicada em
                                     `appointments`
     5) agendamento:detected     -> um agendamento específico apareceu pela
                                     primeira vez nesta tela, com o tempo
                                     decorrido desde a criação no banco
     6) realtime:event           -> evento do Supabase Realtime que disparou
                                     um refetch (ver refetchAgenda)

   Uso no console do navegador:
     AgendaTrace.dump()              -> tabela com todo o histórico
     AgendaTrace.forAgendamento(id)  -> histórico de um agendamento específico
     AgendaTrace.clear()             -> limpa o histórico local
   ========================================================================= */
var AgendaTrace = (function () {
  var STORAGE_KEY = 'slotify_agenda_trace_log';
  var MAX_ENTRIES = 300;

  function _read() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (err) {
      return [];
    }
  }

  function _write(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(-MAX_ENTRIES)));
    } catch (err) {
      // localStorage indisponível/cheio — não deve quebrar a aplicação.
    }
  }

  function log(event, data) {
    var entry = { ts: new Date().toISOString(), event: event };
    for (var k in (data || {})) { if (Object.prototype.hasOwnProperty.call(data, k)) entry[k] = data[k]; }
    try {
      var tag = '[agenda-trace]';
      if (event === 'fetch:error' || event === 'fetch:stale-discarded') {
        console.warn(tag, event, entry);
      } else {
        console.log(tag, event, entry);
      }
    } catch (err) {}
    var list = _read();
    list.push(entry);
    _write(list);
    return entry;
  }

  function dump() {
    var list = _read();
    if (console.table) console.table(list); else console.log(list);
    return list;
  }

  function clear() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (err) {}
    console.log('[agenda-trace] histórico limpo.');
  }

  function forAgendamento(id) {
    return _read().filter(function (e) { return e.id === id; });
  }

  return { log: log, dump: dump, clear: clear, forAgendamento: forAgendamento };
})();
window.AgendaTrace = AgendaTrace;

// ============================================================================
// MAPEAMENTO DE LINHA DE AGENDAMENTO — extraído de loadAppointments() para
// ser reutilizável por qualquer busca (a agenda em si, ou buscas independentes
// como as usadas pelos dashboards financeiros — ver fetchAgendamentosByRange).
// Recebe uma linha crua do Supabase (com os relacionamentos embutidos) e o
// mapa profissional_id -> nome, devolve o objeto no formato que o resto do
// app espera (o mesmo formato que sempre esteve em `appointments`).
// ============================================================================
function mapAgendamentoRow(a, profIdToNome) {
  var profPrincipalNome = profIdToNome[a.profissional_id] || '';
  // ✅ FIX ORDEM SERVIÇOS (v10): garantir ordem por created_at (fallback id)
  var svcsOrdenados = (a.agendamento_servicos || []).slice().sort(function(x, y) {
    var cx = x && x.created_at ? String(x.created_at) : '';
    var cy = y && y.created_at ? String(y.created_at) : '';
    if (cx && cy && cx !== cy) return cx < cy ? -1 : 1;
    return String(x && x.id || '').localeCompare(String(y && y.id || ''), undefined, { numeric: true, sensitivity: 'base' });
  });
  var svcs = svcsOrdenados.map(function(as) {
    var bases = [];
    var pigmentacoes = [];
    var coresArr = [];
    // Load from agendamento_servico_cores table
    if (as.agendamento_servico_cores && as.agendamento_servico_cores.length > 0) {
      as.agendamento_servico_cores.forEach(function(asc) {
        if (asc.cores) {
          if (asc.tipo === 'base') {
            bases.push({ cor: asc.cores.nome, qtd: asc.quantidade || 0 });
          } else if (asc.tipo === 'pigmento') {
            pigmentacoes.push({ cor: asc.cores.nome, qtd: asc.quantidade || 0 });
          } else if (asc.tipo === 'cor') {
            coresArr.push(asc.cores.nome);
          }
        }
      });
    }
    // Fallback: legacy single cor_id
    if (bases.length === 0 && pigmentacoes.length === 0 && coresArr.length === 0 && as.cores) {
      coresArr.push(as.cores.nome);
    }
    // ✅ FIX MULTI-PROFISSIONAL: cada serviço carrega SEU próprio profissional.
    // Fallback para o profissional principal apenas em registros legados sem profissional_id no serviço.
    var svcProfNome = profIdToNome[as.profissional_id] || profPrincipalNome;
    return {
      profissional: svcProfNome,
      profissional_id: as.profissional_id || a.profissional_id,
      servico: as.servicos ? as.servicos.nome : '',
      servico_id: as.servico_id,
      preco: parseFloat(as.preco),
      duracao: as.duracao,
      cor: coresArr.length > 0 ? coresArr[0] : (as.cores ? as.cores.nome : ''),
      bases: bases,
      pigmentacoes: pigmentacoes,
      cores: coresArr,
      cliente_pacote_id: as.cliente_pacote_id || null,
      origem: as.origem || (as.cliente_pacote_id ? 'pacote_uso' : 'avulso'),
      credito_consumido: !!as.credito_consumido
    };
  });
  // Linhas com origem='pacote_venda' representam APENAS receita da venda do pacote,
  // não devem aparecer como serviço executável na agenda/listas. Separamos para
  // o dashboard usar (faturamento) sem poluir o restante da UI.
  var vendaItems = svcs.filter(function(s){ return s.origem === 'pacote_venda'; });
  svcs = svcs.filter(function(s){ return s.origem !== 'pacote_venda'; });
  // Mantém vínculo entre a linha operacional (pacote_uso) e a linha financeira
  // (pacote_venda), para que uma edição/conclusão nunca apague a receita já
  // registrada da venda do pacote.
  svcs.forEach(function(svcLinha) {
    if (!svcLinha || svcLinha.origem !== 'pacote_uso' || !svcLinha.cliente_pacote_id) return;
    var vendaVinculada = vendaItems.find(function(v) {
      return v && v.cliente_pacote_id
        && String(v.cliente_pacote_id) === String(svcLinha.cliente_pacote_id)
        && (!v.servico_id || !svcLinha.servico_id || String(v.servico_id) === String(svcLinha.servico_id));
    });
    if (vendaVinculada) {
      svcLinha.pacote_venda_agendada = true;
      svcLinha.pacote_venda_preco = parseFloat(vendaVinculada.preco) || 0;
    }
  });
  var firstSvc = svcs.length > 0 ? svcs[0] : null;
  var pagamentosAg = Array.isArray(a.agendamento_pagamentos) ? a.agendamento_pagamentos : [];
  var valorTotalPagoCalc = pagamentosAg.reduce(function(total, p) {
    return total + (Number(p && p.valor) || 0);
  }, 0);
  var statusPagamentoRaw = String(a.status_pagamento || a.payment_status || '').toLowerCase();
  var statusPagamentoNorm = (statusPagamentoRaw === 'paid') ? 'pago' : statusPagamentoRaw;
  var possuiPagamentoCalc = !!a.possui_pagamento || valorTotalPagoCalc > 0 || Number(a.valor_total_pago || 0) > 0 || statusPagamentoNorm === 'pago' || statusPagamentoNorm === 'parcial';
  // 🔧 PACOTE-FIX (BUG INTEGRIDADE): IDs de cliente_pacote que ESTE agendamento
  // gerou (origem='pacote_venda'). Usado para:
  //  (a) exibir badge "Venda de pacote" no bloco da agenda.
  //  (b) bloquear exclusão enquanto existirem outros agendamentos consumindo
  //      esses créditos (evita saldo fantasma e estados órfãos).
  var _vendaPacoteIds = [];
  (vendaItems || []).forEach(function(v){
    if (v && v.cliente_pacote_id && _vendaPacoteIds.indexOf(v.cliente_pacote_id) === -1) {
      _vendaPacoteIds.push(v.cliente_pacote_id);
    }
  });
  return {
    id: a.id,
    cliente_id: a.cliente_id,
    cliente: a.cliente_nome,
    telefone: a.cliente_telefone,
    profissional_id: a.profissional_id,
    profissional: profPrincipalNome,
    servico: firstSvc ? firstSvc.servico : '',
    cor: '',
    data: a.data,
    hora: (a.hora || '').substring(0, 5),
    observacoes: a.observacoes || '',
    status: a.status || 'agendado',
    concluded_at: a.concluded_at || null,
    conclusion_type: a.conclusion_type || null,
    prepaid: a.prepaid === true,
    status_pagamento: statusPagamentoNorm || null,
    payment_status: a.payment_status || null,
    valor_total_pago: Number(a.valor_total_pago || 0) || valorTotalPagoCalc || 0,
    possui_pagamento: possuiPagamentoCalc,
    pagamentos: pagamentosAg,
    prepaid_origin_agendamento_id: a.prepaid_origin_agendamento_id || null,
    prepaid_origin_payment_id: a.prepaid_origin_payment_id || null,
    servicos: svcs.length > 0 ? svcs : null,
    _pacoteVendaItems: vendaItems,
    _hasVendaPacote: vendaItems.length > 0,
    _vendaPacoteIds: _vendaPacoteIds,
    // 🩺 AGENDA TRACE: campos usados só para rastreamento/depuração
    // (origem e created_at já vinham do banco via '*', só não eram mapeados).
    origem: a.origem || null,
    created_at: a.created_at || null
  };
}
window.mapAgendamentoRow = mapAgendamentoRow;

// ============================================================================
// BUSCA INDEPENDENTE POR JANELA DE DATAS — para uso por módulos que precisam
// de um período diferente do que a agenda tem carregado no momento (ex.:
// dashboards financeiros com filtro de data próprio). Não mexe em
// `appointments` nem no contador de sequência da agenda — é uma leitura à
// parte, paginada, que devolve os agendamentos já no formato mapeado.
// dataInicio/dataFim são opcionais ("YYYY-MM-DD"); quando omitidos, busca
// sem limite naquele lado (mantém o comportamento histórico de quem já
// buscava "tudo" antes desta mudança).
// ============================================================================
async function fetchAgendamentosByRange(dataInicio, dataFim) {
  var tenantId = getCurrentTenantId();
  var PAGE_SIZE = 1000;

  function makeQuery(comPagamentos) {
    var sel = comPagamentos
      ? '*, agendamento_pagamentos(id, forma_pagamento, valor, parcelas, created_at), agendamento_servicos(id, created_at, servico_id, profissional_id, preco, duracao, cor_id, cliente_pacote_id, origem, credito_consumido, servicos(id, nome, preco, duracao), cores(id, nome, hex), agendamento_servico_cores(id, cor_id, tipo, quantidade, cores(id, nome, hex)))'
      : '*, agendamento_servicos(id, created_at, servico_id, profissional_id, preco, duracao, cor_id, cliente_pacote_id, origem, credito_consumido, servicos(id, nome, preco, duracao), cores(id, nome, hex), agendamento_servico_cores(id, cor_id, tipo, quantidade, cores(id, nome, hex)))';
    var q = supabaseClient.from('agendamentos').select(sel);
    if (tenantId) q = q.eq('tenant_id', tenantId);
    if (dataInicio) q = q.gte('data', dataInicio);
    if (dataFim) q = q.lte('data', dataFim);
    return q;
  }

  async function paginar(comPagamentos) {
    var allRows = [];
    var from = 0;
    while (true) {
      var page = await makeQuery(comPagamentos).order('data', { ascending: true }).order('hora', { ascending: true }).order('id', { ascending: true }).range(from, from + PAGE_SIZE - 1);
      if (page.error) return page;
      var rows = page.data || [];
      allRows = allRows.concat(rows);
      if (rows.length < PAGE_SIZE) break;
      from += PAGE_SIZE;
    }
    return { data: allRows, error: null };
  }

  var resp = await paginar(true);
  if (resp.error) {
    // Mesma ambiguidade de FK conhecida (agendamento_pagamentos) — cai pro fallback sem esse embed.
    resp = await paginar(false);
  }
  if (resp.error) {
    console.error('Erro fetchAgendamentosByRange:', resp.error);
    return [];
  }

  var profIdToNome = {};
  (allProfissionais || []).forEach(function(p) { profIdToNome[p.id] = p.nome; });
  return resp.data.map(function(a) { return mapAgendamentoRow(a, profIdToNome); });
}
window.fetchAgendamentosByRange = fetchAgendamentosByRange;

var __loadAppointmentsSeq = 0;

async function loadAppointments() {
  // 🔒 FIX RACE CONDITION: cada chamada recebe um número de sequência. Se,
  // quando a resposta desta chamada voltar, JÁ EXISTIR uma chamada mais nova
  // em andamento/concluída, esta resposta é descartada. Sem isso, uma
  // resposta antiga que demore mais pra responder pode sobrescrever
  // `appointments` com dados desatualizados, fazendo agendamentos recém
  // criados (principalmente externos, criados em rajada pelo cliente)
  // sumirem da agenda sem nenhum erro visível.
  var mySeq = ++__loadAppointmentsSeq;
  var tenantId = getCurrentTenantId();
  AgendaTrace.log('fetch:start', { seq: mySeq, tenantId: tenantId });

  // 🔒 FIX PAGINAÇÃO: o Supabase/PostgREST limita cada resposta a no máximo
  // 1000 linhas por padrão. Sem paginação, um tenant com mais de 1000
  // agendamentos no total simplesmente não recebe a tabela inteira — e como
  // não havia .order() explícito, QUAL recorte de 1000 linhas volta pode
  // mudar a cada UPDATE em qualquer agendamento (a ordem física das linhas
  // no Postgres muda), fazendo agendamentos completamente aleatórios
  // (antigos, concluídos, de qualquer origem) somem/reaparecerem sem padrão.
  // A função abaixo pagina em blocos de 1000, com ordenação explícita e
  // estável (data, hora, id), até esgotar a tabela inteira.
  var __PAGE_SIZE = 1000;
  async function __fetchAllPaginado(makeQuery, stageLabel) {
    var allRows = [];
    var from = 0;
    var pagina = 0;
    while (true) {
      var page = await makeQuery().order('data', { ascending: true }).order('hora', { ascending: true }).order('id', { ascending: true }).range(from, from + __PAGE_SIZE - 1);
      pagina++;
      if (page.error) return page;
      var rows = page.data || [];
      allRows = allRows.concat(rows);
      AgendaTrace.log('fetch:page', { seq: mySeq, stage: stageLabel, pagina: pagina, linhas_pagina: rows.length, total_ate_agora: allRows.length });
      if (rows.length < __PAGE_SIZE) break; // última página (veio incompleta)
      from += __PAGE_SIZE;
    }
    return { data: allRows, error: null };
  }

  // 🗓️ FIX JANELA DE DATAS: em vez de buscar o histórico inteiro do tenant,
  // a agenda passa a buscar só o período em torno do mês visível no
  // calendário (mês atual ± 1 mês de folga, pra não recarregar a cada
  // clique perto da virada do mês). Isso é o que realmente resolve o
  // problema de desempenho — a paginação (acima) continua como rede de
  // segurança para tenants com muito volume dentro dessa janela, mas na
  // prática não deve mais ser necessária no dia a dia.
  // Buscas que precisam de um período diferente (dashboards financeiros
  // com filtro de data próprio, ficha do cliente, etc.) NÃO devem depender
  // deste array — usam fetchAgendamentosByRange() (ou consulta direta),
  // que é independente desta janela.
  var __janelaInicio = new Date(currentYear, currentMonth - 1, 1);
  var __janelaFim = new Date(currentYear, currentMonth + 2, 0);
  var __dataInicioStr = __janelaInicio.getFullYear() + '-' + pad(__janelaInicio.getMonth() + 1) + '-' + pad(__janelaInicio.getDate());
  var __dataFimStr = __janelaFim.getFullYear() + '-' + pad(__janelaFim.getMonth() + 1) + '-' + pad(__janelaFim.getDate());
  AgendaTrace.log('fetch:window', { seq: mySeq, data_inicio: __dataInicioStr, data_fim: __dataFimStr });

  // ✅ FIX MULTI-PROFISSIONAL: incluir profissional_id em agendamento_servicos
  // ✅ FIX ORDEM SERVIÇOS (v10): incluir created_at p/ ordenar serviços conforme cadastro
  function __makePrimaryQuery() {
    var q = supabaseClient.from('agendamentos').select('*, agendamento_pagamentos(id, forma_pagamento, valor, parcelas, created_at), agendamento_servicos(id, created_at, servico_id, profissional_id, preco, duracao, cor_id, cliente_pacote_id, origem, credito_consumido, servicos(id, nome, preco, duracao), cores(id, nome, hex), agendamento_servico_cores(id, cor_id, tipo, quantidade, cores(id, nome, hex)))');
    if (tenantId) q = q.eq('tenant_id', tenantId);
    q = q.gte('data', __dataInicioStr).lte('data', __dataFimStr);
    return q;
  }
  function __makeFallbackQuery() {
    var q = supabaseClient.from('agendamentos').select('*, agendamento_servicos(id, created_at, servico_id, profissional_id, preco, duracao, cor_id, cliente_pacote_id, origem, credito_consumido, servicos(id, nome, preco, duracao), cores(id, nome, hex), agendamento_servico_cores(id, cor_id, tipo, quantidade, cores(id, nome, hex)))');
    if (tenantId) q = q.eq('tenant_id', tenantId);
    q = q.gte('data', __dataInicioStr).lte('data', __dataFimStr);
    return q;
  }

  var resp = await __fetchAllPaginado(__makePrimaryQuery, 'primary');
  if (resp.error) {
    console.warn('Erro agendamentos com pagamentos embutidos, tentando fallback:', resp.error);
    AgendaTrace.log('fetch:error', {
      seq: mySeq,
      stage: 'primary',
      motivo_possivel: 'PostgREST não conseguiu embutir agendamento_pagamentos automaticamente (provável ambiguidade de relacionamento entre agendamentos e agendamento_pagamentos — ver FK agendamentos_prepaid_origin_payment_id_fkey). Tentando fallback sem esse embed.',
      error: (resp.error && resp.error.message) || String(resp.error)
    });
    resp = await __fetchAllPaginado(__makeFallbackQuery, 'fallback');
  }
  if (resp.error) {
    AgendaTrace.log('fetch:error', {
      seq: mySeq,
      stage: 'fallback',
      motivo_possivel: 'Falha também no fallback — provável problema de rede, RLS ou schema. Veja o campo "error" para detalhes.',
      error: (resp.error && resp.error.message) || String(resp.error)
    });
    console.error('Erro agendamentos:', resp.error);
    return;
  }

  // 🔒 Ponto de checagem da FIX RACE CONDITION: se já rolou uma chamada mais
  // nova enquanto esperávamos essa resposta, descarta e não mexe em `appointments`.
  if (mySeq !== __loadAppointmentsSeq) {
    AgendaTrace.log('fetch:stale-discarded', {
      seq: mySeq,
      latestSeq: __loadAppointmentsSeq,
      motivo_possivel: 'Esta resposta chegou fora de ordem: uma chamada de loadAppointments() mais recente já foi (ou está sendo) aplicada. Descartada de propósito para não sobrescrever dados mais novos.'
    });
    return;
  }

  // Build profissional id->nome map
  var profIdToNome = {};
  allProfissionais.forEach(function(p) { profIdToNome[p.id] = p.nome; });

  // Snapshot de quem já era conhecido ANTES desta atualização, para detectar
  // chegadas novas logo abaixo (usado pelo AgendaTrace).
  var __idsConhecidosAntes = {};
  (appointments || []).forEach(function (a) { __idsConhecidosAntes[a.id] = true; });

  var __novosAppointments = resp.data.map(function(a) { return mapAgendamentoRow(a, profIdToNome); });

  appointments = __novosAppointments;
  AgendaTrace.log('fetch:applied', { seq: mySeq, total: appointments.length });

  // 🩺 AGENDA TRACE: detecta agendamentos que "chegaram" agora nesta tela
  // (não existiam no snapshot anterior em memória), e calcula quanto tempo
  // se passou entre a criação no banco (created_at) e a exibição aqui.
  // Na primeiríssima carga da página, __idsConhecidosAntes está vazio, então
  // todos os agendamentos do dia contam como "detectados" — isso é esperado
  // (é a carga inicial, não uma chegada tardia).
  appointments.forEach(function (a) {
    if (__idsConhecidosAntes[a.id]) return;
    var criadoEmMs = a.created_at ? new Date(a.created_at).getTime() : null;
    var agoraMs = Date.now();
    AgendaTrace.log('agendamento:detected', {
      seq: mySeq,
      id: a.id,
      cliente: a.cliente,
      origem: a.origem,
      profissional: a.profissional,
      data: a.data,
      hora: a.hora,
      criado_em: a.created_at || null,
      detectado_em: new Date(agoraMs).toISOString(),
      latencia_ms: criadoEmMs != null ? (agoraMs - criadoEmMs) : null
    });
  });
}

async function loadProfissionais() {
  var tenantId = getCurrentTenantId();
  var query = supabaseClient.from('profissionais').select('*').order('nome');
  if (tenantId) query = query.eq('tenant_id', tenantId);
  var resp = await query;
  if (resp.error) { console.error('Erro profissionais:', resp.error); return; }
  var todos = resp.data || [];

  // 🔒 REGRA: ocultar profissionais cujo usuário vinculado está inativo.
  // Buscamos os usuários do tenant aqui mesmo (sem depender da ordem de loadUsuarios).
  var usuariosResp = await supabaseClient
    .from('usuarios')
    .select('id, profissional_id, ativo, tenant_id')
    .eq('tenant_id', tenantId || null);
  var usuariosTenant = (usuariosResp && usuariosResp.data) ? usuariosResp.data : [];

  // Mapa: profissional_id -> existe pelo menos um usuário ATIVO vinculado?
  var profTemUsuarioAtivo = {};
  // Mapa: profissional_id -> existe algum usuário vinculado (ativo ou não)?
  var profTemUsuarioQualquer = {};
  usuariosTenant.forEach(function(u) {
    if (!u.profissional_id) return;
    profTemUsuarioQualquer[u.profissional_id] = true;
    if (u.ativo === true) profTemUsuarioAtivo[u.profissional_id] = true;
  });

  allProfissionais = todos.filter(function(p) {
    // Sem usuário vinculado → mantém visível (profissional "solto", legado/admin).
    if (!profTemUsuarioQualquer[p.id]) return true;
    // Tem usuário vinculado → só aparece se houver pelo menos 1 ativo.
    return !!profTemUsuarioAtivo[p.id];
  });

  professionalAvatars = {};
  profColors = {};
  allProfissionais.forEach(function(p, idx) {
    if (p.foto_url) {
      professionalAvatars[p.nome] = p.foto_url;
    }
    profColors[p.nome] = profColorPalette[idx % profColorPalette.length];
  });
}

async function loadServicos() {
  var tenantId = getCurrentTenantId();
  var query = supabaseClient.from('servicos').select('*').order('nome');
  if (tenantId) query = query.eq('tenant_id', tenantId);
  var resp = await query;
  if (resp.error) { console.error('Erro servicos:', resp.error); return; }
  allServicos = resp.data || [];
  servicePrices = {};
  allServicos.forEach(function(s) {
    // 🔧 PRÉ-PAGO: também expõe `id` para que o add-on consiga inserir em agendamento_servicos
    servicePrices[s.nome] = { id: s.id, preco: parseFloat(s.preco), duracao: s.duracao };
  });
  await loadServiceRecommendations();
}

/* ===== RECOMENDAÇÕES DE SERVIÇOS (Upsell) ===== */
// recommendationsByService[service_id] = [recommended_service_id, ...]
var recommendationsByService = {};

async function loadServiceRecommendations() {
  recommendationsByService = {};
  var tenantId = getCurrentTenantId();
  if (!tenantId) return;
  try {
    var resp = await supabaseClient
      .from('service_recommendations')
      .select('service_id, recommended_service_id')
      .eq('tenant_id', tenantId);
    if (resp.error) { console.warn('service_recommendations indisponível:', resp.error.message); return; }
    (resp.data || []).forEach(function(r) {
      if (!recommendationsByService[r.service_id]) recommendationsByService[r.service_id] = [];
      recommendationsByService[r.service_id].push(r.recommended_service_id);
    });
  } catch (e) { console.warn('loadServiceRecommendations falhou:', e); }
}

function getRecommendedServicesFor(servicoId) {
  var ids = recommendationsByService[servicoId] || [];
  return ids
    .map(function(id) { return allServicos.find(function(s) { return s.id === id; }); })
    .filter(function(s) { return s && s.ativo !== false; });
}

async function saveServiceRecommendations(servicoId, recommendedIds) {
  var tenantId = getCurrentTenantId();
  if (!tenantId || !servicoId) {
    return { ok: false, error: 'Não foi possível identificar o tenant ou o serviço.' };
  }

  var desired = Array.from(new Set((recommendedIds || []).filter(function(id) {
    return id && id !== servicoId;
  })));

  try {
    var rpcResp = await supabaseClient.rpc('save_service_recommendations', {
      p_service_id: servicoId,
      p_recommended_ids: desired
    });

    if (rpcResp.error) {
      console.error('Erro salvando recomendações via RPC:', rpcResp.error);

      var msg = 'Erro ao salvar recomendações de serviços. Tente novamente.';
      var rawMessage = String(rpcResp.error.message || '').toLowerCase();

      if (rpcResp.error.code === 'PGRST202' || rawMessage.indexOf('save_service_recommendations') >= 0) {
        msg = 'A função de salvamento das recomendações não foi encontrada. Execute o script SQL e tente novamente.';
      } else if (rpcResp.error.code === '42501') {
        msg = 'Você não tem permissão para salvar recomendações deste serviço.';
      }

      return { ok: false, error: msg, details: rpcResp.error };
    }

    recommendationsByService[servicoId] = desired.slice();
    return { ok: true, data: rpcResp.data || null };
  } catch (err) {
    console.error('Erro inesperado ao salvar recomendações:', err);
    return {
      ok: false,
      error: 'Erro ao salvar recomendações de serviços. Tente novamente.',
      details: err
    };
  }
}

function renderRecommendationsPicker(servicoId) {
  var container = document.getElementById('svc-rec-list');
  if (!container) return;
  var others = allServicos.filter(function(s) { return s.id !== servicoId; });
  if (others.length === 0) {
    container.innerHTML = '<div class="svc-rec-empty">Nenhum outro serviço cadastrado.</div>';
    return;
  }
  var selected = servicoId ? (recommendationsByService[servicoId] || []) : [];
  container.innerHTML = others.map(function(s) {
    var checked = selected.indexOf(s.id) >= 0 ? 'checked' : '';
    var preco = formatCurrency(parseFloat(s.preco || 0));
    var duracao = (s.duracao || 0) + ' min';
    return '<label class="svc-rec-item">' +
      '<input type="checkbox" class="svc-rec-checkbox" value="' + s.id + '" ' + checked + '>' +
      '<span class="svc-rec-item-name">' + escapeHtmlSafe(s.nome) + '</span>' +
      '<span class="svc-rec-item-meta">' + escapeHtmlSafe(preco) + ' - ' + escapeHtmlSafe(duracao) + '</span>' +
    '</label>';
  }).join('');
}

function getSelectedRecommendationIds() {
  var nodes = document.querySelectorAll('#svc-rec-list .svc-rec-checkbox:checked');
  return Array.prototype.map.call(nodes, function(n) { return n.value; });
}

function escapeHtmlSafe(str) {
  return String(str || '').replace(/[&<>"']/g, function(c) {
    return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c];
  });
}

async function loadProfissionalServicos() {
  var tenantId = getCurrentTenantId();
  var query = supabaseClient.from('profissional_servicos').select('profissional_id, servico_id, profissionais(id, nome), servicos(id, nome, preco, duracao)');
  if (tenantId) query = query.eq('tenant_id', tenantId);
  var resp = await query;
  if (resp.error) { console.error('Erro prof_servicos:', resp.error); return; }
  professionals = {};
  allProfissionais.forEach(function(p) {
    if (!professionals[p.nome]) professionals[p.nome] = [];
  });
  (resp.data || []).forEach(function(ps) {
    var prof = ps.profissionais ? ps.profissionais.nome : null;
    if (!prof) return;
    if (!professionals[prof]) professionals[prof] = [];
    if (ps.servicos) {
      var exists = professionals[prof].some(function(s) { return s.id === ps.servicos.id; });
      if (!exists) {
        professionals[prof].push({
          id: ps.servicos.id,
          nome: ps.servicos.nome,
          preco: parseFloat(ps.servicos.preco),
          duracao: ps.servicos.duracao
        });
      }
    }
  });
}

async function loadCores() {
  var tenantId = getCurrentTenantId();
  var query = supabaseClient.from('cores').select('*').order('nome');
  if (tenantId) query = query.eq('tenant_id', tenantId);
  var resp = await query;
  if (resp.error) { console.error('Erro cores:', resp.error); return; }
  coresPorServico = {};
  colorOptions = [];
  pigmentOptions = [];

  (resp.data || []).forEach(function(c) {
    var sid = c.servico_id;
    if (!coresPorServico[sid]) coresPorServico[sid] = { base: [], pigmento: [] };
    var item = { id: c.id, nome: c.nome, hex: c.hex };
    if (c.tipo === 'base') {
      coresPorServico[sid].base.push(item);
      if (!colorOptions.some(function(x) { return x.code === c.nome; })) {
        colorOptions.push({ code: c.nome, hex: c.hex });
      }
    } else {
      coresPorServico[sid].pigmento.push(item);
      if (!pigmentOptions.some(function(x) { return x.code === c.nome; })) {
        pigmentOptions.push({ code: c.nome, hex: c.hex });
      }
    }
  });
}

function getCoresDoServico(servicoNome) {
  var svc = allServicos.find(function(s) { return s.nome === servicoNome; });
  if (!svc) return { base: [], pigmento: [] };
  return coresPorServico[svc.id] || { base: [], pigmento: [] };
}

function getCoresDoServico_legacy() {
  // Fallback: retorna todas as cores de todos os serviços
  var all = { base: [], pigmento: [] };
  Object.keys(coresPorServico).forEach(function(sid) {
    all.base = all.base.concat(coresPorServico[sid].base);
    all.pigmento = all.pigmento.concat(coresPorServico[sid].pigmento);
  });
  return all;
}


/* ===== CARREGAR CONFIGURAÇÃO DE QUANTIDADES (servico_cor_config) ===== */
async function loadCorConfig() {
  var tenantId = getCurrentTenantId();
  var query = supabaseClient.from('servico_cor_config').select('*');
  if (tenantId) query = query.eq('tenant_id', tenantId);
  var resp = await query;
  if (resp.error) { console.warn('servico_cor_config não encontrada ou erro:', resp.error.message); return; }
  corConfigPorServico = {};
  (resp.data || []).forEach(function(cfg) {
    if (!corConfigPorServico[cfg.servico_id]) corConfigPorServico[cfg.servico_id] = {};
    corConfigPorServico[cfg.servico_id][cfg.tipo] = cfg;
  });
}

function getQtdOptions(servicoId, tipo) {
  var cfg = (corConfigPorServico[servicoId] || {})[tipo];
  if (!cfg) {
    if (tipo === 'base') return { options: generateRange(5, 120, 5), unidade: 'g' };
    return { options: generateRange(1, 10, 1), unidade: 'g' };
  }
  var unidade = cfg.unidade || 'g';
  return { options: generateRange(cfg.qtd_min || 5, cfg.qtd_max || 120, cfg.qtd_step || 5), unidade: unidade };
}

function generateRange(min, max, step) {
  var arr = [];
  for (var i = min; i <= max; i += step) arr.push(i);
  return arr;
}

function populateQtdSelect(selectEl, servicoId, tipo) {
  selectEl.innerHTML = '';
  var config = getQtdOptions(servicoId, tipo);
  if (config.options === 'livre') {
    // Replace select with input
    var input = document.createElement('input');
    input.type = 'number';
    input.min = config.min;
    input.max = config.max;
    input.value = config.min;
    input.id = selectEl.id;
    input.className = 'form-control';
    input.placeholder = config.min + '-' + config.max + config.unidade;
    selectEl.parentNode.replaceChild(input, selectEl);
    // Update label
    var label = input.parentNode.querySelector('label');
    if (label) label.textContent = 'Digite a quantidade (' + config.unidade + ')';
    return;
  }
  config.options.forEach(function(v) {
    var opt = document.createElement('option');
    opt.value = v;
    opt.textContent = v + config.unidade;
    selectEl.appendChild(opt);
  });
  // Update label
  var label = selectEl.parentNode.querySelector('label');
  if (label) label.textContent = 'Selecione a quantidade (' + config.unidade + ')';
}

/* CRUD de Cores (com tenant_id) */
async function criarCor(nome, hex, tipo, servicoId) {
  var tenantId = getCurrentTenantId();
  var resp = await supabaseClient.from('cores').insert([{ nome: nome, hex: hex, tipo: tipo, servico_id: servicoId, tenant_id: tenantId }]).select();
  if (resp.error) { console.error('Erro criar cor:', resp.error); return null; }
  return resp.data[0];
}

async function editarCor(id, nome, hex) {
  var resp = await supabaseClient.from('cores').update({ nome: nome, hex: hex }).eq('id', id);
  if (resp.error) { console.error('Erro editar cor:', resp.error); return false; }
  return true;
}

async function excluirCor(id) {
  var resp = await supabaseClient.from('cores').delete().eq('id', id);
  if (resp.error) {
    console.error('Erro excluir cor:', resp.error);
    return { ok: false, error: resp.error };
  }
  return { ok: true };
}

/* Helpers de permissão — SEMPRE baseados na role carregada do banco */
function isAdmin() {
  return currentUser.role === 'admin' || currentUser.role === 'master_admin';
}
function isMasterAdmin() {
  return currentUser.role === 'master_admin';
}

function getProfServiceNames(prof) {
  // ✅ FIX: lista os serviços do profissional em ORDEM ALFABÉTICA (case/acento-insensible).
  return (professionals[prof] || [])
    .map(function(s) { return s.nome; })
    .sort(function(a, b) { return String(a).localeCompare(String(b), 'pt-BR', { sensitivity: 'base' }); });
}

async function insertAppointment(apt) {
  var tenantId = getCurrentTenantId();
  var clienteObj = clients.find(function(c) { return c.nome === apt.cliente; });
  var clienteId = clienteObj ? clienteObj.id : null;
  if (!clienteId) { console.error('Cliente não encontrado:', apt.cliente); return false; }
  // ✅ Profissional principal = profissional do 1º serviço (compatibilidade com agendamentos.profissional_id)
  var profObj = allProfissionais.find(function(p) { return p.nome === apt.profissional; });
  var profId = profObj ? profObj.id : null;
  if (!profId) { console.error('Profissional não encontrado:', apt.profissional); return false; }

  var row = {
    cliente_id: clienteId,
    cliente_nome: apt.cliente,
    cliente_telefone: apt.telefone,
    profissional_id: profId,
    data: apt.data,
    hora: apt.hora,
    observacoes: apt.observacoes || '',
    tenant_id: tenantId
  };
  var resp = await supabaseClient.from('agendamentos').insert([row]).select();
  if (resp.error) { console.error('Erro inserir agendamento:', resp.error); return false; }
  var agId = resp.data[0].id;
  if (apt.servicos && apt.servicos.length > 0) {
    for (var i = 0; i < apt.servicos.length; i++) {
      var s = apt.servicos[i];
      var svcObj = allServicos.find(function(sv) { return sv.nome === s.servico; });
      if (!svcObj) continue;
      // ✅ FIX MULTI-PROFISSIONAL: profissional individual de CADA serviço
      var svcProfObj = allProfissionais.find(function(p) { return p.nome === s.profissional; });
      var svcProfId = svcProfObj ? svcProfObj.id : profId; // fallback p/ principal
      // 💰 Preço variável: se o usuário escolheu valor, persiste-o
      var __precoFinal = (s.precoEscolhido != null) ? Number(s.precoEscolhido) : Number(svcObj.preco);
      var svcRow = {
        agendamento_id: agId,
        servico_id: svcObj.id,
        profissional_id: svcProfId,
        preco: __precoFinal,
        duracao: svcObj.duracao,
        cor_id: null,
        tenant_id: tenantId
      };
      var svcResp = await supabaseClient.from('agendamento_servicos').insert([svcRow]).select();
      if (svcResp.error) { console.error('Erro inserir agendamento_servicos:', svcResp.error); continue; }
      var asId = svcResp.data[0].id;
      await saveServiceColors(asId, s, tenantId);
    }
  }
  return true;
}

async function saveServiceColors(agendamentoServicoId, svcData, tenantId) {
  var colorRows = [];
  if (svcData.bases && svcData.bases.length > 0) {
    svcData.bases.forEach(function(b) {
      var corObj = findCorByNome(b.cor);
      if (corObj) colorRows.push({ agendamento_servico_id: agendamentoServicoId, cor_id: corObj.id, tipo: 'base', quantidade: b.qtd || 0, tenant_id: tenantId });
    });
  }
  if (svcData.pigmentacoes && svcData.pigmentacoes.length > 0) {
    svcData.pigmentacoes.forEach(function(p) {
      var corObj = findCorByNome(p.cor);
      if (corObj) colorRows.push({ agendamento_servico_id: agendamentoServicoId, cor_id: corObj.id, tipo: 'pigmento', quantidade: p.qtd || 0, tenant_id: tenantId });
    });
  }
  if (svcData.cores && svcData.cores.length > 0) {
    svcData.cores.forEach(function(c) {
      var corObj = findCorByNome(c);
      if (corObj) colorRows.push({ agendamento_servico_id: agendamentoServicoId, cor_id: corObj.id, tipo: 'cor', quantidade: 0, tenant_id: tenantId });
    });
  }
  if (colorRows.length > 0) {
    var resp = await supabaseClient.from('agendamento_servico_cores').insert(colorRows);
    if (resp.error) { console.error('Erro inserir agendamento_servico_cores:', resp.error); }
  }
}

function findCorByNome(nome) {
  var found = null;
  Object.keys(coresPorServico).forEach(function(sid) {
    coresPorServico[sid].base.forEach(function(c) { if (c.nome === nome) found = c; });
    coresPorServico[sid].pigmento.forEach(function(c) { if (c.nome === nome) found = c; });
  });
  return found;
}

async function updateAppointment(id, apt) {
  var tenantId = getCurrentTenantId();
  var profObj = allProfissionais.find(function(p) { return p.nome === apt.profissional; });
  var profId = profObj ? profObj.id : null;
  var row = {
    profissional_id: profId,
    data: apt.data,
    hora: apt.hora,
    observacoes: apt.observacoes || ''
  };
  var resp = await supabaseClient.from('agendamentos').update(row).eq('id', id);
  if (resp.error) { console.error('Erro atualizar agendamento:', resp.error); return false; }
  await supabaseClient.from('agendamento_servicos').delete().eq('agendamento_id', id);
  if (apt.servicos && apt.servicos.length > 0) {
    for (var i = 0; i < apt.servicos.length; i++) {
      var s = apt.servicos[i];
      var svcObj = allServicos.find(function(sv) { return sv.nome === s.servico; });
      if (!svcObj) continue;
      // ✅ FIX MULTI-PROFISSIONAL: profissional individual de CADA serviço
      var svcProfObj = allProfissionais.find(function(p) { return p.nome === s.profissional; });
      var svcProfId = svcProfObj ? svcProfObj.id : profId;
      // 💰 Preço variável (FIX): preserva o valor escolhido também na edição.
      // Prioridade: precoEscolhido (UI atual) → s.preco (valor já salvo no agendamento) → svcObj.preco (cadastro).
      // Antes usávamos svcObj.preco direto, o que sobrescrevia o valor escolhido por
      // serviços de preço variável (ex.: Botox 350 virava 210) toda vez que o
      // agendamento era reaberto/editado.
      var __precoFinal = (s.precoEscolhido != null && !isNaN(Number(s.precoEscolhido)))
        ? Number(s.precoEscolhido)
        : (s.preco != null && !isNaN(Number(s.preco)) ? Number(s.preco) : Number(svcObj.preco));
      var svcRow = {
        agendamento_id: id,
        servico_id: svcObj.id,
        profissional_id: svcProfId,
        preco: __precoFinal,
        duracao: svcObj.duracao,
        cor_id: null,
        tenant_id: tenantId
      };
      var svcResp = await supabaseClient.from('agendamento_servicos').insert([svcRow]).select();
      if (svcResp.error) { console.error('Erro inserir agendamento_servicos:', svcResp.error); continue; }
      var asId = svcResp.data[0].id;
      await saveServiceColors(asId, s, tenantId);
    }
  }
  return true;
}

async function deleteAppointment(id) {
  var tenantId = getCurrentTenantId();
  var ag = appointments.find(function(a) { return a.id === id; });
  var histId = null;
  if (ag) {
    // ✅ FIX BADGE "Cliente desmarcado": INSERT defensivo com retries.
    // Antes o INSERT podia falhar (HTTP 400 — coluna ausente, FK, etc.) e o erro
    // era ignorado, então o histórico nunca recebia o registro com status='excluido'
    // e o badge nunca aparecia. Agora: log + retry com payload mínimo.
    var fullRow = {
      agendamento_id: ag.id,
      cliente_id: ag.cliente_id || null,
      cliente_nome: ag.cliente,
      cliente_telefone: ag.telefone || null,
      profissional_id: ag.profissional_id || null,
      profissional_nome: ag.profissional || null,
      status: 'excluido',
      data: ag.data,
      hora: ag.hora,
      observacoes: ag.observacoes || '',
      tenant_id: tenantId
    };
    var histResp = await supabaseClient.from('historico_atendimentos').insert([fullRow]).select();
    if (histResp.error) {
      console.warn('[deleteAppointment] INSERT histórico (full) falhou:', histResp.error);
      // Retry sem agendamento_id (caso seja FK que será violada após o DELETE em cascata)
      var minRow = {
        cliente_id: ag.cliente_id || null,
        cliente_nome: ag.cliente,
        cliente_telefone: ag.telefone || null,
        profissional_nome: ag.profissional || null,
        status: 'excluido',
        data: ag.data,
        hora: ag.hora,
        tenant_id: tenantId
      };
      var retry1 = await supabaseClient.from('historico_atendimentos').insert([minRow]).select();
      if (retry1.error) {
        console.warn('[deleteAppointment] INSERT histórico (min) falhou:', retry1.error);
        // Retry ultra mínimo
        var ultraMin = {
          cliente_nome: ag.cliente,
          status: 'excluido',
          data: ag.data,
          hora: ag.hora,
          tenant_id: tenantId
        };
        var retry2 = await supabaseClient.from('historico_atendimentos').insert([ultraMin]).select();
        if (retry2.error) {
          console.error('[deleteAppointment] INSERT histórico (ultra-min) falhou — badge não aparecerá:', retry2.error);
        } else if (retry2.data && retry2.data[0]) {
          histId = retry2.data[0].id;
        }
      } else if (retry1.data && retry1.data[0]) {
        histId = retry1.data[0].id;
      }
    } else if (histResp.data && histResp.data[0]) {
      histId = histResp.data[0].id;
    }

    // Save services to historico_servicos
    if (histId && ag.servicos && ag.servicos.length > 0) {
      var histSvcRows = ag.servicos.map(function(s) {
        // Construir cores_detalhes JSON para histórico
        var coresDetalhes = [];
        if (s.bases && s.bases.length > 0) {
          s.bases.forEach(function(b) {
            var corObj = findCorByNome(b.cor);
            coresDetalhes.push({ tipo: 'base', cor: b.cor, qtd: b.qtd || 0, hex: corObj ? corObj.hex : '#888' });
          });
        }
        if (s.pigmentacoes && s.pigmentacoes.length > 0) {
          s.pigmentacoes.forEach(function(p) {
            var corObj = findCorByNome(p.cor);
            coresDetalhes.push({ tipo: 'pigmento', cor: p.cor, qtd: p.qtd || 0, hex: corObj ? corObj.hex : '#888' });
          });
        }
        if (s.cores && s.cores.length > 0) {
          s.cores.forEach(function(c) {
            var corObj = findCorByNome(c);
            coresDetalhes.push({ tipo: 'cor', cor: c, qtd: 0, hex: corObj ? corObj.hex : '#888' });
          });
        }
        return {
          historico_atendimento_id: histId,
          servico_nome: s.servico,
          preco: s.preco || 0,
          duracao: s.duracao || 30,
          cor_nome: s.cor || null,
          cor_hex: null,
          cores_detalhes: coresDetalhes.length > 0 ? JSON.stringify(coresDetalhes) : null,
          tenant_id: tenantId
        };
      });
      var svcInsResp = await supabaseClient.from('historico_servicos').insert(histSvcRows);
      if (svcInsResp.error) console.warn('[deleteAppointment] INSERT historico_servicos falhou:', svcInsResp.error);
    }
  }
  // ✅ FALLBACK LOCAL: garante que mesmo se TODOS os retries do INSERT falharem
  // (esquema da tabela diferente, RLS, FK, etc.), o registro "Cliente desmarcado"
  // ainda aparecerá no histórico do cliente. Salvo em localStorage por tenant.
  if (!histId && ag) {
    try {
      var lsKey = 'bs_hist_desmarcados_' + (tenantId || 'default');
      var arr = JSON.parse(localStorage.getItem(lsKey) || '[]');
      arr.push({
        id: 'local_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
        agendamento_id: ag.id,
        cliente_id: ag.cliente_id || null,
        cliente_nome: ag.cliente,
        cliente_telefone: ag.telefone || null,
        profissional_nome: ag.profissional || null,
        status: 'excluido',
        data: ag.data,
        hora: ag.hora,
        observacoes: ag.observacoes || '',
        servicos: (ag.servicos || []).map(function(s) {
          return { profissional: s.profissional || ag.profissional || '', servico: s.servico, bases: s.bases || [], pigmentacoes: s.pigmentacoes || [], cores: s.cores || [] };
        }),
        tenant_id: tenantId,
        _local: true
      });
      localStorage.setItem(lsKey, JSON.stringify(arr));
      console.warn('[deleteAppointment] Histórico salvo em localStorage como fallback.');
    } catch (e) {
      console.error('[deleteAppointment] Falha no fallback localStorage:', e);
    }
  }

  // Delete agendamento_servicos first (FK constraint)
  await supabaseClient.from('agendamento_servicos').delete().eq('agendamento_id', id);
  var resp = await supabaseClient.from('agendamentos').delete().eq('id', id);
  if (resp.error) { console.error('Erro excluir agendamento:', resp.error); return false; }
  return true;
}

async function insertClient(clientObj) {
  var tenantId = getCurrentTenantId();

  // PADRÃO OFICIAL: persiste somente dígitos com prefixo 55 (ex: 5548996311331)
  var telefoneFormatado = normalizeTelefoneBR(clientObj.telefone);

  // Verificar se já existe cliente com mesmo telefone no tenant (compara por dígitos)
  var existente = await buscarClientePorTelefone(telefoneFormatado, tenantId);
  if (existente) {
    console.log('Cliente já existe com este telefone, retornando existente:', existente.id);
    return existente;
  }

  var row = { nome: clientObj.nome, telefone: telefoneFormatado, tenant_id: tenantId };
  if (clientObj.nascimento) row.nascimento = clientObj.nascimento;
  var resp = await supabaseClient.from('clientes').insert([row]).select();

  // Tratar erro de unique constraint (duplicidade por concorrência)
  if (resp.error) {
    if (resp.error.code === '23505' || (resp.error.message && resp.error.message.indexOf('unique') !== -1)) {
      console.warn('Duplicidade detectada, buscando cliente existente...');
      var existente2 = await buscarClientePorTelefone(telefoneFormatado, tenantId);
      if (existente2) return existente2;
    }
    console.error('Erro inserir cliente:', resp.error);
    return null;
  }
  return resp.data[0];
}

// Buscar cliente por telefone no tenant (comparação por dígitos)
// 🔒 FIX LIMITE DE 1000 LINHAS: antes baixava TODOS os clientes do tenant (sem
// ordem e sem paginação, logo limitado a 1000 arbitrários) e procurava no
// navegador — quem ficava fora do corte "não existia" e acabava duplicado.
// Agora a comparação é feita no servidor (RPC get_public_cliente_by_telefone,
// que compara só os dígitos), tentando as duas formas gravadas no sistema:
// com e sem o prefixo 55. Se a RPC falhar, varre o tenant paginado.
function telefoneVariantes(digits) {
  var v = [digits];
  // Tira o 55 só quando é DDI (12+ dígitos); 55 também é DDD do RS.
  if (digits.length >= 12 && digits.indexOf('55') === 0) v.push(digits.slice(2));
  else v.push('55' + digits);
  return v;
}
function telefoneChave(tel) {
  var d = String(tel || '').replace(/\D/g, '');
  return (d.length >= 12 && d.indexOf('55') === 0) ? d.slice(2) : d;
}
async function buscarClientePorTelefone(telefone, tenantId) {
  var digits = String(telefone || '').replace(/\D/g, '');
  if (!digits || !tenantId) return null;

  // 1) Servidor
  var rpcFalhou = false;
  var variantes = telefoneVariantes(digits);
  for (var i = 0; i < variantes.length; i++) {
    var r = await supabaseClient.rpc('get_public_cliente_by_telefone', {
      _tenant_id: tenantId, _telefone_digits: variantes[i]
    });
    if (r.error) { rpcFalhou = true; console.warn('[clientes] RPC por telefone falhou, usando varredura paginada:', r.error.message); break; }
    var row = Array.isArray(r.data) ? r.data[0] : r.data;
    if (row && row.id) {
      return { id: row.id, nome: row.nome, telefone: row.telefone, nascimento: row.nascimento || null };
    }
  }
  if (!rpcFalhou) return null;

  // 2) Fallback: varredura paginada do tenant
  var alvo = telefoneChave(digits);
  var PAGE = 1000, from = 0;
  while (true) {
    var resp = await supabaseClient.from('clientes')
      .select('id, nome, telefone, nascimento')
      .eq('tenant_id', tenantId)
      .order('id', { ascending: true })
      .range(from, from + PAGE - 1);
    if (resp.error || !resp.data) { console.error('[clientes] varredura por telefone falhou:', resp.error); return null; }
    var hit = resp.data.find(function(c) { return telefoneChave(c.telefone) === alvo; });
    if (hit) return hit;
    if (resp.data.length < PAGE) return null;
    from += PAGE;
  }
}


/* ===== EDIÇÃO DE CLIENTE: getClientById + updateClient ===== */
async function getClientById(id) {
  if (!id) return null;
  var tenantId = getCurrentTenantId();
  var query = supabaseClient.from('clientes').select('*').eq('id', id);
  if (tenantId) query = query.eq('tenant_id', tenantId);
  var resp = await query.maybeSingle();
  if (resp.error) {
    console.error('Erro ao buscar cliente por id:', resp.error);
    return null;
  }
  return resp.data || null;
}

async function updateClient(id, clientObj) {
  if (!id) return null;
  var tenantId = getCurrentTenantId();
  // PADRÃO OFICIAL: persiste somente dígitos com prefixo 55 (ex: 5548996311331)
  var telefoneFormatado = normalizeTelefoneBR(clientObj.telefone);

  // Verifica se outro cliente do mesmo tenant já usa este telefone (compara por dígitos)
  var existente = await buscarClientePorTelefone(telefoneFormatado, tenantId);
  if (existente && existente.id !== id) {
    return { error: 'duplicate', existente: existente };
  }

  var row = {
    nome: clientObj.nome,
    telefone: telefoneFormatado,
    nascimento: clientObj.nascimento || null,
    updated_at: new Date().toISOString()
  };

  var query = supabaseClient.from('clientes').update(row).eq('id', id);
  if (tenantId) query = query.eq('tenant_id', tenantId);
  var resp = await query.select();
  if (resp.error) {
    console.error('Erro ao atualizar cliente:', resp.error);
    return { error: resp.error };
  }
  return { data: (resp.data && resp.data[0]) || null };
}

/* Abrir modal de edição já preenchido */
async function openEditClienteModal(clienteId) {
  if (!clienteId) return;
  editingClientId = clienteId;
  pendingClienteFromIdentificacao = null;

  // Reset visual
  var form = document.getElementById('form-cliente');
  if (form) form.reset();

  // Tenta usar o cache local; se não tiver, busca no banco
  var cliente = clients.find(function(c) { return c.id === clienteId; });
  if (!cliente) cliente = await getClientById(clienteId);
  if (!cliente) {
    showToast('Não foi possível carregar os dados do cliente.', 'error');
    editingClientId = null;
    return;
  }

  // Atualiza UI do modal para modo edição
  var title = document.getElementById('modal-cliente-title');
  if (title) title.textContent = 'Editar Cliente';
  var btn = document.getElementById('btn-cliente-submit');
  if (btn) { btn.textContent = 'Salvar'; btn.classList.remove('is-loading'); }

  // Preenche campos
  var nomeEl = document.getElementById('cl-nome');
  var telEl  = document.getElementById('cl-telefone');
  var nascEl = document.getElementById('cl-nascimento');
  if (nomeEl) nomeEl.value = cliente.nome || '';
  if (telEl) {
    // Reconstrói máscara visual "+55 (XX) XXXXX-XXXX" a partir do valor salvo no banco
    telEl.value = formatTelefoneProfDisplay(cliente.telefone || '');
    try { maskTelefoneProf(telEl); } catch(e) {}
  }
  if (nascEl) nascEl.value = cliente.nascimento || '';

  openModal('modal-cliente');
}
window.openEditClienteModal = openEditClienteModal;

/* Reseta o modal para modo "Novo Cliente" */
function resetClienteModalToCreate() {
  editingClientId = null;
  var title = document.getElementById('modal-cliente-title');
  if (title) title.textContent = 'Novo Cliente';
  var btn = document.getElementById('btn-cliente-submit');
  if (btn) { btn.textContent = 'Cadastrar'; btn.classList.remove('is-loading'); }
}
window.resetClienteModalToCreate = resetClienteModalToCreate;

/* ===== CRUD DE SERVIÇOS (com tenant_id) ===== */
async function criarServico(nome, preco, duracao, usa_cores, preco_variavel, valores_sugeridos) {
  var tenantId = getCurrentTenantId();
  var __payload_servico = {
    nome: nome, preco: preco, duracao: duracao,
    usa_cores: usa_cores || false,
    preco_variavel: !!preco_variavel,
    valores_sugeridos: Array.isArray(valores_sugeridos) ? valores_sugeridos : [],
    tenant_id: tenantId
  };
  var resp = await supabaseClient.from('servicos').insert([__payload_servico]).select();
  if (resp.error) {
    console.error('Erro criar serviço:', resp.error);
    // 23505 = unique_violation. A constraint servicos_nome_tenant_id_unique
    // impede dois serviços com o mesmo nome no mesmo tenant. Em vez de falhar
    // (e impedir o vínculo de recomendações), recuperamos o serviço existente
    // e devolvemos como se fosse um sucesso "reaproveitado", para que o fluxo
    // de salvar recomendações continue funcionando.
    if (resp.error.code === '23505') {
      try {
        var existing = await supabaseClient
          .from('servicos')
          .select('*')
          .eq('tenant_id', tenantId)
          .ilike('nome', nome)
          .limit(1);
        if (!existing.error && existing.data && existing.data[0]) {
          return { data: [existing.data[0]], duplicated: true };
        }
      } catch (e) { console.warn('Falha ao recuperar serviço duplicado:', e); }
      return { error: resp.error, duplicated: true };
    }
    return null;
  }
  return { data: resp.data };
}

async function editarServico(id, nome, preco, duracao, usa_cores, preco_variavel, valores_sugeridos) {
  var resp = await supabaseClient.from('servicos').update({
    nome: nome, preco: preco, duracao: duracao,
    usa_cores: usa_cores || false,
    preco_variavel: !!preco_variavel,
    valores_sugeridos: Array.isArray(valores_sugeridos) ? valores_sugeridos : []
  }).eq('id', id);
  if (resp.error) { console.error('Erro editar serviço:', resp.error); return false; }
  return true;
}

async function excluirServico(id) {
  var resp = await supabaseClient.from('servicos').delete().eq('id', id);
  if (resp.error) { console.error('Erro excluir serviço:', resp.error); return false; }
  return true;
}

async function vincularServicoProfissional(profId, servicoId) {
  var tenantId = getCurrentTenantId();
  var resp = await supabaseClient.from('profissional_servicos').insert([{ profissional_id: profId, servico_id: servicoId, tenant_id: tenantId }]);
  if (resp.error && resp.error.code !== '23505') { console.error('Erro vincular:', resp.error); return false; }
  return true;
}

async function desvincularServicoProfissional(profId, servicoId) {
  var resp = await supabaseClient.from('profissional_servicos').delete().eq('profissional_id', profId).eq('servico_id', servicoId);
  if (resp.error) { console.error('Erro desvincular:', resp.error); return false; }
  return true;
}

/* ===== INIT ===== */
document.addEventListener('DOMContentLoaded', async function() {
  // Verificar sessão via Supabase (NÃO sessionStorage)
  var { data: { session } } = await supabaseClient.auth.getSession();
  if (!session) {
    window.location.href = 'index.html';
    return;
  }

  // Carregar role e tenant do BANCO
  var ok = await applyPermissions();
  if (!ok) return; // Redirecionado para select-tenant

  // Carregar nome do usuário do banco
  var userResp = await supabaseClient.from('usuarios').select('nome').eq('id', session.user.id).single();
  if (userResp.data) {
    currentUser.nome = userResp.data.nome;
  }

  var userAvatarHtml = getAvatarHtml(currentUser.nome, 'avatar--sidebar');
  document.getElementById('user-info').innerHTML = userAvatarHtml + '<div class="user-details"><span class="user-name">' + currentUser.nome + '</span><span class="user-role">' + currentUser.role + '</span></div>';

  await loadProfissionais();

  // Determinar profissional vinculado ao usuário logado
  var linkedProfName = null;
  currentUser.profissionalId = null;
  currentUser.profissionalNome = null;
  if (session && session.user) {
    var usuarioResp = await supabaseClient.from('usuarios').select('profissional_id').eq('id', session.user.id).maybeSingle();
    if (usuarioResp.data && usuarioResp.data.profissional_id) {
      var linkedProf = allProfissionais.find(function(p) { return p.id === usuarioResp.data.profissional_id; });
      if (linkedProf) {
        linkedProfName = linkedProf.nome;
        currentUser.profissionalId = linkedProf.id;
        currentUser.profissionalNome = linkedProf.nome;
      }
    }
  }
  // 🔒 REGRA: Colaborador deve ter profissional vinculado. Avisar se não tiver.
  if (currentUser.role === 'colaborador' && !currentUser.profissionalNome) {
    console.warn('[REGRA] Colaborador sem profissional vinculado — agendamentos ficarão bloqueados.');
  }
  // ===== FIX (roles no Dashboard/Agenda) =====
  // Regras de negócio:
  // - colaborador: SEMPRE travado no profissional vinculado (RLS isola o resto).
  // - admin / master_admin: visão TOTAL por padrão — todos os profissionais
  //   selecionados, mesmo que o usuário admin tenha um profissional_id
  //   vinculado em "usuarios". Antes, admins com vínculo herdavam o filtro
  //   restrito (igual a colaborador), o que zerava o Dashboard.
  if (currentUser.role === 'colaborador') {
    activeFilters = linkedProfName ? [linkedProfName] : [];
  } else {
    // admin e master_admin: todos os profissionais ativos.
    activeFilters = (allProfissionais || []).map(function(p) { return p.nome; });
  }
  await loadServicos();
  await loadProfissionalServicos();
  await loadCores();
  await loadCorConfig();
  await loadClients();
  // Carrega horário comercial ANTES dos agendamentos para que a timeline já renderize correta
  try { await carregarConfigGeral(); } catch (_) {}
  await loadAppointments();
  await loadBloqueios();

  // Navigation
  document.querySelectorAll('.nav-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      var page = this.dataset.page;
      // Dashboard agora é acessível por colaborador também (filtrado por RLS).
      // Bloqueamos apenas se for colaborador SEM profissional vinculado.
      if (page === 'dashboard'
          && currentUser.role === 'colaborador'
          && !currentUser.profissionalId) {
        showToast('Seu usuário não está vinculado a um profissional. Solicite ao administrador.', 'error');
        return;
      }
      switchPage(page);
    });
  });

  // Configurações tabs
  document.querySelectorAll('.config-tab').forEach(function(tab) {
    tab.addEventListener('click', function() {
      var tabName = this.dataset.configTab;
      if (tabName === 'usuarios' && !isAdmin()) return;
      // [v15] Colaborador só pode acessar "Meu Perfil"
      if (!isAdmin() && tabName !== 'meu-perfil') return;
      document.querySelectorAll('.config-tab').forEach(function(t) { t.classList.remove('active'); });
      document.querySelectorAll('.config-panel').forEach(function(p) { p.classList.remove('active'); });
      this.classList.add('active');
      document.getElementById('config-' + tabName).classList.add('active');
      if (tabName === 'geral' && typeof carregarConfigGeral === 'function') {
        carregarConfigGeral();
      }
    });
  });

  document.getElementById('hamburger').addEventListener('click', openSidebar);
  document.getElementById('sidebar-overlay').addEventListener('click', closeSidebar);
  document.getElementById('close-sidebar').addEventListener('click', closeSidebar);

  document.getElementById('btn-sair').addEventListener('click', async function() {
    await supabaseClient.auth.signOut();
    localStorage.removeItem('currentTenantId');
    localStorage.removeItem('currentTenantNome');
    window.location.href = 'index.html';
  });

  document.getElementById('prev-month').addEventListener('click', async function() {
    if (currentMonth === 0) { currentMonth = 11; currentYear--; } else { currentMonth--; }
    selectedDay = 1;
    // 🗓️ FIX JANELA DE DATAS: loadAppointments() busca em torno do mês
    // atual (ver comentário dentro da função) — ao trocar de mês, é
    // preciso recarregar antes de desenhar, senão a nova janela não bate
    // com o que está em `appointments`.
    try { await loadAppointments(); } catch (err) { console.warn('[prev-month] loadAppointments falhou:', err); }
    renderCalendar(); renderDayDetail();
  });
  document.getElementById('next-month').addEventListener('click', async function() {
    if (currentMonth === 11) { currentMonth = 0; currentYear++; } else { currentMonth++; }
    selectedDay = 1;
    try { await loadAppointments(); } catch (err) { console.warn('[next-month] loadAppointments falhou:', err); }
    renderCalendar(); renderDayDetail();
  });

  document.getElementById('btn-novo-agendamento').addEventListener('click', function() {
    resetIdentificacaoModal();
    openModal('modal-identificacao');
  });

  document.getElementById('btn-novo-cliente').addEventListener('click', function() {
    pendingClienteFromIdentificacao = null;
    editingClientId = null;
    document.getElementById('form-cliente').reset();
    resetClienteModalToCreate();
    openModal('modal-cliente');
  });

  var filterBtn = document.getElementById('btn-filtrar-agendas');
  if (filterBtn) {
    filterBtn.addEventListener('click', toggleFilterBar);
  }

  document.getElementById('ag-data').value = formatDateInput(today);

  // PADRÃO OFICIAL: telefone do cliente usa o MESMO mask do profissional (+55 chumbado)
  maskTelefoneProf(document.getElementById('id-telefone'));
  maskTelefoneProf(document.getElementById('cl-telefone'));

  // Novo: configurar comportamento do modal de identificação (telefone OU nome)
  setupIdentificacaoModal();

  // Quantidade selects serão populados dinamicamente via populateQtdSelect()
  // Fallback: popular com valores padrão caso servico_cor_config não exista
  populateQtdSelect(document.getElementById('base-qtd-select'), null, 'base');
  populateQtdSelect(document.getElementById('pigmento-qtd-select'), null, 'pigmento');

  switchPage('agendamentos');
});

/* ===== PHONE MASK ===== */
function maskTelefone(input) {
  input.addEventListener('input', function() {
    var v = this.value.replace(/\D/g, '');
    if (v.length > 11) v = v.substring(0, 11);
    if (v.length > 6) {
      this.value = '(' + v.substring(0,2) + ') ' + v.substring(2,7) + '-' + v.substring(7);
    } else if (v.length > 2) {
      this.value = '(' + v.substring(0,2) + ') ' + v.substring(2);
    } else if (v.length > 0) {
      this.value = '(' + v;
    }
  });
}

/* ===== PHONE NORMALIZATION (BR / WhatsApp) ===== */
// Retorna apenas dígitos prefixados com 55 (ex: 5548991203769). Pronto para WhatsApp/API.
function normalizeTelefoneBR(tel) {
  var d = String(tel == null ? '' : tel).replace(/\D/g, '');
  if (!d) return '';
  // Se já vier com 55 + (10 ou 11) dígitos, mantém
  if ((d.length === 12 || d.length === 13) && d.indexOf('55') === 0) return d;
  // Caso usuário tenha digitado só DDD + número (10 ou 11 dígitos) -> prefixa
  if (d.length === 10 || d.length === 11) return '55' + d;
  // Fallback: garante prefixo 55 sem duplicar
  if (d.indexOf('55') === 0) return d;
  return '55' + d;
}

// Formata para exibição com prefixo fixo +55 (XX) XXXXX-XXXX
// IMPORTANTE: o prefixo "+55 " é apenas visual; aqui SEMPRE removemos qualquer "55" inicial
// dos dígitos para evitar duplicação (ex: bug "+55 (55").
function formatTelefoneProfDisplay(tel) {
  var d = String(tel == null ? '' : tel).replace(/\D/g, '');
  // Remove prefixo 55 se presente (independente do tamanho)
  if (d.indexOf('55') === 0) d = d.substring(2);
  if (d.length > 11) d = d.substring(0, 11);
  var out = '+55 ';
  if (d.length === 0) return out;
  if (d.length <= 2) return out + '(' + d;
  if (d.length <= 6) return out + '(' + d.substring(0,2) + ') ' + d.substring(2);
  if (d.length <= 10) return out + '(' + d.substring(0,2) + ') ' + d.substring(2,6) + '-' + d.substring(6);
  return out + '(' + d.substring(0,2) + ') ' + d.substring(2,7) + '-' + d.substring(7);
}

// Aplica máscara com prefixo +55 fixo (não editável) no input do profissional.
// Usa flag para não registrar listeners duplicados se chamado múltiplas vezes.
function maskTelefoneProf(input) {
  if (!input) return;
  function apply() {
    var formatted = formatTelefoneProfDisplay(input.value);
    if (input.value !== formatted) input.value = formatted;
    // Mantém o cursor sempre após a parte editável
    try {
      var len = input.value.length;
      input.setSelectionRange(len, len);
    } catch(e) {}
  }
  if (!input.dataset.maskProfBound) {
    input.addEventListener('focus', function() {
      var digits = input.value.replace(/\D/g, '').replace(/^55/, '');
      if (!digits) input.value = '+55 ';
      // Cursor sempre após "+55 "
      try {
        var pos = input.value.length;
        input.setSelectionRange(Math.max(pos, 4), Math.max(pos, 4));
      } catch(e) {}
    });
    input.addEventListener('input', apply);
    input.addEventListener('keydown', function(e) {
      var pos = input.selectionStart || 0;
      // Impede apagar/editar o prefixo fixo "+55 " (4 chars)
      if ((e.key === 'Backspace' && pos <= 4) || (e.key === 'Delete' && pos < 4)) {
        e.preventDefault();
        try { input.setSelectionRange(4, 4); } catch(err) {}
      }
    });
    input.addEventListener('click', function() {
      var pos = input.selectionStart || 0;
      if (pos < 4) { try { input.setSelectionRange(4, 4); } catch(e) {} }
    });
    input.dataset.maskProfBound = '1';
  }
  // Aplica formatação inicial sempre (reset garantido ao reabrir modal)
  apply();
}

/* ===== IDENTIFICAÇÃO DO CLIENTE ===== */

function resetIdentificacaoModal() {
  // Reset campos
  var telInput = document.getElementById('id-telefone');
  var nomeInput = document.getElementById('id-nome');
  if (telInput) telInput.value = '';
  if (nomeInput) nomeInput.value = '';

  var fb = document.getElementById('id-feedback');
  if (fb) { fb.style.display = 'none'; fb.textContent = ''; }

  var status = document.getElementById('id-nome-status');
  if (status) { status.style.display = 'none'; status.textContent = ''; status.classList.remove('error'); }

  var results = document.getElementById('id-nome-results');
  if (results) { results.style.display = 'none'; results.innerHTML = ''; }

  // Volta para a aba "telefone" como padrão
  switchIdentificacaoTab('telefone');
}

function switchIdentificacaoTab(tipo) {
  var tabs = document.querySelectorAll('.id-search-tab');
  tabs.forEach(function(t) {
    var isActive = t.dataset.searchType === tipo;
    t.classList.toggle('active', isActive);
    t.setAttribute('aria-selected', isActive ? 'true' : 'false');
  });

  var panelTel = document.getElementById('id-panel-telefone');
  var panelNome = document.getElementById('id-panel-nome');
  if (panelTel) panelTel.style.display = (tipo === 'telefone') ? 'block' : 'none';
  if (panelNome) panelNome.style.display = (tipo === 'nome') ? 'block' : 'none';

  // Foco no input correspondente
  setTimeout(function() {
    var input = document.getElementById(tipo === 'telefone' ? 'id-telefone' : 'id-nome');
    if (input) input.focus();
  }, 50);
}

var _idNomeDebounce = null;

function setupIdentificacaoModal() {
  // Tabs
  var tabs = document.querySelectorAll('.id-search-tab');
  tabs.forEach(function(t) {
    t.addEventListener('click', function() {
      switchIdentificacaoTab(this.dataset.searchType);
    });
  });

  // Enter no telefone -> consultar
  var telInput = document.getElementById('id-telefone');
  if (telInput) {
    telInput.addEventListener('keydown', function(e) {
      if (e.key === 'Enter') { e.preventDefault(); consultarCliente(); }
    });
  }

  // Autocomplete reativo no nome (debounce 300ms)
  var nomeInput = document.getElementById('id-nome');
  if (nomeInput) {
    nomeInput.addEventListener('input', function() {
      var termo = this.value.trim();
      if (_idNomeDebounce) clearTimeout(_idNomeDebounce);

      var status = document.getElementById('id-nome-status');
      var results = document.getElementById('id-nome-results');

      if (termo.length < 2) {
        if (status) {
          status.style.display = 'block';
          status.classList.remove('error');
          status.textContent = 'Digite ao menos 2 caracteres para buscar...';
        }
        if (results) { results.style.display = 'none'; results.innerHTML = ''; }
        return;
      }

      if (status) {
        status.style.display = 'block';
        status.classList.remove('error');
        status.textContent = 'Buscando...';
      }

      _idNomeDebounce = setTimeout(function() { buscarClientesPorNome(termo); }, 300);
    });
  }
}

// ✅ Normalização accent-insensitive + case-insensitive
// Remove acentos (NFD + remove diacríticos) e converte para minúsculas
function normalizeText(text) {
  if (text == null) return '';
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

// Cache de nomes normalizados (evita recalcular a cada tecla digitada)
// É invalidado sempre que `clients` é recarregado/atualizado.
var _clientsNormCache = { ref: null, map: null };
function getClientsNormalized() {
  if (_clientsNormCache.ref === clients && _clientsNormCache.map) {
    return _clientsNormCache.map;
  }
  var map = (clients || []).map(function(c) {
    return { c: c, nomeNorm: normalizeText(c.nome || '') };
  });
  _clientsNormCache.ref = clients;
  _clientsNormCache.map = map;
  return map;
}

// Busca por NOME — local, accent-insensitive e case-insensitive
// Usa o cache `clients` (já carregado por loadClients), sem ida ao banco.
async function buscarClientesPorNome(termo) {
  var termoNorm = normalizeText(termo || '').trim();
  if (!termoNorm) {
    renderResultadosBuscaNome([], termo);
    return;
  }

  // Garante cache populado (caso usuário abra a busca antes do load completar)
  if (!clients || clients.length === 0) {
    try { await loadClients(); } catch (e) { console.error('loadClients falhou:', e); }
  }

  var minhaBusca = ++_buscaNomeSeq;

  var normalizados = getClientsNormalized();
  var encontrados = [];
  for (var i = 0; i < normalizados.length; i++) {
    if (normalizados[i].nomeNorm.indexOf(termoNorm) !== -1) {
      encontrados.push(normalizados[i].c);
      if (encontrados.length >= 10) break;
    }
  }

  // 🔒 FIX LIMITE DE 1000 LINHAS / CACHE DESATUALIZADO: o cache `clients` pode
  // estar incompleto ou velho (cliente criado em outro computador ou pela
  // página pública depois do login). Se o cache não completou os 10
  // resultados, confere também no banco ANTES de oferecer "Cadastrar novo
  // cliente" — que era o que gerava cliente duplicado.
  if (encontrados.length < 10) {
    try {
      var doBanco = await buscarClientesNoBancoPorNome(termoNorm);
      if (minhaBusca !== _buscaNomeSeq) return; // chegou uma busca mais nova; descarta esta
      var vistos = {};
      encontrados.forEach(function(c) { vistos[c.id] = true; });
      doBanco.forEach(function(c) { if (!vistos[c.id]) { vistos[c.id] = true; encontrados.push(c); } });
      encontrados.sort(function(a, b) { return String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR'); });
      encontrados = encontrados.slice(0, 10);
    } catch (errBanco) {
      if (minhaBusca !== _buscaNomeSeq) return;
      console.warn('[clientes] busca por nome no banco falhou:', errBanco && errBanco.message);
      if (encontrados.length === 0) {
        // Sem resultado e sem conseguir consultar: NÃO mostra "Nenhum cliente
        // encontrado / Cadastrar novo" (isso induziria a duplicar o cliente).
        var st = document.getElementById('id-nome-status');
        var rs = document.getElementById('id-nome-results');
        if (rs) { rs.style.display = 'none'; rs.innerHTML = ''; }
        if (st) {
          st.style.display = 'block';
          st.classList.add('error');
          st.textContent = 'Não foi possível consultar os clientes agora. Tente novamente.';
        }
        return;
      }
    }
  }
  if (minhaBusca !== _buscaNomeSeq) return;

  renderResultadosBuscaNome(encontrados, termo);
}

var _buscaNomeSeq = 0;

// Busca no banco, tolerante a acento: as letras que podem ter acento viram
// curinga de 1 caractere (_) no ilike (ex.: "joao" -> "j__o" casa com "João"),
// e o resultado é filtrado de novo aqui com normalizeText (mesma regra da
// busca local). Limite de 200 antes do filtro, devolve só o que casa.
async function buscarClientesNoBancoPorNome(termoNorm) {
  var tenantId = getCurrentTenantId();
  if (!tenantId) return [];
  var base = String(termoNorm || '').replace(/[%_\\]/g, '');
  if (!base.trim()) return [];
  var padrao = base.replace(/[aeioucn]/g, '_');
  var resp = await supabaseClient.from('clientes')
    .select('id, nome, telefone, nascimento')
    .eq('tenant_id', tenantId)
    .ilike('nome', '%' + padrao + '%')
    .order('nome', { ascending: true })
    .limit(200);
  if (resp.error) throw resp.error;
  return (resp.data || [])
    .filter(function(c) { return normalizeText(c.nome || '').indexOf(termoNorm) !== -1; })
    .map(function(c) { return { id: c.id, nome: c.nome, telefone: c.telefone, nascimento: c.nascimento || '' }; });
}

function renderResultadosBuscaNome(lista, termo) {
  var status = document.getElementById('id-nome-status');
  var results = document.getElementById('id-nome-results');
  if (!results) return;

  // Caso 1: nenhum resultado
  if (!lista || lista.length === 0) {
    if (status) { status.style.display = 'none'; }
    results.style.display = 'block';
    results.innerHTML =
      '<div class="id-empty-state">' +
        '<div><i class="fa-regular fa-face-frown"></i> Nenhum cliente encontrado</div>' +
        '<button type="button" class="btn-submit" onclick="cadastrarNovoClienteDoNome()">' +
          '<i class="fa-solid fa-user-plus"></i> Cadastrar novo cliente' +
        '</button>' +
      '</div>';
    return;
  }

  // Casos 2 e 3: 1 ou múltiplos — sempre mostra como lista
  if (status) {
    status.style.display = 'block';
    status.classList.remove('error');
    status.textContent = lista.length === 1
      ? '1 cliente encontrado'
      : lista.length + ' clientes encontrados';
  }

  var html = '';
  lista.forEach(function(c, idx) {
    var telFmt = formatTelefoneDisplay(c.telefone || '');
    html +=
      '<div class="id-result-item" data-idx="' + idx + '">' +
        '<div class="id-result-info">' +
          '<div class="id-result-name">' + escapeHtml(c.nome) + '</div>' +
          '<div class="id-result-meta">' +
            '<span><i class="fa-solid fa-phone"></i> ' + escapeHtml(telFmt) + '</span>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="id-result-select">Selecionar</button>' +
      '</div>';
  });

  // Opção fixa de cadastro
  html +=
    '<div class="id-result-newclient" onclick="cadastrarNovoClienteDoNome()">' +
      '<i class="fa-solid fa-user-plus"></i> Nenhum desses? Cadastrar novo cliente' +
    '</div>';

  results.style.display = 'block';
  results.innerHTML = html;

  // Bind clique nos itens — NUNCA auto-seleciona
  results.querySelectorAll('.id-result-item').forEach(function(el) {
    el.addEventListener('click', function() {
      var idx = parseInt(this.dataset.idx, 10);
      var c = lista[idx];
      if (!c) return;
      // Garante que está no cache local
      if (!clients.some(function(x) { return x.id === c.id; })) {
        clients.push({ id: c.id, nome: c.nome, telefone: c.telefone, nascimento: c.nascimento || '' });
      }
      closeModal('modal-identificacao');
      openAgendamentoModal(null, c.nome, c.telefone);
    });
  });
}

function cadastrarNovoClienteDoNome() {
  var termo = (document.getElementById('id-nome').value || '').trim();
  pendingClienteFromIdentificacao = true;
  closeModal('modal-identificacao');
  document.getElementById('form-cliente').reset();
  // Pré-preenche o nome com o termo digitado
  if (termo) document.getElementById('cl-nome').value = termo;
  openModal('modal-cliente');
}

// Util: formata telefone para exibição (ex: (11) 99999-9999)
function formatTelefoneDisplay(tel) {
  var d = (tel || '').replace(/\D/g, '');
  // Novo padrão: telefone salvo com prefixo 55 (12 ou 13 dígitos) -> exibir "+55 (DD) ....-...."
  if ((d.length === 12 || d.length === 13) && d.indexOf('55') === 0) {
    var rest = d.substring(2);
    if (rest.length === 11) return '+55 (' + rest.substring(0,2) + ') ' + rest.substring(2,7) + '-' + rest.substring(7);
    if (rest.length === 10) return '+55 (' + rest.substring(0,2) + ') ' + rest.substring(2,6) + '-' + rest.substring(6);
  }
  // Compatibilidade com clientes antigos (sem prefixo 55)
  if (d.length === 11) return '(' + d.substring(0,2) + ') ' + d.substring(2,7) + '-' + d.substring(7);
  if (d.length === 10) return '(' + d.substring(0,2) + ') ' + d.substring(2,6) + '-' + d.substring(6);
  return tel || '';
}

// Util: escape simples
function escapeHtml(s) {
  if (s == null) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// === Busca por TELEFONE (mantém comportamento atual) ===
async function consultarCliente() {
  var tel = document.getElementById('id-telefone').value.trim();
  var feedback = document.getElementById('id-feedback');

  // Valida ignorando o prefixo "55" do mask (+55 chumbado)
  if (!tel || tel.replace(/\D/g,'').replace(/^55/, '').length < 10) {
    feedback.style.display = 'block';
    feedback.style.color = '#e74c3c';
    feedback.textContent = 'Digite um telefone válido.';
    return;
  }

  feedback.style.display = 'block';
  feedback.style.color = 'var(--text-muted)';
  feedback.textContent = 'Consultando...';

  var telDigits = tel.replace(/\D/g,'');
  var found = clients.find(function(c) {
    return String(c.telefone || '').replace(/\D/g,'') === telDigits;
  });

  // Se não encontrou localmente, buscar direto no banco
  if (!found) {
    var tenantId = getCurrentTenantId();
    var dbResult = await buscarClientePorTelefone(tel, tenantId);
    if (dbResult) {
      found = { id: dbResult.id, nome: dbResult.nome, telefone: dbResult.telefone, nascimento: dbResult.nascimento || '' };
      if (!clients.some(function(c) { return c.id === found.id; })) {
        clients.push(found);
      }
    }
  }

  if (found) {
    feedback.style.color = 'var(--gold)';
    feedback.textContent = 'Cliente encontrado: ' + found.nome;
    setTimeout(function() {
      closeModal('modal-identificacao');
      openAgendamentoModal(null, found.nome, found.telefone);
    }, 600);
  } else {
    feedback.style.color = '#e74c3c';
    feedback.textContent = 'Cliente não cadastrado. Redirecionando para cadastro...';
    pendingClienteFromIdentificacao = true;
    setTimeout(function() {
      closeModal('modal-identificacao');
      document.getElementById('form-cliente').reset();
      var clTel = document.getElementById('cl-telefone');
      clTel.value = formatTelefoneProfDisplay(tel);
      try { maskTelefoneProf(clTel); } catch(e) {}
      openModal('modal-cliente');
    }, 1000);
  }
}

/* ===== NAVIGATION ===== */
function switchPage(page) {
  document.querySelectorAll('.page').forEach(function(p) { p.classList.remove('active'); });
  document.querySelectorAll('.nav-btn').forEach(function(b) { b.classList.remove('active'); });
  document.getElementById('page-' + page).classList.add('active');
  var navBtn = document.querySelector('.nav-btn[data-page="' + page + '"]');
  if (navBtn) navBtn.classList.add('active');

  if (page === 'agendamentos') { renderCalendar(); renderDayDetail(); }
  if (page === 'clientes') {
    // Garante que appointments esteja carregado para calcular inatividade
    if ((!appointments || appointments.length === 0) && typeof loadAppointments === 'function') {
      Promise.resolve(loadAppointments()).then(function(){ renderClients(); }).catch(function(){ renderClients(); });
    } else {
      renderClients();
    }
  }
  if (page === 'profissionais') { renderProfessionals(); }
  if (page === 'dashboard') { initDashboard(); }
  if (page === 'configuracoes') { initConfiguracoes(); }
  if (page === 'comissoes') { initComissoesPage(); }

  closeSidebar();
}

/* ===== SIDEBAR MOBILE ===== */
function openSidebar() {
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('hamburger').style.display = 'none';
  document.getElementById('sidebar-overlay').classList.add('active');
  document.body.style.overflow = 'hidden';
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('hamburger').style.display = '';
  document.getElementById('sidebar-overlay').classList.remove('active');
  document.body.style.overflow = '';
}

/* ===== FILTER BAR (ADMIN) ===== */
function toggleFilterBar() {
  var bar = document.getElementById('filter-bar');
  if (bar.style.display === 'none') {
    bar.style.display = 'flex';
    renderFilterChips();
  } else {
    bar.style.display = 'none';
  }
}

function renderFilterChips() {
  var container = document.getElementById('filter-chips');
  container.innerHTML = '';
  // FIX 1: Colaborador não pode alterar o filtro (RLS já isola, mas travamos a UI também).
  var lockedForColaborador = (currentUser.role === 'colaborador');
  Object.keys(professionals).forEach(function(name) {
    var chip = document.createElement('button');
    var isActive = activeFilters.indexOf(name) >= 0;
    chip.className = 'filter-chip' + (isActive ? ' active' : '') + (lockedForColaborador ? ' locked' : '');
    var avatarHtml = getAvatarHtml(name, 'avatar--chip');
    chip.innerHTML = avatarHtml + '<span>' + name + '</span>' + (lockedForColaborador && isActive ? ' 🔒' : '');
    if (lockedForColaborador) {
      chip.disabled = true;
      chip.title = 'Filtro travado: você só visualiza dados do seu profissional vinculado.';
    } else {
      chip.onclick = function() {
        var idx = activeFilters.indexOf(name);
        if (idx >= 0) { activeFilters.splice(idx, 1); } else { activeFilters.push(name); }
        renderFilterChips();
        renderCalendar();
        renderDayDetail();
      };
    }
    container.appendChild(chip);
  });
}

/* ===== Avatar helper ===== */
function getAvatarHtml(name, sizeClass) {
  var url = professionalAvatars[name];
  var classes = 'avatar' + (sizeClass ? ' ' + sizeClass : '');
  if (url) {
    return '<div class="' + classes + '"><img src="' + url + '" alt="' + name + '" decoding="async" fetchpriority="high"></div>';
  }
  return '<div class="' + classes + '">' + (name ? name.charAt(0).toUpperCase() : '?') + '</div>';
}

/* ===== HELPER: Get professionals from appointment ===== */
function getAppointmentProfessionals(a) {
  var profs = [];
  if (a.servicos && a.servicos.length > 0) {
    a.servicos.forEach(function(s) { if (profs.indexOf(s.profissional) < 0) profs.push(s.profissional); });
  } else if (a.profissional) {
    profs.push(a.profissional);
  }
  return profs;
}

function appointmentMatchesFilter(a) {
  // 🟣 Oculta TODOS os agendamentos cancelados (status: cancelado, excluido,
  // desmarcado e cancelado_com_venda). O registro permanece no banco para
  // auditoria/estoque, mas NÃO ocupa horário visualmente — o slot fica livre.
  if (typeof isAppointmentCancelled === 'function' && isAppointmentCancelled(a)) return false;
  if (typeof isCanceladoComVenda === 'function' && isCanceladoComVenda(a)) return false;
  var profs = getAppointmentProfessionals(a);
  for (var i = 0; i < profs.length; i++) {
    if (activeFilters.indexOf(profs[i]) >= 0) return true;
  }
  return false;
}

function getAppointmentDuration(a) {
  var total = 0;
  if (a.servicos && a.servicos.length > 0) {
    a.servicos.forEach(function(s) {
      var sp = servicePrices[s.servico];
      total += sp ? sp.duracao : 30;
    });
  } else {
    var sp = servicePrices[a.servico];
    total = sp ? sp.duracao : 30;
  }
  return total;
}

function getAppointmentPrice(a) {
  var total = 0;
  if (a.servicos && a.servicos.length > 0) {
    a.servicos.forEach(function(s) {
      var sp = servicePrices[s.servico];
      total += sp ? sp.preco : 0;
    });
  } else {
    var sp = servicePrices[a.servico];
    total = sp ? sp.preco : 0;
  }
  return total;
}

function getAppointmentServicos(a) {
  if (a.servicos && a.servicos.length > 0) return a.servicos;
  return [{ profissional: a.profissional, servico: a.servico, bases: [], pigmentacoes: [] }];
}

function getAppointmentServiceNames(a) {
  return getAppointmentServicos(a).map(function(s) { return s.servico; }).join(', ');
}

/* ============================================================================
 * ✅ FIX MULTI-PROFISSIONAL: expandir agendamento em "eventos por serviço".
 * Cada serviço de um agendamento vira um evento independente, com:
 *   - profissional próprio (s.profissional)
 *   - horário sequencial (1º começa em a.hora; demais somam a duração anterior)
 *   - duração própria (s.duracao || servicePrices[s.servico].duracao)
 * Usado pela renderização da agenda. NÃO altera persistência.
 * ========================================================================== */
function expandToServiceEvents(apps) {
  var events = [];
  apps.forEach(function(a) {
    var servicos = getAppointmentServicos(a);
    var parts = (a.hora || '00:00').split(':');
    var cursor = parseInt(parts[0]) * 60 + parseInt(parts[1] || 0); // minutos do dia
    servicos.forEach(function(s, idx) {
      var sp = servicePrices[s.servico];
      var dur = s.duracao || (sp ? sp.duracao : 30);
      var hh = Math.floor(cursor / 60);
      var mm = cursor % 60;
      var hora = pad(hh) + ':' + pad(mm);
      events.push({
        // referência ao agendamento original (para edição/click)
        agendamento: a,
        id: a.id + '__svc' + idx,
        cliente: a.cliente,
        telefone: a.telefone,
        data: a.data,
        hora: hora,
        duracao: dur,
        profissional: s.profissional || a.profissional,
        servico: s.servico,
        servicoData: s,
        idx: idx,
        totalSvcs: servicos.length,
        status: a.status,
        // 🎁 PACOTE-FIX: indicadores visuais de pacote (USO e/ou VENDA)
        // Um mesmo agendamento pode ter ambos: a venda do pacote E o 1º uso.
        // Mostramos os dois badges quando aplicável.
        isPackage: (s && (s.origem === 'pacote_uso' || !!s.cliente_pacote_id)) || false,
        isPackageSale: (idx === 0) && !!a._hasVendaPacote
      });
      cursor += dur;
    });
  });
  return events;
}

function eventDuration(ev) { return ev.duracao || 30; }

/* ============================================================
   📐 POSICIONAMENTO VERTICAL DA AGENDA
   HOUR_HEIGHT = altura (px) de 1 hora cheia na timeline.
   Deve casar EXATAMENTE com a CSS de .timeline-row e
   .multi-agenda-row (estilos.css). Hoje = 60px → 1min = 1px.
   Fórmula canônica de posicionamento:
     top = (hours - hStart) * HOUR_HEIGHT + (minutes / 60) * HOUR_HEIGHT
   Assim, 18:30 NUNCA é empurrado para a linha das 19:00 —
   ocupa a metade inferior da célula das 18h.
   ============================================================ */
var HOUR_HEIGHT = 60;
function computeTopPx(hourNum, minNum, hStart) {
  return (hourNum - hStart) * HOUR_HEIGHT + (minNum / 60) * HOUR_HEIGHT;
}
function computeHeightPx(durationMin) {
  return Math.max((durationMin / 60) * HOUR_HEIGHT, 1);
}

/* 🧱 FIX ESTRUTURAL DA AGENDA
   Garante que:
   - O container pai dos eventos é position:relative
   - A "camada" de blocos (.timeline-blocks / .multi-agenda-blocks) é
     position:absolute alinhada ao TOPO da primeira row de horário
   - As rows não fazem overflow:hidden (não recortam blocos que
     começam em minutos fracionados como 18:30)
   - Cada bloco é position:absolute (não depende da row da hora cheia)
   Isto torna o posicionamento vertical puramente baseado em pixels
   calculados (top em px), independente da hora visual onde começa. */
function applyTimelineLayerLayout(container) {
  if (!container) return;
  // ---- MULTI AGENDA ----
  var body = container.querySelector('.multi-agenda-body');
  if (body) {
    body.style.position = 'relative';
    body.style.overflow = 'visible';
    var mRows = body.querySelectorAll('.multi-agenda-row');
    Array.prototype.forEach.call(mRows, function(r){
      r.style.overflow = 'visible';
      r.style.position = 'relative';
    });
    if (!mRows.length) return;
    var bodyRect = body.getBoundingClientRect();
    var firstRowTop = mRows[0].getBoundingClientRect().top - bodyRect.top;
    var layers = body.querySelectorAll('.multi-agenda-blocks');
    Array.prototype.forEach.call(layers, function(layer){
      // 🔧 FIX OVERFLOW HORIZONTAL (multi-profissionais):
      // Cada layer cobre APENAS a coluna do seu profissional.
      // Usa a célula correspondente da primeira row como referência de
      // left/width, em vez de esticar o layer por todo o body.
      var profName = layer.getAttribute('data-prof-col');
      var refCell = profName
        ? mRows[0].querySelector('.multi-agenda-cell[data-prof="' + profName.replace(/"/g, '\\"') + '"]')
        : null;
      layer.style.position = 'absolute';
      layer.style.top = firstRowTop + 'px';
      layer.style.bottom = 'auto';
      if (refCell) {
        var cellRect = refCell.getBoundingClientRect();
        layer.style.left = (cellRect.left - bodyRect.left) + 'px';
        layer.style.width = cellRect.width + 'px';
        layer.style.right = 'auto';
      } else {
        // Fallback: respeita o gutter de 60px da coluna de horários
        layer.style.left = '60px';
        layer.style.right = '0';
      }
      layer.style.height = (mRows.length * HOUR_HEIGHT) + 'px';
      layer.style.pointerEvents = 'none';
      // 🔒 Trava qualquer evento dentro dos limites da coluna do profissional
      layer.style.overflow = 'hidden';
      Array.prototype.forEach.call(layer.children, function(ch){
        ch.style.position = 'absolute';
        ch.style.pointerEvents = 'auto';
      });
    });
    return;
  }
  // ---- SINGLE TIMELINE ----
  var tl = container.querySelector('.timeline');
  if (tl) {
    tl.style.position = 'relative';
    tl.style.overflow = 'visible';
    var tRows = tl.querySelectorAll('.timeline-row');
    Array.prototype.forEach.call(tRows, function(r){
      r.style.overflow = 'visible';
      r.style.position = 'relative';
    });
    var blocks = tl.querySelector('#timeline-blocks');
    if (!blocks || !tRows.length) return;
    var tlRect = tl.getBoundingClientRect();
    var firstSlot = tRows[0].querySelector('.timeline-slot');
    var firstRowTopT = tRows[0].getBoundingClientRect().top - tlRect.top;
    blocks.style.position = 'absolute';
    blocks.style.top = firstRowTopT + 'px';
    if (firstSlot) {
      var slotRect = firstSlot.getBoundingClientRect();
      blocks.style.left = (slotRect.left - tlRect.left) + 'px';
      blocks.style.width = slotRect.width + 'px';
      blocks.style.right = 'auto';
    } else {
      blocks.style.left = '0';
      blocks.style.right = '0';
    }
    blocks.style.height = (tRows.length * HOUR_HEIGHT) + 'px';
    blocks.style.pointerEvents = 'none';
    blocks.style.overflow = 'visible';
    Array.prototype.forEach.call(blocks.children, function(ch){
      ch.style.position = 'absolute';
      ch.style.pointerEvents = 'auto';
    });
  }
}

function getEventStartMinutes(ev) {
  var parts = String(ev.hora || '00:00').split(':');
  return parseInt(parts[0] || 0, 10) * 60 + parseInt(parts[1] || 0, 10);
}

function compareTimelineEvents(a, b) {
  var diff = getEventStartMinutes(a) - getEventStartMinutes(b);
  if (diff !== 0) return diff;

  var agA = a && a.agendamento ? String(a.agendamento.id || '') : '';
  var agB = b && b.agendamento ? String(b.agendamento.id || '') : '';
  if (agA === agB) return (a.idx || 0) - (b.idx || 0);

  return String(a.id || '').localeCompare(String(b.id || ''), 'pt-BR', { numeric: true, sensitivity: 'base' });
}


/* ===== CALENDAR ===== */
function renderCalendar() {
  document.getElementById('month-year').textContent = MONTHS[currentMonth] + ' ' + currentYear;
  var daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  var firstDay = new Date(currentYear, currentMonth, 1).getDay();
  var container = document.getElementById('calendar-days');
  container.innerHTML = '';

  for (var i = 0; i < firstDay; i++) {
    var empty = document.createElement('div');
    empty.className = 'calendar-day empty';
    container.appendChild(empty);
  }

  for (var d = 1; d <= daysInMonth; d++) {
    var btn = document.createElement('button');
    btn.className = 'calendar-day';
    btn.textContent = d;
    if (d === today.getDate() && currentMonth === today.getMonth() && currentYear === today.getFullYear()) btn.classList.add('today');
    if (d === selectedDay) btn.classList.add('selected');

    var dateStr = currentYear + '-' + pad(currentMonth + 1) + '-' + pad(d);
    var hasApt = appointments.some(function(a) { return a.data === dateStr && appointmentMatchesFilter(a); });
    if (hasApt) btn.classList.add('has-appointment');

    btn.addEventListener('click', (function(day) {
      return function() { selectedDay = day; renderCalendar(); renderDayDetail(); };
    })(d));
    container.appendChild(btn);
  }
}

/* ===== TIMELINE DAY VIEW ===== */
function renderDayDetail() {
  var date = new Date(currentYear, currentMonth, selectedDay);
  var weekday = date.toLocaleDateString('pt-BR', { weekday: 'long' });
  var formatted = date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
  document.getElementById('day-detail-header').textContent = weekday + ', ' + formatted;

  var dateStr = currentYear + '-' + pad(currentMonth + 1) + '-' + pad(selectedDay);
  var horarioDia = getHorarioDoDia(date);

  var container = document.getElementById('day-appointments');
  // Reset estilos inline (podem ter sido aplicados em estados anteriores: vazio/fechado)
  container.style.display = '';
  container.style.alignItems = '';
  container.style.justifyContent = '';
  container.style.minHeight = '';

  // Dia fechado → bloqueia agenda
  if (!horarioDia.ativo) {
    container.className = '';
    container.innerHTML =
      '<div class="no-appointments is-closed">' +
        '<i class="fa-regular fa-circle-xmark"></i>' +
        '<p><strong>Estabelecimento fechado neste dia</strong></p>' +
        '<p style="font-size:.85rem;opacity:.8;margin-top:4px;">' +
        'Configure o horário comercial em Configurações &rsaquo; Geral.</p>' +
      '</div>';
    return;
  }

  var dayAppointments = appointments.filter(function(a) { return a.data === dateStr && appointmentMatchesFilter(a); });
  dayAppointments.sort(function(a, b) { return a.hora.localeCompare(b.hora); });

  if (dayAppointments.length === 0) {
    container.className = '';
    // Hora padrão = hora atual se dentro do expediente, senão início do expediente
    var nowH = new Date().getHours();
    var defaultHour = (nowH >= BUSINESS_HOUR_START && nowH <= BUSINESS_HOUR_END) ? nowH : BUSINESS_HOUR_START;
    // Profissional padrão: para colaborador, fixa o próprio; admin/master fica null (escolhe no modal)
    var defaultProfNome = '';
    if (currentUser.role === 'colaborador' && currentUser.profissionalId) {
      var __p = (allProfissionais||[]).find(function(x){return x.id === currentUser.profissionalId;});
      if (__p) defaultProfNome = __p.nome;
    }
    // Renderiza como .timeline-slot clicável para reutilizar o handler do menu rápido
    container.style.display = 'flex';
    container.style.alignItems = 'center';
    container.style.justifyContent = 'center';
    container.style.minHeight = '300px';
    container.innerHTML =
      '<div class="timeline-slot no-appointments is-empty-clickable" ' +
        'data-hour="' + defaultHour + '" ' +
        (defaultProfNome ? ('data-prof="' + defaultProfNome.replace(/"/g,'&quot;') + '" ') : '') +
        'style="cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;width:100%;padding:32px 16px;gap:8px;" ' +
        'title="Clique para criar agendamento ou bloquear horário">' +
        '<i class="fa-regular fa-clock" style="font-size:2rem;opacity:.7;"></i>' +
        '<p style="margin:0;">Nenhum agendamento neste dia</p>' +
        '<p style="font-size:.85rem;opacity:.7;margin:0;">Clique para criar agendamento ou bloquear horário</p>' +
      '</div>';
    return;
  }

  // ✅ FIX MULTI-PROFISSIONAL: trabalhar com EVENTOS (1 por serviço), não agendamentos.
  var dayEvents = expandToServiceEvents(dayAppointments).filter(function(ev) {
    // respeita o filtro: cada evento só aparece se SEU profissional está no filtro
    return activeFilters.indexOf(ev.profissional) >= 0;
  });
  dayEvents.sort(compareTimelineEvents);

  var showMultiAgenda = isAdmin() && activeFilters.length > 1;

  if (showMultiAgenda) {
    renderMultiAgenda(container, dayEvents, dateStr, horarioDia);
  } else {
    renderSingleTimeline(container, dayEvents, horarioDia);
  }
}

function computeEndTime(hora, durationMin) {
  var parts = hora.split(':');
  var h = parseInt(parts[0]);
  var m = parseInt(parts[1] || 0);
  var totalMin = h * 60 + m + durationMin;
  var eh = Math.floor(totalMin / 60);
  var em = totalMin % 60;
  return pad(eh) + ':' + pad(em);
}

// Agrupa EVENTOS que se sobrepõem no tempo (mesmo profissional ou mesma coluna)
function computeOverlapGroups(events) {
  var sorted = events.slice().sort(compareTimelineEvents);
  var groups = [];
  sorted.forEach(function(a) {
    var aParts = a.hora.split(':');
    var aStart = parseInt(aParts[0]) * 60 + parseInt(aParts[1] || 0);
    var aEnd = aStart + eventDuration(a);
    var placed = false;
    for (var g = 0; g < groups.length; g++) {
      var overlaps = false;
      for (var i = 0; i < groups[g].length; i++) {
        var b = groups[g][i];
        var bParts = b.hora.split(':');
        var bStart = parseInt(bParts[0]) * 60 + parseInt(bParts[1] || 0);
        var bEnd = bStart + eventDuration(b);
        if (aStart < bEnd && aEnd > bStart) { overlaps = true; break; }
      }
      if (overlaps) { groups[g].push(a); placed = true; break; }
    }
    if (!placed) groups.push([a]);
  });
  return groups;
}

function assignColumns(group) {
  var sorted = group.slice().sort(compareTimelineEvents);
  var columns = [];
  var result = {};
  sorted.forEach(function(a) {
    var aParts = a.hora.split(':');
    var aStart = parseInt(aParts[0]) * 60 + parseInt(aParts[1] || 0);
    var placed = false;
    for (var c = 0; c < columns.length; c++) {
      var lastInCol = columns[c];
      var lParts = lastInCol.hora.split(':');
      var lStart = parseInt(lParts[0]) * 60 + parseInt(lParts[1] || 0);
      var lEnd = lStart + eventDuration(lastInCol);
      if (aStart >= lEnd) { columns[c] = a; result[a.id] = c; placed = true; break; }
    }
    if (!placed) { result[a.id] = columns.length; columns.push(a); }
  });
  return { map: result, totalCols: columns.length };
}

function renderSingleTimeline(container, dayEvents, horarioDia) {
  container.className = 'timeline-container';
  var hStart = horarioDia ? parseInt(String(horarioDia.inicio).split(':')[0], 10) : BUSINESS_HOUR_START;
  var hFimRaw = horarioDia ? String(horarioDia.fim).split(':') : [String(BUSINESS_HOUR_END), '0'];
  var hEnd = parseInt(hFimRaw[0], 10);
  if (parseInt(hFimRaw[1] || '0', 10) > 0) hEnd = hEnd + 1;
  if (isNaN(hStart)) hStart = BUSINESS_HOUR_START;
  if (isNaN(hEnd)) hEnd = BUSINESS_HOUR_END;
  // Expõe início do dia para os blocos calcularem seu top relativo
  container.dataset.hourStart = String(hStart);
  // Altura proporcional ao intervalo do dia (1 min = 1px)
  var tlHeight = (hEnd - hStart + 1) * 60;
  var html = '<div class="timeline" style="min-height:' + tlHeight + 'px;">';
  for (var h = hStart; h <= hEnd; h++) {
    html += '<div class="timeline-row"><div class="timeline-hour">' + pad(h) + ':00</div><div class="timeline-slot" data-hour="' + h + '"></div></div>';
  }
  html += '<div class="timeline-blocks" id="timeline-blocks"></div></div>';
  container.innerHTML = html;

  var blocksContainer = document.getElementById('timeline-blocks');
  var groups = computeOverlapGroups(dayEvents);
  groups.forEach(function(group) {
    var cols = assignColumns(group);
    group.forEach(function(ev) {
      renderTimelineBlock(blocksContainer, ev, cols.map[ev.id], cols.totalCols, hStart);
    });
  });
  // 🧱 Força layout estrutural correto (parent relative + camada absoluta)
  applyTimelineLayerLayout(container);
}

function renderMultiAgenda(container, dayEvents, dateStr, horarioDia) {
  container.className = 'multi-agenda-container';
  var hStart = horarioDia ? parseInt(String(horarioDia.inicio).split(':')[0], 10) : BUSINESS_HOUR_START;
  var hFimRaw = horarioDia ? String(horarioDia.fim).split(':') : [String(BUSINESS_HOUR_END), '0'];
  var hEnd = parseInt(hFimRaw[0], 10);
  if (parseInt(hFimRaw[1] || '0', 10) > 0) hEnd = hEnd + 1;
  if (isNaN(hStart)) hStart = BUSINESS_HOUR_START;
  if (isNaN(hEnd)) hEnd = BUSINESS_HOUR_END;
  container.dataset.hourStart = String(hStart);

  var html = '<div class="multi-agenda">';
  html += '<div class="multi-agenda-header"><div class="timeline-hour-header"></div>';
  activeFilters.forEach(function(name) {
    var avatarHtml = getAvatarHtml(name, 'avatar--sm');
    html += '<div class="multi-agenda-col-header">' + avatarHtml + '<span>' + name + '</span></div>';
  });
  html += '</div><div class="multi-agenda-body">';
  for (var h = hStart; h <= hEnd; h++) {
    html += '<div class="multi-agenda-row"><div class="timeline-hour">' + pad(h) + ':00</div>';
    activeFilters.forEach(function(name) { html += '<div class="multi-agenda-cell" data-prof="' + name + '" data-hour="' + h + '"></div>'; });
    html += '</div>';
  }
  // ✅ FIX 1: blocos DENTRO do body para alinhar top:0 com início das rows (sem offset do header)
  activeFilters.forEach(function(name) { html += '<div class="multi-agenda-blocks" data-prof-col="' + name + '"></div>'; });
  html += '</div>'; // fecha .multi-agenda-body
  html += '</div>'; // fecha .multi-agenda
  container.innerHTML = html;

  // ✅ Cada coluna recebe SOMENTE os eventos do seu profissional
  activeFilters.forEach(function(name, colIdx) {
    var profEvents = dayEvents.filter(function(ev) { return ev.profissional === name; });
    var blocksEl = container.querySelector('.multi-agenda-blocks[data-prof-col="' + name + '"]');
    var groups = computeOverlapGroups(profEvents);
    groups.forEach(function(group) {
      var cols = assignColumns(group);
      var totalSubCols = cols.totalCols;
      group.forEach(function(ev) {
        var subCol = cols.map[ev.id];
        renderTimelineBlockMulti(blocksEl, ev, colIdx, activeFilters.length, subCol, totalSubCols, hStart);
      });
    });
  });
  // 🧱 Força layout estrutural correto (parent relative + camada absoluta)
  applyTimelineLayerLayout(container);
}

function renderTimelineBlockMulti(container, ev, colIdx, totalCols, subCol, totalSubCols, hourStartOverride) {
  var parts = ev.hora.split(':');
  var hourNum = parseInt(parts[0]);
  var minNum = parseInt(parts[1] || 0);
  var hStart = (typeof hourStartOverride === 'number') ? hourStartOverride : BUSINESS_HOUR_START;
  // 📐 Posição vertical considerando minutos (00, 15, 30, 45, …)
  var topPx = computeTopPx(hourNum, minNum, hStart);
  var duration = eventDuration(ev);
  var heightPx = computeHeightPx(duration);

  var endTime = computeEndTime(ev.hora, duration);

  var block = document.createElement('div');
  block.className = 'timeline-block';
  // 🔧 PRÉ-PAGO / PAGAMENTOS: expõe id do agendamento p/ injeção de badges
  if (ev.agendamento && ev.agendamento.id) {
    block.dataset.appointmentId = ev.agendamento.id;
    if (ev.agendamento.prepaid) block.classList.add('is-prepaid');
  }
  block.style.position = 'absolute';
  block.style.top = topPx + 'px';
  block.style.height = heightPx + 'px';
  block.style.overflow = 'hidden';



  // 🔧 FIX OVERFLOW HORIZONTAL:
  // O container (.multi-agenda-blocks[data-prof-col=...]) já é dimensionado
  // para cobrir SOMENTE a coluna do profissional (ver applyTimelineLayerLayout).
  // Portanto o cálculo aqui deve ser 100% RELATIVO a essa coluna — ignoramos
  // colIdx/totalCols (que se referem ao grid global) e usamos apenas
  // subCol/totalSubCols para eventos simultâneos do MESMO profissional.
  var subWidth = 100 / Math.max(1, totalSubCols);
  block.style.left = (subCol * subWidth) + '%';
  block.style.width = subWidth + '%';
  block.style.boxSizing = 'border-box';
  block.style.maxWidth = '100%';
  if (totalSubCols > 1) {
    block.style.zIndex = 10 + subCol;
    block.style.boxShadow = '-2px 0 4px rgba(0,0,0,0.15)';
  }

  buildBlockContent(block, ev, heightPx, endTime, ev.servico);
  // 🟢 Marca visual apenas quando o banco diz que está concluído.
  if (ev.agendamento && isAppointmentCompleted(ev.agendamento)) {
    block.classList.add('is-completed');
  }
  // 🖱️ Tooltip de leitura rápida (desktop) + 📱 bottom sheet no mobile/tablet
  attachAppointmentTooltip(block, ev.agendamento, ev);
  block.onclick = function() { handleAppointmentClick(ev.agendamento); };
  container.appendChild(block);
}

function renderTimelineBlock(container, ev, colIdx, totalCols, hourStartOverride) {
  var parts = ev.hora.split(':');
  var hourNum = parseInt(parts[0]);
  var minNum = parseInt(parts[1] || 0);
  var hStart = (typeof hourStartOverride === 'number') ? hourStartOverride : BUSINESS_HOUR_START;
  // 📐 Posição vertical considerando minutos (00, 15, 30, 45, …)
  var topPx = computeTopPx(hourNum, minNum, hStart);
  var duration = eventDuration(ev);
  var heightPx = computeHeightPx(duration);

  var endTime = computeEndTime(ev.hora, duration);

  var block = document.createElement('div');
  block.className = 'timeline-block';
  // 🔧 PRÉ-PAGO / PAGAMENTOS: expõe id do agendamento p/ injeção de badges
  if (ev.agendamento && ev.agendamento.id) {
    block.dataset.appointmentId = ev.agendamento.id;
    if (ev.agendamento.prepaid) block.classList.add('is-prepaid');
  }
  block.style.position = 'absolute';
  block.style.top = topPx + 'px';
  block.style.height = heightPx + 'px';
  block.style.overflow = 'hidden';


  if (totalCols > 1) {
    var colWidth = 100 / totalCols;
    block.style.left = (colIdx * colWidth) + '%';
    block.style.width = colWidth + '%';
    block.style.zIndex = 10 + colIdx;
    block.style.boxShadow = '-2px 0 4px rgba(0,0,0,0.15)';
  }

  buildBlockContent(block, ev, heightPx, endTime, ev.servico);
  // 🟢 Marca visual apenas quando o banco diz que está concluído.
  if (ev.agendamento && isAppointmentCompleted(ev.agendamento)) {
    block.classList.add('is-completed');
  }
  // 🖱️ Tooltip de leitura rápida (desktop) + 📱 bottom sheet no mobile/tablet
  attachAppointmentTooltip(block, ev.agendamento, ev);
  block.onclick = function() { handleAppointmentClick(ev.agendamento); };
  container.appendChild(block);
}

function buildBlockContent(block, ev, heightPx, endTime, serviceNames) {
  var timeRange = ev.hora + ' \u2013 ' + endTime;
  var serviceText = serviceNames ? ' - ' + serviceNames : '';
  // Indicador visual quando o agendamento tem múltiplos serviços (este é o N de M)
  var partTag = (ev.totalSvcs && ev.totalSvcs > 1)
    ? ' <span class="tb-part" style="opacity:.7;font-size:.75em;">(' + (ev.idx + 1) + '/' + ev.totalSvcs + ')</span>'
    : '';
  // 🎁 PACOTE-FIX v13 (2026-05-07): badges visualmente DISTINTOS.
  // VENDA = âmbar com 💰 | USO = roxo com 🎟️.
  // Se ambos existem no mesmo agendamento, mostramos os DOIS.
  var usoBadge = ev.isPackage
    ? ' <span class="tb-pkg-badge tb-pkg-badge-uso" data-pkg-kind="uso" title="Uso de pacote (consome 1 crédito)">🎟️ Uso de pacote</span>'
    : '';
  var vendaBadge = ev.isPackageSale
    ? ' <span class="tb-pkg-badge tb-pkg-badge-venda" data-pkg-kind="venda" title="Venda de pacote (origem dos créditos)">💰 Venda de pacote</span>'
    : '';
  var pkgBadge = vendaBadge + usoBadge;
  if (ev.isPackage) block.classList.add('is-package');
  if (ev.isPackageSale) block.classList.add('is-package-sale');
  block.style.display = 'flex';
  block.style.flexDirection = 'column';
  block.style.justifyContent = 'center';
  // ✅ FIX 2: Boxes muito curtos (ex: 10min) — exibe apenas horário inicial em fonte mínima
  if (heightPx <= 22) {
    block.classList.add('tb-tiny');
    var tinyTitleParts = [];
    if (ev.isPackageSale) tinyTitleParts.push('[Venda de pacote]');
    if (ev.isPackage) tinyTitleParts.push('[Uso de pacote]');
    block.title = timeRange + ' — ' + ev.cliente + (serviceNames ? ' (' + serviceNames + ')' : '') + (tinyTitleParts.length ? ' ' + tinyTitleParts.join(' ') : '');
    var tinyDots = (ev.isPackageSale ? '<span class="tb-pkg-dot tb-pkg-dot-venda" title="Venda de pacote"></span>' : '')
                 + (ev.isPackage ? '<span class="tb-pkg-dot" title="Uso de pacote"></span>' : '');
    block.innerHTML = '<div class="tb-row-tiny"><span class="tb-time">' + ev.hora + '</span> <span class="tb-client tb-truncate">' + ev.cliente + '</span>' + tinyDots + '</div>';
  } else if (heightPx <= 38) {
    block.innerHTML = '<div class="tb-row-compact">' +
      '<span class="tb-time">' + timeRange + '</span> <span class="tb-client">' + ev.cliente + '</span><span class="tb-service">' + serviceText + '</span>' + partTag + pkgBadge + '</div>';
  } else if (heightPx <= 55) {
    block.innerHTML = '<div class="tb-time tb-truncate">' + timeRange + partTag + pkgBadge + '</div>' +
      '<div class="tb-row-compact"><span class="tb-client">' + ev.cliente + '</span><span class="tb-service">' + serviceText + '</span></div>';
  } else {
    block.innerHTML = '<div class="tb-time tb-truncate">' + timeRange + partTag + pkgBadge + '</div>' +
      '<div class="tb-client tb-truncate">' + ev.cliente + '</div>' +
      '<div class="tb-service tb-truncate">' + serviceNames + '</div>';
  }
}

function openAgendamentoModal(agId, clienteNome, clienteTel) {
  editingAppointmentId = agId || null;
  document.getElementById('ag-cliente').value = clienteNome || '';
  document.getElementById('ag-telefone').value = clienteTel || '';
  document.getElementById('modal-agendamento-titulo').textContent = agId ? 'Editar Agendamento' : 'Novo Agendamento';
  document.getElementById('btn-excluir-agendamento').style.display = agId ? 'flex' : 'none';
  // ❌ Botão "Concluir atendimento" removido: a conclusão acontece exclusivamente
  // na confirmação do pagamento ("Confirmar e concluir").
  document.getElementById('servicos-container').innerHTML = '';

  // (Re)popula o select de horas conforme horário comercial atual
  populateAgHoraSelect();

  if (!agId) {
    adicionarBlocoServico();
    document.getElementById('ag-data').value = formatDateInput(new Date(currentYear, currentMonth, selectedDay));
    var defaultH = pad(BUSINESS_HOUR_START);
    document.getElementById('ag-hora-h').value = defaultH;
    document.getElementById('ag-minuto').value = '00';
  }

  openModal('modal-agendamento');
}

/* Popula <select id="ag-hora-h"> com as horas dentro do horário comercial */
function populateAgHoraSelect() {
  // Também garante que o select de minutos reflita o intervalo atual.
  try { populateAllMinuteSelects(); } catch(_) {}
  var sel = document.getElementById('ag-hora-h');
  if (!sel) return;
  var prev = sel.value;
  var html = '';
  for (var h = BUSINESS_HOUR_START; h <= BUSINESS_HOUR_END; h++) {
    html += '<option value="' + pad(h) + '">' + pad(h) + '</option>';
  }
  sel.innerHTML = html;
  // Mantém valor anterior se ainda válido
  if (prev) {
    var found = false;
    for (var i = 0; i < sel.options.length; i++) {
      if (sel.options[i].value === prev) { found = true; break; }
    }
    if (found) sel.value = prev;
  }
}

function openAgendamentoParaEditar(a) {
  openAgendamentoModal(a.id, a.cliente, a.telefone);
  var servicos = getAppointmentServicos(a);
  document.getElementById('servicos-container').innerHTML = '';
  servicos.forEach(function(s) { adicionarBlocoServicoComDados(s); });
  document.getElementById('ag-data').value = a.data;
  var horaParts = a.hora.split(':');
  document.getElementById('ag-hora-h').value = horaParts[0];
  document.getElementById('ag-minuto').value = horaParts[1] || '00';
}

/* ============================================================
   📱 BOTTOM SHEET DE DETALHES (Mobile/Tablet)
   - Desktop: hover → tooltip nativo (title) | click → edição direta
   - Mobile/Tablet (≤1024px): tap → bottom sheet (somente leitura)
     com botões Editar / Cancelar
   ============================================================ */
function isMobileOrTablet() {
  try {
    // Considera tablets em pé como mobile. Desktop ≥ 1025px.
    return window.matchMedia('(max-width: 1024px)').matches
      || ('ontouchstart' in window && window.innerWidth <= 1024);
  } catch(_) { return window.innerWidth <= 1024; }
}

function getStatusLabel(a) {
  var st = getAppointmentStatus(a);
  if (st === 'cancelado') return 'Cancelado';
  if (st === 'concluido') return 'Concluído';
  return 'Agendado';
}

function getAppointmentProfissionais(a) {
  var nomes = [];
  var seen = {};
  try {
    getAppointmentServicos(a).forEach(function(s) {
      var n = (s && s.profissional) || '';
      if (n && !seen[n]) { seen[n] = 1; nomes.push(n); }
    });
  } catch(_) {}
  if (!nomes.length && a && a.profissional) nomes.push(a.profissional);
  return nomes.join(', ') || '—';
}

function attachAppointmentTooltip(block, a, ev) {
  if (!block || !a) return;
  try {
    var servicosTxt = getAppointmentServiceNames(a) || (ev && ev.servico) || '—';
    var endTime = computeEndTime(a.hora, getAppointmentTotalDuration(a));
    var horario = (a.data ? a.data.split('-').reverse().join('/') + ' ' : '') + a.hora + ' – ' + endTime;
    var status = getStatusLabel(a);
    var prof = getAppointmentProfissionais(a);
    block.title =
      'Cliente: ' + (a.cliente || '—') + '\n' +
      'Serviço: ' + servicosTxt + '\n' +
      'Horário: ' + horario + '\n' +
      'Status: ' + status + '\n' +
      'Profissional: ' + prof;
  } catch(_) {}
}

function handleAppointmentClick(a) {
  if (!a) return;
  if (isMobileOrTablet()) {
    openAgendamentoBottomSheet(a);
  } else {
    openAgendamentoParaEditar(a);
  }
}

var __currentSheetAppointment = null;

function openAgendamentoBottomSheet(a) {
  __currentSheetAppointment = a;
  var sheet = document.getElementById('appointment-sheet');
  if (!sheet) return;

  // Preenche conteúdo
  var servicos = [];
  try { servicos = getAppointmentServicos(a) || []; } catch(_) {}
  var servicosTxt = servicos.length
    ? servicos.map(function(s){ return s.servico; }).filter(Boolean).join(', ')
    : '—';
  var prof = getAppointmentProfissionais(a);
  var endTime = computeEndTime(a.hora, getAppointmentTotalDuration(a));
  var dataFmt = a.data ? a.data.split('-').reverse().join('/') : '—';
  var status = getStatusLabel(a);
  var statusClass = 'status-' + getAppointmentStatus(a);

  // Produtos vinculados (cores/bases/pigmentos via agendamento_servico_cores)
  var produtosTxt = '';
  try {
    var prods = [];
    servicos.forEach(function(s) {
      if (s.cores && Array.isArray(s.cores)) {
        s.cores.forEach(function(c){
          var nome = (c && (c.nome || (c.cores && c.cores.nome))) || '';
          if (nome) prods.push(nome);
        });
      }
      if (s.cor && s.cor.nome) prods.push(s.cor.nome);
    });
    produtosTxt = prods.length ? prods.join(', ') : '';
  } catch(_) {}

  var obs = (a.observacoes || '').trim();

  var html =
    '<div class="apt-sheet-row"><span class="apt-sheet-label">Cliente</span>' +
      '<span class="apt-sheet-value">' + escapeHtml(a.cliente || '—') + '</span></div>' +
    '<div class="apt-sheet-row"><span class="apt-sheet-label">Serviço(s)</span>' +
      '<span class="apt-sheet-value">' + escapeHtml(servicosTxt) + '</span></div>' +
    '<div class="apt-sheet-row"><span class="apt-sheet-label">Profissional</span>' +
      '<span class="apt-sheet-value">' + escapeHtml(prof) + '</span></div>' +
    '<div class="apt-sheet-row"><span class="apt-sheet-label">Data / Horário</span>' +
      '<span class="apt-sheet-value">' + escapeHtml(dataFmt + ' • ' + a.hora + ' – ' + endTime) + '</span></div>' +
    '<div class="apt-sheet-row"><span class="apt-sheet-label">Status</span>' +
      '<span class="apt-sheet-value"><span class="apt-sheet-status ' + statusClass + '">' + escapeHtml(status) + '</span></span></div>' +
    (produtosTxt ? '<div class="apt-sheet-row"><span class="apt-sheet-label">Produtos</span>' +
      '<span class="apt-sheet-value">' + escapeHtml(produtosTxt) + '</span></div>' : '') +
    (obs ? '<div class="apt-sheet-row apt-sheet-obs"><span class="apt-sheet-label">Observações</span>' +
      '<span class="apt-sheet-value">' + escapeHtml(obs) + '</span></div>' : '');

  var body = document.getElementById('appointment-sheet-body');
  if (body) body.innerHTML = html;

  // Esconde o botão "Cancelar" quando já está cancelado
  var cancelBtn = document.getElementById('appointment-sheet-cancel');
  if (cancelBtn) cancelBtn.style.display = isAppointmentCancelled(a) ? 'none' : '';

  sheet.classList.add('is-open');
  document.body.classList.add('apt-sheet-lock');
}

function closeAgendamentoBottomSheet() {
  var sheet = document.getElementById('appointment-sheet');
  if (sheet) sheet.classList.remove('is-open');
  document.body.classList.remove('apt-sheet-lock');
  __currentSheetAppointment = null;
}


function getExigirSenhaCancelamentoAtual() {
  if (!window.CANCELAMENTO_CFG) return true;
  return window.CANCELAMENTO_CFG.exigir_senha !== false;
}

function sheetEditarAgendamento() {
  var a = __currentSheetAppointment;
  closeAgendamentoBottomSheet();
  if (a) openAgendamentoParaEditar(a);
}

async function sheetCancelarAgendamento() {
  var a = __currentSheetAppointment;
  if (!a) return;
  if (typeof window.CancelamentoAuth === 'undefined' || !window.CancelamentoAuth.solicitar) {
    showToast('Módulo de cancelamento não carregado.', 'error');
    return;
  }
  var tenantId = (typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : (a.tenant_id || null);
  var possuiPag = !!a.possui_pagamento || Number(a.valor_total_pago || 0) > 0;
  closeAgendamentoBottomSheet();
  try {
    await window.CancelamentoAuth.solicitar({
      agendamentoId: a.id,
      tenantId: tenantId,
      possuiPagamento: possuiPag,
      exigirSenha: getExigirSenhaCancelamentoAtual(),
      onSuccess: async function(res) {
        showToast('Agendamento cancelado!' + (res && res.novo_status === 'cancelado_com_venda' ? ' (com venda)' : ''));
        await loadAppointments();
        renderCalendar();
        renderDayDetail();
        if (typeof rodarPagamentosDashboard === 'function') {
          try { await rodarPagamentosDashboard(); } catch(_) {}
        }
      }
    });
  } catch (e) {
    console.error('[sheetCancelarAgendamento]', e);
    showToast('Erro ao cancelar!', 'error');
  }
}

// Helper de escape HTML (caso ainda não exista global). Usa fallback seguro.
if (typeof window.escapeHtml !== 'function') {
  window.escapeHtml = function(s) {
    return String(s == null ? '' : s)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  };
}

// Swipe-down para fechar o bottom sheet
(function setupSheetSwipe(){
  function init() {
    var sheet = document.getElementById('appointment-sheet');
    if (!sheet) return;
    var panel = sheet.querySelector('.apt-sheet-panel');
    if (!panel) return;
    var startY = null, currentY = null, dragging = false;

    function onStart(e) {
      var t = (e.touches && e.touches[0]) || e;
      // só drag se começar no handle/header
      var target = e.target;
      if (!target.closest('.apt-sheet-handle, .apt-sheet-header')) return;
      startY = t.clientY; dragging = true;
      panel.style.transition = 'none';
    }
    function onMove(e) {
      if (!dragging) return;
      var t = (e.touches && e.touches[0]) || e;
      currentY = t.clientY;
      var dy = Math.max(0, currentY - startY);
      panel.style.transform = 'translateY(' + dy + 'px)';
    }
    function onEnd() {
      if (!dragging) return;
      dragging = false;
      panel.style.transition = '';
      var dy = (currentY || 0) - (startY || 0);
      panel.style.transform = '';
      if (dy > 80) closeAgendamentoBottomSheet();
    }
    panel.addEventListener('touchstart', onStart, { passive: true });
    panel.addEventListener('touchmove', onMove, { passive: true });
    panel.addEventListener('touchend', onEnd);

    // Backdrop click
    sheet.addEventListener('click', function(e) {
      if (e.target === sheet) closeAgendamentoBottomSheet();
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/* ===== MULTI-SERVICE BLOCKS ===== */
var servicoBlockCounter = 0;

function adicionarBlocoServico() { adicionarBlocoServicoComDados(null); }

function adicionarBlocoServicoComDados(dados) {
  var container = document.getElementById('servicos-container');
  var blockId = 'svc-block-' + (servicoBlockCounter++);
  var wrapper = document.createElement('div');
  wrapper.className = 'servico-block';
  wrapper.id = blockId;

  var removeHtml = container.children.length > 0 ?
    '<button type="button" class="servico-remove-btn" onclick="removerBlocoServico(\'' + blockId + '\')"><i class="fa-solid fa-xmark"></i></button>' : '';

  wrapper.innerHTML =
    '<div class="servico-block-header"><span class="servico-block-title">Serviço ' + (container.children.length + 1) + '</span>' + removeHtml + '</div>' +
    '<div class="form-row">' +
    '<div class="form-group svc-prof-group"><label>Profissional</label>' +
    '<select class="svc-profissional" style="display:none" required><option value="">Selecione...</option></select>' +
    '<div class="svc-prof-custom-select">' +
      '<div class="svc-prof-trigger" onclick="toggleProfDropdown(this)">' +
        '<div class="svc-prof-trigger-content"><span class="svc-prof-placeholder">Selecione...</span></div>' +
        '<i class="fa-solid fa-chevron-down svc-prof-arrow"></i>' +
      '</div>' +
      '<div class="svc-prof-dropdown"></div>' +
    '</div>' +
    '</div>' +
    '<div class="form-group"><label>Serviço</label><select class="svc-servico" onchange="onSvcServicoChange(this)" required><option value="">Selecione...</option></select></div>' +
    '</div>' +
    '<div class="svc-extras"></div>';

  container.appendChild(wrapper);

  var profSelect = wrapper.querySelector('.svc-profissional');
  Object.keys(professionals).forEach(function(name) {
    var opt = document.createElement('option');
    opt.value = name; opt.textContent = name;
    profSelect.appendChild(opt);
  });

  // Populate custom visual dropdown
  populateProfCustomDropdown(wrapper);

  // 🔒 REGRA: Colaborador agenda apenas para si mesmo
  if (currentUser.role === 'colaborador' && currentUser.profissionalNome) {
    // Garantir que a opção exista (caso professionals ainda não tenha sido populado com este prof)
    var hasOpt = Array.prototype.some.call(profSelect.options, function(o){ return o.value === currentUser.profissionalNome; });
    if (!hasOpt) {
      var optForced = document.createElement('option');
      optForced.value = currentUser.profissionalNome;
      optForced.textContent = currentUser.profissionalNome;
      profSelect.appendChild(optForced);
    }
    profSelect.value = currentUser.profissionalNome;
    profSelect.disabled = true;
    profSelect.setAttribute('data-locked-colaborador', '1');
    // Sync visual trigger & lock it
    syncProfTriggerDisplay(wrapper);
    var __trigger = wrapper.querySelector('.svc-prof-trigger');
    if (__trigger) { __trigger.style.pointerEvents = 'none'; __trigger.style.opacity = '0.7'; }
    // Disparar onChange para popular serviços
    onSvcProfChange(profSelect);
  }

  if (dados) {
    if (dados.origem === 'pacote_uso' && dados.cliente_pacote_id) {
      wrapper.dataset.pacoteAcao = dados.pacote_venda_agendada ? 'venda_existente' : 'usar';
      wrapper.dataset.clientePacoteId = dados.cliente_pacote_id;
      wrapper.dataset.creditoConsumido = dados.credito_consumido ? '1' : '0';
      if (dados.pacote_venda_preco != null) wrapper.dataset.pacoteVendaPreco = String(dados.pacote_venda_preco);
    }
    profSelect.value = dados.profissional || '';
    syncProfTriggerDisplay(wrapper);
    onSvcProfChange(profSelect);
    wrapper.querySelector('.svc-servico').value = dados.servico || '';
    onSvcServicoChange(wrapper.querySelector('.svc-servico'));

    // 💰 Pré-selecionar preço escolhido (preço variável) na edição
    if (dados.preco != null) {
      var __precoSelEdit = wrapper.querySelector('.svc-preco-escolhido');
      if (__precoSelEdit) {
        var __alvo = Number(dados.preco).toFixed(2);
        Array.prototype.forEach.call(__precoSelEdit.options, function(o){
          if (o.value && Number(o.value).toFixed(2) === __alvo) __precoSelEdit.value = o.value;
        });
        if (!__precoSelEdit.value) {
          // Valor histórico não está mais nas variações do serviço — injetar como legado
          var __optLegado = document.createElement('option');
          __optLegado.value = Number(dados.preco);
          __optLegado.textContent = 'R$ ' + Number(dados.preco).toFixed(2).replace('.', ',') + ' (legado)';
          __optLegado.selected = true;
          __precoSelEdit.appendChild(__optLegado);
        }
      }
    }

    if (dados.bases && dados.bases.length > 0) {
      var extrasDiv = wrapper.querySelector('.svc-extras');
      var basesContainer = extrasDiv.querySelector('.bases-container');
      if (basesContainer) {
        basesContainer.innerHTML = '';
        dados.bases.forEach(function(b) { adicionarCampoBaseComValor(basesContainer, b.cor, b.qtd); });
      }
    }

    if (dados.pigmentacoes && dados.pigmentacoes.length > 0) {
      var extrasDiv2 = wrapper.querySelector('.svc-extras');
      var pigContainer = extrasDiv2.querySelector('.pig-container');
      if (pigContainer) {
        pigContainer.innerHTML = '';
        dados.pigmentacoes.forEach(function(p) { adicionarPigmentacaoComValor(pigContainer, p.cor, p.qtd); });
      }
    }

    if (dados.cores && dados.cores.length > 0) {
      var extrasDiv3 = wrapper.querySelector('.svc-extras');
      var coresContainer = extrasDiv3.querySelector('.cores-container');
      if (coresContainer) {
        coresContainer.innerHTML = '';
        dados.cores.forEach(function(c) { adicionarCorSimplesComValor(coresContainer, c); });
      }
    }
  }

  atualizarNumerosServicos();
}

function removerBlocoServico(blockId) {
  var el = document.getElementById(blockId);
  if (el) el.remove();
  atualizarNumerosServicos();
}

function atualizarNumerosServicos() {
  var blocks = document.querySelectorAll('.servico-block');
  blocks.forEach(function(b, i) {
    var title = b.querySelector('.servico-block-title');
    if (title) title.textContent = 'Serviço ' + (i + 1);
    var rmBtn = b.querySelector('.servico-remove-btn');
    if (rmBtn) rmBtn.style.display = blocks.length > 1 ? '' : 'none';
  });
}

function onSvcProfChange(selectEl) {
  var prof = selectEl.value;
  var block = selectEl.closest('.servico-block');
  var svcSelect = block.querySelector('.svc-servico');
  var prevServico = svcSelect.value; // ✅ Preserva o serviço já selecionado (ex: vindo do upsell)
  svcSelect.innerHTML = '<option value="">Selecione...</option>';
  var services = getProfServiceNames(prof);
  services.forEach(function(s) {
    var opt = document.createElement('option');
    opt.value = s; opt.textContent = s;
    svcSelect.appendChild(opt);
  });
  // ✅ Se o serviço anterior continua disponível para o novo profissional, mantém a seleção
  if (prevServico && services.indexOf(prevServico) >= 0) {
    svcSelect.value = prevServico;
  }
  onSvcServicoChange(svcSelect);
}

/* ══════════════════════════════════════════════════════════════
   CUSTOM PROFESSIONAL SELECT WITH AVATARS
   ══════════════════════════════════════════════════════════════ */
function _profAvatarHtml(name, size) {
  size = size || 32;
  var url = (professionalAvatars && professionalAvatars[name]) || '';
  if (url) {
    return '<img src="' + url + '" alt="' + name + '" class="svc-prof-avatar" style="width:' + size + 'px;height:' + size + 'px;">';
  }
  // Fallback: iniciais com cor
  var initials = name.split(' ').map(function(w){return w.charAt(0).toUpperCase();}).slice(0,2).join('');
  var color = (profColors && profColors[name]) || '#6C3AED';
  return '<div class="svc-prof-avatar svc-prof-avatar-fallback" style="width:' + size + 'px;height:' + size + 'px;background:' + color + ';">' + initials + '</div>';
}

function populateProfCustomDropdown(wrapper) {
  var dropdown = wrapper.querySelector('.svc-prof-dropdown');
  if (!dropdown) return;
  dropdown.innerHTML = '';
  Object.keys(professionals).forEach(function(name) {
    var item = document.createElement('div');
    item.className = 'svc-prof-option';
    item.setAttribute('data-value', name);
    item.innerHTML = _profAvatarHtml(name, 36) + '<span class="svc-prof-option-name">' + name + '</span>';
    item.onclick = function(e) {
      e.stopPropagation();
      selectProfOption(wrapper, name);
    };
    dropdown.appendChild(item);
  });
}

function selectProfOption(wrapper, name) {
  var profSelect = wrapper.querySelector('.svc-profissional');
  var trigger = wrapper.querySelector('.svc-prof-trigger-content');
  var dropdown = wrapper.querySelector('.svc-prof-dropdown');
  var customSelect = wrapper.querySelector('.svc-prof-custom-select');

  // Set hidden select value
  profSelect.value = name;

  // Update trigger to show selected prof with avatar
  trigger.innerHTML = _profAvatarHtml(name, 28) + '<span class="svc-prof-selected-name">' + name + '</span>';

  // Close dropdown
  if (customSelect) customSelect.classList.remove('open');

  // Mark selected item
  dropdown.querySelectorAll('.svc-prof-option').forEach(function(o){
    o.classList.toggle('selected', o.getAttribute('data-value') === name);
  });

  // Fire the original change handler
  onSvcProfChange(profSelect);
}

function toggleProfDropdown(triggerEl) {
  var customSelect = triggerEl.closest('.svc-prof-custom-select');
  if (!customSelect) return;
  // Close any other open dropdowns
  document.querySelectorAll('.svc-prof-custom-select.open').forEach(function(el){
    if (el !== customSelect) el.classList.remove('open');
  });
  customSelect.classList.toggle('open');
}

// Close dropdown when clicking outside
document.addEventListener('click', function(e) {
  if (!e.target.closest('.svc-prof-custom-select')) {
    document.querySelectorAll('.svc-prof-custom-select.open').forEach(function(el){
      el.classList.remove('open');
    });
  }
});

function syncProfTriggerDisplay(wrapper) {
  var profSelect = wrapper.querySelector('.svc-profissional');
  var trigger = wrapper.querySelector('.svc-prof-trigger-content');
  if (!profSelect || !trigger) return;
  var name = profSelect.value;
  if (name) {
    trigger.innerHTML = _profAvatarHtml(name, 28) + '<span class="svc-prof-selected-name">' + name + '</span>';
    var dropdown = wrapper.querySelector('.svc-prof-dropdown');
    if (dropdown) {
      dropdown.querySelectorAll('.svc-prof-option').forEach(function(o){
        o.classList.toggle('selected', o.getAttribute('data-value') === name);
      });
    }
  } else {
    trigger.innerHTML = '<span class="svc-prof-placeholder">Selecione...</span>';
  }
}

function onSvcServicoChange(selectEl) {
  var block = selectEl.closest('.servico-block');
  var servico = selectEl.value;
  var extrasDiv = block.querySelector('.svc-extras');
  extrasDiv.innerHTML = '';

  // Encontrar o serviço pelo nome e verificar usa_cores (database-driven)
  var svcObj = allServicos.find(function(s) { return s.nome === servico; });

  // ✨ Upsell: sugerir serviços recomendados (não-intrusivo, só se houver)
  // ⚠️ NUNCA exibir em modo edição — apenas durante CRIAÇÃO de novo agendamento
  var isEditMode = !!editingAppointmentId || !!window._isEditingAppointment || !!window._suppressUpsell;
  if (!isEditMode && svcObj && typeof showUpsellSuggestions === 'function') {
    try { showUpsellSuggestions(svcObj.id); } catch (e) { console.warn('upsell falhou:', e); }
  }

  // 💰 NOVO: dropdown de preço variável (se aplicável)
  if (svcObj && svcObj.preco_variavel && Array.isArray(svcObj.valores_sugeridos) && svcObj.valores_sugeridos.length > 0) {
    var __vals = svcObj.valores_sugeridos.slice().sort(function(a,b){return Number(a)-Number(b);});
    var __opts = '<option value="">Selecione o valor...</option>';
    __vals.forEach(function(v){
      var nv = Number(v);
      __opts += '<option value="' + nv + '">R$ ' + nv.toFixed(2).replace('.', ',') + '</option>';
    });
    extrasDiv.insertAdjacentHTML('beforeend',
      '<div class="form-group svc-preco-variavel-group">' +
        '<label>Valor do serviço *</label>' +
        '<select class="svc-preco-escolhido" required>' + __opts + '</select>' +
      '</div>');
  }

  if (!svcObj || !svcObj.usa_cores) return;

  var servicoId = svcObj.id;
  var cores = coresPorServico[servicoId] || { base: [], pigmento: [] };
  var temBase = cores.base.length > 0;
  var temPigmento = cores.pigmento.length > 0;

  if (temBase || temPigmento) {
    var html = '';
    if (temBase) {
      html += '<div class="form-group"><label>Base</label>' +
        '<div class="bases-container"></div>' +
        '<button type="button" class="btn-add-cor" onclick="adicionarCampoBase(this)" data-servico-id="' + servicoId + '"><i class="fa-solid fa-circle-plus"></i> Adicionar outra base</button>' +
        '</div>';
    }
    if (temPigmento) {
      html += '<div class="form-group"><label>Pigmentação</label>' +
        '<div class="pig-container"></div>' +
        '<button type="button" class="btn-add-cor" onclick="adicionarPigmentacao(this)" data-servico-id="' + servicoId + '"><i class="fa-solid fa-circle-plus"></i> Adicionar pigmentação</button>' +
        '</div>';
    }
    extrasDiv.insertAdjacentHTML('beforeend', html);
    // Store servicoId on the block for later use
    block.dataset.servicoId = servicoId;
    if (temBase) adicionarCampoBase(extrasDiv.querySelector('[onclick*="adicionarCampoBase"]'));
  } else {
    // Serviço usa cores mas não tem base/pigmento configurados - mostrar seletor simples
    extrasDiv.insertAdjacentHTML('beforeend',
      '<div class="form-group"><label>Cores</label>' +
      '<div class="cores-container"></div>' +
      '<button type="button" class="btn-add-cor" onclick="adicionarCorSimples(this)" data-servico-id="' + servicoId + '"><i class="fa-solid fa-circle-plus"></i> Adicionar cor</button>' +
      '</div>');
    block.dataset.servicoId = servicoId;
    adicionarCorSimples(extrasDiv.querySelector('.btn-add-cor'));
  }
}

/* ===== BASE / PIGMENTAÇÃO / COR (DINÂMICO) ===== */
function adicionarCampoBase(btn) {
  var container = btn.closest('.form-group').querySelector('.bases-container');
  adicionarCampoBaseComValor(container, '', '');
}

function adicionarCampoBaseComValor(container, corVal, qtdVal) {
  var wrapper = document.createElement('div');
  wrapper.className = 'base-item';
  var display = document.createElement('div');
  display.className = 'cor-select-display';
  var swatch = document.createElement('span');
  swatch.className = 'cor-swatch';
  var label = document.createElement('span');
  label.className = 'cor-label placeholder';
  label.textContent = 'Selecione base';
  var qtdBadge = document.createElement('span');
  qtdBadge.className = 'base-qtd-badge';
  var removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'cor-remove-btn';
  removeBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
  removeBtn.onclick = function(e) { e.stopPropagation(); wrapper.remove(); };
  display.appendChild(swatch);
  display.appendChild(label);
  display.appendChild(qtdBadge);
  display.appendChild(removeBtn);
  var dropdown = document.createElement('div');
  dropdown.className = 'base-grid-dropdown';
  var servicoId = container.closest('.servico-block') ? container.closest('.servico-block').dataset.servicoId : null;
  var cores = servicoId ? (coresPorServico[servicoId] || { base: [], pigmento: [] }) : getCoresDoServico_legacy();
  var baseCores = cores.base;
  baseCores.forEach(function(opt) {
    var item = document.createElement('div');
    item.className = 'base-grid-option';
    item.style.background = opt.hex;
    item.title = opt.nome;
    item.innerHTML = '<span class="base-grid-code">' + opt.nome + '</span>';
    item.onclick = function(e) {
      e.stopPropagation();
      swatch.style.background = opt.hex;
      swatch.style.borderStyle = 'solid';
      label.textContent = opt.nome;
      label.className = 'cor-label';
      wrapper.dataset.cor = opt.nome;
      dropdown.classList.remove('open');
      pendingBaseCallback = function(qtd) {
        var cfgU = getQtdOptions(servicoId, 'base');
        wrapper.dataset.qtd = qtd;
        qtdBadge.textContent = qtd + (cfgU.unidade || 'g');
      };
      var baseQtdSel = document.getElementById('base-qtd-select');
      if (baseQtdSel) populateQtdSelect(baseQtdSel, servicoId, 'base');
      openModal('modal-base-qtd');
    };
    dropdown.appendChild(item);
  });
  display.onclick = function(e) {
    e.stopPropagation();
    document.querySelectorAll('.base-grid-dropdown.open, .pig-dropdown.open, .cor-dropdown.open').forEach(function(d) { if (d !== dropdown) d.classList.remove('open'); });
    dropdown.classList.toggle('open');
  };
  wrapper.appendChild(display);
  wrapper.appendChild(dropdown);
  if (corVal) {
    var o = baseCores.find(function(x) { return x.nome === corVal; });
    if (!o) { var legacy = colorOptions.find(function(x) { return x.code === corVal; }); if (legacy) o = { nome: legacy.code, hex: legacy.hex }; }
    if (o) { swatch.style.background = o.hex; swatch.style.borderStyle = 'solid'; label.textContent = o.nome; label.className = 'cor-label'; wrapper.dataset.cor = corVal; }
    if (qtdVal) { wrapper.dataset.qtd = qtdVal; qtdBadge.textContent = qtdVal + 'g'; }
  }
  container.appendChild(wrapper);
}

function confirmarBaseQtd() {
  var qtd = document.getElementById('base-qtd-select').value;
  if (pendingBaseCallback) { pendingBaseCallback(qtd); pendingBaseCallback = null; }
  closeModal('modal-base-qtd');
}

function adicionarPigmentacao(btn) {
  var container = btn.closest('.form-group').querySelector('.pig-container');
  adicionarPigmentacaoComValor(container, '', '');
}

function adicionarPigmentacaoComValor(container, corVal, qtdVal) {
  var wrapper = document.createElement('div');
  wrapper.className = 'pig-item';
  var display = document.createElement('div');
  display.className = 'cor-select-display';
  var swatch = document.createElement('span');
  swatch.className = 'cor-swatch';
  var label = document.createElement('span');
  label.className = 'cor-label placeholder';
  label.textContent = 'Selecione pigmento';
  var qtdBadge = document.createElement('span');
  qtdBadge.className = 'base-qtd-badge';
  var removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'cor-remove-btn';
  removeBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
  removeBtn.onclick = function(e) { e.stopPropagation(); wrapper.remove(); };
  display.appendChild(swatch);
  display.appendChild(label);
  display.appendChild(qtdBadge);
  display.appendChild(removeBtn);
  var dropdown = document.createElement('div');
  dropdown.className = 'pig-dropdown';
  var servicoId = container.closest('.servico-block') ? container.closest('.servico-block').dataset.servicoId : null;
  var cores = servicoId ? (coresPorServico[servicoId] || { base: [], pigmento: [] }) : getCoresDoServico_legacy();
  var pigCores = cores.pigmento;
  pigCores.forEach(function(opt) {
    var item = document.createElement('div');
    item.className = 'pig-option';
    item.style.background = opt.hex;
    item.title = opt.nome;
    item.innerHTML = '<span class="pig-code">' + opt.nome + '</span>';
    item.onclick = function(e) {
      e.stopPropagation();
      swatch.style.background = opt.hex;
      swatch.style.borderStyle = 'solid';
      label.textContent = opt.nome;
      label.className = 'cor-label';
      wrapper.dataset.cor = opt.nome;
      dropdown.classList.remove('open');
      pendingPigmentoCallback = function(qtd) {
        var cfgU = getQtdOptions(servicoId, 'pigmento');
        wrapper.dataset.qtd = qtd;
        qtdBadge.textContent = qtd + (cfgU.unidade || 'g');
      };
      var pigQtdSel = document.getElementById('pigmento-qtd-select');
      if (pigQtdSel) populateQtdSelect(pigQtdSel, servicoId, 'pigmento');
      openModal('modal-pigmento-qtd');
    };
    dropdown.appendChild(item);
  });
  display.onclick = function(e) {
    e.stopPropagation();
    document.querySelectorAll('.base-grid-dropdown.open, .pig-dropdown.open, .cor-dropdown.open').forEach(function(d) { if (d !== dropdown) d.classList.remove('open'); });
    dropdown.classList.toggle('open');
  };
  wrapper.appendChild(display);
  wrapper.appendChild(dropdown);
  if (corVal) {
    var o = pigCores.find(function(x) { return x.nome === corVal; });
    if (!o) { var legacy = pigmentOptions.find(function(x) { return x.code === corVal; }); if (legacy) o = { nome: legacy.code, hex: legacy.hex }; }
    if (o) { swatch.style.background = o.hex; swatch.style.borderStyle = 'solid'; label.textContent = o.nome; label.className = 'cor-label'; wrapper.dataset.cor = corVal; }
    if (qtdVal) { wrapper.dataset.qtd = qtdVal; qtdBadge.textContent = qtdVal + 'g'; }
  }
  container.appendChild(wrapper);
}

function confirmarPigmentoQtd() {
  var qtd = document.getElementById('pigmento-qtd-select').value;
  if (pendingPigmentoCallback) { pendingPigmentoCallback(qtd); pendingPigmentoCallback = null; }
  closeModal('modal-pigmento-qtd');
}

function adicionarCorSimples(btn) {
  var container = btn.closest('.form-group').querySelector('.cores-container');
  if (container.children.length >= 5) return;
  adicionarCorSimplesComValor(container, '');
  if (container.children.length >= 5) btn.classList.add('disabled');
}

function adicionarCorSimplesComValor(container, valor) {
  var wrapper = document.createElement('div');
  wrapper.className = 'cor-select-wrapper';
  var display = document.createElement('div');
  display.className = 'cor-select-display';
  var swatch = document.createElement('span');
  swatch.className = 'cor-swatch';
  var label = document.createElement('span');
  label.className = 'cor-label placeholder';
  label.textContent = 'Selecione uma cor';
  var removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'cor-remove-btn';
  removeBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
  removeBtn.onclick = function(e) {
    e.stopPropagation(); wrapper.remove();
    var addBtn = container.closest('.form-group').querySelector('.btn-add-cor');
    if (addBtn && container.children.length < 5) addBtn.classList.remove('disabled');
  };
  display.appendChild(swatch);
  display.appendChild(label);
  display.appendChild(removeBtn);
  var dropdown = document.createElement('div');
  dropdown.className = 'cor-dropdown';
  var servicoId = container.closest('.servico-block') ? container.closest('.servico-block').dataset.servicoId : null;
  var cores = servicoId ? (coresPorServico[servicoId] || { base: [], pigmento: [] }) : getCoresDoServico_legacy();
  var allCores = cores.base.concat(cores.pigmento);
  if (allCores.length === 0) { allCores = colorOptions.map(function(o) { return { nome: o.code, hex: o.hex }; }); }
  allCores.forEach(function(opt) {
    var item = document.createElement('div');
    item.className = 'cor-option';
    item.innerHTML = '<span class="cor-swatch" style="background:' + opt.hex + ';border:1px solid rgba(255,255,255,0.15)"></span><span>' + opt.nome + '</span>';
    item.onclick = function(e) {
      e.stopPropagation();
      swatch.style.background = opt.hex; swatch.style.borderStyle = 'solid';
      label.textContent = opt.nome; label.className = 'cor-label';
      wrapper.dataset.cor = opt.nome; dropdown.classList.remove('open');
    };
    dropdown.appendChild(item);
  });
  display.onclick = function(e) {
    e.stopPropagation();
    document.querySelectorAll('.cor-dropdown.open').forEach(function(d) { if (d !== dropdown) d.classList.remove('open'); });
    dropdown.classList.toggle('open');
  };
  wrapper.appendChild(display);
  wrapper.appendChild(dropdown);
  if (valor) {
    var o = allCores.find(function(x) { return x.nome === valor; });
    if (!o) { var legacy = colorOptions.find(function(x) { return x.code === valor; }); if (legacy) o = { nome: legacy.code, hex: legacy.hex }; }
    if (o) { swatch.style.background = o.hex; swatch.style.borderStyle = 'solid'; label.textContent = o.nome; label.className = 'cor-label'; wrapper.dataset.cor = valor; }
  }
  container.appendChild(wrapper);
}

document.addEventListener('click', function() {
  document.querySelectorAll('.cor-dropdown.open, .pig-dropdown.open, .base-grid-dropdown.open').forEach(function(d) { d.classList.remove('open'); });
});

/* ===== COLLECT SERVICE DATA ===== */
function collectServicos() {
  var blocks = document.querySelectorAll('.servico-block');
  var servicos = [];
  var __faltouPreco = false;
  blocks.forEach(function(block) {
    var prof = block.querySelector('.svc-profissional').value;
    // 🔒 REGRA: Colaborador SEMPRE agenda para o profissional vinculado (anti-bypass)
    if (currentUser.role === 'colaborador' && currentUser.profissionalNome) {
      prof = currentUser.profissionalNome;
    }
    var servico = block.querySelector('.svc-servico').value;
    if (!prof || !servico) return;
    var svc = { profissional: prof, servico: servico, bases: [], pigmentacoes: [], cores: [] };
    // 💰 Preço variável — capturar valor escolhido
    var __precoSel = block.querySelector('.svc-preco-escolhido');
    if (__precoSel) {
      var __v = parseFloat(__precoSel.value);
      if (isNaN(__v)) { __faltouPreco = true; return; }
      svc.precoEscolhido = __v;
    }
    block.querySelectorAll('.base-item').forEach(function(bi) {
      if (bi.dataset.cor) svc.bases.push({ cor: bi.dataset.cor, qtd: parseInt(bi.dataset.qtd) || 0 });
    });
    block.querySelectorAll('.pig-item').forEach(function(pi) {
      if (pi.dataset.cor) svc.pigmentacoes.push({ cor: pi.dataset.cor, qtd: parseInt(pi.dataset.qtd) || 0 });
    });
    block.querySelectorAll('.cores-container .cor-select-wrapper').forEach(function(cw) {
      if (cw.dataset.cor && cw.dataset.cor !== 'Nenhuma') svc.cores.push(cw.dataset.cor);
    });
    servicos.push(svc);
  });
  if (__faltouPreco) {
    showToast('Selecione o valor para os serviços de preço variável.', 'error');
    return [];
  }
  return servicos;
}

/* ===== SAVE APPOINTMENT ===== */
async function saveAppointment(e) {
  e.preventDefault();
  // 🔒 REGRA: Colaborador precisa estar vinculado a um profissional para agendar
  if (currentUser.role === 'colaborador' && !currentUser.profissionalNome) {
    showToast('Seu usuário não está vinculado a um profissional. Contate o administrador.');
    return;
  }
  var servicos = collectServicos();
  if (servicos.length === 0) { showToast('Adicione pelo menos um serviço!'); return; }
  var apt = {
    cliente: document.getElementById('ag-cliente').value.trim(),
    telefone: document.getElementById('ag-telefone').value.trim(),
    profissional: servicos[0].profissional,
    servico: servicos[0].servico,
    data: document.getElementById('ag-data').value,
    hora: document.getElementById('ag-hora-h').value + ':' + document.getElementById('ag-minuto').value,
    servicos: servicos
  };
  var corParts = [];
  servicos.forEach(function(s) {
    s.bases.forEach(function(b) { corParts.push(b.cor); });
    s.cores.forEach(function(c) { corParts.push(c); });
  });
  apt.cor = corParts.join(',');
  if (!apt.cliente || !apt.data || !apt.hora) return;
  var ok;
  if (editingAppointmentId) {
    ok = await updateAppointment(editingAppointmentId, apt);
    if (!ok) { showToast('Erro ao atualizar!'); return; }
    showToast('Agendamento atualizado!');
  } else {
    ok = await insertAppointment(apt);
    if (!ok) { showToast('Erro ao salvar!'); return; }
    showToast('Agendamento criado!');
  }
  closeModal('modal-agendamento');
  await loadAppointments();
  renderCalendar();
  renderDayDetail();
}

/* ===== EXCLUSÃO ===== */
function confirmarExclusao() { openModal('modal-confirmar-exclusao'); }

async function excluirAgendamento() {
  if (!editingAppointmentId) return;
  if (typeof window.CancelamentoAuth === 'undefined' || !window.CancelamentoAuth.solicitar) {
    closeModal('modal-confirmar-exclusao');
    showToast('Módulo de cancelamento não carregado.', 'error');
    return;
  }
  var ag = appointments.find(function(a) { return a.id === editingAppointmentId; });
  var tenantId = (typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : (ag && ag.tenant_id) || null;
  var possuiPag = !!(ag && (ag.possui_pagamento || Number(ag.valor_total_pago || 0) > 0));
  var agId = editingAppointmentId;
  closeModal('modal-confirmar-exclusao');
  try {
    await window.CancelamentoAuth.solicitar({
      agendamentoId: agId,
      tenantId: tenantId,
      possuiPagamento: possuiPag,
      exigirSenha: getExigirSenhaCancelamentoAtual(),
      onSuccess: async function(res) {
        closeModal('modal-agendamento');
        showToast('Agendamento cancelado!' + (res && res.novo_status === 'cancelado_com_venda' ? ' (com venda)' : ''));
        await loadAppointments();
        renderCalendar();
        renderDayDetail();
        if (typeof rodarPagamentosDashboard === 'function') {
          try { await rodarPagamentosDashboard(); } catch(_) {}
        }
      }
    });
  } catch (err) {
    console.error('[excluirAgendamento]', err);
    showToast('Não foi possivel cancelar esta venda: o pacote já foi usado em outro(s) agendamento(s). Cancele eles primeiro', 'error');
  }
}

/* ===== CLIENTS ===== */
// ============================================================
// Busca genérica (accent + case insensitive)
// ============================================================
function normalizeSearch(str) {
  return String(str == null ? '' : str)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().trim();
}
function bindSearchBar(inputId, clearId, onChange) {
  var input = document.getElementById(inputId);
  var clearBtn = document.getElementById(clearId);
  if (!input || input.__bound) return;
  input.__bound = true;
  input.addEventListener('input', function() {
    var v = input.value || '';
    if (clearBtn) clearBtn.hidden = !v;
    onChange(v);
  });
  if (clearBtn) {
    clearBtn.addEventListener('click', function() {
      input.value = ''; clearBtn.hidden = true; onChange(''); input.focus();
    });
  }
}
window.clientsSearchTerm = window.clientsSearchTerm || '';
function setupClientsSearch() {
  bindSearchBar('clients-search-input', 'clients-search-clear', function(v){
    window.clientsSearchTerm = v; renderClients();
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupClientsSearch);
else setupClientsSearch();

function renderClients() {
  setupClientsSearch();
  var tbody = document.getElementById('clients-tbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  var todayStr = pad(today.getDate()) + '/' + pad(today.getMonth() + 1);
  var birthdayNames = [];
  var termo = normalizeSearch(window.clientsSearchTerm || '');
  var termoDigits = String(window.clientsSearchTerm || '').replace(/\D/g, '');
  var lista = !termo ? clients : clients.filter(function(c){
    if (normalizeSearch(c && c.nome).indexOf(termo) !== -1) return true;
    if (!termoDigits) return false;
    var telDigits = String((c && c.telefone) || '').replace(/\D/g, '');
    return telDigits.indexOf(termoDigits) !== -1;
  });
  lista.forEach(function(c) {
    var tr = document.createElement('tr');
    tr.onclick = function() { openHistorico(c); };
    var birthFormatted = c.nascimento ? c.nascimento.split('-').reverse().join('/') : '-';
    var isBirthday = false;
    if (c.nascimento) {
      var parts = c.nascimento.split('-');
      isBirthday = (pad(parseInt(parts[2])) + '/' + pad(parseInt(parts[1]))) === todayStr;
      if (isBirthday) birthdayNames.push(c.nome);
    }
    var bIcon = isBirthday ? ' <i class="fa-solid fa-cake-candles birthday-icon"></i>' : '';
    var safeName = String(c.nome || '').replace(/"/g, '&quot;');
    // SVG silhouettes (Lucide-style) — inline com currentColor para herdar a cor do tema
    var svgUser = '<svg class="cell-svg" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
    var svgPhone = '<svg class="cell-svg" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>';
    var svgCake = '<svg class="cell-svg" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><path d="M2 21h20"/><path d="M7 8v3"/><path d="M12 8v3"/><path d="M17 8v3"/><path d="M7 4h.01"/><path d="M12 4h.01"/><path d="M17 4h.01"/></svg>';
    // Badge de cliente inativo (se feature ativa e cliente atender critério)
    var inativoBadge = '';
    try {
      if (INATIVO_CFG && INATIVO_CFG.ativo) {
        var diasCfg = parseInt(INATIVO_CFG.dias, 10) || 0;
        if (diasCfg > 0) {
          var diasSem = getDiasSemAgendamentoCliente(c.id);
          // Regra: cliente sem histórico NÃO entra como inativo (null = ignorar)
          if (diasSem !== null && diasSem >= diasCfg) {
            inativoBadge =
              ' <span class="client-inactive-badge" ' +
                'title="Cliente sem agendamentos há ' + diasSem + ' dias">' +
                '<span class="cib-icon" aria-hidden="true">⚠️</span>' +
                '<span class="cib-text">Sem vir há ' + diasSem + ' dias</span>' +
              '</span>';
          }
        }
      }
    } catch (_) { /* falha silenciosa não quebra a lista */ }
    tr.innerHTML =
      '<td class="cell-icon-name" data-label="Nome">' +
        '<span class="cell-icon-svg">' + svgUser + '</span>' +
        '<span class="cell-label">Nome</span>' +
        '<span class="cell-value cell-value-name">' + c.nome + bIcon + inativoBadge + '</span>' +
      '</td>' +
      '<td class="cell-icon-phone" data-label="Telefone">' +
        '<span class="cell-icon-svg">' + svgPhone + '</span>' +
        '<span class="cell-label">Telefone</span>' +
        '<span class="cell-value cell-value-phone">' + formatTelefoneDisplay(c.telefone) + '</span>' +
      '</td>' +
      '<td class="cell-icon-birth" data-label="Nascimento">' +
        '<span class="cell-icon-svg">' + svgCake + '</span>' +
        '<span class="cell-label">Nascimento</span>' +
        '<span class="cell-value">' + birthFormatted + '</span>' +
      '</td>' +
      '<td class="col-acoes" data-label="Ações">' +
        '<button type="button" class="btn-edit-client" ' +
          'data-client-id="' + c.id + '" ' +
          'title="Editar cliente" aria-label="Editar ' + safeName + '">' +
          '<i class="fa-solid fa-pen"></i>' +
          '<span class="btn-edit-client-label">Editar</span>' +
        '</button>' +
      '</td>';
    // Listener do botão editar (impede abrir o histórico)
    var editBtn = tr.querySelector('.btn-edit-client');
    if (editBtn) {
      editBtn.addEventListener('click', function(ev) {
        ev.stopPropagation();
        openEditClienteModal(c.id);
      });
    }
    tbody.appendChild(tr);
  });
  var banner = document.getElementById('birthday-banner');
  if (birthdayNames.length > 0) {
    banner.style.display = 'flex';
    banner.innerHTML = '<i class="fa-solid fa-cake-candles"></i> Aniversariante(s) de hoje: <span class="names">' + birthdayNames.join(', ') + '</span>';
  } else {
    banner.style.display = 'none';
  }
}

async function saveClient(e) {
  e.preventDefault();
  var nome = document.getElementById('cl-nome').value.trim();
  var telefoneRaw = document.getElementById('cl-telefone').value.trim();
  var nascimento = document.getElementById('cl-nascimento').value;
  if (!nome || !telefoneRaw) return;
  // Remove o prefixo "55" antes de validar comprimento (DDD + número = 10 ou 11 dígitos)
  var telDigits = telefoneRaw.replace(/\D/g, '').replace(/^55/, '');
  if (telDigits.length < 10 || telDigits.length > 11) {
    showToast('Telefone inválido. Informe DDD + número (10 ou 11 dígitos).', 'error');
    return;
  }
  // PADRÃO OFICIAL: persiste 55 + DDD + número (sem máscara) — pronto para Evolution API
  var telefone = normalizeTelefoneBR(telefoneRaw);
  var submitBtn = document.getElementById('btn-cliente-submit');

  /* ============ MODO EDIÇÃO ============ */
  if (editingClientId) {
    if (submitBtn) submitBtn.classList.add('is-loading');
    var upd = await updateClient(editingClientId, {
      nome: nome, telefone: telefone, nascimento: nascimento
    });
    if (submitBtn) submitBtn.classList.remove('is-loading');

    if (upd && upd.error === 'duplicate') {
      showToast('Já existe outro cliente com este telefone: ' + (upd.existente && upd.existente.nome), 'error');
      return;
    }
    if (!upd || upd.error) {
      showToast('Erro ao atualizar cliente!', 'error');
      return;
    }
    showToast('Cliente atualizado!');
    var idEditado = editingClientId;
    editingClientId = null;
    closeModal('modal-cliente');
    resetClienteModalToCreate();
    await loadClients();
    renderClients();
    return;
  }

  /* ============ MODO CRIAÇÃO ============ */
  // Verificar duplicidade antes de tentar inserir
  var tenantId = getCurrentTenantId();
  var existente = await buscarClientePorTelefone(telefone, tenantId);
  if (existente) {
    showToast('Cliente já cadastrado com este telefone: ' + existente.nome, 'error');
    closeModal('modal-cliente');
    await loadClients();
    renderClients();
    if (pendingClienteFromIdentificacao) {
      pendingClienteFromIdentificacao = null;
      setTimeout(function() { openAgendamentoModal(null, existente.nome, existente.telefone); }, 500);
    }
    return;
  }

  if (submitBtn) submitBtn.classList.add('is-loading');
  var result = await insertClient({ nome: nome, telefone: telefone, nascimento: nascimento });
  if (submitBtn) submitBtn.classList.remove('is-loading');
  if (!result) { showToast('Erro ao cadastrar cliente!'); return; }
  showToast('Cliente cadastrado!');
  closeModal('modal-cliente');
  await loadClients();
  renderClients();
  if (pendingClienteFromIdentificacao) {
    pendingClienteFromIdentificacao = null;
    setTimeout(function() { openAgendamentoModal(null, nome, telefone); }, 500);
  }
}

/* ===== HISTÓRICO ===== */
async function openHistorico(cliente) {
  var conteudo = document.getElementById('historico-conteudo');
  conteudo.innerHTML = '<p style="color:var(--text-muted)">Carregando...</p>';
  openModal('modal-historico');
  var birthFormatted = cliente.nascimento ? cliente.nascimento.split('-').reverse().join('/') : '-';
  var tenantId = getCurrentTenantId();

  function normalizeHistoricoStatus(status) {
    return String(status || '').trim().toLowerCase();
  }

  function isHistoricoDesmarcado(item, ativosMap) {
    var statusNorm = normalizeHistoricoStatus(item && item.status);
    if (statusNorm === 'excluido' || statusNorm === 'excluído' || statusNorm === 'cancelado' || statusNorm === 'desmarcado') {
      return true;
    }
    if (item && item.agendamento_id && !ativosMap[item.agendamento_id]) {
      return true;
    }
    return false;
  }

  // ✅ FIX HISTÓRICO: buscar por cliente_id (preferencial) com fallback p/ cliente_nome
  // (registros antigos sem cliente_id ou após renomear). Itens com status='excluido'
  // ('Cliente desmarcado') deixavam de aparecer quando o cliente era renomeado.
  async function fetchHistorico() {
    var results = [];
    var seen = {};
    if (cliente.id) {
      var qById = supabaseClient.from('historico_atendimentos').select('*, historico_servicos(*)').eq('cliente_id', cliente.id);
      if (tenantId) qById = qById.eq('tenant_id', tenantId);
      var rById = await qById;
      (rById.data || []).forEach(function(r) { if (!seen[r.id]) { seen[r.id] = 1; results.push(r); } });
    }
    var qByName = supabaseClient.from('historico_atendimentos').select('*, historico_servicos(*)').eq('cliente_nome', cliente.nome);
    if (tenantId) qByName = qByName.eq('tenant_id', tenantId);
    var rByName = await qByName;
    (rByName.data || []).forEach(function(r) { if (!seen[r.id]) { seen[r.id] = 1; results.push(r); } });

    // ✅ MERGE LOCAL: registros "Cliente desmarcado" salvos em localStorage como fallback
    try {
      var lsKey = 'bs_hist_desmarcados_' + (tenantId || 'default');
      var locais = JSON.parse(localStorage.getItem(lsKey) || '[]');
      locais.forEach(function(r) {
        var match = (cliente.id && r.cliente_id === cliente.id) || (r.cliente_nome === cliente.nome);
        if (match && !seen[r.id]) { seen[r.id] = 1; results.push(r); }
      });
    } catch (e) { console.warn('[fetchHistorico] merge local falhou:', e); }

    return results;
  }
  async function fetchAgendamentos() {
    // ✅ FIX ORDEM SERVIÇOS (v10): incluir id+created_at p/ ordenar serviços conforme cadastro
    var sel = '*, agendamento_servicos(id, created_at, servico_id, preco, duracao, cor_id, origem, cliente_pacote_id, credito_consumido, servicos(nome), cores(nome, hex), agendamento_servico_cores(cor_id, tipo, quantidade, cores(nome, hex)))';
    var results = [];
    var seen = {};
    if (cliente.id) {
      var qById = supabaseClient.from('agendamentos').select(sel).eq('cliente_id', cliente.id);
      if (tenantId) qById = qById.eq('tenant_id', tenantId);
      var rById = await qById;
      (rById.data || []).forEach(function(r) { if (!seen[r.id]) { seen[r.id] = 1; results.push(r); } });
    }
    var qByName = supabaseClient.from('agendamentos').select(sel).eq('cliente_nome', cliente.nome);
    if (tenantId) qByName = qByName.eq('tenant_id', tenantId);
    var rByName = await qByName;
    (rByName.data || []).forEach(function(r) { if (!seen[r.id]) { seen[r.id] = 1; results.push(r); } });
    return results;
  }
  var pair = await Promise.all([fetchHistorico(), fetchAgendamentos()]);
  var historico = pair[0];
  var agendamentos = pair[1];
  var agendamentosAtivosMap = {};

  agendamentos.forEach(function(ag) {
    ag._origem = 'agenda';
    agendamentosAtivosMap[ag.id] = true;
  });

  // Normalize agendamentos to have .servicos array like historico
  agendamentos.forEach(function(ag) {
    if (ag.agendamento_servicos && ag.agendamento_servicos.length > 0) {
      var profNomeMap = {};
      allProfissionais.forEach(function(p) { profNomeMap[p.id] = p.nome; });
      ag.profissional = profNomeMap[ag.profissional_id] || '';
      // ✅ FIX ORDEM SERVIÇOS (v10): ordenar por created_at (fallback id)
      var svcsOrdenados = ag.agendamento_servicos.slice().sort(function(x, y) {
        var cx = x && x.created_at ? String(x.created_at) : '';
        var cy = y && y.created_at ? String(y.created_at) : '';
        if (cx && cy && cx !== cy) return cx < cy ? -1 : 1;
        return String(x && x.id || '').localeCompare(String(y && y.id || ''), undefined, { numeric: true, sensitivity: 'base' });
      });
      ag.servicos = svcsOrdenados.map(function(as) {
        var bases = [], pigmentacoes = [], coresArr = [];
        if (as.agendamento_servico_cores && as.agendamento_servico_cores.length > 0) {
          as.agendamento_servico_cores.forEach(function(asc) {
            if (asc.cores) {
              if (asc.tipo === 'base') bases.push({ cor: asc.cores.nome, qtd: asc.quantidade || 0, hex: asc.cores.hex });
              else if (asc.tipo === 'pigmento') pigmentacoes.push({ cor: asc.cores.nome, qtd: asc.quantidade || 0, hex: asc.cores.hex });
              else if (asc.tipo === 'cor') coresArr.push(asc.cores.nome);
            }
          });
        }
        if (bases.length === 0 && pigmentacoes.length === 0 && coresArr.length === 0 && as.cores) coresArr.push(as.cores.nome);
        return { profissional: ag.profissional, servico: as.servicos ? as.servicos.nome : '', bases: bases, pigmentacoes: pigmentacoes, cores: coresArr, origem: as.origem || (as.cliente_pacote_id ? 'pacote_uso' : 'avulso'), cliente_pacote_id: as.cliente_pacote_id || null, credito_consumido: !!as.credito_consumido };
      });
    }
  });
  // Normalize historico to have .servicos from historico_servicos
  historico.forEach(function(h) {
    h._origem = 'historico';
    if (h.historico_servicos && h.historico_servicos.length > 0 && !h.servicos) {
      h.servicos = h.historico_servicos.map(function(hs) {
        var bases = [], pigmentacoes = [], coresArr = [];
        if (hs.cores_detalhes) {
          var detalhes = typeof hs.cores_detalhes === 'string' ? JSON.parse(hs.cores_detalhes) : hs.cores_detalhes;
          detalhes.forEach(function(d) {
            if (d.tipo === 'base') bases.push({ cor: d.cor, qtd: d.qtd || 0, hex: d.hex || '#888' });
            else if (d.tipo === 'pigmento') pigmentacoes.push({ cor: d.cor, qtd: d.qtd || 0, hex: d.hex || '#888' });
            else coresArr.push(d.cor);
          });
        } else if (hs.cor_nome) {
          coresArr.push(hs.cor_nome);
        }
        return { profissional: h.profissional_nome || '', servico: hs.servico_nome, bases: bases, pigmentacoes: pigmentacoes, cores: coresArr };
      });
    }
  });

  historico = historico.filter(function(h) {
    if (h.agendamento_id && !agendamentosAtivosMap[h.agendamento_id] && !normalizeHistoricoStatus(h.status)) {
      h.status = 'desmarcado';
    }
    return true;
  });

  var todos = historico.concat(agendamentos);
  // ✅ FIX ORDENAÇÃO: do MENOR para o MAIOR (mais antigo → mais recente), por data + hora.
  todos.sort(function(a, b) {
    var da = (a.data || '') + ' ' + (a.hora || '00:00');
    var db = (b.data || '') + ' ' + (b.hora || '00:00');
    return da.localeCompare(db);
  });

  var html = '<div class="historico-info">';
  html += '<p><strong>' + cliente.nome + '</strong></p>';
  html += '<p><i class="fa-solid fa-phone" style="margin-right:6px"></i>' + formatTelefoneDisplay(cliente.telefone) + '</p>';
  html += '<p><i class="fa-solid fa-cake-candles" style="margin-right:6px"></i>' + birthFormatted + '</p>';
  html += '</div>';

  // ✅ NOVO: Abas Histórico / Pacotes
  html += '<div class="hist-tabs">' +
    '<button type="button" class="hist-tab-btn active" data-hist-tab="historico" onclick="switchHistTab(this,\'historico\')"><i class="fa-solid fa-clock-rotate-left"></i> Histórico</button>' +
    '<button type="button" class="hist-tab-btn" data-hist-tab="pacotes" onclick="switchHistTab(this,\'pacotes\')"><i class="fa-solid fa-box"></i> Pacotes</button>' +
    '</div>';

  html += '<div class="hist-tab-pane" data-hist-pane="historico">';
  if (todos.length === 0) {
    html += '<p style="color:var(--text-muted)">Nenhum atendimento registrado.</p>';
  } else {
    html += '<ul class="historico-lista">';
    todos.forEach(function(h) {
      var dataF = h.data ? h.data.split('-').reverse().join('/') : '-';
      var svcList = [];
      var svcs = h.servicos ? (typeof h.servicos === 'string' ? JSON.parse(h.servicos) : h.servicos) : null;
      if (svcs && svcs.length > 0) {
        svcs.forEach(function(s) {
          // 🎁 PACOTE: linha de venda exibe "Adquiriu pacote de [Serviço]"
          var isVenda = s.origem === 'pacote_venda';
          var svcLine = isVenda
            ? '<span class="hist-pacote-badge">📦 Adquiriu pacote de</span> ' + s.servico
            : s.servico + ' com ' + s.profissional;
          if (s.bases && s.bases.length > 0) {
            svcLine += ' — Base: ';
            s.bases.forEach(function(b, idx) {
              var hex = b.hex || '#888';
              if (!b.hex) { var opt = colorOptions.find(function(o) { return o.code === b.cor; }); hex = opt ? opt.hex : '#888'; }
              svcLine += '<span class="hist-cor-badge"><span class="hist-cor-swatch" style="background:' + hex + '"></span>' + b.cor;
              if (b.qtd) svcLine += ' (' + b.qtd + 'g)';
              svcLine += '</span>';
              if (idx < s.bases.length - 1) svcLine += ' ';
            });
          }
          if (s.pigmentacoes && s.pigmentacoes.length > 0) {
            svcLine += ' — Pigmentação: ';
            s.pigmentacoes.forEach(function(p, idx) {
              var hex = p.hex || '#888';
              if (!p.hex) { var opt = pigmentOptions.find(function(o) { return o.code === p.cor; }); hex = opt ? opt.hex : '#888'; }
              svcLine += '<span class="hist-cor-badge"><span class="hist-cor-swatch" style="background:' + hex + '"></span>' + p.cor;
              if (p.qtd) svcLine += ' (' + p.qtd + 'g)';
              svcLine += '</span>';
              if (idx < s.pigmentacoes.length - 1) svcLine += ' ';
            });
          }
          if (s.cores && s.cores.length > 0) {
            svcLine += ' — Cores: ';
            s.cores.forEach(function(c, idx) {
              var opt = colorOptions.find(function(o) { return o.code === c; });
              var hex = opt ? opt.hex : '#888';
              svcLine += '<span class="hist-cor-badge"><span class="hist-cor-swatch" style="background:' + hex + '"></span>' + c + '</span>';
              if (idx < s.cores.length - 1) svcLine += ' ';
            });
          }
          svcList.push(svcLine);
        });
      } else {
        var legacyLine = (h.servico || h.servico_nome || 'N/A') + ' com ' + (h.profissional || h.profissional_nome || 'N/A');
        if (h.cor) {
          var cores = h.cor.split(',').filter(function(c) { return c.trim() && c.trim() !== 'Nenhuma'; });
          if (cores.length > 0) {
            legacyLine += ' — Cores: ';
            cores.forEach(function(c) {
              var opt = colorOptions.find(function(o) { return o.code === c.trim(); });
              var hex = opt ? opt.hex : '#888';
              legacyLine += '<span class="hist-cor-badge"><span class="hist-cor-swatch" style="background:' + hex + '"></span>' + c.trim() + '</span> ';
            });
          }
        }
        svcList.push(legacyLine);
      }
      // ✅ FIX BADGE: estilos movidos para estilos.css (.hist-status-badge / .hist-item-desmarcado).
      // Tolerante a variações de status: 'excluido', 'excluído', 'cancelado', 'desmarcado'.
      var isDesmarcado = h._origem === 'historico' && isHistoricoDesmarcado(h, agendamentosAtivosMap);
      var statusBadge = isDesmarcado
        ? '<span class="hist-status-badge hist-status-desmarcado"><i class="fa-solid fa-ban"></i>Cliente desmarcado</span>'
        : '';
      var liClass = isDesmarcado ? ' class="hist-item-desmarcado"' : '';
      html += '<li' + liClass + '><div class="hist-item-top"><span class="hist-data">' + dataF + '</span>' + statusBadge + '</div><div class="hist-item-body">' + svcList.join('<br>') + '</div></li>';
    });
    html += '</ul>';
  }
  html += '</div>'; // fecha pane historico

  // Pane Pacotes (carregado sob demanda)
  html += '<div class="hist-tab-pane" data-hist-pane="pacotes" style="display:none">' +
    '<div id="pacotes-cliente-conteudo"><p style="color:var(--text-muted)">Carregando pacotes...</p></div>' +
    '</div>';

  conteudo.innerHTML = html;

  // Carrega pacotes do cliente
  try {
    var pacotes = await listarPacotesCliente(cliente.id);
    var box = document.getElementById('pacotes-cliente-conteudo');
    if (box) box.innerHTML = renderPacotesCliente(pacotes);
  } catch (e) {
    console.warn('[openHistorico] Erro carregando pacotes:', e);
    var box2 = document.getElementById('pacotes-cliente-conteudo');
    if (box2) box2.innerHTML = '<p style="color:var(--text-muted)">Não foi possível carregar os pacotes.</p>';
  }
}

/* ====== ABAS HISTÓRICO / PACOTES ====== */
function switchHistTab(btn, tab) {
  var modal = document.getElementById('modal-historico');
  if (!modal) return;
  var btns = modal.querySelectorAll('.hist-tab-btn');
  btns.forEach(function(b) { b.classList.toggle('active', b.getAttribute('data-hist-tab') === tab); });
  var panes = modal.querySelectorAll('.hist-tab-pane');
  panes.forEach(function(p) { p.style.display = (p.getAttribute('data-hist-pane') === tab) ? '' : 'none'; });
}

/* ====== PACOTES DO CLIENTE (aba no histórico) ====== */
async function listarPacotesCliente(clienteId) {
  if (!clienteId) return [];
  var tenantId = (typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : null;
  var q = supabaseClient
    .from('cliente_pacotes')
    .select('id, quantidade_total, quantidade_restante, preco_unitario, preco_total, data_inicio, data_expiracao, status, pacote_id, pacotes(nome, servico_id, servicos(nome))')
    .eq('cliente_id', clienteId)
    .order('data_expiracao', { ascending: true });
  if (tenantId) q = q.eq('tenant_id', tenantId);
  var resp = await q;
  if (resp.error) {
    console.warn('[listarPacotesCliente] erro:', resp.error);
    return [];
  }
  return resp.data || [];
}

function getStatusPacote(cp) {
  var hoje = pacoteTodayISO();
  var statusDb = String(cp.status || '').toLowerCase();
  var restante = Number(cp.quantidade_restante || 0);
  var total = Number(cp.quantidade_total || 0);
  if (statusDb === 'expirado' || (cp.data_expiracao && cp.data_expiracao < hoje)) {
    return { key: 'expirado', label: 'EXPIRADO', cls: 'status-expirado' };
  }
  if (statusDb === 'concluido' || restante <= 0) {
    return { key: 'concluido', label: 'CONCLUÍDO', cls: 'status-concluido' };
  }
  // Alerta: expira em < 5 dias
  if (cp.data_expiracao) {
    try {
      var d1 = new Date(cp.data_expiracao + 'T00:00:00');
      var d0 = new Date(hoje + 'T00:00:00');
      var diff = Math.ceil((d1 - d0) / (1000 * 60 * 60 * 24));
      if (diff >= 0 && diff <= 5) {
        return { key: 'alerta', label: 'EXPIRA EM BREVE', cls: 'status-alerta' };
      }
    } catch (e) {}
  }
  return { key: 'ativo', label: 'ATIVO', cls: 'status-ativo' };
}

function renderPacotesCliente(pacotes) {
  if (!pacotes || pacotes.length === 0) {
    return '<p style="color:var(--text-muted)">Este cliente ainda não possui pacotes.</p>';
  }
  // ✅ Render em estilo TEXTO (mesmo padrão do histórico — <ul class="historico-lista">)
  var html = '<ul class="historico-lista">';
  pacotes.forEach(function(cp) {
    var status = getStatusPacote(cp);
    var nomePacote = (cp.pacotes && cp.pacotes.nome) || 'Pacote';
    var nomeServico = (cp.pacotes && cp.pacotes.servicos && cp.pacotes.servicos.nome) || '-';
    var total = Number(cp.quantidade_total || 0);
    var restante = Number(cp.quantidade_restante || 0);
    var usados = Math.max(0, total - restante);
    var dataExp = cp.data_expiracao ? pacoteFormatDate(cp.data_expiracao) : '-';
    var badge = '<span class="hist-status-badge hist-pacote-badge ' + status.cls + '">' + status.label + '</span>';
    var linha = '<strong>' + pacoteEscapeHtml(nomePacote) + '</strong>'
      + ' — Serviço: ' + pacoteEscapeHtml(nomeServico)
      + '<br>Utilizados: <strong>' + usados + '/' + total + '</strong> (restam ' + restante + ')'
      + ' — Expira em: <strong>' + dataExp + '</strong>';
    html += '<li><div class="hist-item-top"><span class="hist-data"><i class="fa-solid fa-box"></i> Pacote</span>' + badge + '</div>'
         + '<div class="hist-item-body">' + linha + '</div></li>';
  });
  html += '</ul>';
  return html;
}

/* ===== PROFESSIONALS PAGE ===== */
function renderProfessionals() {
  var container = document.getElementById('professionals-grid');
  if (!container) return;
  container.innerHTML = '';

  // 🔒 REGRA: só renderiza profissionais visíveis (allProfissionais já vem filtrado
  // por loadProfissionais — exclui aqueles vinculados apenas a usuários inativos).
  // Iteramos sobre allProfissionais (não sobre o dict `professionals`, que pode conter
  // chaves "órfãs" de profissionais já removidos/inativados).
  var visiveis = allProfissionais || [];

  visiveis.forEach(function(p) {
    var name = p.nome;
    var card = document.createElement('div');
    card.className = 'professional-card';
    var svcs = professionals[name] || [];
    var services = svcs.map(function(s) {
      var dur = s.duracao ? s.duracao + 'min' : '';
      var preco = s.preco ? ' R$' + s.preco.toFixed(0) : '';
      return '<li><i class="fa-solid fa-scissors"></i>' + s.nome + (dur ? ' <span class="svc-dur">(' + dur + preco + ')</span>' : '') + '</li>';
    }).join('');
    var editBtn = '';
    if (isAdmin()) {
      editBtn = '<button class="btn-edit-prof" onclick="openModalEditarProfissional(\'' + name.replace(/'/g, "\\'") + '\')"><i class="fa-solid fa-pen"></i></button>';
    }
    var avatarHtml = getAvatarHtml(name, '');
    // Badge de vínculo (apenas se houver usuário ATIVO vinculado)
    var linkedUser = (allUsuarios || []).find(function(u) {
      return u.profissional_id === p.id && u.ativo !== false;
    });
    var linkedBadge = linkedUser ? '<span class="linked-badge" title="' + linkedUser.nome + '"><i class="fa-solid fa-link" style="font-size:0.55rem;opacity:0.7;"></i></span>' : '';
    card.innerHTML = '<div class="card-header">' + avatarHtml + '<div class="prof-info"><span class="name">' + name + '</span>' + linkedBadge + '</div>' + editBtn + '</div><ul class="services-list">' + services + '</ul>';
    container.appendChild(card);
  });

  if (visiveis.length === 0) {
    container.innerHTML = '<p style="color:var(--text-muted); text-align:center; padding: 40px;">Nenhum profissional cadastrado.</p>';
  }
}


/* ===== PROFISSIONAIS CRUD ===== */
var novoProfFotoFile = null;
var novoUserProfFotoFile = null;
var editProfFotoFile = null;
var editProfFotoRemoved = false;
var editingProfId = null;

function openModalCriarProfissional() {
  document.getElementById('novo-prof-nome').value = '';
  var telNovo = document.getElementById('novo-prof-telefone');
  if (telNovo) {
    // Reset COMPLETO ao abrir o modal: limpa qualquer valor herdado e reaplica máscara
    telNovo.value = '';
    try { maskTelefoneProf(telNovo); } catch(e){}
    // maskTelefoneProf já chama apply() -> input passa a exibir "+55 "
  }
  document.getElementById('novo-prof-avatar-preview').innerHTML = '';
  document.getElementById('novo-prof-avatar-preview').textContent = '?';
  novoProfFotoFile = null;
  var container = document.getElementById('novo-prof-servicos-list');
  container.innerHTML = '';
  allServicos.forEach(function(s) {
    var row = document.createElement('label');
    row.className = 'vincular-servico-item';
    row.innerHTML = '<input type="checkbox" value="' + s.id + '"> ' + s.nome + ' <span class="svc-dur">(R$' + parseFloat(s.preco).toFixed(0) + ' · ' + s.duracao + 'min)</span>';
    container.appendChild(row);
  });
  var feedback = document.getElementById('criar-prof-feedback');
  if (feedback) feedback.style.display = 'none';
  openModal('modal-criar-profissional');
}

function onNovoProfFotoChange(input) {
  if (input.files && input.files[0]) {
    novoProfFotoFile = input.files[0];
    var reader = new FileReader();
    reader.onload = function(e) {
      document.getElementById('novo-prof-avatar-preview').innerHTML = '<img src="' + e.target.result + '" alt="Foto">';
    };
    reader.readAsDataURL(input.files[0]);
  }
}


function onNovoUserProfFotoChange(input) {
  if (input.files && input.files[0]) {
    novoUserProfFotoFile = input.files[0];
    var reader = new FileReader();
    reader.onload = function(e) {
      document.getElementById('novo-user-prof-foto-preview').innerHTML = '<img src="' + e.target.result + '" alt="Foto">';
    };
    reader.readAsDataURL(input.files[0]);
  }
}

async function salvarNovoProfissional(e) {
  e.preventDefault();
  var nome = document.getElementById('novo-prof-nome').value.trim();
  var telEl = document.getElementById('novo-prof-telefone');
  var telefoneRaw = telEl ? telEl.value.trim() : '';
  var telefone = normalizeTelefoneBR(telefoneRaw);
  var feedback = document.getElementById('criar-prof-feedback');
  if (!nome) { feedback.style.display = 'block'; feedback.style.color = '#e74c3c'; feedback.textContent = 'Nome é obrigatório!'; return; }
  // Espera 12 (DDD+8 dígitos) ou 13 (DDD+9 dígitos) com prefixo 55
  if (!telefone || (telefone.length !== 12 && telefone.length !== 13)) {
    feedback.style.display = 'block'; feedback.style.color = '#e74c3c';
    feedback.textContent = 'Telefone inválido! Informe DDD + número.';
    return;
  }
  var exists = allProfissionais.find(function(p) { return p.nome.toLowerCase() === nome.toLowerCase(); });
  if (exists) { feedback.style.display = 'block'; feedback.style.color = '#e74c3c'; feedback.textContent = 'Já existe um profissional com este nome!'; return; }
  feedback.style.display = 'block'; feedback.style.color = 'var(--text-muted)'; feedback.textContent = 'Criando profissional...';
  var fotoUrl = '';
  if (novoProfFotoFile) { fotoUrl = await uploadProfFoto(novoProfFotoFile, nome); }
  var tenantId = getCurrentTenantId();
  var resp = await supabaseClient.from('profissionais').insert([{ nome: nome, telefone: telefone, foto_url: fotoUrl, tenant_id: tenantId }]).select();
  if (resp.error) { feedback.style.color = '#e74c3c'; feedback.textContent = 'Erro: ' + resp.error.message; return; }
  var novoProfId = resp.data[0].id;
  var checkboxes = document.querySelectorAll('#novo-prof-servicos-list input[type="checkbox"]:checked');
  var promises = [];
  checkboxes.forEach(function(cb) { promises.push(vincularServicoProfissional(novoProfId, cb.value)); });
  await Promise.all(promises);
  feedback.style.display = 'none';
  closeModal('modal-criar-profissional');
  showToast('Profissional criado com sucesso!');
  await loadProfissionais();
  await loadProfissionalServicos();
  renderProfessionals();
}

function openModalEditarProfissional(profNome) {
  var prof = allProfissionais.find(function(p) { return p.nome === profNome; });
  if (!prof) return;
  editingProfId = prof.id;
  editProfFotoFile = null;
  editProfFotoRemoved = false;
  document.getElementById('edit-prof-id').value = prof.id;
  document.getElementById('edit-prof-old-nome').value = prof.nome;
  document.getElementById('edit-prof-nome').value = prof.nome;
  var telEdit = document.getElementById('edit-prof-telefone');
  if (telEdit) {
    // Ao carregar, normaliza o que veio do banco (ex: formato antigo "(48) 91203-769") e exibe com +55
    telEdit.value = formatTelefoneProfDisplay(prof.telefone || '');
    try { maskTelefoneProf(telEdit); } catch(e){}
  }
  var avatarEl = document.getElementById('edit-prof-avatar-preview');
  if (prof.foto_url) { avatarEl.innerHTML = '<img src="' + prof.foto_url + '" alt="' + prof.nome + '">'; }
  else { avatarEl.innerHTML = ''; avatarEl.textContent = prof.nome.charAt(0).toUpperCase(); }
  var container = document.getElementById('vincular-servicos-list');
  container.innerHTML = '';
  var profSvcs = professionals[profNome] || [];
  var profSvcIds = profSvcs.map(function(s) { return s.id; });
  allServicos.forEach(function(s) {
    var checked = profSvcIds.indexOf(s.id) >= 0 ? 'checked' : '';
    var row = document.createElement('label');
    row.className = 'vincular-servico-item';
    row.innerHTML = '<input type="checkbox" value="' + s.id + '" ' + checked + '> ' + s.nome + ' <span class="svc-dur">(R$' + parseFloat(s.preco).toFixed(0) + ' · ' + s.duracao + 'min)</span>';
    container.appendChild(row);
  });
  openModal('modal-vincular-servicos');
}

function onEditProfFotoChange(input) {
  if (input.files && input.files[0]) {
    editProfFotoFile = input.files[0];
    editProfFotoRemoved = false;
    var reader = new FileReader();
    reader.onload = function(e) {
      document.getElementById('edit-prof-avatar-preview').innerHTML = '<img src="' + e.target.result + '" alt="Foto">';
    };
    reader.readAsDataURL(input.files[0]);
  }
}

function removerEditProfFoto() {
  editProfFotoFile = null;
  editProfFotoRemoved = true;
  var avatarEl = document.getElementById('edit-prof-avatar-preview');
  var nome = document.getElementById('edit-prof-nome').value || '?';
  avatarEl.innerHTML = '';
  avatarEl.textContent = nome.charAt(0).toUpperCase();
}

async function salvarEdicaoProfissional() {
  var id = document.getElementById('edit-prof-id').value;
  var oldNome = document.getElementById('edit-prof-old-nome').value;
  var novoNome = document.getElementById('edit-prof-nome').value.trim();
  var telEl = document.getElementById('edit-prof-telefone');
  var telefoneRaw = telEl ? telEl.value.trim() : '';
  var telefone = normalizeTelefoneBR(telefoneRaw);
  if (!novoNome) { showToast('Nome é obrigatório!'); return; }
  if (telefoneRaw && telefone && telefone.length !== 12 && telefone.length !== 13) {
    showToast('Telefone inválido! Informe DDD + número.'); return;
  }
  var updateData = { nome: novoNome, telefone: telefone };
  if (editProfFotoFile) { updateData.foto_url = await uploadProfFoto(editProfFotoFile, novoNome); }
  else if (editProfFotoRemoved) { updateData.foto_url = ''; }
  var resp = await supabaseClient.from('profissionais').update(updateData).eq('id', id);
  if (resp.error) { showToast('Erro: ' + resp.error.message); return; }
  if (oldNome !== novoNome) {
    // Agendamentos já usam profissional_id, não precisa atualizar nome
  }
  var checkboxes = document.querySelectorAll('#vincular-servicos-list input[type="checkbox"]');
  var profSvcs = professionals[oldNome] || [];
  var profSvcIds = profSvcs.map(function(s) { return s.id; });
  var promises = [];
  checkboxes.forEach(function(cb) {
    var svcId = cb.value;
    var wasLinked = profSvcIds.indexOf(svcId) >= 0;
    var isLinked = cb.checked;
    if (isLinked && !wasLinked) { promises.push(vincularServicoProfissional(id, svcId)); }
    else if (!isLinked && wasLinked) { promises.push(desvincularServicoProfissional(id, svcId)); }
  });
  await Promise.all(promises);
  closeModal('modal-vincular-servicos');
  showToast('Profissional atualizado!');
  await loadProfissionais();
  await loadProfissionalServicos();
  renderProfessionals();
}

function confirmarExcluirProfissional() { openModal('modal-confirmar-excluir-prof'); }

async function executarExcluirProfissional() {
  var id = document.getElementById('edit-prof-id').value;
  var nome = document.getElementById('edit-prof-old-nome').value;
  await supabaseClient.from('profissional_servicos').delete().eq('profissional_id', id);
  var resp = await supabaseClient.from('profissionais').delete().eq('id', id);
  if (resp.error) { showToast('Erro: ' + resp.error.message); closeModal('modal-confirmar-excluir-prof'); return; }
  closeModal('modal-confirmar-excluir-prof');
  closeModal('modal-vincular-servicos');
  showToast('Profissional excluído!');
  await loadProfissionais();
  await loadProfissionalServicos();
  renderProfessionals();
}


// ==== [Slotify] Helper cirúrgico de compressão local antes do upload ====
// Reduz dimensões (mantendo proporção, sem ampliar) e comprime via canvas.
// Não altera o File original. Retorna Blob no MIME solicitado ou null em falha.
function __slotifyResizeImageToBlob(file, maxW, maxH, mime, quality) {
  return new Promise(function(resolve){
    try {
      if (!file || !(file instanceof Blob)) return resolve(null);
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function(){
        try {
          var w = img.naturalWidth || img.width;
          var h = img.naturalHeight || img.height;
          if (!w || !h) { URL.revokeObjectURL(url); return resolve(null); }
          var scale = Math.min(1, (maxW||w)/w, (maxH||h)/h);
          var tw = Math.max(1, Math.round(w * scale));
          var th = Math.max(1, Math.round(h * scale));
          var canvas = document.createElement('canvas');
          canvas.width = tw; canvas.height = th;
          var ctx = canvas.getContext('2d');
          if (mime === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0,0,tw,th); }
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, tw, th);
          canvas.toBlob(function(blob){
            URL.revokeObjectURL(url);
            resolve(blob || null);
          }, mime || 'image/jpeg', (typeof quality === 'number' ? quality : 0.85));
        } catch(e){ try{URL.revokeObjectURL(url);}catch(_){} resolve(null); }
      };
      img.onerror = function(){ try{URL.revokeObjectURL(url);}catch(_){} resolve(null); };
      img.src = url;
    } catch(e){ resolve(null); }
  });
}

async function uploadProfFoto(file, profNome) {
  var fileExt = (file && file.name ? file.name.split('.').pop() : 'jpg');
  var uploadBody = file;
  var contentType = (file && file.type) || undefined;
  try {
    var _compressed = await __slotifyResizeImageToBlob(file, 512, 512, 'image/jpeg', 0.85);
    if (_compressed && _compressed.type === 'image/jpeg') {
      uploadBody = _compressed;
      contentType = 'image/jpeg';
      fileExt = 'jpg';
    } else {
      console.warn('[uploadProfFoto] compressão falhou, usando arquivo original');
    }
  } catch (_e) { console.warn('[uploadProfFoto] erro na compressão, usando arquivo original', _e); }
  var fileName = profNome.toLowerCase().replace(/\s+/g, '_') + '_' + Date.now() + '.' + fileExt;
  try {
    var _opts = { cacheControl: '31536000', upsert: true };
    if (contentType) _opts.contentType = contentType;
    var resp = await supabaseClient.storage.from('profissionais').upload(fileName, uploadBody, _opts);
    if (resp.error) { console.warn('Storage upload falhou:', resp.error.message); return await fileToDataUrl(file); }
    var urlResp = supabaseClient.storage.from('profissionais').getPublicUrl(fileName);
    return urlResp.data.publicUrl;
  } catch (err) { console.warn('Erro no upload:', err); return await fileToDataUrl(file); }
}

function fileToDataUrl(file) {
  return new Promise(function(resolve) {
    var reader = new FileReader();
    reader.onload = function(e) { resolve(e.target.result); };
    reader.readAsDataURL(file);
  });
}

/* ===== GERENCIAR SERVIÇOS ===== */
function openModalGerenciarServicos() { renderListaServicos(); openModal('modal-gerenciar-servicos'); }

function renderListaServicos() {
  var container = document.getElementById('lista-servicos-container');
  if (!container) return;
  container.innerHTML = '';
  allServicos.forEach(function(s) {
    var row = document.createElement('div');
    row.className = 'servico-crud-row';
    var temCores = coresPorServico[s.id] && (coresPorServico[s.id].base.length > 0 || coresPorServico[s.id].pigmento.length > 0);
    var coresBtn = '';
    if (isAdmin() && s.usa_cores) {
      var coresCount = temCores ? ' (' + ((coresPorServico[s.id] || {base:[], pigmento:[]}).base.length + (coresPorServico[s.id] || {base:[], pigmento:[]}).pigmento.length) + ')' : '';
      coresBtn = '<button class="btn-icon btn-cores-svc" onclick="openGerenciarCoresServico(\'' + s.id + '\')" title="Gerenciar cores"><i class="fa-solid fa-palette"></i>' + coresCount + '</button>';
    }
    row.innerHTML = '<span class="servico-crud-nome">' + s.nome + '</span><span class="servico-crud-info">R$' + parseFloat(s.preco).toFixed(0) + ' · ' + s.duracao + 'min</span><div class="servico-crud-actions">' + coresBtn + '<button class="btn-icon" onclick="openEditarServico(\'' + s.id + '\')"><i class="fa-solid fa-pen"></i></button><button class="btn-icon btn-danger" onclick="confirmarExcluirServico(\'' + s.id + '\')"><i class="fa-solid fa-trash"></i></button></div>';
    container.appendChild(row);
  });
}

function openCriarServico() {
  document.getElementById('svc-crud-id').value = '';
  document.getElementById('svc-crud-nome').value = '';
  document.getElementById('svc-crud-preco').value = '';
  document.getElementById('svc-crud-duracao').value = '';
  document.getElementById('svc-crud-usa-cores').checked = false;
  // 💰 Preço variável — reset
  var pvChk = document.getElementById('svc-crud-preco-variavel');
  if (pvChk) pvChk.checked = false;
  if (typeof renderVariacoesPreco === 'function') renderVariacoesPreco([]);
  if (typeof onTogglePrecoVariavel === 'function') onTogglePrecoVariavel();
  document.getElementById('modal-crud-servico-titulo').textContent = 'Novo Serviço';
  renderRecommendationsPicker(null); // Sem service_id ainda → mostra todos para futura associação após salvar
  openModal('modal-crud-servico');
}

function openEditarServico(id) {
  var svc = allServicos.find(function(s) { return s.id === id; });
  if (!svc) return;
  document.getElementById('svc-crud-id').value = svc.id;
  document.getElementById('svc-crud-nome').value = svc.nome;
  document.getElementById('svc-crud-preco').value = svc.preco;
  document.getElementById('svc-crud-duracao').value = svc.duracao;
  document.getElementById('svc-crud-usa-cores').checked = svc.usa_cores || false;
  // 💰 Preço variável — hidratar
  var pvChk = document.getElementById('svc-crud-preco-variavel');
  if (pvChk) pvChk.checked = !!svc.preco_variavel;
  if (typeof renderVariacoesPreco === 'function') renderVariacoesPreco(Array.isArray(svc.valores_sugeridos) ? svc.valores_sugeridos : []);
  if (typeof onTogglePrecoVariavel === 'function') onTogglePrecoVariavel();
  document.getElementById('modal-crud-servico-titulo').textContent = 'Editar Serviço';
  renderRecommendationsPicker(svc.id);
  openModal('modal-crud-servico');
}

async function salvarServicoCrud(e) {
  e.preventDefault();
  // 🔒 Trava contra duplo clique (que poderia gerar dois inserts simultâneos
  // e disparar a constraint de unicidade no banco).
  var submitBtn = (e.submitter) ? e.submitter
    : (e.target ? e.target.querySelector('button[type="submit"]') : null);
  if (submitBtn) {
    if (submitBtn.dataset.saving === '1') return;
    submitBtn.dataset.saving = '1';
    submitBtn.disabled = true;
  }
  var releaseBtn = function() {
    if (submitBtn) { submitBtn.dataset.saving = ''; submitBtn.disabled = false; }
  };

  var id = document.getElementById('svc-crud-id').value;
  var nome = document.getElementById('svc-crud-nome').value.trim();
  var precoRaw = document.getElementById('svc-crud-preco').value;
  var preco = parseFloat(precoRaw);
  var duracao = parseInt(document.getElementById('svc-crud-duracao').value);
  var usa_cores = document.getElementById('svc-crud-usa-cores').checked;
  // 💰 Preço variável — capturar e validar
  var __pvChk = document.getElementById('svc-crud-preco-variavel');
  var preco_variavel = !!(__pvChk && __pvChk.checked);
  var valores_sugeridos = (preco_variavel && typeof coletarVariacoesPreco === 'function') ? coletarVariacoesPreco() : [];
  if (preco_variavel && valores_sugeridos.length === 0) {
    showToast('Adicione pelo menos um valor para o preço variável.', 'error');
    releaseBtn(); return;
  }
  // 🎯 Quando preço variável está ativo, o campo "Preço (R$)" é ignorado.
  // Para manter retrocompatibilidade do campo NOT NULL `preco` no banco,
  // gravamos o menor valor das variações como preço base.
  if (preco_variavel) {
    preco = valores_sugeridos[0]; // já vem ordenado asc em coletarVariacoesPreco()
  }
  var recommendedIds = getSelectedRecommendationIds();
  if (!nome || isNaN(duracao)) { showToast('Preencha todos os campos!', 'error'); releaseBtn(); return; }
  if (!preco_variavel && isNaN(preco)) { showToast('Preencha o preço do serviço!', 'error'); releaseBtn(); return; }
  var savedId = id;
  var acao = id ? 'atualizar' : 'criar';
  var reusedExisting = false;

  if (id) {
    var ok = await editarServico(id, nome, preco, duracao, usa_cores, preco_variavel, valores_sugeridos);
    if (!ok) { showToast('Erro ao atualizar o serviço.', 'error'); releaseBtn(); return; }
  } else {
    var result = await criarServico(nome, preco, duracao, usa_cores, preco_variavel, valores_sugeridos);
    if (!result) { showToast('Erro ao criar o serviço.', 'error'); releaseBtn(); return; }
    if (result.error && !(result.data && result.data[0])) {
      showToast('Erro ao criar o serviço.', 'error'); releaseBtn(); return;
    }
    if (result.duplicated) {
      reusedExisting = true;
      showToast('Já existia um serviço com este nome — atualizando o serviço existente.', 'info');
    }
    // result.data é o array do .select(); pegar id do primeiro
    if (result && result.data && result.data[0]) savedId = result.data[0].id;
    if (!savedId) {
      showToast('Serviço salvo, mas não foi possível identificar o ID para vincular recomendações.', 'error');
      releaseBtn();
      return;
    }
    document.getElementById('svc-crud-id').value = savedId;
  }

  // Salvar recomendações vinculadas (após termos um id válido)
  if (savedId) {
    var recResult = await saveServiceRecommendations(savedId, recommendedIds);
    if (!recResult || !recResult.ok) {
      var fallbackMsg = acao === 'criar'
        ? 'Serviço criado, mas houve erro ao salvar as recomendações. Tente novamente.'
        : 'Erro ao salvar recomendações de serviços. Tente novamente.';
      showToast((recResult && recResult.error) ? recResult.error : fallbackMsg, 'error');
      releaseBtn();
      return;
    }
  }

  var successMsg;
  if (id) {
    successMsg = 'Serviço e recomendações atualizados com sucesso!';
  } else if (reusedExisting) {
    successMsg = 'Serviço já existente reutilizado e recomendações atualizadas!';
  } else {
    successMsg = 'Serviço e recomendações salvos com sucesso!';
  }
  showToast(successMsg, 'success');
  closeModal('modal-crud-servico');
  await loadServicos();
  await loadProfissionalServicos();
  renderListaServicos();
  renderProfessionals();
  releaseBtn();
}


/* ===== PREÇO VARIÁVEL — helpers do modal de serviço ===== */
function onTogglePrecoVariavel() {
  var chk = document.getElementById('svc-crud-preco-variavel');
  if (!chk) return;
  var on = chk.checked;
  var wrap = document.getElementById('svc-crud-variacoes-wrapper');
  if (wrap) wrap.style.display = on ? 'block' : 'none';
  // 🔁 Sincronizar campo "Preço (R$)" — quando preço variável está ativo,
  // o campo fixo não pode ser obrigatório nem editável (evita conflito de validação).
  var precoInp = document.getElementById('svc-crud-preco');
  var precoHint = document.getElementById('svc-crud-preco-hint');
  if (precoInp) {
    if (on) {
      precoInp.disabled = true;
      precoInp.removeAttribute('required');
      precoInp.value = '';
      precoInp.style.opacity = '0.55';
    } else {
      precoInp.disabled = false;
      precoInp.setAttribute('required', 'required');
      precoInp.style.opacity = '';
    }
  }
  if (precoHint) precoHint.style.display = on ? 'block' : 'none';
  if (on) {
    var list = document.getElementById('svc-crud-variacoes-list');
    if (list && list.children.length === 0) adicionarVariacaoPreco();
  }
}
window.onTogglePrecoVariavel = onTogglePrecoVariavel;

function renderVariacoesPreco(valores) {
  var list = document.getElementById('svc-crud-variacoes-list');
  if (!list) return;
  list.innerHTML = '';
  (valores || []).forEach(function(v) { adicionarVariacaoPreco(v); });
}
window.renderVariacoesPreco = renderVariacoesPreco;

function adicionarVariacaoPreco(valor) {
  var list = document.getElementById('svc-crud-variacoes-list');
  if (!list) return;
  var row = document.createElement('div');
  row.style.cssText = 'display:flex; gap:6px; align-items:center;';
  var inp = document.createElement('input');
  inp.type = 'number'; inp.className = 'svc-variacao-input';
  inp.step = '0.01'; inp.min = '0'; inp.placeholder = 'Ex: 100.00';
  if (valor != null && !isNaN(Number(valor))) inp.value = Number(valor);
  inp.style.cssText = 'flex:1; padding:8px 10px; border:1px solid var(--border); border-radius:8px; background:var(--surface-input); color:var(--text);';
  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'btn-icon btn-danger';
  btn.title = 'Remover'; btn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
  btn.onclick = function() { row.parentNode && row.parentNode.removeChild(row); };
  row.appendChild(inp); row.appendChild(btn);
  list.appendChild(row);
}
window.adicionarVariacaoPreco = adicionarVariacaoPreco;

function coletarVariacoesPreco() {
  var inputs = document.querySelectorAll('#svc-crud-variacoes-list .svc-variacao-input');
  var seen = {}, out = [];
  Array.prototype.forEach.call(inputs, function(inp) {
    var n = parseFloat(inp.value);
    if (isNaN(n) || n < 0) return;
    var key = n.toFixed(2);
    if (seen[key]) return;        // dedup
    seen[key] = 1;
    out.push(Number(key));
  });
  out.sort(function(a, b) { return a - b; });   // ordenação automática
  return out;
}
window.coletarVariacoesPreco = coletarVariacoesPreco;
/* ===== FIM PREÇO VARIÁVEL helpers ===== */


async function confirmarExcluirServico(id) {
  if (!confirm('Excluir este serviço?')) return;
  var ok = await excluirServico(id);
  if (!ok) { showToast('Erro!'); return; }
  showToast('Serviço removido!');
  await loadServicos();
  await loadProfissionalServicos();
  renderListaServicos();
  renderProfessionals();
}

/* ===== GERENCIAR CORES ===== */
var gerenciarCoresServicoId = null;

function openGerenciarCoresServico(servicoId) {
  gerenciarCoresServicoId = servicoId;
  var svc = allServicos.find(function(s) { return s.id === servicoId; });
  document.getElementById('cores-servico-nome').textContent = svc ? svc.nome : '';
  renderListaCoresServico();
  openModal('modal-gerenciar-cores');
}

function renderListaCoresServico() {
  var container = document.getElementById('cores-servico-container');
  if (!container || !gerenciarCoresServicoId) return;
  container.innerHTML = '';
  var cores = coresPorServico[gerenciarCoresServicoId] || { base: [], pigmento: [] };
  var baseHtml = '<div class="cores-section"><div class="cores-section-header"><h4><i class="fa-solid fa-droplet"></i> Base</h4><button class="btn-add-cor-small" onclick="openCriarCor(\'base\')"><i class="fa-solid fa-plus"></i> Nova base</button></div><div class="cores-list">';
  if (cores.base.length === 0) { baseHtml += '<p class="cores-empty">Nenhuma cor de base.</p>'; }
  else { cores.base.forEach(function(c) { baseHtml += '<div class="cor-crud-row"><div class="cor-crud-swatch" style="background:' + c.hex + '"></div><span class="cor-crud-nome">' + c.nome + '</span><span class="cor-crud-hex">' + c.hex + '</span><div class="cor-crud-actions"><button class="btn-icon" onclick="openEditarCor(\'' + c.id + '\')"><i class="fa-solid fa-pen"></i></button><button class="btn-icon btn-danger" onclick="confirmarExcluirCor(\'' + c.id + '\')"><i class="fa-solid fa-trash"></i></button></div></div>'; }); }
  baseHtml += '</div></div>';
  var pigHtml = '<div class="cores-section"><div class="cores-section-header"><h4><i class="fa-solid fa-palette"></i> Pigmentação</h4><button class="btn-add-cor-small" onclick="openCriarCor(\'pigmento\')"><i class="fa-solid fa-plus"></i> Nova pigmentação</button></div><div class="cores-list">';
  if (cores.pigmento.length === 0) { pigHtml += '<p class="cores-empty">Nenhuma cor de pigmentação.</p>'; }
  else { cores.pigmento.forEach(function(c) { pigHtml += '<div class="cor-crud-row"><div class="cor-crud-swatch" style="background:' + c.hex + '"></div><span class="cor-crud-nome">' + c.nome + '</span><span class="cor-crud-hex">' + c.hex + '</span><div class="cor-crud-actions"><button class="btn-icon" onclick="openEditarCor(\'' + c.id + '\')"><i class="fa-solid fa-pen"></i></button><button class="btn-icon btn-danger" onclick="confirmarExcluirCor(\'' + c.id + '\')"><i class="fa-solid fa-trash"></i></button></div></div>'; }); }
  pigHtml += '</div></div>';
  // Configuração de Quantidades
  var configHtml = '<div class="cores-section qtd-config-section" style="margin-top:16px"><div class="cores-section-header"><h4><i class="fa-solid fa-palette"></i> Quantidades por Cor</h4></div>';
  configHtml += '<p class="qtd-config-desc">Defina como as quantidades serão selecionadas no agendamento para cada tipo de cor deste serviço:</p>';
  var cfgBase = (corConfigPorServico[gerenciarCoresServicoId] || {}).base;
  var cfgPig = (corConfigPorServico[gerenciarCoresServicoId] || {}).pigmento;
  configHtml += '<div class="qtd-config-grid">';
  configHtml += renderCorConfigRow('base', cfgBase);
  configHtml += renderCorConfigRow('pigmento', cfgPig);
  configHtml += '</div>';
  configHtml += '<div class="qtd-config-footer"><div class="qtd-config-footer-left"><i class="fa-solid fa-sparkles"></i><div><div class="footer-title">Configuração de quantidades</div><div class="footer-desc">Salve as configurações de intervalo para aplicá-las no agendamento.</div></div></div><button type="button" class="btn-submit" onclick="salvarCorConfig()"><i class="fa-solid fa-check"></i> Salvar configuração</button></div>';
  configHtml += '</div>';
  container.innerHTML = baseHtml + pigHtml + configHtml;
  initQtdConfigState();
}

/* ===== DIRTY STATE para config de quantidades ===== */
var _qtdConfigInitialState = {};
var _qtdConfigDirty = false;

function _getQtdConfigCurrentState() {
  var state = {};
  ['base', 'pigmento'].forEach(function(tipo) {
    var prefix = 'cfg-' + tipo;
    var minEl = document.getElementById(prefix + '-min');
    var maxEl = document.getElementById(prefix + '-max');
    var stepEl = document.getElementById(prefix + '-step');
    var unidadeEl = document.getElementById(prefix + '-unidade');
    if (minEl && maxEl && stepEl && unidadeEl) {
      state[tipo] = {
        min: minEl.value,
        max: maxEl.value,
        step: stepEl.value,
        unidade: unidadeEl.value
      };
    }
  });
  return JSON.stringify(state);
}

function _checkQtdDirty() {
  var current = _getQtdConfigCurrentState();
  _qtdConfigDirty = (current !== JSON.stringify(_qtdConfigInitialState));
}

function _updateQtdPreview(tipo) {
  var prefix = 'cfg-' + tipo;
  var minEl = document.getElementById(prefix + '-min');
  var maxEl = document.getElementById(prefix + '-max');
  var stepEl = document.getElementById(prefix + '-step');
  var unidadeEl = document.getElementById(prefix + '-unidade');
  if (!minEl || !maxEl || !stepEl || !unidadeEl) return;
  var min = parseInt(minEl.value) || 0;
  var max = parseInt(maxEl.value) || 0;
  var step = parseInt(stepEl.value) || 1;
  var unidade = unidadeEl.value ? unidadeEl.value.trim() : 'g';
  var previewEl = document.getElementById(prefix + '-preview');
  var countEl = document.getElementById(prefix + '-count');
  if (!previewEl) return;
  if (step <= 0 || min > max || min <= 0) {
    previewEl.textContent = 'Parâmetros inválidos';
    if (countEl) countEl.textContent = '';
    return;
  }
  var total = Math.floor((max - min) / step) + 1;
  if (countEl) countEl.textContent = total + ' opções serão geradas';
  // Smart preview: show max 4 first + ... + last
  if (total <= 6) {
    var parts = [];
    for (var v = min; v <= max; v += step) parts.push(v + unidade);
    previewEl.textContent = parts.join(' • ');
  } else {
    var parts = [];
    for (var j = 0; j < 4; j++) parts.push((min + j * step) + unidade);
    parts.push('...');
    parts.push(max + unidade);
    previewEl.textContent = parts.join(' • ');
  }
}

function _onQtdFieldChange(tipo) {
  _checkQtdDirty();
  _updateQtdPreview(tipo);
}

function renderCorConfigRow(tipo, cfg) {
  var tipoLabel = tipo === 'base' ? 'Base' : 'Pigmentação';
  var min = cfg ? (cfg.qtd_min || 5) : (tipo === 'base' ? 5 : 1);
  var max = cfg ? (cfg.qtd_max || 120) : (tipo === 'base' ? 120 : 10);
  var step = cfg ? (cfg.qtd_step || 5) : (tipo === 'base' ? 5 : 1);
  var unidade = cfg ? (cfg.unidade || 'g') : 'g';
  var prefix = 'cfg-' + tipo;
  var icon = tipo === 'base' ? 'fa-droplet' : 'fa-pen-fancy';

  var html = '<div class="qtd-config-card">';
  // Header
  html += '<div class="qtd-config-card-header">';
  html += '<div class="qtd-config-card-header-left">';
  html += '<div class="qtd-config-card-icon"><i class="fa-solid ' + icon + '"></i></div>';
  html += '<div><div class="qtd-config-card-title">' + tipoLabel + '</div>';
  html += '<div class="qtd-config-card-subtitle">Configuração de quantidade</div></div>';
  html += '</div>';
  html += '<div class="qtd-config-toggle"><span>Ativo</span><button type="button" class="toggle-switch active" id="' + prefix + '-toggle" onclick="_toggleQtdCard(\'' + tipo + '\')"></button></div>';
  html += '</div>';
  // Type bar (visual)
  html += '<div class="qtd-config-type-bar">';
  html += '<div class="qtd-config-type-item active"><i class="fa-solid fa-chart-bar"></i> Intervalo</div>';
  
  
  html += '</div>';
  // Fields
  html += '<div class="qtd-config-fields" id="' + prefix + '-fields">';
  html += '<div class="qtd-config-field"><label>Mínimo</label><input type="number" id="' + prefix + '-min" value="' + min + '" oninput="_onQtdFieldChange(\'' + tipo + '\')"></div>';
  html += '<div class="qtd-config-field"><label>Máximo</label><input type="number" id="' + prefix + '-max" value="' + max + '" oninput="_onQtdFieldChange(\'' + tipo + '\')"></div>';
  html += '<div class="qtd-config-field"><label>Step</label><input type="number" id="' + prefix + '-step" value="' + step + '" oninput="_onQtdFieldChange(\'' + tipo + '\')"></div>';
  html += '<div class="qtd-config-field"><label>Unidade</label><select id="' + prefix + '-unidade" onchange="_onQtdFieldChange(\'' + tipo + '\')"><option value="g"' + (unidade === 'g' ? ' selected' : '') + '>g</option><option value="ml"' + (unidade === 'ml' ? ' selected' : '') + '>ml</option><option value="un"' + (unidade === 'un' ? ' selected' : '') + '>un</option></select></div>';
  html += '</div>';
  // Preview
  html += '<div class="qtd-preview-section" id="' + prefix + '-preview-section">';
  html += '<div class="qtd-preview-top"><span class="qtd-preview-badge"><i class="fa-solid fa-eye"></i> Prévia</span><span class="qtd-preview-count" id="' + prefix + '-count"></span></div>';
  html += '<div class="qtd-preview-box"><div class="qtd-preview-text" id="' + prefix + '-preview"></div></div>';
  html += '</div>';
  html += '</div>';
  return html;
}



function _toggleQtdCard(tipo) {
  var prefix = 'cfg-' + tipo;
  var btn = document.getElementById(prefix + '-toggle');
  var fields = document.getElementById(prefix + '-fields');
  var preview = document.getElementById(prefix + '-preview-section');
  if (!btn) return;
  var isActive = btn.classList.contains('active');
  if (isActive) {
    btn.classList.remove('active');
    if (fields) fields.classList.add('qtd-config-fields-disabled');
    if (preview) preview.style.opacity = '0.4';
  } else {
    btn.classList.add('active');
    if (fields) fields.classList.remove('qtd-config-fields-disabled');
    if (preview) preview.style.opacity = '1';
  }
  _checkQtdDirty();
}

function initQtdConfigState() {
  setTimeout(function() {
    _updateQtdPreview('base');
    _updateQtdPreview('pigmento');
    _qtdConfigInitialState = JSON.parse(_getQtdConfigCurrentState());
    _qtdConfigDirty = false;
  }, 50);
}

async function salvarCorConfig() {
  var tenantId = getCurrentTenantId();
  var servicoId = gerenciarCoresServicoId;

  for (var i = 0; i < 2; i++) {
    var tipo = i === 0 ? 'base' : 'pigmento';
    var prefix = 'cfg-' + tipo;
    var unidade = document.getElementById(prefix + '-unidade').value.trim() || 'g';
    var payload = {
      servico_id: servicoId,
      tipo: tipo,
      tipo_quantidade: 'intervalo',
      unidade: unidade,
      tenant_id: tenantId,
      updated_at: new Date().toISOString(),
      qtd_min: parseInt(document.getElementById(prefix + '-min').value) || 5,
      qtd_max: parseInt(document.getElementById(prefix + '-max').value) || 120,
      qtd_step: parseInt(document.getElementById(prefix + '-step').value) || 5,
      qtd_lista: []
    };
    var existing = (corConfigPorServico[servicoId] || {})[tipo];
    if (existing && existing.id) {
      var resp = await supabaseClient.from('servico_cor_config').update(payload).eq('id', existing.id);
      if (resp.error) { showToast('Erro ao salvar: ' + resp.error.message); return; }
    } else {
      payload.created_at = new Date().toISOString();
      var resp = await supabaseClient.from('servico_cor_config').insert([payload]);
      if (resp.error) { showToast('Erro ao salvar: ' + resp.error.message); return; }
    }
  }
  await loadCorConfig();
  _qtdConfigInitialState = JSON.parse(_getQtdConfigCurrentState());
  _qtdConfigDirty = false;
  showToast('Configuração salva!');
  renderListaCoresServico();
}

function tentarFecharModalCores() {
  _checkQtdDirty();
  if (_qtdConfigDirty) {
    openModal('modal-confirmar-descarte-qtd');
  } else {
    closeModal('modal-gerenciar-cores');
  }
}

function descartarAlteracoesQtd() {
  _qtdConfigDirty = false;
  closeModal('modal-confirmar-descarte-qtd');
  closeModal('modal-gerenciar-cores');
}

function continuarEditandoQtd() {
  closeModal('modal-confirmar-descarte-qtd');
}

var editingCorTipo = 'base';

function openCriarCor(tipo) {
  editingCorTipo = tipo;
  document.getElementById('cor-crud-id').value = '';
  document.getElementById('cor-crud-nome').value = '';
  document.getElementById('cor-crud-hex').value = '#888888';
  document.getElementById('cor-crud-picker').value = '#888888';
  document.getElementById('cor-crud-preview').style.background = '#888888';
  document.getElementById('modal-crud-cor-titulo').textContent = 'Nova Cor (' + (tipo === 'base' ? 'Base' : 'Pigmentação') + ')';
  openModal('modal-crud-cor');
}

function openEditarCor(corId) {
  var cor = null; var tipo = '';
  Object.keys(coresPorServico).forEach(function(sid) {
    coresPorServico[sid].base.forEach(function(c) { if (c.id === corId) { cor = c; tipo = 'base'; } });
    coresPorServico[sid].pigmento.forEach(function(c) { if (c.id === corId) { cor = c; tipo = 'pigmento'; } });
  });
  if (!cor) return;
  editingCorTipo = tipo;
  document.getElementById('cor-crud-id').value = cor.id;
  document.getElementById('cor-crud-nome').value = cor.nome;
  document.getElementById('cor-crud-hex').value = cor.hex;
  document.getElementById('cor-crud-picker').value = cor.hex;
  document.getElementById('cor-crud-preview').style.background = cor.hex;
  document.getElementById('modal-crud-cor-titulo').textContent = 'Editar Cor';
  openModal('modal-crud-cor');
}

function onCorPickerChange(picker) {
  document.getElementById('cor-crud-hex').value = picker.value;
  document.getElementById('cor-crud-preview').style.background = picker.value;
}
function onCorHexInput(input) {
  var hex = input.value.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(hex)) {
    document.getElementById('cor-crud-picker').value = hex;
    document.getElementById('cor-crud-preview').style.background = hex;
  }
}

async function salvarCorCrud(e) {
  e.preventDefault();
  var id = document.getElementById('cor-crud-id').value;
  var nome = document.getElementById('cor-crud-nome').value.trim();
  var hex = document.getElementById('cor-crud-hex').value.trim();
  if (!nome) { showToast('Nome obrigatório!'); return; }
  if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) { showToast('HEX inválido!'); return; }
  if (id) {
    var ok = await editarCor(id, nome, hex);
    if (!ok) { showToast('Erro!'); return; }
    showToast('Cor atualizada!');
  } else {
    var result = await criarCor(nome, hex, editingCorTipo, gerenciarCoresServicoId);
    if (!result) { showToast('Erro!'); return; }
    showToast('Cor criada!');
  }
  closeModal('modal-crud-cor');
  await loadCores();
  await loadCorConfig();
  renderListaCoresServico();
  renderListaServicos();
}

async function confirmarExcluirCor(corId) {
  if (!confirm('Excluir esta cor?')) return;
  var resultado = await excluirCor(corId);
  if (!resultado.ok) {
    var err = resultado.error || {};
    var code = err.code || '';
    var msg = String(err.message || '').toLowerCase();
    // 23503 = foreign_key_violation no Postgres; 409 Conflict no PostgREST
    var ehVinculo = code === '23503'
      || msg.indexOf('foreign key') !== -1
      || msg.indexOf('violates foreign key') !== -1
      || msg.indexOf('still referenced') !== -1
      || msg.indexOf('conflict') !== -1;
    if (ehVinculo) {
      showToast('Esta cor está sendo usada em agendamentos e não pode ser excluída.');
    } else {
      showToast('Não foi possível excluir a cor. Tente novamente.');
    }
    return;
  }
  showToast('Cor removida!');
  await loadCores();
  renderListaCoresServico();
  renderListaServicos();
}

function shouldCountHistoricoInDashboard(status) {
  var normalized = String(status || '').trim().toLowerCase();
  // Só histórico de atendimento efetivamente concluído entra no dashboard.
  // Exclusões/cancelamentos não são faturamento real e não devem contaminar as métricas.
  return normalized === 'concluido' || normalized === 'concluído' || normalized === 'finalizado' || normalized === 'atendido';
}

function getCalendarVisibleDateRange() {
  var start = new Date(currentYear, currentMonth, 1);
  var end = new Date(currentYear, currentMonth + 1, 0);
  return {
    start: formatDateInput(start),
    end: formatDateInput(end)
  };
}

function getCalendarVisibleAppointments(selectedProfId) {
  var range = getCalendarVisibleDateRange();
  return getAppointmentsForDashboard(selectedProfId, range);
}

/* ============================================================
   Versão genérica usada pelo Dashboard com filtros aplicados.
   Mantém EXATAMENTE a mesma regra de negócio de
   getCalendarVisibleAppointments — apenas permite passar um
   range customizado (datas escolhidas pelo usuário no filtro).
   ============================================================ */
function appointmentHasProfessionalId(a, profId, profNomeToId) {
  if (!a || !profId) return false;

  // Caminho principal: comparar por ID, que é estável e não depende de nome/capitalização.
  if (a.profissional_id && String(a.profissional_id) === String(profId)) return true;

  if (Array.isArray(a.servicos)) {
    var matchServicoPorId = a.servicos.some(function(s) {
      return s && s.profissional_id && String(s.profissional_id) === String(profId);
    });
    if (matchServicoPorId) return true;
  }

  // Fallback legado: alguns registros antigos podem ter só nome do profissional.
  var profs = getAppointmentProfessionals(a);
  return profs.some(function(nome) {
    return profNomeToId && profNomeToId[nome] && String(profNomeToId[nome]) === String(profId);
  });
}

function getAppointmentsForDashboard(selectedProfId, range) {
  if (!range || !range.start || !range.end) {
    range = getCalendarVisibleDateRange();
  }
  var profNomeToId = {};
  (allProfissionais || []).forEach(function(p) { profNomeToId[p.nome] = p.id; });

  return (appointments || []).filter(function(a) {
    if (!a || !a.data) return false;
    if (a.data < range.start || a.data > range.end) return false;

    // Regra de visibilidade por role:
    // - colaborador: só enxerga agendamentos onde APARECE como profissional
    //   (principal OU em qualquer serviço). Filtra por ID diretamente para não
    //   depender do estado mutável de activeFilters (chips da agenda).
    // - admin / master_admin: enxergam TUDO no dashboard, independentemente do
    //   estado dos chips da agenda. O refino fica apenas no select do dashboard.
    if (currentUser.role === 'colaborador') {
      var meuId = currentUser.profissionalId;
      var meuNome = currentUser.profissionalNome;
      if (!meuId && !meuNome) return false;

      var matchPorId = meuId && appointmentHasProfessionalId(a, meuId, profNomeToId);
      var profsDoAg = getAppointmentProfessionals(a);
      var matchPorNome = meuNome && profsDoAg.indexOf(meuNome) >= 0;
      if (!matchPorId && !matchPorNome) return false;
    }

    // Refino opcional do select do dashboard.
    if (selectedProfId && selectedProfId !== '__all__') {
      return appointmentHasProfessionalId(a, selectedProfId, profNomeToId);
    }

    return true;
  });
}

/* ===== DASHBOARD ===== */
/* ============================================================
   Estados de filtro do Dashboard (UX).
   - filtrosTemp:      o que o usuário está EDITANDO na UI.
   - filtrosAplicados: o que está REALMENTE filtrando os dados.
   Só viram iguais quando o usuário clica em "Aplicar".
   ============================================================ */
var filtrosTemp = { dataInicio: null, dataFim: null, profissionalId: null };
var filtrosAplicados = { dataInicio: null, dataFim: null, profissionalId: null };

function initDashboard() {
  var range = getCalendarVisibleDateRange();
  var dashInicio = document.getElementById('dash-inicio');
  var dashFim = document.getElementById('dash-fim');
  if (dashInicio) dashInicio.value = range.start;
  if (dashFim) dashFim.value = range.end;

  // Popula select de profissionais respeitando o role.
  // O dashboard espelha a agenda: o select apenas refina o que já está visível nela.
  populateDashProfSelect();

  // Inicializa AMBOS os estados com o mesmo valor, para que o primeiro load
  // já reflita o mês visível da agenda (comportamento anterior preservado).
  var selectEl = document.getElementById('dash-prof-select');
  var profIdInicial = selectEl ? selectEl.value : '__all__';
  filtrosTemp = { dataInicio: range.start, dataFim: range.end, profissionalId: profIdInicial };
  filtrosAplicados = { dataInicio: range.start, dataFim: range.end, profissionalId: profIdInicial };

  // Liga os listeners de "edição" (sem disparar fetch) e o botão Aplicar.
  bindDashFiltrosUI();

  loadDashboard();
}

/* ============================================================
   Liga os inputs de filtro à edição de filtrosTemp (sem fetch)
   e o botão "Aplicar" à promoção de filtrosTemp → filtrosAplicados.
   Idempotente: usa dataset.bound para não duplicar listeners.
   ============================================================ */
function bindDashFiltrosUI() {
  var dashInicio = document.getElementById('dash-inicio');
  var dashFim    = document.getElementById('dash-fim');
  var selectEl   = document.getElementById('dash-prof-select');

  if (dashInicio && !dashInicio.dataset.boundFiltro) {
    dashInicio.addEventListener('change', function(){ filtrosTemp.dataInicio = dashInicio.value || null; });
    dashInicio.addEventListener('input',  function(){ filtrosTemp.dataInicio = dashInicio.value || null; });
    dashInicio.dataset.boundFiltro = '1';
  }
  if (dashFim && !dashFim.dataset.boundFiltro) {
    dashFim.addEventListener('change', function(){ filtrosTemp.dataFim = dashFim.value || null; });
    dashFim.addEventListener('input',  function(){ filtrosTemp.dataFim = dashFim.value || null; });
    dashFim.dataset.boundFiltro = '1';
  }
  // O bind do select já existe em populateDashProfSelect, mas agora
  // ele NÃO dispara mais loadDashboard — apenas atualiza filtrosTemp.
  if (selectEl && !selectEl.dataset.boundFiltro) {
    selectEl.addEventListener('change', function(){ filtrosTemp.profissionalId = selectEl.value; });
    selectEl.dataset.boundFiltro = '1';
  }
}

/* ============================================================
   Chamado pelo botão "Aplicar". Promove filtrosTemp → filtrosAplicados
   e recarrega o dashboard.
   ============================================================ */
function aplicarFiltrosDashboard() {
  var dashInicio = document.getElementById('dash-inicio');
  var dashFim    = document.getElementById('dash-fim');
  var selectEl   = document.getElementById('dash-prof-select');

  // Garante que filtrosTemp reflete o estado atual da UI (caso o change
  // não tenha disparado, ex.: usuário digitou e clicou direto em Aplicar).
  if (dashInicio) filtrosTemp.dataInicio = dashInicio.value || null;
  if (dashFim)    filtrosTemp.dataFim    = dashFim.value || null;
  if (selectEl)   filtrosTemp.profissionalId = selectEl.value;

  // Validação simples: data fim não pode ser menor que data início
  if (filtrosTemp.dataInicio && filtrosTemp.dataFim && filtrosTemp.dataFim < filtrosTemp.dataInicio) {
    if (typeof showToast === 'function') showToast('Data fim não pode ser anterior à data início.', 'error');
    return;
  }

  filtrosAplicados = {
    dataInicio: filtrosTemp.dataInicio,
    dataFim: filtrosTemp.dataFim,
    profissionalId: filtrosTemp.profissionalId
  };

  loadDashboard();
}
// Expõe para o onclick="aplicarFiltrosDashboard()" do HTML
window.aplicarFiltrosDashboard = aplicarFiltrosDashboard;

function populateDashProfSelect() {
  var select = document.getElementById('dash-prof-select');
  if (!select) return;

  var isColab = currentUser.role === 'colaborador';
  var profs = (allProfissionais || []).slice();

  // Colaborador: só o profissional vinculado, select travado
  if (isColab) {
    select.innerHTML = '';
    var prof = profs.find(function(p) { return p.id === currentUser.profissionalId; });
    if (prof) {
      var opt = document.createElement('option');
      opt.value = prof.id;
      opt.textContent = prof.nome;
      select.appendChild(opt);
      select.value = prof.id;
    }
    select.disabled = true;
    select.title = 'Você só pode visualizar dados do seu profissional vinculado.';
  } else {
    // Admin / master_admin: lista completa + opção "Todos"
    select.disabled = false;
    select.title = '';
    select.innerHTML = '<option value="__all__">Todos os profissionais</option>';
    profs.forEach(function(p) {
      var opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.nome;
      select.appendChild(opt);
    });
    select.value = '__all__';
  }

  // IMPORTANTE: NÃO ligamos mais o change para chamar loadDashboard automaticamente.
  // A atualização agora só acontece ao clicar em "Aplicar".
  // O bind de filtrosTemp é feito em bindDashFiltrosUI().
}

async function loadDashboard() {
  // O dashboard usa SOMENTE filtrosAplicados (definidos em "Aplicar").
  // Os inputs da UI não são mais sobrescritos aqui, então o usuário pode
  // continuar editando livremente sem perder o que digitou.
  var fallback = getCalendarVisibleDateRange();
  var inicio = filtrosAplicados.dataInicio || fallback.start;
  var fim    = filtrosAplicados.dataFim    || fallback.end;
  var selectedProfId = filtrosAplicados.profissionalId || '__all__';

  if (currentUser.role === 'colaborador') {
    if (!currentUser.profissionalId) {
      showToast('Usuário sem profissional vinculado. Acesso ao dashboard bloqueado.', 'error');
      return;
    }
    selectedProfId = currentUser.profissionalId;
  }

  var profIdToNome = {};
  var profNomeToId = {};
  (allProfissionais || []).forEach(function(p) {
    profIdToNome[p.id] = p.nome;
    profNomeToId[p.nome] = p.id;
  });

  var appointmentsInRange = getAppointmentsForDashboard(selectedProfId, { start: inicio, end: fim });

  var totalAg = 0;
  var totalFaturamento = 0;
  var totalServicos = 0;
  var profData = {};
  var servicoCount = {};
  var clienteCount = {};
  var profHoraFat = {};
  // 📦 OPÇÃO A — Vendas de pacote são transações financeiras, NÃO atendimentos.
  // Coletadas separadamente para um card próprio "Pacotes Vendidos".
  var pacotesVendidos = {}; // { [svcNome]: { qtd, valor } }
  var totalPacotesVendidos = 0;
  var totalReceitaPacotes = 0;
  // Conta quantos usos de pacote (preço 0) cada serviço tem, para anotar no Top Serviços
  var usosPacotePorServico = {}; // { [svcNome]: qtd }

  if (selectedProfId === '__all__') {
    (activeFilters || []).forEach(function(nome) { profHoraFat[nome] = {}; });
  } else {
    var nomeFiltrado = profIdToNome[selectedProfId] || '';
    if (nomeFiltrado) profHoraFat[nomeFiltrado] = {};
  }

  // 🟢 CONCLUSÃO PERSISTIDA + 📦 VENDA DE PACOTE
  // Regras (alinhadas com atendimentos comuns):
  //  - SERVIÇOS EXECUTADOS só entram no faturamento se o agendamento estiver
  //    concluído NO BANCO (status='concluido') e não cancelado.
  //  - VENDAS DE PACOTE seguem A MESMA REGRA: só entram em Faturamento Total /
  //    Total Faturado / Recebido quando o agendamento estiver concluído.
  //    Enquanto Agendado/Aberto, o valor aparece apenas como PENDENTE
  //    (calculado pelo dashboard-pagamentos.js a partir do valor previsto vs
  //    pagamentos registrados) — exatamente como um atendimento comum.
  //  - Cancelados continuam excluídos.

  appointmentsInRange.forEach(function(a) {
    var cancelado = isAppointmentCancelled(a);
    if (cancelado) return; // cancelados nunca entram no dashboard

    var concluido = isAppointmentCompleted(a);

    // Sem conclusão, não entra no faturamento — nem serviço comum nem venda
    // de pacote. (O valor previsto vira "Pendente" no widget de pagamentos.)
    if (!concluido) return;

    var vendaItems = a._pacoteVendaItems || [];

    var hora = (a.hora || '').substring(0, 2);
    var clienteNomeDash = a.cliente || a.cliente_nome || '';
    var profsDoAgendamento = getAppointmentProfessionals(a);
    var profPrincipal = profsDoAgendamento[0] || a.profissional || '';

    // Métricas de atendimento (sempre que concluído, mesmo se for só venda
    // de pacote — o atendimento existiu).
    totalAg++;
    if (!clienteCount[clienteNomeDash]) clienteCount[clienteNomeDash] = { qtd: 0, usosPacote: 0 };
    clienteCount[clienteNomeDash].qtd++;
    if (!profData[profPrincipal]) profData[profPrincipal] = { atendimentos: 0, servicos: 0, faturamento: 0 };
    profData[profPrincipal].atendimentos++;

    var servicos = getAppointmentServicos(a);

    // ============================================================
    // 💰 PACOTE-FIX — RECEITA da VENDA de pacote
    // Só entra no faturamento quando o agendamento está CONCLUÍDO,
    // mesma regra dos atendimentos comuns. Antes da conclusão, aparece
    // apenas como Pendente (cálculo em dashboard-pagamentos.js).
    // ============================================================
    if (vendaItems.length > 0) {
      console.log('[dash] pacote_venda (concluído) em ag', a.id, '— itens:', vendaItems.length, 'total:', vendaItems.reduce(function(s,v){return s+(parseFloat(v.preco)||0);},0));
    }
    vendaItems.forEach(function(v) {
      var profNome = v.profissional || profPrincipal || '';
      var svcProfId = profNomeToId[profNome] || null;
      if (selectedProfId && selectedProfId !== '__all__'
          && svcProfId !== selectedProfId
          && profNomeToId[profPrincipal] !== selectedProfId) return;
      var precoVenda = parseFloat(v.preco) || 0;
      totalFaturamento += precoVenda;
      var nomePac = v.servico || 'Pacote';
      if (!pacotesVendidos[nomePac]) pacotesVendidos[nomePac] = { qtd: 0, valor: 0 };
      pacotesVendidos[nomePac].qtd++;
      pacotesVendidos[nomePac].valor += precoVenda;
      totalPacotesVendidos++;
      totalReceitaPacotes += precoVenda;
      // 💰 FIX (Cenário 2): a RECEITA da venda do pacote pertence ao profissional
      // que realizou o atendimento que originou a venda. Sem isso, o quadro
      // "Por Profissional" mostra R$ 0 enquanto o Dashboard principal mostra o valor.
      // Não incrementa atendimentos/servicos (venda é transação, não execução),
      // mas SOMA faturamento — base para cálculo de Comissão e Total a Receber.
      if (!profData[profNome]) profData[profNome] = { atendimentos: 0, servicos: 0, faturamento: 0 };
      profData[profNome].faturamento += precoVenda;
      if (profHoraFat[profNome]) {
        if (!profHoraFat[profNome][hora]) profHoraFat[profNome][hora] = 0;
        profHoraFat[profNome][hora] += precoVenda;
      }
    });

    if (!servicos || servicos.length === 0) return;

    servicos.forEach(function(s) {
      var profNome = s.profissional || profPrincipal || '';
      var svcProfId = s.profissional_id || profNomeToId[profNome] || null;

      if (selectedProfId && selectedProfId !== '__all__' && String(svcProfId || '') !== String(selectedProfId)) {
        return;
      }

      var svcNome = s.servico || '';
      // 🎯 PACOTE-FIX — CONSUMO de pacote NÃO gera receita por execução.
      // A receita já foi contabilizada na venda. Aqui só conta o serviço.
      var ehUsoPacote = (s.origem === 'pacote_uso') || !!s.cliente_pacote_id;
      var preco = ehUsoPacote ? 0 : (parseFloat(s.preco) || 0);

      if (!profData[profNome]) profData[profNome] = { atendimentos: 0, servicos: 0, faturamento: 0 };
      totalFaturamento += preco;
      totalServicos++;
      profData[profNome].servicos++;
      profData[profNome].faturamento += preco;

      if (profHoraFat[profNome]) {
        if (!profHoraFat[profNome][hora]) profHoraFat[profNome][hora] = 0;
        profHoraFat[profNome][hora] += preco;
      }

      if (svcNome) {
        if (!servicoCount[svcNome]) servicoCount[svcNome] = { qtd: 0, valor: 0 };
        servicoCount[svcNome].qtd++;
        servicoCount[svcNome].valor += preco;
        if (ehUsoPacote) {
          usosPacotePorServico[svcNome] = (usosPacotePorServico[svcNome] || 0) + 1;
          // 📦 Top Clientes: contabiliza usos de pacote por cliente
          if (clienteCount[clienteNomeDash]) {
            clienteCount[clienteNomeDash].usosPacote++;
          }
        }
      }
    });
  });

  var ticketMedio = totalAg > 0 ? totalFaturamento / totalAg : 0;
  document.getElementById('dash-total-ag').textContent = totalAg;
  document.getElementById('dash-ticket').textContent = formatCurrency(ticketMedio);
  document.getElementById('dash-total-servicos').textContent = totalServicos;
  document.getElementById('dash-faturamento').textContent = formatCurrency(totalFaturamento);

  // ===== Box: Divisão de comissões =====
  try { renderDashComissoes(profData, profNomeToId, totalFaturamento); } catch(e) { console.warn('[comissoes] render dash falhou', e); }

  renderLineChart(profHoraFat);

  var profTbody = document.getElementById('dash-prof-tbody');
  profTbody.innerHTML = '';

  // Feature flag: só exibe coluna "Comissões" se ativa em Configurações > Geral
  var comissoesAtivas = (typeof isFeatureComissoesAtiva === 'function') && isFeatureComissoesAtiva();

  // Mostra/esconde o <th> da coluna no cabeçalho
  document.querySelectorAll('.dash-prof-col-comissao').forEach(function(th){
    th.style.display = comissoesAtivas ? '' : 'none';
  });

  // Garante que o cache de % por profissional esteja carregado antes de calcular
  if (comissoesAtivas) {
    try { await loadComissoesCache(false); } catch(_) {}
  }

  // Coleta dos dados para renderizar também os CARDS MOBILE (sem alterar regra de negócio)
  var __profRows = [];

  Object.keys(profData).forEach(function(name) {
    if (!name) return;
    var d = profData[name];
    if ((d.atendimentos || 0) === 0 && (d.servicos || 0) === 0 && (d.faturamento || 0) === 0) return;

    var comissaoCell = '';
    var __comissaoValor = null;
    if (comissoesAtivas) {
      var profId = profNomeToId ? profNomeToId[name] : null;
      var c = (typeof getComissaoForProfId === 'function')
        ? getComissaoForProfId(profId)
        : { percentual_profissional: 50 };
      var pctProf = parseFloat(c && c.percentual_profissional);
      if (!isFinite(pctProf)) pctProf = 50; // default 50/50
      var comissaoProf = (parseFloat(d.faturamento) || 0) * (pctProf / 100);
      comissaoCell = '<td>' + formatCurrency(comissaoProf) + '</td>';
      __comissaoValor = comissaoProf;
    }

    profTbody.innerHTML +=
      '<tr><td>' + name + '</td>' +
      '<td>' + d.atendimentos + '</td>' +
      '<td>' + d.servicos + '</td>' +
      '<td>' + formatCurrency(d.faturamento) + '</td>' +
      comissaoCell +
      '</tr>';

    __profRows.push({
      nome: name,
      atendimentos: Number(d.atendimentos) || 0,
      servicos: Number(d.servicos) || 0,
      faturamento: parseFloat(d.faturamento) || 0,
      comissao: __comissaoValor
    });
  });

  // ===== Render dos CARDS MOBILE (somente layout; mostrado via CSS @media <=768px) =====
  try { renderDashProfCardsMobile(__profRows, comissoesAtivas); } catch(e) { console.warn('[dash mobile cards] falhou', e); }

  var svcArr = Object.keys(servicoCount).map(function(k) { return { nome: k, qtd: servicoCount[k].qtd, valor: servicoCount[k].valor }; });
  svcArr.sort(function(a, b) { return b.qtd - a.qtd; });
  var topSvc = document.getElementById('dash-top-servicos');
  topSvc.innerHTML = '';
  if (svcArr.length === 0) {
    topSvc.innerHTML = '<tr><td colspan="3" style="text-align:center;color:var(--text-muted);padding:16px;">Sem dados no mês visível da agenda</td></tr>';
  } else {
    svcArr.slice(0, 10).forEach(function(s) {
      // 📦 OPÇÃO A — Anota quantos atendimentos vieram de uso de pacote (R$ 0)
      var usos = usosPacotePorServico[s.nome] || 0;
      var qtdHtml = '<span class="dash-qtd-cell">'
        + '<span class="dash-qtd-num">' + s.qtd + '</span>'
        + (usos > 0
            ? '<span class="dash-pacote-uso-badge" title="Inclui ' + usos + ' uso(s) de pacote (sem receita por execução, já paga na venda)">📦 ' + usos + '</span>'
            : '')
        + '</span>';
      topSvc.innerHTML += '<tr><td>' + s.nome + '</td><td>' + qtdHtml + '</td><td>' + formatCurrency(s.valor) + '</td></tr>';
    });
  }

  // 📦 OPÇÃO A — Card "Pacotes Vendidos" (transações financeiras separadas)
  try { renderDashPacotesVendidos(pacotesVendidos, totalPacotesVendidos, totalReceitaPacotes); } catch(e) { console.warn('[dash pacotes vendidos] falhou', e); }

  var topCli = document.getElementById('dash-top-clientes');
  if (topCli) {
    topCli.innerHTML = '';
    var cliArr = Object.keys(clienteCount)
      .filter(function(nome) { return nome && nome.trim() !== ''; })
      .map(function(nome) {
        return { nome: nome, qtd: clienteCount[nome].qtd, usosPacote: clienteCount[nome].usosPacote || 0 };
      });
    cliArr.sort(function(a, b) { return b.qtd - a.qtd; });
    if (cliArr.length === 0) {
      topCli.innerHTML = '<tr><td colspan="2" style="text-align:center;color:var(--text-muted);padding:16px;">Sem dados no mês visível da agenda</td></tr>';
    } else {
      cliArr.slice(0, 10).forEach(function(c) {
        var qtdHtml = '<span class="dash-qtd-cell">'
          + '<span class="dash-qtd-num">' + c.qtd + '</span>'
          + (c.usosPacote > 0
              ? '<span class="dash-pacote-uso-badge" title="' + c.usosPacote + ' atendimento(s) via uso de pacote">📦 ' + c.usosPacote + '</span>'
              : '')
          + '</span>';
        topCli.innerHTML += '<tr><td>' + c.nome + '</td><td>' + qtdHtml + '</td></tr>';
      });
    }
  }
}

// ============================================================
// 📦 OPÇÃO A — DASHBOARD: Card "Pacotes Vendidos"
// Vendas de pacote são transações financeiras (entram no Faturamento Total),
// mas NÃO são atendimentos — então saem do Top Serviços e do Por Profissional
// e ganham um card próprio injetado dinamicamente ao lado do Top Serviços.
// ============================================================
function renderDashPacotesVendidos(pacotes, totalQtd, totalReceita) {
  var pacArr = Object.keys(pacotes || {}).map(function(k) {
    return { nome: k, qtd: pacotes[k].qtd, valor: pacotes[k].valor };
  });
  pacArr.sort(function(a, b) { return b.valor - a.valor; });

  var card = document.getElementById('dash-card-pacotes-vendidos');
  var topSvcTbody = document.getElementById('dash-top-servicos');
  if (!topSvcTbody) return;
  // Sobe até o container do card "Top Serviços" para inserir o novo card ao lado
  var topSvcCard = topSvcTbody.closest('.dash-card, .card, section');
  if (!topSvcCard) {
    // fallback: pega o pai mais próximo razoável
    topSvcCard = topSvcTbody.parentNode && topSvcTbody.parentNode.parentNode;
  }
  if (!topSvcCard || !topSvcCard.parentNode) return;

  if (!card) {
    card = document.createElement('div');
    card.id = 'dash-card-pacotes-vendidos';
    card.className = topSvcCard.className || '';
    card.classList.add('dash-card-pacotes-vendidos');
    topSvcCard.parentNode.insertBefore(card, topSvcCard.nextSibling);
  }

  if (pacArr.length === 0) {
    card.style.display = 'none';
    card.innerHTML = '';
    return;
  }
  card.style.display = '';

  var rows = pacArr.map(function(p) {
    return '<tr><td>' + p.nome + '</td><td>' + p.qtd + '</td><td>' + formatCurrency(p.valor) + '</td></tr>';
  }).join('');

  card.innerHTML =
    '<div class="dash-pacotes-header">' +
      '<h3>📦 Pacotes Vendidos</h3>' +
      '<div class="dash-pacotes-resumo">' +
        '<span class="dash-pacotes-qtd">' + totalQtd + ' venda' + (totalQtd === 1 ? '' : 's') + '</span>' +
        '<span class="dash-pacotes-receita">' + formatCurrency(totalReceita) + '</span>' +
      '</div>' +
    '</div>' +
    '<div class="dash-pacotes-hint">Vendas geram receita mas não contam como atendimento. O uso aparece em "Top Serviços" marcado com 📦.</div>' +
    '<table class="dash-pacotes-table"><thead><tr><th>Pacote</th><th>Qtd</th><th>Receita</th></tr></thead><tbody>' +
    rows +
    '</tbody></table>';
}

function renderLineChart(profHoraFat) {
  var chartDiv = document.getElementById('dash-chart-horarios');
  if (!chartDiv) return;
  var allHours = [];
  Object.keys(profHoraFat).forEach(function(prof) {
    Object.keys(profHoraFat[prof]).forEach(function(h) {
      if (allHours.indexOf(h) === -1) allHours.push(h);
    });
  });
  allHours.sort();
  if (allHours.length === 0) { chartDiv.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:40px 0;">Sem dados</p>'; return; }
  var maxVal = 0;
  Object.keys(profHoraFat).forEach(function(prof) { allHours.forEach(function(h) { var v = profHoraFat[prof][h] || 0; if (v > maxVal) maxVal = v; }); });
  if (maxVal === 0) maxVal = 100;
  var width = 800, height = 280, padLeft = 80, padRight = 20, padTop = 20, padBottom = 40;
  var chartW = width - padLeft - padRight, chartH = height - padTop - padBottom;
  var legendHtml = '<div class="dash-chart-legend">';
  Object.keys(profHoraFat).forEach(function(name) { legendHtml += '<div class="dash-legend-item"><div class="dash-legend-dot" style="background:' + (profColors[name] || '#888') + '"></div>' + name + '</div>'; });
  legendHtml += '</div>';
  var svg = '<svg class="dash-chart-svg" viewBox="0 0 ' + width + ' ' + height + '" preserveAspectRatio="xMidYMid meet">';
  for (var yi = 0; yi <= 5; yi++) {
    var yVal = (maxVal / 5) * yi;
    var yPos = padTop + chartH - (yi / 5) * chartH;
    svg += '<line x1="' + padLeft + '" y1="' + yPos + '" x2="' + (width - padRight) + '" y2="' + yPos + '" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>';
    svg += '<text x="' + (padLeft - 8) + '" y="' + (yPos + 4) + '" text-anchor="end" fill="#888" font-size="11" font-family="Inter, sans-serif">' + formatCurrencyShort(yVal) + '</text>';
  }
  allHours.forEach(function(h, i) {
    var x = padLeft + (i / (allHours.length - 1 || 1)) * chartW;
    svg += '<text x="' + x + '" y="' + (height - 8) + '" text-anchor="middle" fill="#888" font-size="11" font-family="Inter, sans-serif">' + h + 'H</text>';
  });
  Object.keys(profHoraFat).forEach(function(name) {
    var color = profColors[name] || '#888';
    var points = [];
    allHours.forEach(function(h, i) {
      var val = (profHoraFat[name] && profHoraFat[name][h]) || 0;
      var x = padLeft + (i / (allHours.length - 1 || 1)) * chartW;
      var y = padTop + chartH - (val / maxVal) * chartH;
      points.push({ x: x, y: y, val: val });
    });
    if (points.length > 1) {
      var pathD = 'M' + points[0].x + ',' + points[0].y;
      for (var pi = 1; pi < points.length; pi++) {
        var prev = points[pi - 1], curr = points[pi];
        var cpx = (prev.x + curr.x) / 2;
        pathD += ' C' + cpx + ',' + prev.y + ' ' + cpx + ',' + curr.y + ' ' + curr.x + ',' + curr.y;
      }
      svg += '<path d="' + pathD + '" fill="none" stroke="' + color + '" stroke-width="2.5" stroke-linecap="round"/>';
    }
    points.forEach(function(p) { if (p.val > 0) svg += '<circle cx="' + p.x + '" cy="' + p.y + '" r="5" fill="' + color + '" stroke="#141414" stroke-width="2"/>'; });
  });
  svg += '</svg>';
  chartDiv.innerHTML = legendHtml + '<div class="dash-chart-canvas">' + svg + '</div>';
}

function formatCurrency(val) { return 'R$ ' + val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function formatCurrencyShort(val) {
  if (val >= 1000) return 'R$ ' + (val / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 1 }) + 'k';
  return 'R$ ' + val.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

/* ===== MODAL ===== */
function openModal(id) { document.getElementById(id).classList.add('active'); document.body.style.overflow = 'hidden'; }
function closeModal(id) { document.getElementById(id).classList.remove('active'); var anyOpen = document.querySelector('.modal-overlay.active'); if (!anyOpen) document.body.style.overflow = ''; }

/* ===== TOAST (top-center, verde sucesso / vermelho erro) ===== */
(function ensureToastStyles() {
  if (document.getElementById('bs-toast-styles')) return;
  var style = document.createElement('style');
  style.id = 'bs-toast-styles';
  style.textContent = ''
    + '.toast{position:fixed !important;top:24px !important;left:50% !important;transform:translateX(-50%) translateY(-20px) !important;'
    + 'background:#16A34A !important;background-color:#16A34A !important;color:#fff !important;padding:12px 20px !important;border-radius:10px !important;font-size:0.9rem !important;'
    + 'font-weight:500 !important;box-shadow:0 10px 30px rgba(0,0,0,0.25) !important;display:flex !important;align-items:center !important;'
    + 'gap:10px !important;z-index:99999 !important;opacity:0 !important;transition:opacity .25s ease, transform .25s ease !important;'
    + 'max-width:calc(100vw - 32px) !important;font-family:inherit !important;border:none !important;outline:none !important;'
    + 'background-image:none !important;}'
    + '.toast.show{opacity:1 !important;transform:translateX(-50%) translateY(0) !important;}'
    + '.toast.toast-success{background:#16A34A !important;background-color:#16A34A !important;color:#fff !important;}'
    + '.toast.toast-error{background:#DC2626 !important;background-color:#DC2626 !important;color:#fff !important;}'
    + '.toast.toast-warning{background:#E67E22 !important;background-color:#E67E22 !important;color:#fff !important;}'
    + '.toast.toast-info{background:#3B82F6 !important;background-color:#3B82F6 !important;color:#fff !important;}'
    + '.toast i,.toast span{color:#fff !important;fill:#fff !important;}'
    + '.toast i{font-size:1.05rem !important;}';
  (document.head || document.documentElement).appendChild(style);
})();

function showToast(msg, type) {
  type = type || 'success';
  var existing = document.querySelector('.toast');
  if (existing) existing.remove();

  var colors = {
    success: { bg: '#16a34a', icon: 'fa-circle-check' },
    error:   { bg: '#dc2626', icon: 'fa-circle-xmark' },
    warning: { bg: '#d97706', icon: 'fa-triangle-exclamation' },
    info:    { bg: '#2563eb', icon: 'fa-circle-info' }
  };
  var conf = colors[type] || colors.success;

  var div = document.createElement('div');
  div.className = 'toast toast-' + type;
  // Estilos inline para garantir aparência correta mesmo com CSS legado em cache
  div.style.cssText = [
    'position:fixed',
    'top:24px',
    'left:50%',
    'transform:translateX(-50%) translateY(-20px)',
    'background:' + conf.bg,
    'color:#ffffff',
    'border:none',
    'border-radius:10px',
    'padding:14px 22px',
    'display:flex',
    'align-items:center',
    'gap:10px',
    'font-size:0.95rem',
    'font-weight:500',
    'z-index:99999',
    'opacity:0',
    'pointer-events:none',
    'transition:opacity 0.25s ease, transform 0.25s ease',
    'box-shadow:0 10px 30px rgba(0,0,0,0.18)',
    'max-width:calc(100vw - 32px)'
  ].join(';') + ';';

  div.setAttribute('role', 'status');
  div.setAttribute('aria-live', type === 'error' ? 'assertive' : 'polite');
  div.innerHTML = '<i class="fa-solid ' + conf.icon + '" style="color:#ffffff;font-size:1.2rem;"></i>' +
                  '<span style="color:#ffffff;">' + escapeHtmlSafe(msg) + '</span>';

  document.body.appendChild(div);
  requestAnimationFrame(function() {
    div.style.opacity = '1';
    div.style.transform = 'translateX(-50%) translateY(0)';
    div.style.pointerEvents = 'auto';
    div.classList.add('show');
  });
  setTimeout(function() {
    div.style.opacity = '0';
    div.style.transform = 'translateX(-50%) translateY(-20px)';
    div.classList.remove('show');
    setTimeout(function() { div.remove(); }, 300);
  }, 3000);
}

/* ===== SOM DE NOTIFICAÇÃO (novo agendamento via realtime) =====
   - Lazy init: só cria o Audio na primeira chamada (evita custo no boot)
   - Debounce de 1.5s: vários eventos seguidos não disparam vários sons
   - play() pode ser bloqueado pelo browser até o usuário interagir;
     usamos catch silencioso para não poluir o console. */
var __appointmentAudio = null;
var __lastAppointmentSoundAt = 0;
function playAppointmentSound() {
  var now = Date.now();
  if (now - __lastAppointmentSoundAt < 1500) return; // debounce
  __lastAppointmentSoundAt = now;
  try {
    if (!__appointmentAudio) {
      __appointmentAudio = new Audio(window.__beautyAssetUrl ? window.__beautyAssetUrl('sounds/appointment.mp3') : '/sounds/appointment.mp3');
      __appointmentAudio.volume = 0.5;
      __appointmentAudio.preload = 'auto';
    }
    __appointmentAudio.currentTime = 0;
    var p = __appointmentAudio.play();
    if (p && typeof p.catch === 'function') p.catch(function(err){ console.warn('[som] play bloqueado/falhou:', err && (err.name || err.message)); });
  } catch (err) {
    console.warn('[som] erro ao tocar confirmação:', err && (err.name || err.message));
  }
}
function playAppointmentSoundDebounced() {
  playAppointmentSound();
}
window.playAppointmentSound = playAppointmentSound;
window.playAppointmentSoundDebounced = playAppointmentSoundDebounced;

/* ===== UTILS ===== */
function pad(n) { return n < 10 ? '0' + n : '' + n; }
function formatDateInput(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

/* ===== CONFIGURAÇÕES ===== */
var allUsuarios = [];
var currentAuthUser = null;
var currentUsuarioDb = null;

async function initConfiguracoes() {
  // A aba Geral precisa ser resiliente: ela não pode depender de qualquer
  // outra consulta da tela de configurações. Renderiza primeiro com defaults
  // e só depois tenta atualizar dados remotos.
  try { if (typeof renderHorarioSemanalUI === 'function') renderHorarioSemanalUI(); } catch (e) { console.error('[config] renderHorarioSemanalUI falhou:', e); }
  try { if (typeof renderResumoHorarioComercial === 'function') renderResumoHorarioComercial(); } catch (e) { console.error('[config] renderResumoHorarioComercial falhou:', e); }
  try { if (typeof aplicarFeatureFlagComissoes === 'function') aplicarFeatureFlagComissoes(); } catch (e) { console.error('[config] aplicarFeatureFlagComissoes falhou:', e); }

  try {
    var sessionResp = await supabaseClient.auth.getSession();
    if (sessionResp.data.session) { currentAuthUser = sessionResp.data.session.user; }
  } catch (e) {
    console.error('[config] erro ao obter sessão:', e);
  }

  try { await loadCurrentUsuario(); } catch (e) { console.error('[config] loadCurrentUsuario falhou:', e); }
  try { renderMeuPerfil(); } catch (e) { console.error('[config] renderMeuPerfil falhou:', e); }

  try {
    var tabUsuarios = document.querySelector('.config-tab[data-config-tab="usuarios"]');
    if (tabUsuarios) { tabUsuarios.style.display = isAdmin() ? '' : 'none'; }

    document.querySelectorAll('.master-only-tab').forEach(function(el) {
      el.style.display = isMasterAdmin() ? '' : 'none';
    });
    document.querySelectorAll('.master-only-panel').forEach(function(el) {
      el.style.display = isMasterAdmin() ? '' : 'none';
    });
  } catch (e) {
    console.error('[config] erro ao aplicar permissões visuais:', e);
  }

  if (isAdmin()) {
    try { await loadUsuarios(); renderUsuarios(); } catch (e) { console.error('[config] usuários falhou:', e); }
  }

  try { if (typeof renderHorarioSemanalUI === 'function') renderHorarioSemanalUI(); } catch (e) { console.error('[config] render final horário falhou:', e); }
  if (typeof carregarConfigGeral === 'function') {
    try { await carregarConfigGeral(); } catch (e) { console.error('[config] carregarConfigGeral falhou:', e); }
  }
  try { if (typeof aplicarFeatureFlagComissoes === 'function') aplicarFeatureFlagComissoes(); } catch (e) { console.error('[config] feature flag comissões falhou:', e); }
}

async function loadCurrentUsuario() {
  if (!currentAuthUser) return;
  var resp = await supabaseClient.from('usuarios').select('*').eq('id', currentAuthUser.id).maybeSingle();
  if (resp.data) { currentUsuarioDb = resp.data; }
}

async function loadUsuarios() {
  var tenantId = getCurrentTenantId();
  var query = supabaseClient.from('usuarios').select('*').order('created_at');
  if (tenantId) query = query.eq('tenant_id', tenantId);
  var resp = await query;
  if (resp.error) { console.error('Erro usuarios:', resp.error); return; }
  allUsuarios = resp.data || [];

  // Enriquecer com roles do banco
  for (var i = 0; i < allUsuarios.length; i++) {
    var roleResp = await supabaseClient.from('user_roles').select('role, tenant_id').eq('user_id', allUsuarios[i].id);
    allUsuarios[i].role = resolveUserRoleRows(roleResp.data || [], tenantId);
  }
}

function renderMeuPerfil() {
  if (currentUsuarioDb) {
    document.getElementById('perfil-nome').value = currentUsuarioDb.nome || '';
    document.getElementById('perfil-email').value = currentUsuarioDb.email || '';
  } else if (currentAuthUser) {
    document.getElementById('perfil-email').value = currentAuthUser.email || '';
  }
}

/* ===== Filtros de Usuários (Configurações) ===== */
/* Estado de inativo agora vem do banco: usuarios.ativo (boolean). */
function isUsuarioInactiveMock(user) {
  if (!user) return false;
  return user.ativo === false;
}


function getUsuariosFilterState() {
  var searchEl = document.getElementById('users-filter-search-input');
  var permEl   = document.getElementById('users-filter-permissao-select');
  var inactEl  = document.getElementById('users-filter-show-inactive');
  return {
    search: searchEl ? searchEl.value.trim().toLowerCase() : '',
    permissao: permEl ? permEl.value : 'todos',
    showInactive: inactEl ? !!inactEl.checked : false
  };
}

function onUsuariosFilterChange() {
  renderUsuarios();
}

function renderUsuarios() {
  var tbody = document.getElementById('usuarios-tbody');
  var cardsContainer = document.getElementById('usuarios-cards');
  var badgeAtivos = document.getElementById('users-count-ativos');
  var badgeInativos = document.getElementById('users-count-inativos');
  if (!tbody || !cardsContainer) return;

  tbody.innerHTML = '';
  cardsContainer.innerHTML = '';

  // 1) Anota inativo em cada usuário (mock)
  var enriched = (allUsuarios || []).map(function(u) {
    return Object.assign({}, u, { _inactive: isUsuarioInactiveMock(u) });
  });

  // 2) Contagem GERAL (não filtrada)
  var totalAtivos = 0, totalInativos = 0;
  enriched.forEach(function(u) {
    if (u._inactive) totalInativos++; else totalAtivos++;
  });
  if (badgeAtivos)   badgeAtivos.textContent   = totalAtivos + ' ativos';
  if (badgeInativos) badgeInativos.textContent = totalInativos + ' inativos';

  // 3) Aplica filtros: busca → permissão → flag inativos
  var f = getUsuariosFilterState();
  var filtered = enriched
    .filter(function(u) {
      if (!f.search) return true;
      var nome  = (u.nome  || '').toLowerCase();
      var email = (u.email || '').toLowerCase();
      return nome.indexOf(f.search) !== -1 || email.indexOf(f.search) !== -1;
    })
    .filter(function(u) {
      if (f.permissao === 'todos') return true;
      return u.role === f.permissao;
    })
    .filter(function(u) {
      if (f.showInactive) return true;
      return !u._inactive;
    });

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr class="users-empty-row"><td colspan="4">Nenhum usuário encontrado.</td></tr>';
    cardsContainer.innerHTML = '<div class="user-card" style="text-align:center;color:var(--text-muted);font-style:italic;">Nenhum usuário encontrado.</div>';
    return;
  }

  filtered.forEach(function(u) {
    var roleBadge = '<span class="role-badge ' + u.role + '">' + u.role + '</span>';
    var profBadge = u.profissional_id
      ? ' <span class="role-badge" style="background:rgba(72,187,120,0.15);color:#48bb78;font-size:0.7rem;padding:2px 6px;"><i class=\'fa-solid fa-link\' style=\'font-size:0.6rem;\'></i></span>'
      : '';
    var inactiveTag = u._inactive ? ' <span class="user-inactive-tag">Inativo</span>' : '';

    var toggleLabel = u._inactive ? 'Ativar usuário' : 'Inativar usuário';
    var toggleActiveClass = u._inactive ? '' : ' is-active';
    var toggleHtml =
      '<button type="button" class="user-toggle-switch' + toggleActiveClass + '" ' +
        'title="' + toggleLabel + '" aria-label="' + toggleLabel + '" ' +
        'onclick="toggleUsuarioAtivo(\x27' + u.id + '\x27)">' +
        '<span class="track"></span><span class="thumb"></span>' +
      '</button>';
    var actions =
      '<div class="servico-crud-actions">' +
        '<button class="btn-icon" title="Editar" onclick="openEditarUsuario(\x27' + u.id + '\x27)"><i class="fa-solid fa-pen"></i></button>' +
        toggleHtml +
      '</div>';

    var tr = document.createElement('tr');
    tr.innerHTML =
      '<td>' + (u.nome || '') + inactiveTag + '</td>' +
      '<td>' + (u.email || '') + '</td>' +
      '<td>' + roleBadge + profBadge + '</td>' +
      '<td>' + actions + '</td>';
    tbody.appendChild(tr);

    var card = document.createElement('div');
    card.className = 'user-card';
    card.innerHTML =
      '<div class="user-card-header">' +
        '<span class="user-card-name">' + (u.nome || '') + inactiveTag + '</span>' +
        roleBadge + profBadge +
      '</div>' +
      '<div class="user-card-email">' + (u.email || '') + '</div>' +
      '<div class="user-card-footer">' + actions + '</div>';
    cardsContainer.appendChild(card);
  });
}

/* Toggle inativar/ativar — persistência real no Supabase (usuarios.ativo) */
var _pendingToggleUserId = null;
var _pendingToggleAction = null; // 'ativar' | 'inativar'
// Limite de usuários ativos vem EXCLUSIVAMENTE de tenants.max_active_users (dinâmico por tenant).
// Nenhum valor fixo de limite existe no código; o 3 abaixo é apenas fallback se a coluna estiver ausente/inacessível.
var DEFAULT_MAX_USUARIOS_ATIVOS = 3;
var __maxAtivosCache = { tenantId: null, valor: null, ts: 0 };

function __resolveTenantIdParaLimite(tenantId) {
  if (tenantId) return tenantId;
  try { if (typeof getCurrentTenantId === 'function') { var t = getCurrentTenantId(); if (t) return t; } } catch (_) {}
  try { if (typeof currentUser !== 'undefined' && currentUser && currentUser.tenantId) return currentUser.tenantId; } catch (_) {}
  try { if (window.currentTenantId) return window.currentTenantId; } catch (_) {}
  try { return localStorage.getItem('currentTenantId'); } catch (_) {}
  return null;
}

async function getMaxUsuariosAtivos(tenantId) {
  var id = __resolveTenantIdParaLimite(tenantId);
  if (!id) return DEFAULT_MAX_USUARIOS_ATIVOS;

  var agora = Date.now();
  if (__maxAtivosCache.tenantId === id && __maxAtivosCache.valor && (agora - __maxAtivosCache.ts) < 30000) {
    return __maxAtivosCache.valor;
  }

  try {
    var resp = await supabaseClient.from('tenants').select('max_active_users').eq('id', id).maybeSingle();
    if (resp.error) { console.error('Erro ao buscar max_active_users:', resp.error); return DEFAULT_MAX_USUARIOS_ATIVOS; }
    var v = resp.data && resp.data.max_active_users;
    var n = typeof v === 'number' ? v : parseInt(v, 10);
    var valor = (isFinite(n) && n > 0) ? n : DEFAULT_MAX_USUARIOS_ATIVOS;
    __maxAtivosCache = { tenantId: id, valor: valor, ts: agora };
    return valor;
  } catch (e) { console.error('Falha ao buscar limite do tenant:', e); return DEFAULT_MAX_USUARIOS_ATIVOS; }
}

function invalidarCacheMaxUsuariosAtivos() { __maxAtivosCache = { tenantId: null, valor: null, ts: 0 }; }
try { window.getMaxUsuariosAtivos = getMaxUsuariosAtivos; window.invalidarCacheMaxUsuariosAtivos = invalidarCacheMaxUsuariosAtivos; } catch (_) {}

function toggleUsuarioAtivo(userId) {
  var user = (allUsuarios || []).find(function(u) { return u.id === userId; });
  if (!user) return;
  _pendingToggleUserId = userId;
  var isInactive = user.ativo === false;
  _pendingToggleAction = isInactive ? 'ativar' : 'inativar';
  var modalId = isInactive ? 'modal-confirmar-ativar-usuario' : 'modal-confirmar-inativar-usuario';
  if (typeof openModal === 'function') {
    openModal(modalId);
  } else {
    var el = document.getElementById(modalId);
    if (el) el.classList.add('active');
  }
}

async function confirmToggleUsuarioAtivo() {
  var userId = _pendingToggleUserId;
  var action = _pendingToggleAction;
  if (!userId || !action) return;
  var user = (allUsuarios || []).find(function(u) { return u.id === userId; });

  // Helper para fechar QUALQUER modal de confirmação aberto (ativar/inativar)
  function fecharModaisConfirmacao() {
    try { if (typeof closeModal === 'function') closeModal('modal-confirmar-ativar-usuario'); } catch (_) {}
    try { if (typeof closeModal === 'function') closeModal('modal-confirmar-inativar-usuario'); } catch (_) {}
  }

  if (!user) {
    fecharModaisConfirmacao();
    _pendingToggleUserId = null;
    _pendingToggleAction = null;
    return;
  }

  // 🔒 Limite: usuários ativos por tenant (dinâmico, tenants.max_active_users)
  if (action === 'ativar') {
    var usuariosAtivos = (allUsuarios || []).filter(function(u) { return u.ativo !== false; }).length;
    var maxUsuariosAtivos = await getMaxUsuariosAtivos();
    if (usuariosAtivos >= maxUsuariosAtivos) {
      fecharModaisConfirmacao();
      _pendingToggleUserId = null;
      _pendingToggleAction = null;
      if (typeof showToast === 'function') {
        showToast('Limite de usuários ativos atingido (' + maxUsuariosAtivos + '). Inative um usuário antes de ativar outro.', 'error');
      }
      return;
    }
  }

  var novoAtivo = (action === 'ativar');
  var resp = await supabaseClient.from('usuarios').update({ ativo: novoAtivo }).eq('id', userId);
  if (resp.error) {
    console.error('Erro ao atualizar usuarios.ativo:', resp.error);
    fecharModaisConfirmacao();
    _pendingToggleUserId = null;
    _pendingToggleAction = null;
    if (typeof showToast === 'function') showToast('Erro ao atualizar usuário. Tente novamente.', 'error');
    return;
  }

  // Atualiza estado local sem precisar recarregar tudo
  user.ativo = novoAtivo;

  // 1) Fecha o modal de confirmação IMEDIATAMENTE
  fecharModaisConfirmacao();

  // 2) Toast verde com mensagem padronizada
  if (typeof showToast === 'function') {
    showToast(novoAtivo ? 'Usuário ativado com sucesso!' : 'Usuário inativado com sucesso!', 'success');
  }

  _pendingToggleUserId = null;
  _pendingToggleAction = null;
  renderUsuarios();

  // 🔄 Reatividade: profissionais visíveis dependem de usuarios.ativo (background)
  try {
    await loadProfissionais();
    if (typeof renderProfessionals === 'function') renderProfessionals();
    // [fix] renderAgenda nunca existiu; usar funções reais de render
    if (typeof renderCalendar === 'function') renderCalendar();
    if (typeof renderDayDetail === 'function') renderDayDetail();
    if (typeof renderMultiAgenda === 'function') renderMultiAgenda();
  } catch (e) {
    console.warn('Falha ao recarregar profissionais após toggle:', e);
  }
}

// Aliases de compatibilidade (versões antigas com sufixo Mock)
var toggleUsuarioAtivoMock = toggleUsuarioAtivo;
var confirmToggleUsuarioAtivoMock = confirmToggleUsuarioAtivo;


async function salvarPerfil() {
  var nome = document.getElementById('perfil-nome').value.trim();
  if (!nome) { showToast('Nome obrigatório!'); return; }
  if (!currentUsuarioDb) { showToast('Erro: usuário não encontrado.'); return; }
  var resp = await supabaseClient.from('usuarios').update({ nome: nome }).eq('id', currentUsuarioDb.id);
  if (resp.error) { showToast('Erro ao salvar!'); return; }
  currentUsuarioDb.nome = nome;
  currentUser.nome = nome;
  var userAvatarHtml = getAvatarHtml(nome, 'avatar--sidebar');
  document.getElementById('user-info').innerHTML = userAvatarHtml + '<div class="user-details"><span class="user-name">' + nome + '</span><span class="user-role">' + currentUser.role + '</span></div>';
  showToast('Perfil atualizado!');
}

async function salvarNovaSenha(e) {
  e.preventDefault();
  var senhaAtual = document.getElementById('senha-atual').value;
  var senhaNova = document.getElementById('senha-nova').value;
  var senhaConfirmar = document.getElementById('senha-confirmar').value;
  var feedback = document.getElementById('senha-feedback');
  if (senhaNova.length < 6) { feedback.style.display = 'block'; feedback.style.color = '#e74c3c'; feedback.textContent = 'Mínimo 6 caracteres.'; return; }
  if (senhaNova !== senhaConfirmar) { feedback.style.display = 'block'; feedback.style.color = '#e74c3c'; feedback.textContent = 'Senhas não coincidem.'; return; }
  feedback.style.display = 'block'; feedback.style.color = 'var(--text-muted)'; feedback.textContent = 'Verificando...';
  var email = currentAuthUser ? currentAuthUser.email : '';
  var loginResp = await supabaseClient.auth.signInWithPassword({ email: email, password: senhaAtual });
  if (loginResp.error) { feedback.style.color = '#e74c3c'; feedback.textContent = 'Senha atual incorreta.'; return; }
  var updateResp = await supabaseClient.auth.updateUser({ password: senhaNova });
  if (updateResp.error) { feedback.style.color = '#e74c3c'; feedback.textContent = 'Erro: ' + updateResp.error.message; return; }
  feedback.style.display = 'none';
  closeModal('modal-alterar-senha');
  document.getElementById('senha-atual').value = '';
  document.getElementById('senha-nova').value = '';
  document.getElementById('senha-confirmar').value = '';
  showToast('Senha alterada!');
}


// ===== VÍNCULO USUÁRIO ↔ PROFISSIONAL =====
function selectProfVinculo(cardEl, tipo, context) {
  // context = 'novo' or 'edit'
  var prefix = context === 'novo' ? 'novo-user' : 'edit-user';
  var container = context === 'novo' ? 'novo-user-prof-options' : 'edit-user-prof-options';

  // Update radio
  var radio = cardEl.querySelector('input[type="radio"]');
  radio.checked = true;

  // Update card visuals
  document.querySelectorAll('#' + container + ' .prof-vinculo-card').forEach(function(c) {
    c.classList.remove('selected');
  });
  cardEl.classList.add('selected');

  // Toggle sub-panels
  var selectWrapper = document.getElementById(prefix + '-prof-select-wrapper');
  selectWrapper.classList.toggle('visible', tipo === 'existente');

  if (context === 'novo') {
    var preview = document.getElementById('novo-user-prof-criar-preview');
    preview.classList.toggle('visible', tipo === 'criar');
    // Show/hide foto upload for "criar automático"
    var fotoUpload = document.getElementById('novo-user-prof-foto-upload');
    if (fotoUpload) {
      fotoUpload.classList.toggle('visible', tipo === 'criar');
      if (tipo !== 'criar') {
        // Reset foto when switching away
        novoUserProfFotoFile = null;
        var fotoPreview = document.getElementById('novo-user-prof-foto-preview');
        if (fotoPreview) fotoPreview.innerHTML = '<i class="fa-solid fa-camera"></i>';
        var fotoInput = document.getElementById('novo-user-prof-foto-input');
        if (fotoInput) fotoInput.value = '';
      }
    }
    if (tipo === 'criar') {
      var nome = document.getElementById('novo-user-nome').value.trim() || '(digite o nome acima)';
      document.getElementById('novo-user-prof-criar-nome').textContent = nome;
    }
  }
}

// Update preview name as user types
document.addEventListener('input', function(e) {
  if (e.target && e.target.id === 'novo-user-nome') {
    var tipo = document.querySelector('input[name="novo-user-prof-tipo"]:checked');
    if (tipo && tipo.value === 'criar') {
      document.getElementById('novo-user-prof-criar-nome').textContent = e.target.value.trim() || '(digite o nome acima)';
    }
  }
});

function populateProfSelect(selectId, excludeUserId) {
  var select = document.getElementById(selectId);
  select.innerHTML = '<option value="">-- Selecione um profissional --</option>';
  var vinculados = {};
  allUsuarios.forEach(function(u) {
    if (u.profissional_id && u.id !== excludeUserId) vinculados[u.profissional_id] = true;
  });
  allProfissionais.forEach(function(p) {
    if (!vinculados[p.id]) {
      var opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.nome;
      select.appendChild(opt);
    }
  });
}

function openModalCriarUsuario() {
  document.getElementById('novo-user-nome').value = '';
  document.getElementById('novo-user-email').value = '';
  var loginEl = document.getElementById('novo-user-login');
  if (loginEl) loginEl.value = '';
  var loginStatus = document.getElementById('novo-user-login-status');
  if (loginStatus) {
    loginStatus.textContent = '3–30 caracteres. Apenas letras, números, ponto e underscore.';
    loginStatus.style.color = 'var(--text-muted)';
  }
  document.getElementById('novo-user-role').value = 'colaborador';
  // Reset cards
  document.querySelectorAll('#novo-user-prof-options .prof-vinculo-card').forEach(function(c, i) {
    c.classList.toggle('selected', i === 0);
    c.querySelector('input[type="radio"]').checked = (i === 0);
  });
  document.getElementById('novo-user-prof-select-wrapper').classList.remove('visible');
  document.getElementById('novo-user-prof-criar-preview').classList.remove('visible');
  // Reset foto upload
  novoUserProfFotoFile = null;
  var fotoUploadEl = document.getElementById('novo-user-prof-foto-upload');
  if (fotoUploadEl) fotoUploadEl.classList.remove('visible');
  var fotoPreviewEl = document.getElementById('novo-user-prof-foto-preview');
  if (fotoPreviewEl) fotoPreviewEl.innerHTML = '<i class="fa-solid fa-camera"></i>';
  var fotoInputEl = document.getElementById('novo-user-prof-foto-input');
  if (fotoInputEl) fotoInputEl.value = '';
  populateProfSelect('novo-user-profissional-id', null);
  var feedback = document.getElementById('criar-user-feedback');
  feedback.style.display = 'none';
  // Aplica regra inicial baseada na role default (colaborador)
  aplicarRegraVinculoPorRole('novo');
  openModal('modal-criar-usuario');
}

/* ===== REGRA: Colaborador → vínculo automático (oculto e forçado) ===== */
function aplicarRegraVinculoPorRole(context) {
  var prefix = context === 'novo' ? 'novo-user' : 'edit-user';
  var roleEl = document.getElementById(prefix + '-role');
  if (!roleEl) return;
  var role = roleEl.value;
  var grid = document.getElementById(prefix + '-prof-options');
  var section = grid ? grid.closest('.config-form-section, div') : null;
  // Localiza a seção visualmente (parent que contém o título "Vínculo com Profissional")
  var wrapper = grid ? grid.parentElement : null;

  if (role === 'colaborador') {
    // Oculta o grid de seleção
    if (grid) grid.style.display = 'none';
    // Oculta sub-painel "Vincular existente"
    var sub = document.getElementById(prefix + '-prof-select-wrapper');
    if (sub) sub.classList.remove('visible');
    // No modal "novo": mostra preview + permite foto opcional
    if (context === 'novo') {
      // Marca radio "criar" mesmo oculto
      var radioCriar = document.querySelector('input[name="novo-user-prof-tipo"][value="criar"]');
      if (radioCriar) radioCriar.checked = true;
      var preview = document.getElementById('novo-user-prof-criar-preview');
      if (preview) preview.classList.add('visible');
      var fotoUp = document.getElementById('novo-user-prof-foto-upload');
      if (fotoUp) fotoUp.classList.add('visible');
      var nomeAtual = (document.getElementById('novo-user-nome').value || '').trim() || '(digite o nome acima)';
      var nomeEl = document.getElementById('novo-user-prof-criar-nome');
      if (nomeEl) nomeEl.textContent = nomeAtual;
    }
    // Mostra aviso explicativo (cria/atualiza)
    if (wrapper) {
      var aviso = wrapper.querySelector('.colab-auto-aviso');
      if (!aviso) {
        aviso = document.createElement('div');
        aviso.className = 'colab-auto-aviso';
        aviso.style.cssText = 'background:var(--gold-bg,rgba(108,58,237,0.08));border:1px solid var(--gold-border,rgba(108,58,237,0.20));border-radius:8px;padding:10px 12px;font-size:0.82rem;color:var(--text);margin-top:8px;display:flex;align-items:center;gap:8px;';
        aviso.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles" style="color:var(--gold);"></i><span>Será criado um <strong>profissional automaticamente</strong> com o nome do usuário.</span>';
        // Insere antes do grid
        if (grid && grid.parentNode) grid.parentNode.insertBefore(aviso, grid);
      }
      aviso.style.display = 'flex';
    }
  } else {
    // Admin: comportamento normal
    if (grid) grid.style.display = '';
    var aviso2 = wrapper ? wrapper.querySelector('.colab-auto-aviso') : null;
    if (aviso2) aviso2.style.display = 'none';
    // No edit: garante que select existente reapareça se aplicável
  }
}

/* Listener: troca de role no modal "novo" */
document.addEventListener('change', function(e) {
  if (e.target && e.target.id === 'novo-user-role') aplicarRegraVinculoPorRole('novo');
  if (e.target && e.target.id === 'edit-user-role') aplicarRegraVinculoPorRole('edit');
});

/* ============================================================
   LOGIN (username) — validação em tempo real no modal "novo"
   ============================================================ */
var _novoUserLoginCheckTimer = null;
function _setNovoUserLoginStatus(text, color) {
  var el = document.getElementById('novo-user-login-status');
  if (!el) return;
  el.textContent = text;
  el.style.color = color;
}
async function _checkNovoUserLoginAvailability(value) {
  var login = (value || '').trim().toLowerCase();
  if (!login) {
    _setNovoUserLoginStatus('3–30 caracteres. Apenas letras, números, ponto e underscore.', 'var(--text-muted)');
    return;
  }
  if (login.length < 3 || login.length > 30 || !/^[a-zA-Z0-9._]+$/.test(login)) {
    _setNovoUserLoginStatus('❌ Login inválido. Use 3–30 caracteres: letras, números, ponto ou underscore.', '#e74c3c');
    return;
  }
  _setNovoUserLoginStatus('Verificando disponibilidade...', 'var(--text-muted)');
  try {
    var resp = await supabaseClient.from('usuarios').select('id').ilike('login', login).maybeSingle();
    if (resp.error) {
      _setNovoUserLoginStatus('Não foi possível validar agora.', 'var(--text-muted)');
      return;
    }
    if (resp.data) {
      _setNovoUserLoginStatus('❌ Este login já está em uso.', '#e74c3c');
    } else {
      _setNovoUserLoginStatus('✅ Login disponível.', '#16a34a');
    }
  } catch (_) {
    _setNovoUserLoginStatus('Não foi possível validar agora.', 'var(--text-muted)');
  }
}
document.addEventListener('input', function(e) {
  if (!e.target || e.target.id !== 'novo-user-login') return;
  // normalização visual: lowercase
  var v = (e.target.value || '').toLowerCase();
  if (v !== e.target.value) e.target.value = v;
  if (_novoUserLoginCheckTimer) clearTimeout(_novoUserLoginCheckTimer);
  _novoUserLoginCheckTimer = setTimeout(function() {
    _checkNovoUserLoginAvailability(e.target.value);
  }, 350);
});

var _criarUsuarioEmAndamento = false;
var _signupCooldownAte = 0;
var _signupCooldownTimer = null;

async function salvarNovoUsuario(e) {
  e.preventDefault();

  var form = document.querySelector('#modal-criar-usuario form');
  var btnSubmit = form ? form.querySelector('button[type="submit"]') : null;
  var feedback = document.getElementById('criar-user-feedback');
  var emailInput = document.getElementById('novo-user-email');
  var loginInput = document.getElementById('novo-user-login');

  var nome = (document.getElementById('novo-user-nome').value || '').trim();
  var email = (((emailInput ? emailInput.value : '') || '').trim()).toLowerCase();
  var login = (((loginInput ? loginInput.value : '') || '').trim()).toLowerCase();
  var roleEl = document.getElementById('novo-user-role');
  var role = roleEl ? (roleEl.value || '').trim() : '';
  // Guarda dura: só aceita roles válidos. Sem fallback silencioso para 'admin'.
  if (role !== 'admin' && role !== 'colaborador') {
    role = 'colaborador';
  }
  console.log('[criarUsuario] role selecionada no formulário =', role);
  var profTipoEl = document.querySelector('input[name="novo-user-prof-tipo"]:checked');
  var profTipo = profTipoEl ? profTipoEl.value : 'nenhum';
  var profIdSel = document.getElementById('novo-user-profissional-id').value || '';
  var tenantId = getCurrentTenantId();

  // 🔒 REGRA: Colaborador SEMPRE cria profissional automaticamente
  if (role === 'colaborador') {
    profTipo = 'criar';
    profIdSel = '';
    console.log('[criarUsuario] role=colaborador → forçando profTipo=criar');
  }

  // --- Helpers internos ---
  function setFeedback(message, color) {
    if (!feedback) return;
    feedback.style.display = 'block';
    feedback.style.color = color;
    feedback.textContent = message;
  }

  function clearFeedback() {
    if (!feedback) return;
    feedback.style.display = 'none';
    feedback.textContent = '';
  }

  function lockButton(label) {
    if (!btnSubmit) return;
    if (!btnSubmit.dataset.originalText) btnSubmit.dataset.originalText = btnSubmit.textContent;
    btnSubmit.disabled = true;
    btnSubmit.textContent = label || 'Salvando...';
  }

  function resetButton() {
    if (!btnSubmit) return;
    btnSubmit.disabled = false;
    btnSubmit.textContent = btnSubmit.dataset.originalText || 'Salvar';
  }

  function aplicarCooldown(segundos) {
    var total = parseInt(segundos, 10);
    if (!total || total < 1) total = 60;
    _signupCooldownAte = Date.now() + (total * 1000);
    if (_signupCooldownTimer) { clearInterval(_signupCooldownTimer); _signupCooldownTimer = null; }

    function renderCooldown() {
      var restante = Math.max(0, Math.ceil((_signupCooldownAte - Date.now()) / 1000));
      if (restante <= 0) {
        _signupCooldownAte = 0;
        if (_signupCooldownTimer) { clearInterval(_signupCooldownTimer); _signupCooldownTimer = null; }
        resetButton();
        return;
      }
      if (btnSubmit) { btnSubmit.disabled = true; btnSubmit.textContent = 'Aguarde (' + restante + 's)'; }
    }

    renderCooldown();
    _signupCooldownTimer = setInterval(renderCooldown, 1000);
  }

  async function parseJsonSafe(response) {
    try { return await response.json(); } catch (_) { return null; }
  }

  // --- Validações ---
  if (_criarUsuarioEmAndamento) {
    setFeedback('Aguarde, já existe uma criação em andamento.', '#e67e22');
    return;
  }

  if (_signupCooldownAte > Date.now()) {
    var restante = Math.ceil((_signupCooldownAte - Date.now()) / 1000);
    setFeedback('Servidor temporariamente limitado. Aguarde ' + restante + 's para tentar novamente.', '#e67e22');
    lockButton('Aguarde (' + restante + 's)');
    return;
  }

  if (!nome || !email) { setFeedback('Preencha todos os campos.', '#e74c3c'); return; }
  if (!tenantId) { setFeedback('Tenant não identificado. Recarregue a página.', '#e74c3c'); return; }

  // Validação de email via browser + regex
  if (emailInput && !emailInput.checkValidity()) { setFeedback('E-mail inválido. Verifique o formato.', '#e74c3c'); return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setFeedback('E-mail inválido. Verifique o formato.', '#e74c3c'); return; }

  // Validação de LOGIN
  if (!login) { setFeedback('Informe o login do usuário.', '#e74c3c'); return; }
  if (login.length < 3 || login.length > 30 || !/^[a-zA-Z0-9._]+$/.test(login)) {
    setFeedback('Login inválido. Use 3–30 caracteres: letras, números, ponto ou underscore.', '#e74c3c');
    return;
  }

  if (profTipo === 'existente' && !profIdSel) { setFeedback('Selecione um profissional existente.', '#e74c3c'); return; }

  _criarUsuarioEmAndamento = true;
  lockButton('Validando...');
  setFeedback('Validando dados...', 'var(--text-muted)');

  try {
    // Checar duplicado no cache local primeiro (sem gastar request)
    var usuarioEmCache = Array.isArray(allUsuarios)
      ? allUsuarios.find(function(u) { return (u.email || '').trim().toLowerCase() === email; })
      : null;

    if (usuarioEmCache) { setFeedback('Já existe um usuário com esse e-mail.', '#e74c3c'); return; }

    // Se cache vazio, checar via banco (query leve, NÃO usa Auth)
    if (!Array.isArray(allUsuarios) || allUsuarios.length === 0) {
      setFeedback('Verificando e-mail...', 'var(--text-muted)');
      var usuarioResp = await supabaseClient.from('usuarios').select('id').eq('email', email).maybeSingle();
      if (usuarioResp.error) { throw new Error('Não foi possível validar o e-mail agora.'); }
      if (usuarioResp.data) { setFeedback('Já existe um usuário com esse e-mail.', '#e74c3c'); return; }
    }

    // Pré-checagem de duplicidade de LOGIN (case-insensitive)
    setFeedback('Verificando login...', 'var(--text-muted)');
    var loginResp = await supabaseClient.from('usuarios').select('id').ilike('login', login).maybeSingle();
    if (loginResp.error) { throw new Error('Não foi possível validar o login agora.'); }
    if (loginResp.data) { setFeedback('Este login já está em uso.', '#e74c3c'); return; }

    // Upload de foto (se opção "criar" selecionada)
    var fotoUrl = null;
    if (profTipo === 'criar' && novoUserProfFotoFile) {
      lockButton('Enviando foto...');
      setFeedback('Enviando foto do profissional...', 'var(--text-muted)');
      fotoUrl = await uploadProfFoto(novoUserProfFotoFile, nome);
    }

    // Obter sessão do admin logado
    var sessionResp = await supabaseClient.auth.getSession();
    var session = sessionResp && sessionResp.data ? sessionResp.data.session : null;
    if (!session || !session.access_token) { throw new Error('Sua sessão expirou. Faça login novamente.'); }

    lockButton('Criando usuário...');
    setFeedback('Criando acesso e vínculo...', 'var(--text-muted)');

    // *** CHAMADA ÚNICA à Edge Function (usa Admin API no backend, sem rate limit público) ***
    var response = await fetch(SUPABASE_URL + '/functions/v1/admin-create-user', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_KEY,
        'Authorization': 'Bearer ' + session.access_token
      },
      body: JSON.stringify({
        nome: nome,
        email: email,
        login: login,
        role: role,
        tenant_id: tenantId,
        profissional: {
          tipo: profTipo,
          id: profTipo === 'existente' ? profIdSel : null,
          foto_url: fotoUrl
        }
      })
    });

    var payload = await parseJsonSafe(response);

    if (response.status === 409) {
      setFeedback((payload && payload.message) || 'Já existe um usuário com esse e-mail.', '#e74c3c');
      return;
    }

    if (response.status === 429) {
      var retryAfter = parseInt(response.headers.get('Retry-After') || (payload && payload.retry_after) || '60', 10);
      setFeedback((payload && payload.message) || 'Muitas tentativas. Aguarde um pouco.', '#e67e22');
      aplicarCooldown(retryAfter);
      return;
    }

    if (response.status === 401 || response.status === 403) {
      setFeedback((payload && payload.message) || 'Sem permissão para criar usuários.', '#e74c3c');
      return;
    }

    if (!response.ok) {
      console.error('[admin-create-user] HTTP', response.status, 'payload=', payload);
      throw new Error((payload && (payload.message || payload.error)) || ('Erro ao criar usuário. HTTP ' + response.status));
    }

    // ===== SUCESSO =====
    // 1) Limpa feedback inline (esconde DOM + zera texto) e fecha modal IMEDIATAMENTE
    try { clearFeedback(); } catch (_) {}
    try {
      var fb = document.getElementById('criar-user-feedback');
      if (fb) { fb.style.display = 'none'; fb.textContent = ''; fb.innerHTML = ''; }
    } catch (_) {}
    try { closeModal('modal-criar-usuario'); } catch (_) {}

    // 2) Toast verde no topo (padrão do select-tenant.html)
    showToast('Usuário criado com sucesso! Convite enviado para ' + email, 'success');

    // 3) Guard anti-fallback de role (em background, não bloqueia o toast)
    try {
      var newUserId = payload && (payload.user_id || payload.id || (payload.user && payload.user.id));
      if (newUserId && tenantId) {
        var checkRole = await supabaseClient
          .from('user_roles')
          .select('role')
          .eq('user_id', newUserId)
          .eq('tenant_id', tenantId)
          .maybeSingle();

        if (!checkRole.error && checkRole.data && checkRole.data.role !== role) {
          console.warn('[criarUsuario] Role divergente detectada. Banco=', checkRole.data.role, 'Esperado=', role, '. Corrigindo...');
          await supabaseClient.from('user_roles').delete().eq('user_id', newUserId).eq('tenant_id', tenantId);
          await supabaseClient.from('user_roles').insert([{
            user_id: newUserId,
            role: role,
            tenant_id: tenantId
          }]);
        }
      }
    } catch (guardErr) {
      console.warn('[criarUsuario] Falha ao validar role pós-criação:', guardErr);
    }

    // 4) Recarrega listas (sem afetar o toast já exibido)
    try {
      await loadUsuarios();
      renderUsuarios();
      if (profTipo === 'criar') { await loadProfissionais(); renderProfessionals(); }
    } catch (reloadErr) {
      console.warn('[criarUsuario] Falha ao recarregar listas:', reloadErr);
    }

  } catch (err) {
    var msg = err && err.message ? err.message : 'Erro inesperado ao criar usuário.';
    console.error('[criarUsuario] erro final:', err);
    setFeedback(msg, '#e74c3c');
  } finally {
    _criarUsuarioEmAndamento = false;
    if (!_signupCooldownAte || _signupCooldownAte <= Date.now()) { resetButton(); }
  }
}

function openEditarUsuario(id) {
  var user = allUsuarios.find(function(u) { return u.id === id; });
  if (!user) return;
  document.getElementById('edit-user-id').value = user.id;
  document.getElementById('edit-user-nome').value = user.nome;
  document.getElementById('edit-user-role').value = user.role;

  // Preencher vínculo profissional
  var hasProf = !!user.profissional_id;
  var cards = document.querySelectorAll('#edit-user-prof-options .prof-vinculo-card');
  cards.forEach(function(c) {
    var radio = c.querySelector('input[type="radio"]');
    var isMatch = hasProf ? radio.value === 'existente' : radio.value === 'nenhum';
    radio.checked = isMatch;
    c.classList.toggle('selected', isMatch);
  });
  document.getElementById('edit-user-prof-select-wrapper').classList.toggle('visible', hasProf);
  populateProfSelect('edit-user-profissional-id', user.id);
  if (hasProf) {
    document.getElementById('edit-user-profissional-id').value = user.profissional_id;
  }

  aplicarRegraVinculoPorRole('edit');
  openModal('modal-editar-usuario');
}

async function salvarEdicaoUsuario(e) {
  e.preventDefault();
  var id = document.getElementById('edit-user-id').value;
  var nome = document.getElementById('edit-user-nome').value.trim();
  var role = document.getElementById('edit-user-role').value;
  if (!nome) { showToast('Nome obrigatório!'); return; }

  var resp = await supabaseClient.from('usuarios').update({ nome: nome }).eq('id', id);
  if (resp.error) { showToast('Erro!'); return; }

  // Atualizar vínculo profissional
  var profTipo = document.querySelector('input[name="edit-user-prof-tipo"]:checked').value;
  var profIdSel = profTipo === 'existente' ? document.getElementById('edit-user-profissional-id').value : null;

  // 🔒 REGRA: Colaborador SEMPRE precisa de profissional vinculado.
  // Se já tem, mantém; se não tem, cria automaticamente (idempotente).
  if (role === 'colaborador') {
    var userAtual = allUsuarios.find(function(u) { return u.id === id; });
    if (userAtual && userAtual.profissional_id) {
      profIdSel = userAtual.profissional_id; // mantém vínculo existente
    } else {
      var tenantIdEdit = getCurrentTenantId();
      var novoProfResp = await supabaseClient.from('profissionais')
        .insert([{ nome: nome, foto_url: '', tenant_id: tenantIdEdit }])
        .select('id').single();
      if (novoProfResp.error || !novoProfResp.data) {
        showToast('Erro ao criar profissional!');
        return;
      }
      profIdSel = novoProfResp.data.id;
      console.log('[edit] Colaborador sem profissional → criado automaticamente:', profIdSel);
    }
  }

  await supabaseClient.from('usuarios').update({ profissional_id: profIdSel || null }).eq('id', id);

  // Atualizar role em user_roles sem acumular duplicatas por tenant
  var tenantId = getCurrentTenantId();
  await supabaseClient.from('user_roles').delete().eq('user_id', id).eq('tenant_id', tenantId);
  await supabaseClient.from('user_roles').insert([{
    user_id: id,
    role: role,
    tenant_id: tenantId
  }]);

  closeModal('modal-editar-usuario');
  showToast('Usuário atualizado!');
  await loadUsuarios();
  renderUsuarios();
}


/* ==========================================================
   PACOTES DE SERVIÇOS — Cadastro, venda e uso no agendamento
   Fixes: sugestão de venda, preview reativo, ações sem box
   ========================================================== */
var pacoteCrudEditId = null;
var pacoteServicosCache = [];

function pacoteMoney(v) {
  var n = Number(v || 0);
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
function pacoteNumber(v) {
  var n = parseFloat(String(v || '').replace(',', '.'));
  return isNaN(n) ? 0 : n;
}
function pacoteTodayISO() {
  return new Date().toISOString().slice(0, 10);
}
function pacoteAddDaysISO(dateISO, days) {
  var d = new Date(dateISO + 'T00:00:00');
  d.setDate(d.getDate() + Number(days || 0));
  return d.toISOString().slice(0, 10);
}
function pacoteFormatDate(iso) {
  if (!iso) return '-';
  var p = String(iso).split('-');
  return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : iso;
}
function pacoteEscapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}
function pacoteGetServicoById(id) {
  return (allServicos || []).find(function(s) { return String(s.id) === String(id); }) || null;
}
function pacoteGetServicoByNome(nome) {
  return (allServicos || []).find(function(s) { return String(s.nome) === String(nome); }) || null;
}
function pacoteGetClienteAtualId() {
  var nome = (document.getElementById('ag-cliente') || {}).value || '';
  var tel = (document.getElementById('ag-telefone') || {}).value || '';
  var telDigits = tel.replace(/\D/g, '');
  var cliente = (clients || []).find(function(c) {
    return c.nome === nome && String(c.telefone || '').replace(/\D/g, '') === telDigits;
  }) || (clients || []).find(function(c) { return c.nome === nome; });
  return cliente ? cliente.id : null;
}

async function buscarPacotesDisponiveis(clienteId, servicoId) {
  var tenantId = getCurrentTenantId();
  if (!clienteId || !servicoId) return [];
  var query = supabaseClient
    .from('cliente_pacotes')
    .select('*, pacotes!inner(id, nome, servico_id, ativo)')
    .eq('cliente_id', clienteId)
    .eq('status', 'ativo')
    .gt('quantidade_restante', 0)
    .gte('data_expiracao', pacoteTodayISO())
    .eq('pacotes.servico_id', servicoId)
    .eq('pacotes.ativo', true)
    .order('data_expiracao', { ascending: true });
  if (tenantId) query = query.eq('tenant_id', tenantId);
  var resp = await query;
  if (resp.error) {
    console.warn('Erro ao buscar pacotes disponíveis:', resp.error);
    return [];
  }
  return resp.data || [];
}

async function buscarPacotesAtivosParaVenda(servicoId) {
  var tenantId = getCurrentTenantId();
  if (!servicoId) return [];
  var query = supabaseClient
    .from('pacotes')
    .select('*, servicos(id, nome, preco)')
    .eq('servico_id', servicoId)
    .eq('ativo', true)
    .order('preco_total', { ascending: true });
  if (tenantId) query = query.eq('tenant_id', tenantId);
  var resp = await query;
  if (resp.error) {
    console.warn('Erro ao buscar pacotes para venda:', resp.error);
    return [];
  }
  return resp.data || [];
}
// Compat: mantém nome antigo caso algum trecho externo ainda chame.
async function buscarPacoteAtivoParaVenda(servicoId) {
  var lista = await buscarPacotesAtivosParaVenda(servicoId);
  return lista[0] || null;
}

function pacoteDesmarcarOutrasOpcoes(input) {
  var box = input.closest('.pacote-sugestao');
  if (!box) return;
  box.querySelectorAll('input[type="checkbox"]').forEach(function(el) {
    if (el !== input) el.checked = false;
  });
}

async function renderPacoteSugestao(block) {
  if (!block) return;
  var svcSelect = block.querySelector('.svc-servico');
  var extras = block.querySelector('.svc-extras');
  if (!extras || !svcSelect) return;

  var container = block.querySelector('.pacote-sugestao');
  if (!container) {
    container = document.createElement('div');
    container.className = 'pacote-sugestao';
    extras.appendChild(container);
  }

  var svcObj = pacoteGetServicoByNome(svcSelect.value);
  var clienteId = pacoteGetClienteAtualId();
  if (!svcObj || !clienteId) {
    container.innerHTML = '';
    container.style.display = 'none';
    return;
  }

  container.style.display = 'block';
  container.innerHTML = '<div class="pacote-loading"><i class="fa-solid fa-spinner fa-spin"></i> Verificando pacotes...</div>';

  var results = await Promise.all([
    buscarPacotesDisponiveis(clienteId, svcObj.id),
    buscarPacotesAtivosParaVenda(svcObj.id)
  ]);
  var disponiveis = results[0] || [];
  var vendas = results[1] || [];

  var html = '';
  if (disponiveis.length > 0) {
    html += '<div class="pacote-grupo"><div class="pacote-grupo-titulo">Pacotes disponíveis</div>';
    disponiveis.forEach(function(cp) {
      html += '<label class="pacote-opcao pacote-existente">' +
        '<input type="checkbox" class="pacote-checkbox" data-pacote-acao="usar" data-cliente-pacote-id="' + pacoteEscapeHtml(cp.id) + '" onchange="pacoteDesmarcarOutrasOpcoes(this)">' +
        '<span><strong>Usar pacote</strong> ' + pacoteEscapeHtml((cp.pacotes && cp.pacotes.nome) || 'Pacote') +
        ' <small>(' + cp.quantidade_restante + ' restantes | ' + pacoteMoney(cp.preco_unitario) + ' por uso | expira em ' + pacoteFormatDate(cp.data_expiracao) + ')</small></span>' +
        '</label>';
    });
    html += '</div>';
  }

  if (vendas.length > 0) {
    html += '<div class="pacote-grupo"><div class="pacote-grupo-titulo">Sugestão de venda</div>';
    vendas.forEach(function(venda) {
      html += '<label class="pacote-opcao pacote-oferta">' +
        '<input type="checkbox" class="pacote-checkbox" data-pacote-acao="vender" data-pacote-def-id="' + pacoteEscapeHtml(venda.id) + '" onchange="pacoteDesmarcarOutrasOpcoes(this)">' +
        '<span><strong>Vender pacote</strong> ' + pacoteEscapeHtml(venda.nome) +
        ' <small>(' + venda.quantidade_total + ' usos | ' + pacoteMoney(venda.preco_total) + ' total | ' + pacoteMoney(venda.preco_unitario_final) + ' por uso)</small></span>' +
        '</label>';
    });
    html += '</div>';
  }

  // 🔁 Sync visual: se este bloco veio de um agendamento salvo com
  // "Usar pacote" / "Venda de pacote", marca o checkbox correspondente
  // para refletir o estado já persistido (sem alterar regra de negócio).
  var blockAcao = block.dataset && block.dataset.pacoteAcao;
  var blockCpId = block.dataset && block.dataset.clientePacoteId;
  if (blockAcao === 'usar' && blockCpId) {
    var jaTem = false;
    if (html) {
      // Verifica se o pacote vinculado já aparece na lista de disponíveis
      var tmp = document.createElement('div');
      tmp.innerHTML = html;
      var existente = tmp.querySelector('input[data-pacote-acao="usar"][data-cliente-pacote-id="' + blockCpId + '"]');
      if (existente) jaTem = true;
    }
    if (!jaTem) {
      // Pacote já consumido / expirado / sem saldo — injeta opção sintética
      // só para refletir o estado salvo. Não altera saldo nem regravação.
      html = '<div class="pacote-grupo"><div class="pacote-grupo-titulo">Pacote vinculado</div>' +
        '<label class="pacote-opcao pacote-existente">' +
        '<input type="checkbox" class="pacote-checkbox" data-pacote-acao="usar" data-cliente-pacote-id="' + pacoteEscapeHtml(blockCpId) + '"' +
        (block.dataset.creditoConsumido === '1' ? ' data-credito-consumido="1"' : '') +
        ' onchange="pacoteDesmarcarOutrasOpcoes(this)">' +
        '<span><strong>Usar pacote</strong> <small>(vinculado a este agendamento)</small></span>' +
        '</label></div>' + html;
    }
  }

  if (!html) {
    container.innerHTML = '';
    container.style.display = 'none';
  } else {
    container.innerHTML = html;
    // Após renderizar, marca o checkbox que corresponde ao pacote já salvo
    if (blockAcao === 'usar' && blockCpId) {
      var inp = container.querySelector('input[data-pacote-acao="usar"][data-cliente-pacote-id="' + blockCpId + '"]');
      if (inp) {
        inp.checked = true;
        if (block.dataset.creditoConsumido === '1') inp.dataset.creditoConsumido = '1';
        pacoteDesmarcarOutrasOpcoes(inp);
      }
    } else if (blockAcao === 'venda_existente' && blockCpId) {
      // Venda já existente: não há checkbox de venda para "existente" na UI
      // (a UI só oferece "Vender pacote" novo). Mantemos somente o dataset
      // no bloco para preservar o vínculo ao salvar, como já era feito.
    }
  }
}

var pacoteOriginalOnSvcServicoChange = typeof onSvcServicoChange === 'function' ? onSvcServicoChange : null;
onSvcServicoChange = async function(selectEl) {
  if (pacoteOriginalOnSvcServicoChange) pacoteOriginalOnSvcServicoChange(selectEl);
  var block = selectEl.closest('.servico-block');
  if (block) await renderPacoteSugestao(block);
};

var pacoteOriginalAdicionarBlocoServicoComDados = typeof adicionarBlocoServicoComDados === 'function' ? adicionarBlocoServicoComDados : null;
adicionarBlocoServicoComDados = function(dados) {
  if (pacoteOriginalAdicionarBlocoServicoComDados) pacoteOriginalAdicionarBlocoServicoComDados(dados);
  var blocks = document.querySelectorAll('.servico-block');
  var block = blocks[blocks.length - 1];
  if (block) renderPacoteSugestao(block);
};
adicionarBlocoServico = function() { adicionarBlocoServicoComDados(null); };

function collectServicosComPacotes() {
  var blocks = document.querySelectorAll('.servico-block');
  var servicos = [];
  blocks.forEach(function(block) {
    var prof = block.querySelector('.svc-profissional').value;
    if (currentUser.role === 'colaborador' && currentUser.profissionalNome) prof = currentUser.profissionalNome;
    var servico = block.querySelector('.svc-servico').value;
    if (!prof || !servico) return;
    var svc = { profissional: prof, servico: servico, bases: [], pigmentacoes: [], cores: [], pacote: null };
    // 💰 Preço variável — capturar valor escolhido
    var __precoSelPk = block.querySelector('.svc-preco-escolhido');
    if (__precoSelPk) {
      var __vPk = parseFloat(__precoSelPk.value);
      if (isNaN(__vPk)) {
        showToast('Selecione o valor para os serviços de preço variável.', 'error');
        return;
      }
      svc.precoEscolhido = __vPk;
    }
    block.querySelectorAll('.base-item').forEach(function(bi) {
      if (bi.dataset.cor) svc.bases.push({ cor: bi.dataset.cor, qtd: parseInt(bi.dataset.qtd) || 0 });
    });
    block.querySelectorAll('.pig-item').forEach(function(pi) {
      if (pi.dataset.cor) svc.pigmentacoes.push({ cor: pi.dataset.cor, qtd: parseInt(pi.dataset.qtd) || 0 });
    });
    block.querySelectorAll('.cores-container .cor-select-wrapper').forEach(function(cw) {
      if (cw.dataset.cor && cw.dataset.cor !== 'Nenhuma') svc.cores.push(cw.dataset.cor);
    });
    var pacoteInput = block.querySelector('.pacote-sugestao input[type="checkbox"]:checked');
    if (pacoteInput) {
      svc.pacote = {
        acao: pacoteInput.dataset.pacoteAcao,
        clientePacoteId: pacoteInput.dataset.clientePacoteId || null,
        pacoteDefId: pacoteInput.dataset.pacoteDefId || null,
        creditoConsumido: pacoteInput.dataset.creditoConsumido === '1',
        pacoteVendaPreco: pacoteInput.dataset.pacoteVendaPreco || null
      };
    } else if (block.dataset && block.dataset.pacoteAcao) {
      // Ao editar/concluir um agendamento que já tinha pacote, a linha
      // pacote_venda fica escondida da UI. Preservamos o vínculo no bloco
      // para não regravar como serviço avulso nem apagar a venda.
      svc.pacote = {
        acao: block.dataset.pacoteAcao,
        clientePacoteId: block.dataset.clientePacoteId || null,
        pacoteDefId: block.dataset.pacoteDefId || null,
        creditoConsumido: block.dataset.creditoConsumido === '1',
        pacoteVendaPreco: block.dataset.pacoteVendaPreco || null
      };
    }
    servicos.push(svc);
  });
  return servicos;
}
collectServicos = collectServicosComPacotes;

async function buscarClientePacoteDisponivel(clientePacoteId) {
  var tenantId = getCurrentTenantId();
  var query = supabaseClient.from('cliente_pacotes').select('*').eq('id', clientePacoteId).maybeSingle();
  if (tenantId) query = query.eq('tenant_id', tenantId);
  var resp = await query;
  if (resp.error || !resp.data) throw new Error('Pacote do cliente não encontrado.');
  var cp = resp.data;
  if (cp.status !== 'ativo' || Number(cp.quantidade_restante) <= 0 || cp.data_expiracao < pacoteTodayISO()) {
    throw new Error('Pacote expirado ou sem saldo.');
  }
  return cp;
}

async function consumirPacoteExistente(clientePacoteId) {
  var cp = await buscarClientePacoteDisponivel(clientePacoteId);
  var restante = Number(cp.quantidade_restante) - 1;
  var novoStatus = restante <= 0 ? 'concluido' : 'ativo';
  var upd = await supabaseClient.from('cliente_pacotes')
    .update({ quantidade_restante: restante, status: novoStatus })
    .eq('id', clientePacoteId)
    .gt('quantidade_restante', 0)
    .select()
    .maybeSingle();
  if (upd.error || !upd.data) throw new Error('Não foi possível consumir o pacote. Tente novamente.');
  return { id: cp.id, preco_unitario: Number(cp.preco_unitario || 0) };
}

async function criarClientePacoteParaAgendamento(pacoteDefId, clienteId, dataAgendamento) {
  var tenantId = getCurrentTenantId();
  var defQuery = supabaseClient.from('pacotes').select('*').eq('id', pacoteDefId).eq('ativo', true).maybeSingle();
  if (tenantId) defQuery = defQuery.eq('tenant_id', tenantId);
  var defResp = await defQuery;
  if (defResp.error || !defResp.data) throw new Error('Pacote ativo não encontrado para venda.');
  var p = defResp.data;
  var inicio = dataAgendamento || pacoteTodayISO();
  var expiracao = pacoteAddDaysISO(inicio, p.validade_dias || 0);
  // REGRA FINAL: vender o pacote NÃO consome crédito na criação do agendamento.
  // A 1ª sessão fica preparada como pacote_uso e só será debitada na conclusão.
  var restante = Math.max(Number(p.quantidade_total || 0), 0);
  var row = {
    tenant_id: tenantId,
    cliente_id: clienteId,
    pacote_id: p.id,
    quantidade_total: p.quantidade_total,
    quantidade_restante: restante,
    preco_unitario: p.preco_unitario_final,
    preco_total: p.preco_total,
    data_inicio: inicio,
    data_expiracao: expiracao,
    status: restante <= 0 ? 'concluido' : 'ativo'
  };
  var ins = await supabaseClient.from('cliente_pacotes').insert([row]).select().single();
  if (ins.error || !ins.data) throw new Error('Não foi possível vender o pacote.');
  return {
    id: ins.data.id,
    preco_unitario: Number(ins.data.preco_unitario || 0),
    preco_total: Number(ins.data.preco_total || 0)
  };
}

async function buscarClientePacoteParaVendaExistente(clientePacoteId) {
  var tenantId = getCurrentTenantId();
  var query = supabaseClient.from('cliente_pacotes').select('*').eq('id', clientePacoteId).maybeSingle();
  if (tenantId) query = query.eq('tenant_id', tenantId);
  var resp = await query;
  if (resp.error || !resp.data) throw new Error('Pacote vendido não encontrado.');
  return {
    id: resp.data.id,
    preco_unitario: Number(resp.data.preco_unitario || 0),
    preco_total: Number(resp.data.preco_total || 0)
  };
}

async function consumirCreditosPacoteDoAgendamento(agendamentoId) {
  if (!agendamentoId) return true;
  var tenantId = getCurrentTenantId();
  var query = supabaseClient.from('agendamento_servicos')
    .select('id, cliente_pacote_id, origem, credito_consumido')
    .eq('agendamento_id', agendamentoId)
    .eq('origem', 'pacote_uso')
    .not('cliente_pacote_id', 'is', null)
    .eq('credito_consumido', false);
  if (tenantId) query = query.eq('tenant_id', tenantId);
  var resp = await query;
  if (resp.error) {
    console.error('[pacote] erro buscando créditos pendentes:', resp.error);
    throw new Error('Não foi possível conferir os créditos do pacote.');
  }

  var linhas = resp.data || [];
  for (var i = 0; i < linhas.length; i++) {
    var linha = linhas[i];
    await consumirPacoteExistente(linha.cliente_pacote_id);
    var updLinha = supabaseClient.from('agendamento_servicos')
      .update({ credito_consumido: true })
      .eq('id', linha.id);
    if (tenantId) updLinha = updLinha.eq('tenant_id', tenantId);
    var updResp = await updLinha;
    if (updResp.error) {
      console.error('[pacote] erro marcando crédito como consumido:', updResp.error);
      throw new Error('Crédito consumido, mas não foi possível marcar o agendamento.');
    }
  }
  return true;
}

async function devolverCreditosPacoteDoAgendamento(agendamentoId) {
  if (!agendamentoId) return true;
  var tenantId = getCurrentTenantId();
  // Só devolve créditos que foram realmente consumidos na conclusão.
  // Linhas pendentes (credito_consumido=false) não alteraram saldo e não devem devolver nada.
  var query = supabaseClient.from('agendamento_servicos')
    .select('id, cliente_pacote_id, origem, credito_consumido')
    .eq('agendamento_id', agendamentoId)
    .eq('origem', 'pacote_uso')
    .eq('credito_consumido', true)
    .not('cliente_pacote_id', 'is', null);
  if (tenantId) query = query.eq('tenant_id', tenantId);
  var resp = await query;
  if (resp.error) {
    console.warn('Erro ao buscar créditos para devolução:', resp.error);
    return false;
  }
  for (var i = 0; i < (resp.data || []).length; i++) {
    var linha = resp.data[i];
    var cpId = linha.cliente_pacote_id;
    // 🔒 Proteção contra duplicidade (estorno único):
    // 1) Tenta marcar a linha como NÃO consumida ANTES de devolver o crédito.
    //    Só prossegue se conseguir flipar de true→false (operação atômica via filtro).
    // 2) Se outro evento já tiver virado para false, esta query não atualiza
    //    nenhuma linha e pulamos a devolução — evita estorno em dobro por
    //    reprocessamento (delete + cancel, cancel duplo, etc.).
    var flipQuery = supabaseClient.from('agendamento_servicos')
      .update({ credito_consumido: false })
      .eq('id', linha.id)
      .eq('credito_consumido', true)
      .select('id');
    if (tenantId) flipQuery = flipQuery.eq('tenant_id', tenantId);
    var flipResp = await flipQuery;
    if (flipResp.error) {
      console.warn('[pacote][devolver] não consegui marcar linha como devolvida:', flipResp.error);
      continue;
    }
    if (!flipResp.data || flipResp.data.length === 0) {
      // Já devolvido por outro caminho — não devolver de novo.
      continue;
    }
    var cpQuery = supabaseClient.from('cliente_pacotes').select('*').eq('id', cpId).maybeSingle();
    if (tenantId) cpQuery = cpQuery.eq('tenant_id', tenantId);
    var cpResp = await cpQuery;
    if (!cpResp.data) continue;
    var novoSaldo = Math.min(Number(cpResp.data.quantidade_restante || 0) + 1, Number(cpResp.data.quantidade_total || 0));
    var statusAtual = cpResp.data.status;
    var novoStatus = novoSaldo > 0 && statusAtual !== 'cancelado' ? 'ativo' : statusAtual;
    var upd = supabaseClient.from('cliente_pacotes').update({ quantidade_restante: novoSaldo, status: novoStatus }).eq('id', cpId);
    if (tenantId) upd = upd.eq('tenant_id', tenantId);
    await upd;
  }
  return true;
}

/* ============================================================
   PACOTE-FIX: helper para gravar linhas de agendamento_servicos
   aplicando a REGRA FINAL financeiro x operacional:

   - avulso          → 1 linha, preço normal, origem='avulso'
   - pacote_uso      → 1 linha, preço=0, origem='pacote_uso', crédito PENDENTE
   - pacote_venda    → 2 linhas:
        a) origem='pacote_venda', preço=preco_total do pacote (RECEITA imediata)
        b) origem='pacote_uso', preço=0, crédito PENDENTE até a conclusão

   Ou seja: venda fatura agora; uso só consome crédito ao concluir.
   ============================================================ */
async function inserirLinhasServicoAgendamento(opts) {
  // opts: { agId, s, svcObj, svcProfId, clienteId, dataAg, tenantId }
  var s = opts.s, svcObj = opts.svcObj;
  var precoAvulso = (s.precoEscolhido != null) ? Number(s.precoEscolhido) : Number(svcObj.preco || 0);

  // Caso 1: usar pacote existente — NÃO consome crédito na criação/edição.
  if (s.pacote && s.pacote.acao === 'usar') {
    var cp = s.pacote.creditoConsumido
      ? await buscarClientePacoteParaVendaExistente(s.pacote.clientePacoteId)
      : await buscarClientePacoteDisponivel(s.pacote.clientePacoteId);
    var rowUso = {
      agendamento_id: opts.agId,
      servico_id: svcObj.id,
      profissional_id: opts.svcProfId,
      preco: 0,
      duracao: svcObj.duracao,
      cor_id: null,
      cliente_pacote_id: cp.id,
      origem: 'pacote_uso',
      credito_consumido: !!s.pacote.creditoConsumido,
      tenant_id: opts.tenantId
    };
    var r = await supabaseClient.from('agendamento_servicos').insert([rowUso]).select();
    if (r.error) { console.error('Erro inserir uso de pacote:', r.error); return false; }
    await saveServiceColors(r.data[0].id, s, opts.tenantId);
    return true;
  }

  // Caso 2: venda de pacote já existente no agendamento — preserva a receita original
  // ao salvar/concluir, sem vender outro pacote e sem transformar em serviço avulso.
  if (s.pacote && s.pacote.acao === 'venda_existente') {
    var vendaExistente = await buscarClientePacoteParaVendaExistente(s.pacote.clientePacoteId);
    var precoVendaExistente = Number(s.pacote.pacoteVendaPreco || vendaExistente.preco_total || 0);
    var rowVendaExistente = {
      agendamento_id: opts.agId,
      servico_id: svcObj.id,
      profissional_id: opts.svcProfId,
      preco: precoVendaExistente,
      duracao: 1,
      cor_id: null,
      cliente_pacote_id: vendaExistente.id,
      origem: 'pacote_venda',
      credito_consumido: false,
      tenant_id: opts.tenantId
    };
    var rve = await supabaseClient.from('agendamento_servicos').insert([rowVendaExistente]).select();
    if (rve.error) { console.error('Erro reinserir venda de pacote:', rve.error); return false; }

    var rowUsoExistente = {
      agendamento_id: opts.agId,
      servico_id: svcObj.id,
      profissional_id: opts.svcProfId,
      preco: 0,
      duracao: svcObj.duracao,
      cor_id: null,
      cliente_pacote_id: vendaExistente.id,
      origem: 'pacote_uso',
      credito_consumido: !!s.pacote.creditoConsumido,
      tenant_id: opts.tenantId
    };
    var rue = await supabaseClient.from('agendamento_servicos').insert([rowUsoExistente]).select();
    if (rue.error) { console.error('Erro reinserir uso pós-venda:', rue.error); return false; }
    await saveServiceColors(rue.data[0].id, s, opts.tenantId);
    return true;
  }

  // Caso 3: vender pacote novo (gera receita TOTAL agora + consumo pendente da 1ª sessão)
  if (s.pacote && s.pacote.acao === 'vender') {
    var vendido = await criarClientePacoteParaAgendamento(s.pacote.pacoteDefId, opts.clienteId, opts.dataAg);

    // (a) Linha de RECEITA — venda do pacote
    var rowVenda = {
      agendamento_id: opts.agId,
      servico_id: svcObj.id,
      profissional_id: opts.svcProfId,
      preco: Number(vendido.preco_total || 0),
      duracao: 1,
      cor_id: null,
      cliente_pacote_id: vendido.id,
      origem: 'pacote_venda',
      credito_consumido: false,
      tenant_id: opts.tenantId
    };
    var rv = await supabaseClient.from('agendamento_servicos').insert([rowVenda]).select();
    if (rv.error) { console.error('Erro inserir venda de pacote:', rv.error); return false; }

    // (b) Linha operacional — 1ª sessão do pacote, ainda SEM consumo de crédito.
    var rowUso2 = {
      agendamento_id: opts.agId,
      servico_id: svcObj.id,
      profissional_id: opts.svcProfId,
      preco: 0,
      duracao: svcObj.duracao,
      cor_id: null,
      cliente_pacote_id: vendido.id,
      origem: 'pacote_uso',
      credito_consumido: false,
      tenant_id: opts.tenantId
    };
    var ru = await supabaseClient.from('agendamento_servicos').insert([rowUso2]).select();
    if (ru.error) { console.error('Erro inserir uso pós-venda:', ru.error); return false; }
    await saveServiceColors(ru.data[0].id, s, opts.tenantId);
    return true;
  }

  // Caso 4: avulso
  var rowAv = {
    agendamento_id: opts.agId,
    servico_id: svcObj.id,
    profissional_id: opts.svcProfId,
    preco: precoAvulso,
    duracao: svcObj.duracao,
    cor_id: null,
    cliente_pacote_id: null,
    origem: 'avulso',
    credito_consumido: false,
    tenant_id: opts.tenantId
  };
  var ra = await supabaseClient.from('agendamento_servicos').insert([rowAv]).select();
  if (ra.error) { console.error('Erro inserir agendamento_servicos:', ra.error); return false; }
  await saveServiceColors(ra.data[0].id, s, opts.tenantId);
  return true;
}


// ❌ Rotina legada de gravação retroativa de concluded_at removida (Auto Buffer).
// concluded_at só é gravado na confirmação do pagamento.

insertAppointment = async function(apt) {
  var tenantId = getCurrentTenantId();
  var clienteObj = clients.find(function(c) { return c.nome === apt.cliente; });
  var clienteId = clienteObj ? clienteObj.id : null;
  if (!clienteId) { console.error('Cliente não encontrado:', apt.cliente); return false; }
  var profObj = allProfissionais.find(function(p) { return p.nome === apt.profissional; });
  var profId = profObj ? profObj.id : null;
  if (!profId) { console.error('Profissional não encontrado:', apt.profissional); return false; }

  var row = {
    cliente_id: clienteId,
    cliente_nome: apt.cliente,
    cliente_telefone: apt.telefone,
    profissional_id: profId,
    data: apt.data,
    hora: apt.hora,
    observacoes: apt.observacoes || '',
    tenant_id: tenantId
  };
  var resp = await supabaseClient.from('agendamentos').insert([row]).select();
  if (resp.error) { console.error('Erro inserir agendamento:', resp.error); return false; }
  var agId = resp.data[0].id;

  for (var i = 0; i < (apt.servicos || []).length; i++) {
    var s = apt.servicos[i];
    var svcObj = pacoteGetServicoByNome(s.servico);
    if (!svcObj) continue;
    var svcProfObj = allProfissionais.find(function(p) { return p.nome === s.profissional; });
    var svcProfId = svcProfObj ? svcProfObj.id : profId;
    try {
      var ok = await inserirLinhasServicoAgendamento({
        agId: agId, s: s, svcObj: svcObj, svcProfId: svcProfId,
        clienteId: clienteId, dataAg: apt.data, tenantId: tenantId
      });
      if (!ok) return false;
    } catch (err) {
      console.error(err);
      showToast(err.message || 'Erro ao aplicar pacote.', 'error');
      return false;
    }
  }
  return true;
};

updateAppointment = async function(id, apt) {
  // Editar/salvar agendamento não pode devolver crédito nem mexer no financeiro.
  // Créditos só são consumidos na conclusão e devolvidos no cancelamento/exclusão.
  var tenantId = getCurrentTenantId();
  var profObj = allProfissionais.find(function(p) { return p.nome === apt.profissional; });
  var profId = profObj ? profObj.id : null;
  var row = {
    profissional_id: profId,
    data: apt.data,
    hora: apt.hora,
    observacoes: apt.observacoes || '',
    updated_at: new Date().toISOString()
  };
  var resp = await supabaseClient.from('agendamentos').update(row).eq('id', id);
  if (resp.error) { console.error('Erro atualizar agendamento:', resp.error); return false; }

  /* ============================================================
     🔧 FIX BUG 2 — CONSUMO DUPLICADO DE PACOTE
     Antes do DELETE/RECREATE das linhas, capturamos do BANCO
     (NÃO do DOM) quais cliente_pacotes JÁ tiveram crédito
     consumido neste agendamento. Após recriar, reaplicamos
     credito_consumido=true nessas mesmas linhas. Assim a
     conclusão posterior não consome de novo o mesmo crédito.
     ============================================================ */
  var __preCredits = {};
  try {
    var __snapQ = supabaseClient.from('agendamento_servicos')
      .select('cliente_pacote_id, credito_consumido')
      .eq('agendamento_id', id)
      .eq('origem', 'pacote_uso')
      .eq('credito_consumido', true)
      .not('cliente_pacote_id', 'is', null);
    if (tenantId) __snapQ = __snapQ.eq('tenant_id', tenantId);
    var __snapResp = await __snapQ;
    if (__snapResp.error) {
      console.warn('[pacote][update-snapshot] falhou:', __snapResp.error);
    } else {
      (__snapResp.data || []).forEach(function(r){
        if (r.cliente_pacote_id) __preCredits[r.cliente_pacote_id] = true;
      });
    }
  } catch (e) {
    console.warn('[pacote][update-snapshot] erro inesperado:', e);
  }

  await supabaseClient.from('agendamento_servicos').delete().eq('agendamento_id', id);

  var clienteObj = clients.find(function(c) { return c.nome === apt.cliente; });
  var clienteId = clienteObj ? clienteObj.id : null;
  for (var i = 0; i < (apt.servicos || []).length; i++) {
    var s = apt.servicos[i];
    var svcObj = pacoteGetServicoByNome(s.servico);
    if (!svcObj) continue;
    var svcProfObj = allProfissionais.find(function(p) { return p.nome === s.profissional; });
    var svcProfId = svcProfObj ? svcProfObj.id : profId;
    try {
      var ok2 = await inserirLinhasServicoAgendamento({
        agId: id, s: s, svcObj: svcObj, svcProfId: svcProfId,
        clienteId: clienteId, dataAg: apt.data, tenantId: tenantId
      });
      if (!ok2) return false;
    } catch (err) {
      console.error(err);
      showToast(err.message || 'Erro ao aplicar pacote.', 'error');
      return false;
    }
  }

  // 🔧 FIX BUG 2 (parte 2): reaplica credito_consumido=true nas linhas
  // pacote_uso recriadas cujo cliente_pacote_id já estava consumido
  // antes da edição. Fonte de verdade = banco (snapshot acima), nunca o DOM.
  try {
    var __cpIds = Object.keys(__preCredits);
    for (var __k = 0; __k < __cpIds.length; __k++) {
      var __cpId = __cpIds[__k];
      var __updQ = supabaseClient.from('agendamento_servicos')
        .update({ credito_consumido: true })
        .eq('agendamento_id', id)
        .eq('origem', 'pacote_uso')
        .eq('cliente_pacote_id', __cpId);
      if (tenantId) __updQ = __updQ.eq('tenant_id', tenantId);
      var __updResp = await __updQ;
      if (__updResp.error) console.warn('[pacote][update-reaplica] falhou:', __updResp.error);
    }
  } catch (e) {
    console.warn('[pacote][update-reaplica] erro inesperado:', e);
  }

  return true;
};

var pacoteOriginalDeleteAppointment = typeof deleteAppointment === 'function' ? deleteAppointment : null;

/* ============================================================
   🔧 FIX BUG 1 — PACOTE FANTASMA APÓS EXCLUSÃO
   Ao excluir um agendamento que contém venda de pacote
   (origem='pacote_venda'), invalida o(s) cliente_pacotes
   criado(s) naquela venda para que NÃO fiquem como saldo
   disponível depois que o faturamento sumiu.
   - NÃO deleta fisicamente o cliente_pacotes (preserva auditoria)
   - Marca status='cancelado' (com fallback para 'concluido' caso
     a CHECK constraint da coluna não tenha sido relaxada ainda)
   - Zera quantidade_restante para garantir inutilização imediata
   ============================================================ */
async function invalidarPacotesVendidosNoAgendamento(agendamentoId) {
  if (!agendamentoId) return;
  var tenantId = getCurrentTenantId();
  try {
    var q = supabaseClient.from('agendamento_servicos')
      .select('cliente_pacote_id')
      .eq('agendamento_id', agendamentoId)
      .eq('origem', 'pacote_venda')
      .not('cliente_pacote_id', 'is', null);
    if (tenantId) q = q.eq('tenant_id', tenantId);
    var resp = await q;
    if (resp.error) { console.warn('[pacote][invalidar-venda] busca falhou:', resp.error); return; }
    var ids = [];
    (resp.data || []).forEach(function(r){
      if (r.cliente_pacote_id && ids.indexOf(r.cliente_pacote_id) === -1) ids.push(r.cliente_pacote_id);
    });
    for (var i = 0; i < ids.length; i++) {
      var cpId = ids[i];
      var upd = supabaseClient.from('cliente_pacotes')
        .update({ status: 'cancelado', quantidade_restante: 0 })
        .eq('id', cpId);
      if (tenantId) upd = upd.eq('tenant_id', tenantId);
      var ur = await upd;
      if (ur.error) {
        console.warn('[pacote][invalidar-venda] status=cancelado falhou, fallback para concluido:', ur.error);
        var upd2 = supabaseClient.from('cliente_pacotes')
          .update({ status: 'concluido', quantidade_restante: 0 })
          .eq('id', cpId);
        if (tenantId) upd2 = upd2.eq('tenant_id', tenantId);
        await upd2;
      }
    }
  } catch (e) {
    console.warn('[pacote][invalidar-venda] erro inesperado:', e);
  }
}

/* ============================================================
   🛡️ PACOTE-FIX (INTEGRIDADE) — bloqueio de exclusão de venda
   Se este agendamento contém origem='pacote_venda' e existirem
   OUTROS agendamentos consumindo créditos do(s) cliente_pacote(s)
   gerados aqui, NÃO permitir a exclusão.
   Retorna { ok:false, motivo, totalUsosExternos } ou { ok:true }.
   ============================================================ */
async function checarBloqueioExclusaoPacoteVenda(agendamentoId) {
  if (!agendamentoId) return { ok: true };
  var tenantId = getCurrentTenantId();
  try {
    var qVenda = supabaseClient.from('agendamento_servicos')
      .select('cliente_pacote_id')
      .eq('agendamento_id', agendamentoId)
      .eq('origem', 'pacote_venda')
      .not('cliente_pacote_id', 'is', null);
    if (tenantId) qVenda = qVenda.eq('tenant_id', tenantId);
    var rVenda = await qVenda;
    if (rVenda.error) {
      console.warn('[pacote][bloqueio-exclusao] busca venda falhou:', rVenda.error);
      return { ok: true }; // fail-open para não travar app por erro de leitura
    }
    var cpIds = [];
    (rVenda.data || []).forEach(function(r){
      if (r.cliente_pacote_id && cpIds.indexOf(r.cliente_pacote_id) === -1) cpIds.push(r.cliente_pacote_id);
    });
    if (cpIds.length === 0) return { ok: true };

    // Descobre TODOS os agendamentos que ORIGINARAM (venderam) esses pacotes.
    // A utilização feita dentro do próprio agendamento que vendeu o pacote
    // NÃO conta como utilização externa e, portanto, não deve bloquear.
    var origemIds = {};
    origemIds[String(agendamentoId)] = true; // o próprio agendamento A é sempre origem
    var qOrigens = supabaseClient.from('agendamento_servicos')
      .select('agendamento_id, cliente_pacote_id')
      .in('cliente_pacote_id', cpIds)
      .eq('origem', 'pacote_venda')
      .not('agendamento_id', 'is', null);
    if (tenantId) qOrigens = qOrigens.eq('tenant_id', tenantId);
    var rOrigens = await qOrigens;
    if (rOrigens.error) {
      console.warn('[pacote][bloqueio-exclusao] busca origens falhou:', rOrigens.error);
      return { ok: true };
    }
    (rOrigens.data || []).forEach(function(r){
      if (r.agendamento_id) origemIds[String(r.agendamento_id)] = true;
    });

    var qUsos = supabaseClient.from('agendamento_servicos')
      .select('agendamento_id, cliente_pacote_id, origem, credito_consumido')
      .in('cliente_pacote_id', cpIds)
      .eq('origem', 'pacote_uso')
      .eq('credito_consumido', true)
      .not('agendamento_id', 'is', null);
    if (tenantId) qUsos = qUsos.eq('tenant_id', tenantId);
    var rUsos = await qUsos;
    if (rUsos.error) {
      console.warn('[pacote][bloqueio-exclusao] busca usos falhou:', rUsos.error);
      return { ok: true };
    }
    var rows = rUsos.data || [];
    // Pré-seleciona apenas agendamentos distintos que NÃO são a origem da venda.
    // A query já filtra credito_consumido=true, então usos estornados não bloqueiam.
    // (comparação em string para evitar divergência de tipo numérico/uuid)
    var agsCandidatos = {};
    rows.forEach(function(r){
      if (r.agendamento_id && !origemIds[String(r.agendamento_id)]) {
        agsCandidatos[String(r.agendamento_id)] = true;
      }
    });
    var agIdsCandidatos = Object.keys(agsCandidatos);
    if (agIdsCandidatos.length === 0) return { ok: true };

    // Confirma quais candidatos ainda estão ativos. Agendamentos cancelados,
    // desmarcados, excluídos ou cancelado_com_venda não devem impedir o
    // cancelamento da venda original do pacote.
    var qAgs = supabaseClient.from('agendamentos')
      .select('id, status, conclusion_type')
      .in('id', agIdsCandidatos);
    if (tenantId) qAgs = qAgs.eq('tenant_id', tenantId);
    var rAgs = await qAgs;
    if (rAgs.error) {
      console.warn('[pacote][bloqueio-exclusao] busca agendamentos de uso falhou:', rAgs.error);
      return { ok: true };
    }

    var agsAtivos = {};
    (rAgs.data || []).forEach(function(a){
      if (a && a.id && !(typeof isAppointmentCancelled === 'function' && isAppointmentCancelled(a))) {
        agsAtivos[String(a.id)] = true;
      }
    });
    var totalAg = Object.keys(agsAtivos).length;
    if (totalAg > 0) {
      return {
        ok: false,
        motivo: 'Este pacote possui ' + totalAg + ' agendamento(s) utilizando seus créditos. ' +
                'Exclua primeiro os agendamentos de uso do pacote antes de remover a venda.',
        totalUsosExternos: totalAg
      };
    }
    return { ok: true };
  } catch (e) {
    console.warn('[pacote][bloqueio-exclusao] erro inesperado:', e);
    return { ok: true };
  }
}

deleteAppointment = async function(id) {
  // 🛡️ Bloqueio de integridade: venda de pacote com usos vinculados externos.
  var guard = await checarBloqueioExclusaoPacoteVenda(id);
  if (!guard.ok) {
    var err = new Error(guard.motivo);
    err.code = 'PACOTE_VENDA_BLOQUEADA';
    err.totalUsosExternos = guard.totalUsosExternos;
    throw err;
  }
  // Devolve créditos JÁ consumidos das linhas de uso (regra antiga preservada).
  await devolverCreditosPacoteDoAgendamento(id);
  // 🔧 BUG 1: invalida pacotes vendidos NESTE agendamento (pacote fantasma).
  await invalidarPacotesVendidosNoAgendamento(id);
  return pacoteOriginalDeleteAppointment ? pacoteOriginalDeleteAppointment(id) : false;
};

saveAppointment = async function(e) {
  if (e && typeof e.preventDefault === 'function') e.preventDefault();
  if (currentUser.role === 'colaborador' && !currentUser.profissionalNome) {
    showToast('Seu usuário não está vinculado a um profissional. Contate o administrador.');
    return;
  }
  var servicos = collectServicosComPacotes();
  if (servicos.length === 0) { showToast('Adicione pelo menos um serviço!'); return; }
  var apt = {
    cliente: document.getElementById('ag-cliente').value.trim(),
    telefone: document.getElementById('ag-telefone').value.trim(),
    profissional: servicos[0].profissional,
    servico: servicos[0].servico,
    data: document.getElementById('ag-data').value,
    hora: document.getElementById('ag-hora-h').value + ':' + document.getElementById('ag-minuto').value,
    servicos: servicos
  };
  if (!apt.cliente || !apt.data || !apt.hora) return;

  var ok = false;
  try {
    ok = editingAppointmentId
      ? await updateAppointment(editingAppointmentId, apt)
      : await insertAppointment(apt);
  } catch (err) {
    console.error('[saveAppointment] erro inesperado:', err);
    showToast('Erro ao salvar: ' + (err && err.message ? err.message : 'desconhecido'), 'error');
    return;
  }

  if (!ok) { showToast('Erro ao salvar!'); return; }

  var __wasEditingAppointment = !!editingAppointmentId;
  try {
    showToast(__wasEditingAppointment ? 'Agendamento atualizado!' : 'Agendamento criado!', 'success');
  } catch (errToast) {
    console.error('[saveAppointment] showToast falhou:', errToast);
  }
  try {
    if (!__wasEditingAppointment && typeof window.playAppointmentSound === 'function') {
      window.playAppointmentSound();
    }
  } catch (errSound) {
    console.error('[saveAppointment] playAppointmentSound falhou:', errSound);
  }

  // 🔒 PACOTE-FIX (BUG 1): garante fechamento do modal mesmo após fluxo de pacote
  // (que faz 2 inserts). Forçamos remoção da classe .active e liberação do scroll.
  try { closeModal('modal-agendamento'); } catch (_) {}
  try {
    var __m = document.getElementById('modal-agendamento');
    if (__m) __m.classList.remove('active');
    if (!document.querySelector('.modal-overlay.active')) document.body.style.overflow = '';
  } catch (_) {}
  editingAppointmentId = null;

  try { await loadAppointments(); } catch (err) { console.warn('[saveAppointment] loadAppointments falhou:', err); }
  try { renderCalendar(); } catch (_) {}
  try { renderDayDetail(); } catch (_) {}
};

/* ===== CRUD PACOTES ===== */
function initPacotesUi() {
  ['pacote-servico-id', 'pacote-quantidade-total', 'pacote-tipo-desconto', 'pacote-valor-desconto'].forEach(function(id) {
    var el = document.getElementById(id);
    if (el && !el.dataset.previewBound) {
      el.dataset.previewBound = '1';
      el.addEventListener('input', atualizarPreviewPacote);
      el.addEventListener('change', atualizarPreviewPacote);
    }
  });
}

async function populatePacoteServicoSelect() {
  var select = document.getElementById('pacote-servico-id');
  if (!select) return;
  pacoteServicosCache = (allServicos || []).filter(function(s) { return s.ativo !== false; });
  if (pacoteServicosCache.length === 0) {
    await loadServicos();
    pacoteServicosCache = (allServicos || []).filter(function(s) { return s.ativo !== false; });
  }
  select.innerHTML = '<option value="">Selecione...</option>';
  pacoteServicosCache.forEach(function(s) {
    var opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = s.nome + ' — ' + pacoteMoney(s.preco);
    opt.dataset.preco = s.preco;
    select.appendChild(opt);
  });
}

function calcularValoresPacoteForm() {
  var servicoId = (document.getElementById('pacote-servico-id') || {}).value;
  var svc = pacoteGetServicoById(servicoId);
  var precoOriginal = Number((svc && svc.preco) || 0);
  var qtd = parseInt((document.getElementById('pacote-quantidade-total') || {}).value, 10) || 0;
  var tipo = (document.getElementById('pacote-tipo-desconto') || {}).value || 'percentual';
  var desconto = pacoteNumber((document.getElementById('pacote-valor-desconto') || {}).value);
  var precoUnitario = 0;
  if (qtd > 0) {
    precoUnitario = tipo === 'percentual'
      ? precoOriginal * (1 - desconto / 100)
      : ((precoOriginal * qtd) - desconto) / qtd;
  }
  if (precoUnitario < 0) precoUnitario = 0;
  return { precoOriginal: precoOriginal, quantidade: qtd, tipo: tipo, desconto: desconto, precoUnitario: precoUnitario, precoTotal: precoUnitario * qtd };
}

function atualizarPreviewPacote() {
  var box = document.getElementById('pacote-preview');
  if (!box) return;
  var v = calcularValoresPacoteForm();
  box.innerHTML =
    '<div><span>Preço original</span><strong>' + pacoteMoney(v.precoOriginal) + '</strong></div>' +
    '<div><span>Preço por uso</span><strong>' + pacoteMoney(v.precoUnitario) + '</strong></div>' +
    '<div><span>Total do pacote</span><strong>' + pacoteMoney(v.precoTotal) + '</strong></div>';
}

async function loadPacotes() {
  var tbody = document.getElementById('pacotes-tbody');
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="7">Carregando...</td></tr>';
  var tenantId = getCurrentTenantId();
  var query = supabaseClient.from('pacotes').select('*, servicos(id, nome, preco)').order('created_at', { ascending: false });
  if (tenantId) query = query.eq('tenant_id', tenantId);
  var resp = await query;
  if (resp.error) {
    console.error('Erro pacotes:', resp.error);
    tbody.innerHTML = '<tr><td colspan="7">Erro ao carregar pacotes.</td></tr>';
    return;
  }
  renderPacotes(resp.data || []);
}

function renderPacotes(rows) {
  var tbody = document.getElementById('pacotes-tbody');
  if (!tbody) return;
  if (!rows.length) {
    tbody.innerHTML = '<tr class="pacotes-empty-row"><td colspan="7">Nenhum pacote cadastrado.</td></tr>';
    return;
  }
  tbody.innerHTML = rows.map(function(p) {
    return '<tr>' +
      '<td data-label="Nome">' + pacoteEscapeHtml(p.nome) + '</td>' +
      '<td data-label="Serviço">' + pacoteEscapeHtml((p.servicos && p.servicos.nome) || '-') + '</td>' +
      '<td data-label="Qtd.">' + p.quantidade_total + '</td>' +
      '<td data-label="Total">' + pacoteMoney(p.preco_total) + '</td>' +
      '<td data-label="Validade">' + p.validade_dias + ' dias</td>' +
      '<td data-label="Status"><span class="status-badge ' + (p.ativo ? 'ativo' : 'inativo') + '">' + (p.ativo ? 'Ativo' : 'Inativo') + '</span></td>' +
      '<td data-label="Ações" class="pacote-acoes">' +
        '<div class="pacote-acoes-inline">' +
          '<button class="pacote-icon-btn" type="button" title="Editar" onclick="editarPacote(\'' + p.id + '\')"><i class="fa-solid fa-pen"></i></button>' +
          '<button class="pacote-toggle-switch ' + (p.ativo ? 'is-active' : '') + '" type="button" title="Ativar/Inativar" onclick="togglePacoteAtivo(\'' + p.id + '\', ' + (!p.ativo) + ')"><span class="track"></span><span class="thumb"></span></button>' +
        '</div>' +
      '</td>' +
    '</tr>';
  }).join('');
}

async function openModalNovoPacote() {
  pacoteCrudEditId = null;
  var form = document.getElementById('form-pacote');
  if (form) form.reset();
  var ativo = document.getElementById('pacote-ativo');
  if (ativo) ativo.checked = true;
  var dispExt = document.getElementById('pacote-disponivel-externo');
  if (dispExt) dispExt.checked = true; // default: true (novos pacotes visíveis no externo)
  var title = document.getElementById('modal-pacote-titulo');
  if (title) title.textContent = 'Novo Pacote';
  await populatePacoteServicoSelect();
  var svcSel = document.getElementById('pacote-servico-id');
  if (svcSel) svcSel.disabled = false;
  initPacotesUi();
  atualizarPreviewPacote();
  openModal('modal-pacote');
}

async function editarPacote(id) {
  pacoteCrudEditId = id;
  await populatePacoteServicoSelect();
  var tenantId = getCurrentTenantId();
  var query = supabaseClient.from('pacotes').select('*').eq('id', id).maybeSingle();
  if (tenantId) query = query.eq('tenant_id', tenantId);
  var resp = await query;
  if (resp.error || !resp.data) { showToast('Pacote não encontrado.', 'error'); return; }
  var p = resp.data;
  document.getElementById('pacote-nome').value = p.nome || '';
  document.getElementById('pacote-servico-id').value = p.servico_id || '';
  document.getElementById('pacote-servico-id').disabled = true;
  document.getElementById('pacote-quantidade-total').value = p.quantidade_total || 1;
  document.getElementById('pacote-quantidade-total').disabled = true;
  document.getElementById('pacote-tipo-desconto').value = p.tipo_desconto || 'percentual';
  document.getElementById('pacote-valor-desconto').value = p.valor_desconto || 0;
  document.getElementById('pacote-validade-dias').value = p.validade_dias || 30;
  document.getElementById('pacote-ativo').checked = !!p.ativo;
  var _dispExtEl = document.getElementById('pacote-disponivel-externo');
  if (_dispExtEl) {
    // Compatibilidade com pacotes antigos: se o campo for null/undefined, assume true.
    _dispExtEl.checked = (p.disponivel_agendamento_externo === false) ? false : true;
  }
  document.getElementById('modal-pacote-titulo').textContent = 'Editar Pacote';
  initPacotesUi();
  atualizarPreviewPacote();
  openModal('modal-pacote');
}

async function salvarPacoteCrud(e) {
  e.preventDefault();
  var tenantId = getCurrentTenantId();
  var nome = document.getElementById('pacote-nome').value.trim();
  var servicoId = document.getElementById('pacote-servico-id').value;
  var qtd = parseInt(document.getElementById('pacote-quantidade-total').value, 10) || 0;
  var validade = parseInt(document.getElementById('pacote-validade-dias').value, 10) || 0;
  var ativo = document.getElementById('pacote-ativo').checked;
  var _dispExtEl2 = document.getElementById('pacote-disponivel-externo');
  var disponivelExterno = _dispExtEl2 ? !!_dispExtEl2.checked : true;
  var valores = calcularValoresPacoteForm();
  if (!nome || !servicoId) { showToast('Preencha nome e serviço.', 'error'); return; }
  if (qtd <= 0) { showToast('Quantidade deve ser maior que zero.', 'error'); return; }
  if (validade <= 0) { showToast('Validade deve ser maior que zero.', 'error'); return; }
  var row = {
    nome: nome,
    tipo_desconto: valores.tipo,
    valor_desconto: valores.desconto,
    validade_dias: validade,
    ativo: ativo,
    disponivel_agendamento_externo: disponivelExterno,
    preco_original_unitario: valores.precoOriginal,
    preco_unitario_final: valores.precoUnitario,
    preco_total: valores.precoTotal
  };
  var resp;
  if (pacoteCrudEditId) {
    resp = await supabaseClient.from('pacotes').update(row).eq('id', pacoteCrudEditId);
  } else {
    row.tenant_id = tenantId;
    row.servico_id = servicoId;
    row.quantidade_total = qtd;
    resp = await supabaseClient.from('pacotes').insert([row]);
  }
  if (resp.error) { console.error('Erro salvar pacote:', resp.error); showToast('Erro ao salvar pacote.', 'error'); return; }
  showToast(pacoteCrudEditId ? 'Pacote atualizado!' : 'Pacote criado!');
  closeModal('modal-pacote');
  await loadPacotes();
}

async function togglePacoteAtivo(id, ativo) {
  var resp = await supabaseClient.from('pacotes').update({ ativo: ativo }).eq('id', id);
  if (resp.error) { showToast('Erro ao alterar status.', 'error'); return; }
  showToast(ativo ? 'Pacote ativado!' : 'Pacote inativado!');
  await loadPacotes();
}

var pacoteOriginalSwitchPage = typeof switchPage === 'function' ? switchPage : null;
switchPage = function(page) {
  if (pacoteOriginalSwitchPage) pacoteOriginalSwitchPage(page);
  if (page === 'pacotes') {
    initPacotesUi();
    populatePacoteServicoSelect();
    loadPacotes();
  }
};

document.addEventListener('DOMContentLoaded', function() {
  initPacotesUi();
  var formPacote = document.getElementById('form-pacote');
  if (formPacote && !formPacote.dataset.bound) {
    formPacote.dataset.bound = '1';
    formPacote.addEventListener('submit', salvarPacoteCrud);
  }
  // Carrega Geral assim que entra em Configurações
  if (typeof carregarConfigGeral === 'function') {
    setTimeout(carregarConfigGeral, 300);
  }
});

/* ============================================================
   AGENDAMENTO PELO CLIENTE — Feature flag + Link público
   Tabela: public.tenant_settings (uma linha por tenant)
   ============================================================ */
async function carregarConfigGeral() {
  var tenantId = getCurrentTenantId();
  if (!tenantId) {
    // Sem tenant ainda? Renderiza a UI com defaults para o usuário poder
    // pelo menos visualizar a estrutura (será re-renderizada quando logar).
    try { renderHorarioSemanalUI(); } catch (_) {}
    return;
  }
  try {
    // Lê SEMPRE direto da tabela. Inclui horarios_semanais (jsonb) novo
    // + horario_inicio/horario_fim (legado, usado como fallback).
    var resp = await supabaseClient
      .from('tenant_settings')
      .select('permitir_agendamento_cliente, horario_inicio, horario_fim, horarios_semanais, destacar_clientes_inativos, dias_inatividade_clientes, inactive_customer_automation_enabled, whatsapp_magic_link_enabled, exigir_senha_cancelamento, appointment_interval_minutes')
      .eq('tenant_id', tenantId)
      .maybeSingle();

    var on = false;
    var hIniLegacy = '07:00';
    var hFimLegacy = '21:00';
    var horariosJsonb = null;

    if (resp && resp.data) {
      on = !!resp.data.permitir_agendamento_cliente;
      if (resp.data.horario_inicio) hIniLegacy = String(resp.data.horario_inicio).slice(0, 5);
      if (resp.data.horario_fim)    hFimLegacy = String(resp.data.horario_fim).slice(0, 5);
      horariosJsonb = resp.data.horarios_semanais || null;
    } else {
      // Fallback via RPC (RLS, etc)
      try {
        var rpc = await supabaseClient.rpc('get_tenant_settings', { p_tenant: tenantId });
        if (!rpc.error && rpc.data && rpc.data.length) {
          on = !!rpc.data[0].permitir_agendamento_cliente;
          if (rpc.data[0].horario_inicio) hIniLegacy = String(rpc.data[0].horario_inicio).slice(0, 5);
          if (rpc.data[0].horario_fim)    hFimLegacy = String(rpc.data[0].horario_fim).slice(0, 5);
          horariosJsonb = rpc.data[0].horarios_semanais || null;
        }
      } catch (_) { /* mantém defaults */ }
    }

    // Atualiza UI da feature flag (Agendamento pelo cliente)
    var chk = document.getElementById('cfg-permitir-agendamento-cliente');
    if (chk) chk.checked = on;
    atualizarLinkAgendamentoCliente(on);

    // === Clientes inativos ===
    var inativosOn = false;
    var inativosDias = 30;
    if (resp && resp.data) {
      inativosOn = !!resp.data.destacar_clientes_inativos;
      if (resp.data.dias_inatividade_clientes != null) {
        inativosDias = Number(resp.data.dias_inatividade_clientes) || 30;
      }
    }
    INATIVO_CFG.ativo = inativosOn;
    INATIVO_CFG.dias = inativosDias;
    var chkIna = document.getElementById('cfg-destacar-clientes-inativos');
    if (chkIna) chkIna.checked = inativosOn;
    var inpIna = document.getElementById('cfg-dias-inatividade-clientes');
    if (inpIna) inpIna.value = inativosDias;
    var boxIna = document.getElementById('dias-inatividade-box');
    if (boxIna) boxIna.style.display = inativosOn ? '' : 'none';

    // === Automação de clientes inativos (notify-inactive-customers) ===
    var icAuto = false;
    if (resp && resp.data) {
      icAuto = !!resp.data.inactive_customer_automation_enabled;
    }
    var chkIcAuto = document.getElementById('cfg-inactive-customer-automation');
    if (chkIcAuto) chkIcAuto.checked = icAuto;

    // === Automação WhatsApp com Link Mágico (create-whatsapp-session) ===
    var waMagicOn = false;
    if (resp && resp.data) {
      waMagicOn = !!resp.data.whatsapp_magic_link_enabled;
    }
    var chkWaMagic = document.getElementById('cfg-whatsapp-magic-link');
    if (chkWaMagic) chkWaMagic.checked = waMagicOn;

    // === Cancelamento: exigir senha admin (flag) ===
    var exigirSenha = true; // fail-safe
    if (resp && resp.data && resp.data.exigir_senha_cancelamento != null) {
      var valor = resp.data.exigir_senha_cancelamento;
      exigirSenha = (
        valor === true ||
        valor === 'true' ||
        valor === 1 ||
        valor === '1'
      );
    }
    CANCELAMENTO_CFG.exigir_senha = exigirSenha;
    var chkCxa = document.getElementById('cfg-exigir-senha-cancelamento');
    if (chkCxa) chkCxa.checked = exigirSenha;

    // === Intervalo dos agendamentos (fonte única) ===
    var intervalDb = null;
    if (resp && resp.data && resp.data.appointment_interval_minutes != null) {
      intervalDb = parseInt(resp.data.appointment_interval_minutes, 10);
    }
    setAppointmentInterval(intervalDb === 30 ? 30 : 15);
    var selInterval = document.getElementById('cfg-appointment-interval');
    if (selInterval) selInterval.value = String(getAppointmentInterval());
    try { renderIntervalPreview(); } catch(_) {}

    // Aplica horário semanal às variáveis globais (com fallback p/ legacy)
    BUSINESS_HOURS_BY_DAY = parseHorariosSemanais(horariosJsonb, hIniLegacy, hFimLegacy);
    recomputeBusinessEnvelope();

    // (Re)renderiza UI da lista semanal e select de horas
    renderHorarioSemanalUI();
    if (typeof populateAgHoraSelect === 'function') populateAgHoraSelect();
    try { renderResumoHorarioComercial(); } catch (_) {}

    // Re-renderiza agenda do dia
    try { if (typeof renderDayDetail === 'function') renderDayDetail(); } catch (_) {}
  } catch (e) {
    console.error('Erro ao carregar config geral:', e);
    // Mesmo em erro, renderiza a UI com defaults para o usuário poder
    // configurar e tentar salvar — sem isso a aba fica em branco.
    try { renderHorarioSemanalUI(); } catch (_) {}
    try { renderResumoHorarioComercial(); } catch (_) {}
  }
}

/* ============================================================
   UI da lista semanal (Configurações > Geral)
   ============================================================ */
function renderHorarioSemanalUI() {
  var root = document.getElementById('cfg-horario-semanal');
  if (!root) return;

  // Ordem de exibição: Segunda → Domingo (mais natural p/ negócio)
  var ordem = [1,2,3,4,5,6,0];
  var html = '';
  ordem.forEach(function(idx) {
    var dia = BUSINESS_HOURS_BY_DAY[idx] || Object.assign({}, DEFAULT_HORARIO_DIA);
    var label = DIA_LABELS[idx];
    var ativo = !!dia.ativo;
    var ini = dia.inicio || '09:00';
    var fim = dia.fim || '18:00';

    html += ''
      + '<div class="hc-day-row ' + (ativo ? '' : 'hc-off') + '" data-dayidx="' + idx + '">'
      +   '<div class="hc-day-name">' + label + '</div>'
      +   '<label class="hc-day-toggle" title="Ativar/desativar">'
      +     '<input type="checkbox" ' + (ativo ? 'checked' : '') + ' onchange="onHorarioToggle(' + idx + ', this.checked)">'
      +     '<span class="hc-slider"></span>'
      +   '</label>';

    if (ativo) {
      html += ''
        + '<div class="hc-day-times">'
        +   '<input type="time" step="900" value="' + ini + '" onchange="onHorarioChange(' + idx + ', \'inicio\', this.value)">'
        +   '<span class="hc-sep">até</span>'
        +   '<input type="time" step="900" value="' + fim + '" onchange="onHorarioChange(' + idx + ', \'fim\', this.value)">'
        + '</div>'
        + '<button type="button" class="hc-day-copy" onclick="copiarHorarioParaProximos(' + idx + ')" title="Copiar este horário para os próximos dias">'
        +   '<i class="fa-regular fa-copy"></i> copiar'
        + '</button>';
    } else {
      html += '<div class="hc-day-times hc-closed-mobile"><span class="hc-closed-label">Fechado</span></div>';
    }

    html += '</div>';
  });
  root.innerHTML = html;
}

function onHorarioToggle(idx, ativo) {
  if (!BUSINESS_HOURS_BY_DAY[idx]) BUSINESS_HOURS_BY_DAY[idx] = Object.assign({}, DEFAULT_HORARIO_DIA);
  BUSINESS_HOURS_BY_DAY[idx].ativo = !!ativo;
  if (ativo && !BUSINESS_HOURS_BY_DAY[idx].inicio) BUSINESS_HOURS_BY_DAY[idx].inicio = '09:00';
  if (ativo && !BUSINESS_HOURS_BY_DAY[idx].fim)    BUSINESS_HOURS_BY_DAY[idx].fim = '18:00';
  renderHorarioSemanalUI();
}

function onHorarioChange(idx, campo, valor) {
  if (!BUSINESS_HOURS_BY_DAY[idx]) BUSINESS_HOURS_BY_DAY[idx] = Object.assign({}, DEFAULT_HORARIO_DIA);
  BUSINESS_HOURS_BY_DAY[idx][campo] = String(valor || '').slice(0,5);
}

/* Atalho: aplica o horário da segunda-feira a todos os outros dias */
function aplicarHorarioParaTodos() {
  var seg = BUSINESS_HOURS_BY_DAY[1] || Object.assign({}, DEFAULT_HORARIO_DIA);
  for (var i = 0; i < 7; i++) {
    if (i === 1) continue;
    BUSINESS_HOURS_BY_DAY[i] = {
      ativo: !!seg.ativo,
      inicio: seg.inicio,
      fim: seg.fim
    };
  }
  renderHorarioSemanalUI();
}

/* Copia o horário do dia "idx" para todos os dias seguintes (até sábado) */
function copiarHorarioParaProximos(idx) {
  var src = BUSINESS_HOURS_BY_DAY[idx];
  if (!src) return;
  // Ordem: seg, ter, qua, qui, sex, sab, dom — copia para os subsequentes nessa ordem
  var ordem = [1,2,3,4,5,6,0];
  var pos = ordem.indexOf(idx);
  if (pos < 0) return;
  for (var k = pos + 1; k < ordem.length; k++) {
    var alvo = ordem[k];
    BUSINESS_HOURS_BY_DAY[alvo] = {
      ativo: !!src.ativo,
      inicio: src.inicio,
      fim: src.fim
    };
  }
  renderHorarioSemanalUI();
}

/* ============================================================
   MODAL: Horário comercial
   - Abre o modal e renderiza a UI semanal dentro dele
   - Faz snapshot do estado atual; cancelar restaura
   - Salvar persiste e fecha o modal
   ============================================================ */
var __HC_SNAPSHOT = null;

function abrirModalHorarioComercial() {
  // snapshot defensivo (deep clone simples)
  try {
    __HC_SNAPSHOT = JSON.parse(JSON.stringify(BUSINESS_HOURS_BY_DAY));
  } catch (_) { __HC_SNAPSHOT = null; }

  // limpa feedback anterior
  var fb = document.getElementById('modal-horario-feedback');
  if (fb) { fb.style.display = 'none'; fb.textContent = ''; }

  if (typeof openModal === 'function') {
    openModal('modal-horario-comercial');
  } else {
    var ov = document.getElementById('modal-horario-comercial');
    if (ov) ov.classList.add('active');
  }
  // Renderiza após o modal estar visível (garante que o container existe no DOM)
  setTimeout(function(){ try { renderHorarioSemanalUI(); } catch(_){} }, 0);
}

function cancelarHorarioComercial() {
  if (__HC_SNAPSHOT) {
    try { BUSINESS_HOURS_BY_DAY = JSON.parse(JSON.stringify(__HC_SNAPSHOT)); } catch (_) {}
    recomputeBusinessEnvelope();
  }
  __HC_SNAPSHOT = null;
  if (typeof closeModal === 'function') {
    closeModal('modal-horario-comercial');
  } else {
    var ov = document.getElementById('modal-horario-comercial');
    if (ov) ov.classList.remove('active');
  }
  // Atualiza resumo (caso já houvesse alterações temporárias)
  try { renderResumoHorarioComercial(); } catch(_){}
}

/* Gera resumo legível: "Seg–Sex: 09:00 às 18:00 • Sáb: 09:00 às 13:00 • Dom: Fechado"
   Agrupa dias consecutivos com o mesmo horário. */
function renderResumoHorarioComercial() {
  var el = document.getElementById('hc-resumo-text');
  if (!el) return;

  var SHORT = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
  // Ordem: Seg(1)..Sáb(6), Dom(0) — mais natural
  var ORDER = [1,2,3,4,5,6,0];

  function sigOf(idx) {
    var d = BUSINESS_HOURS_BY_DAY[idx] || { ativo:false };
    if (!d.ativo) return 'OFF';
    return (d.inicio || '') + '|' + (d.fim || '');
  }

  // Agrupa runs consecutivas com mesma assinatura
  var groups = [];
  var i = 0;
  while (i < ORDER.length) {
    var s = sigOf(ORDER[i]);
    var j = i;
    while (j + 1 < ORDER.length && sigOf(ORDER[j+1]) === s) j++;
    groups.push({ from: ORDER[i], to: ORDER[j], sig: s });
    i = j + 1;
  }

  var parts = groups.map(function(g){
    var label = (g.from === g.to)
      ? SHORT[g.from]
      : SHORT[g.from] + '–' + SHORT[g.to];
    if (g.sig === 'OFF') return label + ': Fechado';
    var p = g.sig.split('|');
    return label + ': ' + p[0] + ' às ' + p[1];
  });

  // Se todos os dias fecharem, mensagem amigável
  var allOff = groups.every(function(g){ return g.sig === 'OFF'; });
  el.textContent = allOff ? 'Nenhum dia ativo — estabelecimento fechado.' : parts.join(' • ');
}

/* Salva horário comercial semanal no banco (tenant_settings.horarios_semanais) */
async function salvarHorarioComercial() {
  var tenantId = getCurrentTenantId();
  if (!tenantId) return;

  var btn = document.querySelector('#modal-horario-comercial .btn-salvar-horario')
         || document.querySelector('.btn-salvar-horario');
  var fb  = document.getElementById('modal-horario-feedback')
         || document.getElementById('cfg-horario-feedback');

  function showFb(type, msg) {
    if (!fb) return;
    fb.style.display = '';
    fb.className = 'ac-feedback ' + (type === 'ok' ? 'ok' : 'err');
    fb.textContent = msg;
    if (type === 'ok') setTimeout(function () { fb.style.display = 'none'; }, 3000);
  }

  // Valida cada dia ativo: fim > inicio
  var payload = {};
  var menorIni = null;
  var maiorFim = null;
  for (var i = 0; i < 7; i++) {
    var d = BUSINESS_HOURS_BY_DAY[i] || Object.assign({}, DEFAULT_HORARIO_DIA);
    var key = DIA_KEYS[i];
    if (!d.ativo) {
      payload[key] = { ativo: false };
      continue;
    }
    if (!d.inicio || !d.fim) {
      showFb('err', 'Preencha início e fim em ' + DIA_LABELS[i] + '.');
      return;
    }
    if (d.fim <= d.inicio) {
      showFb('err', 'Em ' + DIA_LABELS[i] + ', o fechamento deve ser maior que a abertura.');
      return;
    }
    payload[key] = { ativo: true, inicio: d.inicio, fim: d.fim };
    if (!menorIni || d.inicio < menorIni) menorIni = d.inicio;
    if (!maiorFim || d.fim > maiorFim)    maiorFim = d.fim;
  }

  if (btn) btn.disabled = true;
  try {
    // Atualiza o jsonb novo + mantém colunas legadas sincronizadas para
    // qualquer integração antiga (link público, dashboards, etc.)
    var update = { tenant_id: tenantId, horarios_semanais: payload };
    if (menorIni) update.horario_inicio = menorIni + ':00';
    if (maiorFim) update.horario_fim    = maiorFim + ':00';
    // Intervalo dos agendamentos (fonte única)
    var selInterval = document.getElementById('cfg-appointment-interval');
    var intVal = selInterval ? parseInt(selInterval.value, 10) : getAppointmentInterval();
    update.appointment_interval_minutes = (intVal === 30) ? 30 : 15;
    setAppointmentInterval(update.appointment_interval_minutes);

    var resp = await supabaseClient
      .from('tenant_settings')
      .upsert(update, { onConflict: 'tenant_id' });
    if (resp.error) throw resp.error;

    recomputeBusinessEnvelope();
    if (typeof populateAgHoraSelect === 'function') populateAgHoraSelect();
    try { if (typeof renderDayDetail === 'function') renderDayDetail(); } catch (_) {}

    // Snapshot consumido (mudanças aceitas) e UI principal atualizada
    __HC_SNAPSHOT = null;
    try { renderResumoHorarioComercial(); } catch (_) {}

    showFb('ok', '✓ Horário atualizado com sucesso');

    // Fecha o modal após um pequeno delay para o usuário ver o feedback
    setTimeout(function () {
      if (typeof closeModal === 'function') {
        closeModal('modal-horario-comercial');
      } else {
        var ov = document.getElementById('modal-horario-comercial');
        if (ov) ov.classList.remove('active');
      }
    }, 700);
  } catch (err) {
    console.error('Erro ao salvar horário comercial:', err);
    var msg = (err && err.message) ? err.message : '';
    if (msg.toLowerCase().indexOf('permiss') >= 0 || (err && err.code === '42501')) {
      showFb('err', 'Você não tem permissão para alterar essa configuração.');
    } else if (msg.toLowerCase().indexOf('horarios_semanais') >= 0) {
      showFb('err', 'Coluna horarios_semanais ausente. Rode o SQL de migração.');
    } else {
      showFb('err', 'Não foi possível salvar. Tente novamente.');
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}

/* Mantida por compatibilidade: aplica um intervalo único como "todos os dias".
   Usada apenas em código legado (não chamada pela UI nova). */
function aplicarHorarioComercialGlobal(hIni, hFim) {
  var hi = parseInt(String(hIni || '07:00').split(':')[0], 10);
  var hf = parseInt(String(hFim || '21:00').split(':')[0], 10);
  if (isNaN(hi) || isNaN(hf)) return;
  var minFim = parseInt(String(hFim || '21:00').split(':')[1] || '0', 10);
  if (minFim > 0) hf = hf + 1;
  for (var i = 0; i < 7; i++) {
    BUSINESS_HOURS_BY_DAY[i] = { ativo: true, inicio: pad(hi) + ':00', fim: pad(hf) + ':00' };
  }
  recomputeBusinessEnvelope();
  try { if (typeof renderDayDetail === 'function') renderDayDetail(); } catch (_) {}
}

/* ============================================================
   CLIENTES INATIVOS — Configuração + helpers
   Persistido em tenant_settings:
     destacar_clientes_inativos (boolean)
     dias_inatividade_clientes (int)
   ============================================================ */
window.INATIVO_CFG = window.INATIVO_CFG || { ativo: false, dias: 30 };
var INATIVO_CFG = window.INATIVO_CFG;

/* ============================================================
   CANCELAMENTO — Feature flag (exigir senha admin)
   Persistido em tenant_settings.exigir_senha_cancelamento
   Default fail-safe = true (mantém comportamento atual).
   ============================================================ */
window.CANCELAMENTO_CFG = window.CANCELAMENTO_CFG || { exigir_senha: true };
var CANCELAMENTO_CFG = window.CANCELAMENTO_CFG;

/* Última data de agendamento por cliente (calculada sob demanda). */
function getUltimaDataAgendamentoCliente(clienteId) {
  if (!clienteId || !Array.isArray(appointments)) return null;
  var max = null;
  for (var i = 0; i < appointments.length; i++) {
    var a = appointments[i];
    if (!a || a.cliente_id !== clienteId) continue;
    var d = a.data; // 'YYYY-MM-DD'
    if (!d) continue;
    if (max === null || d > max) max = d;
  }
  return max;
}

/* Dias decorridos desde o último agendamento. null = nunca agendou. */
function getDiasSemAgendamentoCliente(clienteId) {
  var ultima = getUltimaDataAgendamentoCliente(clienteId);
  if (!ultima) return null;
  var parts = ultima.split('-');
  if (parts.length < 3) return null;
  var dt = new Date(parseInt(parts[0],10), parseInt(parts[1],10)-1, parseInt(parts[2],10));
  if (isNaN(dt.getTime())) return null;
  var hoje = new Date();
  hoje.setHours(0,0,0,0);
  dt.setHours(0,0,0,0);
  var diff = Math.floor((hoje.getTime() - dt.getTime()) / 86400000);
  return diff;
}

/* Toggle "Destacar clientes inativos" — salva imediatamente. */
async function onToggleDestacarClientesInativos(el) {
  var tenantId = getCurrentTenantId();
  if (!tenantId) return;
  var on = !!el.checked;
  var box = document.getElementById('dias-inatividade-box');
  if (box) box.style.display = on ? '' : 'none';
  var fb = document.getElementById('cfg-inativos-feedback');
  el.disabled = true;
  try {
    // Garante que dias_inatividade_clientes tenha um valor válido ao ativar
    var dias = INATIVO_CFG.dias || 30;
    var inp = document.getElementById('cfg-dias-inatividade-clientes');
    if (on && inp) {
      var v = parseInt(inp.value, 10);
      if (!isNaN(v) && v > 0) dias = v;
      else inp.value = dias;
    }
    var resp = await supabaseClient
      .from('tenant_settings')
      .upsert(
        { tenant_id: tenantId, destacar_clientes_inativos: on, dias_inatividade_clientes: dias },
        { onConflict: 'tenant_id' }
      );
    if (resp.error) throw resp.error;
    INATIVO_CFG.ativo = on;
    INATIVO_CFG.dias = dias;
    if (fb) {
      fb.style.display = '';
      fb.className = 'ac-feedback ok';
      fb.textContent = on ? '✓ Destaque de clientes inativos ativado.' : '✓ Destaque desativado.';
      setTimeout(function(){ fb.style.display='none'; }, 3000);
    }
    try { if (typeof renderClients === 'function') renderClients(); } catch(_){}
  } catch (err) {
    console.error('Erro ao salvar destacar_clientes_inativos:', err);
    el.checked = !on;
    if (box) box.style.display = el.checked ? '' : 'none';
    if (fb) {
      fb.style.display = '';
      fb.className = 'ac-feedback err';
      fb.textContent = 'Não foi possível salvar. Tente novamente.';
    }
  } finally {
    el.disabled = false;
  }
}

/* ============================================================
   AUTOMAÇÃO DE CLIENTES INATIVOS (notify-inactive-customers)
   Persiste tenant_settings.inactive_customer_automation_enabled.
   Período de inatividade é FIXO em 30 dias na Edge Function.
   ============================================================ */
async function onToggleInactiveCustomerAutomation(el) {
  var tenantId = getCurrentTenantId();
  if (!tenantId) return;
  var on = !!el.checked;
  var fb = document.getElementById('cfg-inactive-feedback');
  el.disabled = true;
  try {
    var resp = await supabaseClient
      .from('tenant_settings')
      .upsert(
        { tenant_id: tenantId, inactive_customer_automation_enabled: on },
        { onConflict: 'tenant_id' }
      );
    if (resp.error) throw resp.error;
    if (fb) {
      fb.style.display = '';
      fb.className = 'ac-feedback ok';
      fb.textContent = on
        ? '✓ Automação ativada. Mensagens serão enviadas diariamente para clientes inativos há 30+ dias.'
        : '✓ Automação desativada.';
      setTimeout(function(){ fb.style.display='none'; }, 4000);
    }
  } catch (err) {
    console.error('Erro ao salvar inactive_customer_automation_enabled:', err);
    el.checked = !on;
    if (fb) {
      fb.style.display = '';
      fb.className = 'ac-feedback err';
      fb.textContent = 'Não foi possível salvar. Tente novamente.';
    }
  } finally {
    el.disabled = false;
  }
}

/* ============================================================
   AUTOMAÇÃO WHATSAPP COM LINK MÁGICO (create-whatsapp-session)
   Persiste tenant_settings.whatsapp_magic_link_enabled.
   Quando ativo, o webhook da Evolution dispara create-whatsapp-session,
   que gera token + envia link mágico. Quando desativado, a Edge Function
   encerra silenciosamente sem criar sessão nem enviar mensagem.
   ============================================================ */
async function onToggleWhatsappMagicLink(el) {
  var tenantId = getCurrentTenantId();
  if (!tenantId) return;
  var on = !!el.checked;
  var fb = document.getElementById('cfg-whatsapp-magic-feedback');
  el.disabled = true;
  try {
    var resp = await supabaseClient
      .from('tenant_settings')
      .upsert(
        { tenant_id: tenantId, whatsapp_magic_link_enabled: on },
        { onConflict: 'tenant_id' }
      );
    if (resp.error) throw resp.error;
    if (fb) {
      fb.style.display = '';
      fb.className = 'ac-feedback ok';
      fb.textContent = on
        ? '✓ Automação ativada. Mensagens recebidas no WhatsApp dispararão o envio do link mágico.'
        : '✓ Automação desativada. A instância continua conectada, mas o link mágico não será mais enviado automaticamente.';
      setTimeout(function(){ fb.style.display='none'; }, 4000);
    }
  } catch (err) {
    console.error('Erro ao salvar whatsapp_magic_link_enabled:', err);
    el.checked = !on;
    if (fb) {
      fb.style.display = '';
      fb.className = 'ac-feedback err';
      fb.textContent = 'Não foi possível salvar. Tente novamente.';
    }
  } finally {
    el.disabled = false;
  }
}

/* Toggle "Exigir senha no cancelamento" — salva imediatamente. */
async function onToggleExigirSenhaCancelamento(el) {
  var tenantId = getCurrentTenantId();
  if (!tenantId) return;
  var on = !!el.checked;
  var fb = document.getElementById('cfg-cancelamento-feedback');
  el.disabled = true;
  try {
    var resp = await supabaseClient
      .from('tenant_settings')
      .upsert(
        { tenant_id: tenantId, exigir_senha_cancelamento: on },
        { onConflict: 'tenant_id' }
      );
    if (resp.error) throw resp.error;
    CANCELAMENTO_CFG.exigir_senha = on;
    if (fb) {
      fb.style.display = '';
      fb.className = 'ac-feedback ok';
      fb.textContent = on
        ? '✓ Senha de administrador será exigida no cancelamento.'
        : '✓ Cancelamento não exigirá senha (apenas motivo).';
      setTimeout(function(){ fb.style.display='none'; }, 3000);
    }
  } catch (err) {
    console.error('Erro ao salvar exigir_senha_cancelamento:', err);
    el.checked = !on;
    if (fb) {
      fb.style.display = '';
      fb.className = 'ac-feedback err';
      fb.textContent = 'Não foi possível salvar. Tente novamente.';
    }
  } finally {
    el.disabled = false;
  }
}
window.onToggleExigirSenhaCancelamento = onToggleExigirSenhaCancelamento;

/* Salvar quantidade de dias (botão Salvar ao lado do input). */
async function salvarDiasInatividadeClientes() {
  var tenantId = getCurrentTenantId();
  if (!tenantId) return;
  var inp = document.getElementById('cfg-dias-inatividade-clientes');
  var fb = document.getElementById('cfg-inativos-feedback');
  if (!inp) return;
  var dias = parseInt(inp.value, 10);
  if (isNaN(dias) || dias < 1) {
    if (fb) {
      fb.style.display = '';
      fb.className = 'ac-feedback err';
      fb.textContent = 'Informe um número de dias válido (mínimo 1).';
    }
    inp.focus();
    return;
  }
  if (dias > 3650) dias = 3650;
  try {
    var resp = await supabaseClient
      .from('tenant_settings')
      .upsert(
        { tenant_id: tenantId, dias_inatividade_clientes: dias },
        { onConflict: 'tenant_id' }
      );
    if (resp.error) throw resp.error;
    INATIVO_CFG.dias = dias;
    if (fb) {
      fb.style.display = '';
      fb.className = 'ac-feedback ok';
      fb.textContent = '✓ Quantidade de dias salva (' + dias + ' dias).';
      setTimeout(function(){ fb.style.display='none'; }, 3000);
    }
    try { if (typeof renderClients === 'function') renderClients(); } catch(_){}
  } catch (err) {
    console.error('Erro ao salvar dias_inatividade_clientes:', err);
    if (fb) {
      fb.style.display = '';
      fb.className = 'ac-feedback err';
      fb.textContent = 'Não foi possível salvar. Tente novamente.';
    }
  }
}

async function onTogglePermitirAgendamentoCliente(el) {
  var tenantId = getCurrentTenantId();
  if (!tenantId) return;
  var on = !!el.checked;
  var fb = document.getElementById('cfg-geral-feedback');
  el.disabled = true;
  try {
    // Usa RPC SECURITY DEFINER (não esbarra em RLS) e valida permissão internamente
    var rpc = await supabaseClient.rpc('set_permitir_agendamento_cliente', {
      p_tenant: tenantId,
      p_value: on
    });
    if (rpc.error) {
      // Fallback para upsert direto se a RPC ainda não existir
      var resp = await supabaseClient
        .from('tenant_settings')
        .upsert(
          { tenant_id: tenantId, permitir_agendamento_cliente: on },
          { onConflict: 'tenant_id' }
        );
      if (resp.error) throw resp.error;
    }
    atualizarLinkAgendamentoCliente(on);
    if (fb) {
      fb.style.display = '';
      fb.className = 'ac-feedback ok';
      fb.textContent = on
        ? '✓ Agendamento online ativado.'
        : '✓ Agendamento online desativado.';
      setTimeout(function () { fb.style.display = 'none'; }, 3000);
    }
  } catch (err) {
    console.error('Erro ao salvar feature flag:', err);
    el.checked = !on;
    if (fb) {
      fb.style.display = '';
      fb.className = 'ac-feedback err';
      var msg = (err && err.message) ? err.message : '';
      if (msg.toLowerCase().indexOf('permiss') >= 0 || (err && err.code === '42501')) {
        fb.textContent = 'Você não tem permissão para alterar essa configuração.';
      } else {
        fb.textContent = 'Não foi possível salvar. Tente novamente.';
      }
    }
  } finally {
    el.disabled = false;
  }
}

function atualizarLinkAgendamentoCliente(on) {
  var box = document.getElementById('link-cliente-box');
  var input = document.getElementById('link-cliente-input');
  if (!box || !input) return;
  if (on) {
    var tenantId = getCurrentTenantId();
    var base = window.location.origin;
    input.value = base + '/agendamento-cliente.html?tenantId=' + tenantId;
    box.style.display = '';
  } else {
    box.style.display = 'none';
  }
}

function copiarLinkAgendamentoCliente() {
  var input = document.getElementById('link-cliente-input');
  if (!input || !input.value) return;
  var fb = document.getElementById('cfg-geral-feedback');
  navigator.clipboard.writeText(input.value).then(function () {
    if (fb) {
      fb.style.display = '';
      fb.className = 'ac-feedback ok';
      fb.textContent = '✓ Link copiado para a área de transferência.';
      setTimeout(function () { fb.style.display = 'none'; }, 2500);
    }
  }).catch(function () {
    input.select();
    document.execCommand('copy');
  });
}

/* ============================================================
   UPSELL: Sugestão de serviços recomendados (Agendamento interno)
   ============================================================ */
function showUpsellSuggestions(servicoId) {
  if (!servicoId) return;
  var modal = document.getElementById('modal-upsell-suggest');
  if (!modal) return;
  var recs = (typeof getRecommendedServicesFor === 'function') ? getRecommendedServicesFor(servicoId) : [];
  if (!recs || recs.length === 0) return;

  // Filtrar serviços que já estão no agendamento atual
  var jaSelecionados = [];
  document.querySelectorAll('.servico-block .svc-servico').forEach(function(sel) {
    if (sel.value) jaSelecionados.push(sel.value);
  });
  var pendentes = recs.filter(function(s) { return jaSelecionados.indexOf(s.nome) < 0; });
  if (pendentes.length === 0) return;

  var list = document.getElementById('upsell-list');
  list.innerHTML = pendentes.map(function(s) {
    var preco = parseFloat(s.preco || 0).toFixed(0);
    return '<div class="upsell-item" data-svc-id="' + s.id + '" data-svc-nome="' + escapeHtmlSafe(s.nome) + '">' +
      '<div class="upsell-item-info">' +
        '<p class="upsell-item-name">' + escapeHtmlSafe(s.nome) + '</p>' +
        '<div class="upsell-item-meta">R$' + preco + ' · ' + s.duracao + 'min</div>' +
      '</div>' +
      '<button type="button" class="upsell-item-add" onclick="acceptUpsell(this)">Adicionar</button>' +
    '</div>';
  }).join('');
  modal.classList.add('active');
}

function dismissUpsell() {
  var modal = document.getElementById('modal-upsell-suggest');
  if (modal) modal.classList.remove('active');
}

function acceptUpsell(btn) {
  var item = btn.closest('.upsell-item');
  if (!item || item.classList.contains('added')) return;
  var nome = item.getAttribute('data-svc-nome');
  if (!nome) return;

  // Reaproveitar o fluxo existente: criar novo bloco e selecionar
  if (typeof adicionarBlocoServico !== 'function') {
    console.warn('adicionarBlocoServico não disponível');
    return;
  }
  // ✅ Capturar profissional do bloco anterior (serviço principal) ANTES de criar novo bloco
  var prevBlocks = document.querySelectorAll('.servico-block');
  var profAnterior = '';
  if (prevBlocks.length > 0) {
    var profSelAnt = prevBlocks[prevBlocks.length - 1].querySelector('.svc-profissional');
    if (profSelAnt) profAnterior = profSelAnt.value || '';
  }
  adicionarBlocoServico();
  var blocks = document.querySelectorAll('.servico-block');
  var novo = blocks[blocks.length - 1];
  if (!novo) return;

  var profSelect = novo.querySelector('.svc-profissional');
  var svcSelect = novo.querySelector('.svc-servico');

  // Procurar profissionais que atendem este serviço
  var profsQueAtendem = [];
  Object.keys(professionals || {}).forEach(function(profNome) {
    var lista = professionals[profNome] || [];
    if (lista.some(function(s) { return s.nome === nome; })) profsQueAtendem.push(profNome);
  });

  // ✅ Estratégia:
  // 1) Se o profissional do serviço principal também atende → usa ele (continuidade)
  // 2) Senão, se houver apenas 1 profissional que atende → usa ele
  var profEscolhido = '';
  if (profAnterior && profsQueAtendem.indexOf(profAnterior) >= 0) {
    profEscolhido = profAnterior;
  } else if (profsQueAtendem.length === 1) {
    profEscolhido = profsQueAtendem[0];
  }
  if (profEscolhido && profSelect) {
    profSelect.value = profEscolhido;
    var __wrapper8 = profSelect.closest('.servico-block');
    if (__wrapper8 && typeof syncProfTriggerDisplay === 'function') syncProfTriggerDisplay(__wrapper8);
    if (typeof onSvcProfChange === 'function') onSvcProfChange(profSelect);
  }
  if (svcSelect) {
    // Garantir que o serviço apareça no select (popula por profissional)
    var hasOpt = Array.prototype.some.call(svcSelect.options, function(o) { return o.value === nome; });
    if (!hasOpt) {
      var opt = document.createElement('option');
      opt.value = nome; opt.textContent = nome;
      svcSelect.appendChild(opt);
    }
    svcSelect.value = nome;
    if (typeof onSvcServicoChange === 'function') onSvcServicoChange(svcSelect);
  }

  item.classList.add('added');
  btn.textContent = '✓ Adicionado';
  btn.disabled = true;

  // ✅ FIX (v10): NÃO fechar modal automaticamente. O usuário deve clicar em
  // "Salvar" / "Concluir" para confirmar — mesmo após marcar todos os serviços.
}

/* ============================================================
   TENANT IMAGES — Carrossel do agendamento-cliente
   - Tabela: public.tenant_images (id, tenant_id, image_url, storage_path, "order")
   - Storage bucket: 'tenant-images'  (público)
   - Limites: 1..10 imagens, JPG/PNG, ≤10MB
   - Cropper: cropperjs (carregado via CDN no agenda.html)
   ============================================================ */
(function () {
  'use strict';

  var BUCKET   = 'tenant-images';
  var MAX_IMGS = 10;
  var MAX_MB   = 10;
  var ASPECT   = 16 / 9; // banner horizontal — combina com o header

  // ===== State =====
  var state = {
    serverImages: [],   // imagens já salvas no banco
    pendingNew:   [],   // novas (ainda como blob/dataURL) aguardando confirm
    pendingDel:   [],   // ids de imagens a remover ao confirmar
    cropper:      null,
    cropTargetUrl:null
  };

  function tenantId() {
    if (typeof getCurrentTenantId === 'function') return getCurrentTenantId();
    return localStorage.getItem('currentTenantId') || null;
  }

  function fb(msg, kind) {
    var el = document.getElementById('ti-feedback');
    if (!el) return;
    el.style.display = '';
    el.className = 'ac-feedback ' + (kind === 'err' ? 'err' : 'ok');
    el.textContent = msg;
    if (kind !== 'err') setTimeout(function () { el.style.display = 'none'; }, 3000);
  }

  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  // ============================================================
  //  LOAD existing images
  // ============================================================
  async function loadExisting() {
    var tid = tenantId();
    if (!tid || typeof supabaseClient === 'undefined') return [];
    var resp = await supabaseClient
      .from('tenant_images')
      .select('id, image_url, storage_path, "order"')
      .eq('tenant_id', tid)
      .order('order', { ascending: true });
    if (resp.error) {
      console.warn('[tenant_images] load erro:', resp.error.message);
      return [];
    }
    return resp.data || [];
  }

  // Lista compacta dentro da página de configurações (logo abaixo do botão)
  async function refreshSummary() {
    var box = document.getElementById('ti-current-thumbs');
    if (!box) return;
    var imgs = await loadExisting();
    state.serverImages = imgs;
    if (!imgs.length) {
      box.innerHTML = '<div class="ti-empty">Nenhuma imagem cadastrada ainda.</div>';
      return;
    }
    box.innerHTML = imgs.map(function (im, i) {
      return '<div class="ti-thumb">' +
        '<img src="' + im.image_url + '" alt="">' +
        '<span class="ti-thumb-order">#' + (i + 1) + '</span>' +
      '</div>';
    }).join('');
  }
  // Expõe pra ser chamado depois de carregarConfigGeral
  window.refreshTenantImagesSummary = refreshSummary;

  // ============================================================
  //  MODAL: Galeria
  // ============================================================
  async function openModal() {
    var modal = document.getElementById('modal-tenant-images');
    if (!modal) return;
    state.pendingNew = [];
    state.pendingDel = [];
    var imgs = await loadExisting();
    state.serverImages = imgs;
    renderGrid();
    modal.classList.add('active');
  }
  function closeModal() {
    var modal = document.getElementById('modal-tenant-images');
    if (modal) modal.classList.remove('active');
    // Limpa o input para permitir re-selecionar a mesma foto
    var inp = document.getElementById('ti-file-input');
    if (inp) inp.value = '';
  }

  function renderGrid() {
    var grid = document.getElementById('ti-grid');
    if (!grid) return;

    // Lista combinada para exibir: salvas (não-deletadas) + novas pendentes
    var items = [];
    state.serverImages.forEach(function (im) {
      if (state.pendingDel.indexOf(im.id) >= 0) return;
      items.push({ kind: 'server', id: im.id, url: im.image_url });
    });
    state.pendingNew.forEach(function (np, i) {
      items.push({ kind: 'pending', id: 'p' + i, url: np.dataUrl });
    });

    if (!items.length) {
      grid.innerHTML = '<div class="ti-empty">Adicione de 1 a ' + MAX_IMGS + ' imagens para o carrossel.</div>';
    } else {
      grid.innerHTML = items.map(function (it, i) {
        return '<div class="ti-thumb" data-kind="' + it.kind + '" data-id="' + it.id + '">' +
          '<img src="' + it.url + '" alt="">' +
          '<span class="ti-thumb-order">#' + (i + 1) + '</span>' +
          '<button type="button" class="ti-thumb-remove" aria-label="Remover" data-remove="' + it.kind + ':' + it.id + '">' +
            '<i class="fa-solid fa-trash"></i>' +
          '</button>' +
        '</div>';
      }).join('');
    }

    // Bind remove
    grid.querySelectorAll('[data-remove]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var parts = btn.getAttribute('data-remove').split(':');
        var kind = parts[0], id = parts[1];
        if (kind === 'server') {
          state.pendingDel.push(id);
        } else if (kind === 'pending') {
          var idx = parseInt(id.slice(1), 10);
          state.pendingNew.splice(idx, 1);
        }
        renderGrid();
        updateAddState();
      });
    });

    updateAddState();
  }

  function totalCount() {
    var serverKept = state.serverImages.filter(function (im) {
      return state.pendingDel.indexOf(im.id) < 0;
    }).length;
    return serverKept + state.pendingNew.length;
  }

  function updateAddState() {
    var btn = document.getElementById('ti-btn-select');
    if (!btn) return;
    var atMax = totalCount() >= MAX_IMGS;
    btn.disabled = atMax;
    btn.style.opacity = atMax ? '0.5' : '';
    btn.title = atMax ? 'Máximo de ' + MAX_IMGS + ' imagens' : '';
  }

  // ============================================================
  //  FILE PICKER → CROPPER
  // ============================================================
  function onFilePicked(e) {
    var file = e.target && e.target.files && e.target.files[0];
    if (!file) return;
    if (!/^image\/(jpe?g|png)$/i.test(file.type)) {
      fb('Formato inválido. Use JPG ou PNG.', 'err');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      fb('Imagem muito grande (máx. ' + MAX_MB + 'MB).', 'err');
      e.target.value = '';
      return;
    }
    if (totalCount() >= MAX_IMGS) {
      fb('Você já atingiu o limite de ' + MAX_IMGS + ' imagens.', 'err');
      e.target.value = '';
      return;
    }
    var reader = new FileReader();
    reader.onload = function () { openCropper(reader.result); };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  // ============================================================
  //  CROPPER
  // ============================================================
  function openCropper(dataUrl) {
    state.cropTargetUrl = dataUrl;
    var modal = document.getElementById('modal-tenant-image-crop');
    var img = document.getElementById('ti-cropper-img');
    if (!modal || !img) return;
    img.src = dataUrl;
    modal.classList.add('active');

    // Cropper precisa da imagem visível — espera 1 frame
    setTimeout(function () {
      if (state.cropper) { try { state.cropper.destroy(); } catch (e) {} state.cropper = null; }
      if (typeof Cropper === 'undefined') {
        fb('Editor de imagem não carregado. Recarregue a página.', 'err');
        return;
      }
      state.cropper = new Cropper(img, {
        aspectRatio: ASPECT,
        viewMode: 1,
        dragMode: 'move',
        autoCropArea: 1,
        background: false,
        movable: true,
        zoomable: true,
        rotatable: false,
        scalable: false,
        responsive: true,
        modal: true,
        // ✅ WYSIWYG: trava a caixa de crop para que o usuário só
        // movimente/zoom a IMAGEM dentro de uma área fixa 16:9.
        // Garante que o que ele vê é exatamente o que o carrossel mostrará.
        cropBoxMovable:   false,
        cropBoxResizable: false,
        toggleDragModeOnDblclick: false,
        guides: false,
        center: true
      });
    }, 50);
  }

  function closeCropper() {
    var modal = document.getElementById('modal-tenant-image-crop');
    if (modal) modal.classList.remove('active');
    if (state.cropper) { try { state.cropper.destroy(); } catch (e) {} state.cropper = null; }
    state.cropTargetUrl = null;
  }

  function cropperZoom(delta) { if (state.cropper) state.cropper.zoom(delta); }
  function cropperReset()      { if (state.cropper) state.cropper.reset(); }

  function confirmCropper() {
    if (!state.cropper) return closeCropper();
    var canvas = state.cropper.getCroppedCanvas({
      width: 1200,
      height: Math.round(1200 / ASPECT),
      imageSmoothingEnabled: true,
      imageSmoothingQuality: 'high',
      fillColor: '#000'
    });
    if (!canvas) { fb('Não foi possível recortar a imagem.', 'err'); return; }
    canvas.toBlob(function (blob) {
      if (!blob) { fb('Falha ao gerar imagem.', 'err'); return; }
      var dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      state.pendingNew.push({ blob: blob, dataUrl: dataUrl });
      closeCropper();
      renderGrid();
    }, 'image/jpeg', 0.82);
  }

  // ============================================================
  //  CONFIRMAR (upload + persist)
  // ============================================================
  async function confirm() {
    var tid = tenantId();
    if (!tid) { fb('Tenant não identificado.', 'err'); return; }
    if (typeof supabaseClient === 'undefined') { fb('Cliente Supabase não disponível.', 'err'); return; }

    var btn = document.getElementById('ti-btn-confirm');
    if (btn) { btn.disabled = true; btn.dataset._html = btn.innerHTML; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Salvando...'; }

    try {
      // 1) DELETE marcadas
      for (var i = 0; i < state.pendingDel.length; i++) {
        var delId = state.pendingDel[i];
        var row = state.serverImages.find(function (im) { return im.id === delId; });
        if (row && row.storage_path) {
          try { await supabaseClient.storage.from(BUCKET).remove([row.storage_path]); }
          catch (e) { console.warn('[tenant_images] remove storage falhou:', e); }
        }
        var dr = await supabaseClient.from('tenant_images').delete().eq('id', delId);
        if (dr.error) throw dr.error;
      }

      // 2) UPLOAD novos + INSERT
      var startOrder = state.serverImages.filter(function (im) {
        return state.pendingDel.indexOf(im.id) < 0;
      }).length;

      for (var j = 0; j < state.pendingNew.length; j++) {
        var item = state.pendingNew[j];
        var path = tid + '/' + uuid() + '.jpg';
        var up = await supabaseClient.storage.from(BUCKET).upload(path, item.blob, {
          contentType: 'image/jpeg',
          upsert: false,
          cacheControl: '31536000'
        });
        if (up.error) throw up.error;

        var pub = supabaseClient.storage.from(BUCKET).getPublicUrl(path);
        var publicUrl = (pub && pub.data && pub.data.publicUrl) || '';

        var ins = await supabaseClient.from('tenant_images').insert({
          tenant_id:    tid,
          image_url:    publicUrl,
          storage_path: path,
          order:        startOrder + j
        });
        if (ins.error) throw ins.error;
      }

      fb('✓ Imagens salvas com sucesso.', 'ok');
      // Atualiza UI
      await refreshSummary();
      setTimeout(closeModal, 700);
    } catch (err) {
      console.error('[tenant_images] confirm erro:', err);
      var msg = (err && err.message) || 'Falha ao salvar imagens.';
      if (msg.toLowerCase().indexOf('máximo de 10') >= 0 || msg.indexOf('Maximo de 10') >= 0) {
        msg = 'Limite de 10 imagens atingido para este estabelecimento.';
      } else if (err && err.code === '42501') {
        msg = 'Você não tem permissão para alterar as imagens.';
      }
      fb(msg, 'err');
    } finally {
      if (btn) { btn.disabled = false; if (btn.dataset._html) btn.innerHTML = btn.dataset._html; }
    }
  }

  // ============================================================
  //  WIRING
  // ============================================================
  document.addEventListener('DOMContentLoaded', function () {
    var inp = document.getElementById('ti-file-input');
    if (inp && !inp.dataset.bound) {
      inp.dataset.bound = '1';
      inp.addEventListener('change', onFilePicked);
    }
    // Recarrega thumbs sempre que entrar em Configurações > Geral
    setTimeout(refreshSummary, 800);
  });

  // Funções globais usadas no HTML
  window.openModalTenantImages  = openModal;
  window.closeModalTenantImages = closeModal;
  window.confirmTenantImages    = confirm;
  window.closeCropper           = closeCropper;
  window.confirmCropper         = confirmCropper;
  window.cropperZoom            = cropperZoom;
  window.cropperReset           = cropperReset;
})();

// Hook: depois de atualizar o link (toggle ON/OFF), também recarrega a galeria-resumo
(function () {
  if (typeof atualizarLinkAgendamentoCliente === 'function') {
    var _orig = atualizarLinkAgendamentoCliente;
    atualizarLinkAgendamentoCliente = function (on) {
      _orig(on);
      try { if (typeof refreshTenantImagesSummary === 'function') refreshTenantImagesSummary(); } catch (e) {}
    };
    window.atualizarLinkAgendamentoCliente = atualizarLinkAgendamentoCliente;
  }
})();


/* ============================================================
   FEATURE: BLOQUEIO DE HORÁRIO (Google Calendar like)
   ============================================================ */

/* ---- Estado ---- */
var editingBloqueioId = null;

/* ---- Helpers ---- */
function bloqProfissionaisDisponiveis() {
  // Colaborador só pode bloquear o próprio profissional
  if (currentUser.role === 'colaborador') {
    if (!currentUser.profissionalId) return [];
    var p = (allProfissionais || []).find(function(x){return x.id === currentUser.profissionalId;});
    return p ? [p] : [];
  }
  return (allProfissionais || []);
}

function bloqHHMMToMin(s) {
  var p = String(s||'00:00').split(':');
  return parseInt(p[0],10) * 60 + parseInt(p[1]||'0', 10);
}

function bloqOverlapWithAppointments(profId, dateISO, iniHHMM, fimHHMM, ignoreBloqueioId) {
  var ini = bloqHHMMToMin(iniHHMM), fim = bloqHHMMToMin(fimHHMM);
  // 1. Sobrepõe agendamento existente?
  // 🟣 Ignora agendamentos "cancelado_com_venda" (não ocupam horário) e demais cancelados.
  var dayApps = appointments.filter(function(a){
    if (a.data !== dateISO) return false;
    if (typeof isAppointmentSlotBlocking === 'function') return isAppointmentSlotBlocking(a);
    return true;
  });
  for (var i = 0; i < dayApps.length; i++) {
    var a = dayApps[i];
    var evs = expandToServiceEvents([a]);
    for (var j = 0; j < evs.length; j++) {
      var ev = evs[j];
      var profMatch = false;
      // Match por id (se profissional id estiver presente em servicoData)
      if (ev.servicoData && ev.servicoData.profissional_id) {
        profMatch = (ev.servicoData.profissional_id === profId);
      } else {
        // Fallback por nome
        var prof = (allProfissionais||[]).find(function(p){return p.id === profId;});
        if (prof && ev.profissional === prof.nome) profMatch = true;
      }
      if (!profMatch) continue;
      var evIni = bloqHHMMToMin(ev.hora);
      var evFim = evIni + (ev.duracao || 30);
      if (ini < evFim && fim > evIni) {
        return { tipo: 'agendamento', cliente: ev.cliente, hora: ev.hora };
      }
    }
  }
  return null;
}

function bloqOverlapWithBloqueios(profId, dateISO, iniHHMM, fimHHMM, ignoreBloqueioId) {
  var ini = bloqHHMMToMin(iniHHMM), fim = bloqHHMMToMin(fimHHMM);
  var same = (bloqueios||[]).filter(function(b){
    return b.data === dateISO && b.profissional_id === profId && b.id !== ignoreBloqueioId;
  });
  for (var i = 0; i < same.length; i++) {
    var b = same[i];
    var bi = bloqHHMMToMin(b.hora_inicio), bf = bloqHHMMToMin(b.hora_fim);
    if (ini < bf && fim > bi) return b;
  }
  return null;
}

/* ---- Carregar bloqueios do tenant ---- */
async function loadBloqueios() {
  var tenantId = getCurrentTenantId();
  if (!tenantId) { bloqueios = []; return; }
  try {
    var resp = await supabaseClient
      .from('agenda_bloqueios')
      .select('*')
      .eq('tenant_id', tenantId);
    if (resp.error) { console.error('Erro bloqueios:', resp.error); bloqueios = []; return; }
    bloqueios = (resp.data || []).map(function(b) {
      return {
        id: b.id,
        tenant_id: b.tenant_id,
        profissional_id: b.profissional_id,
        data: b.data,
        hora_inicio: String(b.hora_inicio || '').slice(0,5),
        hora_fim: String(b.hora_fim || '').slice(0,5),
        motivo: b.motivo || '',
        created_at: b.created_at
      };
    });
  } catch (e) {
    console.error('loadBloqueios erro:', e);
    bloqueios = [];
  }
}

/* ---- Render: injetar bloqueios na timeline ----
   Estratégia: ganchos pós-render. Após renderDayDetail() rodar,
   percorremos `bloqueios` do dia e injetamos blocos visuais. */
function renderBloqueiosNoDia() {
  var dateStr = currentYear + '-' + pad(currentMonth + 1) + '-' + pad(selectedDay);
  var profIdToNome = {};
  (allProfissionais||[]).forEach(function(p){ profIdToNome[p.id] = p.nome; });

  var dayBloqueios = (bloqueios||[]).filter(function(b){
    if (b.data !== dateStr) return false;
    var nome = profIdToNome[b.profissional_id];
    if (!nome) return false;
    return activeFilters.indexOf(nome) >= 0;
  });
  if (!dayBloqueios.length) return;

  var container = document.getElementById('day-appointments');
  if (!container) return;
  var hStartAttr = container.dataset.hourStart;
  var hStart = hStartAttr ? parseInt(hStartAttr, 10) : BUSINESS_HOUR_START;

  var showMultiAgenda = isAdmin() && activeFilters.length > 1;

  if (showMultiAgenda) {
    // multi: cada coluna tem .multi-agenda-blocks[data-prof-col=NOME]
    // ✅ FIX: containers .multi-agenda-blocks ocupam a LARGURA TOTAL da timeline
    // (são empilhados absolutamente no body), por isso precisamos passar
    // colIdx/totalCols para que o bloco respeite a coluna do profissional.
    var totalCols = activeFilters.length;
    dayBloqueios.forEach(function(b){
      var nome = profIdToNome[b.profissional_id];
      var colIdx = activeFilters.indexOf(nome);
      if (colIdx < 0) return;
      var blocksEl = container.querySelector('.multi-agenda-blocks[data-prof-col="' + nome + '"]');
      if (!blocksEl) return;
      injectBloqueioBlock(blocksEl, b, hStart, false, colIdx, totalCols);
    });
  } else {
    var blocks = document.getElementById('timeline-blocks');
    if (!blocks) return;
    dayBloqueios.forEach(function(b){
      injectBloqueioBlock(blocks, b, hStart, true, 0, 1);
    });
  }
}

function injectBloqueioBlock(container, b, hStart, isSingle, colIdx, totalCols) {
  var iniMin = bloqHHMMToMin(b.hora_inicio);
  var fimMin = bloqHHMMToMin(b.hora_fim);
  var dur = Math.max(fimMin - iniMin, 1);
  // 📐 Bloqueio: posicionamento vertical considerando minutos
  var top = computeTopPx(Math.floor(iniMin / 60), iniMin % 60, hStart);
  var heightPxBlq = computeHeightPx(dur);

  var block = document.createElement('div');
  block.className = 'timeline-block is-bloqueio';
  block.style.position = 'absolute';
  block.style.pointerEvents = 'auto';
  block.style.top = top + 'px';
  block.style.height = heightPxBlq + 'px';
  block.style.zIndex = 5;
  block.style.cursor = 'pointer';

  // ✅ FIX: respeitar a coluna do profissional no modo multi-agenda.
  // Sem isso, o bloco ocupava 100% da largura (left:4px → right:4px do CSS .timeline-block)
  // e invadia a coluna dos outros profissionais.
  if (typeof totalCols === 'number' && totalCols > 1 && typeof colIdx === 'number') {
    var colW = 100 / totalCols;
    block.style.left = 'calc(' + (colIdx * colW) + '% + 4px)';
    block.style.right = 'auto';
    block.style.width = 'calc(' + colW + '% - 8px)';
  }

  var label = b.motivo ? b.motivo : 'Bloqueado';
  var timeLabel = b.hora_inicio + ' – ' + b.hora_fim;
  var heightPx = heightPxBlq;

  if (heightPx <= 22) {
    block.classList.add('tb-tiny');
    block.title = timeLabel + ' — ' + label;
    block.innerHTML = '<div class="tb-row-tiny"><span class="tb-time"><i class="fa-solid fa-lock"></i></span> <span class="tb-client tb-truncate">' + label + '</span></div>';
  } else if (heightPx <= 38) {
    block.innerHTML = '<div class="tb-row-compact"><span class="tb-time"><i class="fa-solid fa-lock"></i> ' + timeLabel + '</span> <span class="tb-client">' + label + '</span></div>';
  } else {
    block.innerHTML = '<div class="tb-time"><i class="fa-solid fa-lock"></i> ' + timeLabel + '</div>' +
                      '<div class="tb-client tb-truncate">' + label + '</div>';
  }
  block.addEventListener('click', function(ev){
    ev.stopPropagation();
    abrirBloqueioParaEditar(b);
  });
  container.appendChild(block);
}

/* Wrap renderDayDetail para chamar renderBloqueiosNoDia depois */
(function(){
  if (typeof renderDayDetail !== 'function') return;
  var _orig = renderDayDetail;
  renderDayDetail = function() {
    _orig.apply(this, arguments);
    try { renderBloqueiosNoDia(); } catch(e) { console.error('renderBloqueiosNoDia erro', e); }
    try { wireAgendaQuickMenu(); } catch(e){}
  };
})();

/* ---- Modal: popular selects ---- */
function bloqPopulateProfissionais() {
  var sel = document.getElementById('bloq-profissional');
  if (!sel) return;
  var opts = bloqProfissionaisDisponiveis();
  sel.innerHTML = '';
  if (opts.length === 0) {
    sel.innerHTML = '<option value="">— Sem profissionais —</option>';
    return;
  }
  opts.forEach(function(p){
    var o = document.createElement('option');
    o.value = p.id;
    o.textContent = p.nome;
    sel.appendChild(o);
  });
  // Colaborador: travar
  if (currentUser.role === 'colaborador') {
    sel.value = currentUser.profissionalId || '';
    sel.disabled = true;
  } else {
    sel.disabled = false;
  }
}

function bloqPopulateHoras() {
  ['bloq-hora-ini-h', 'bloq-hora-fim-h'].forEach(function(id){
    var sel = document.getElementById(id);
    if (!sel) return;
    var prev = sel.value;
    var html = '';
    for (var h = BUSINESS_HOUR_START; h <= BUSINESS_HOUR_END; h++) {
      html += '<option value="' + pad(h) + '">' + pad(h) + '</option>';
    }
    sel.innerHTML = html;
    if (prev) sel.value = prev;
  });
}

/* ---- Abrir modal: novo ---- */
function abrirModalBloqueio(prefill) {
  if (currentUser.role === 'colaborador' && !currentUser.profissionalId) {
    showToast('Seu usuário não está vinculado a um profissional.', 'error');
    return;
  }
  editingBloqueioId = null;
  document.getElementById('bloq-id').value = '';
  document.getElementById('modal-bloqueio-titulo').innerHTML = '<i class="fa-solid fa-lock" style="margin-right:6px;"></i> Bloquear horário';
  document.getElementById('btn-excluir-bloqueio').style.display = 'none';

  bloqPopulateProfissionais();
  bloqPopulateHoras();

  // Defaults
  var dataInput = document.getElementById('bloq-data');
  dataInput.value = (prefill && prefill.data) || formatDateInput(new Date(currentYear, currentMonth, selectedDay));

  var defH = pad(BUSINESS_HOUR_START);
  document.getElementById('bloq-hora-ini-h').value = (prefill && prefill.iniH) || defH;
  document.getElementById('bloq-hora-ini-m').value = (prefill && prefill.iniM) || '00';
  document.getElementById('bloq-hora-fim-h').value = (prefill && prefill.fimH) || pad(Math.min(BUSINESS_HOUR_END, parseInt((prefill && prefill.iniH) || defH, 10) + 1));
  document.getElementById('bloq-hora-fim-m').value = (prefill && prefill.fimM) || '00';

  if (prefill && prefill.profissionalId && currentUser.role !== 'colaborador') {
    document.getElementById('bloq-profissional').value = prefill.profissionalId;
  }

  document.getElementById('bloq-dia-inteiro').checked = false;
  document.getElementById('bloq-horarios-row').classList.remove('hidden');
  document.getElementById('bloq-motivo').value = '';

  openModal('modal-bloqueio');
}

/* ---- Abrir modal: editar (clique em bloco) ---- */
function abrirBloqueioParaEditar(b) {
  // Permissões
  if (currentUser.role === 'colaborador' && b.profissional_id !== currentUser.profissionalId) {
    showToast('Você não pode editar bloqueios de outros profissionais.', 'error');
    return;
  }
  editingBloqueioId = b.id;
  document.getElementById('bloq-id').value = b.id;
  document.getElementById('modal-bloqueio-titulo').innerHTML = '<i class="fa-solid fa-lock" style="margin-right:6px;"></i> Editar bloqueio';
  document.getElementById('btn-excluir-bloqueio').style.display = 'inline-flex';

  bloqPopulateProfissionais();
  bloqPopulateHoras();

  document.getElementById('bloq-profissional').value = b.profissional_id;
  document.getElementById('bloq-data').value = b.data;
  var iniParts = (b.hora_inicio || '00:00').split(':');
  var fimParts = (b.hora_fim || '00:00').split(':');
  document.getElementById('bloq-hora-ini-h').value = iniParts[0];
  document.getElementById('bloq-hora-ini-m').value = iniParts[1] || '00';
  document.getElementById('bloq-hora-fim-h').value = fimParts[0];
  document.getElementById('bloq-hora-fim-m').value = fimParts[1] || '00';
  document.getElementById('bloq-motivo').value = b.motivo || '';

  // Detecta dia inteiro = se cobre 00:00 → 23:59 OU horario comercial completo
  var diaInteiro = (b.hora_inicio === '00:00' && (b.hora_fim === '23:59' || b.hora_fim === '23:45'));
  document.getElementById('bloq-dia-inteiro').checked = diaInteiro;
  document.getElementById('bloq-horarios-row').classList.toggle('hidden', diaInteiro);

  openModal('modal-bloqueio');
}

/* ---- Toggle "Dia inteiro" ---- */
function setupBloqueioListeners() {
  var diaInt = document.getElementById('bloq-dia-inteiro');
  if (diaInt && !diaInt.dataset.bound) {
    diaInt.dataset.bound = '1';
    diaInt.addEventListener('change', function(){
      var row = document.getElementById('bloq-horarios-row');
      if (this.checked) {
        row.classList.add('hidden');
      } else {
        row.classList.remove('hidden');
      }
    });
  }
  var btn = document.getElementById('btn-bloquear-horario');
  if (btn && !btn.dataset.bound) {
    btn.dataset.bound = '1';
    btn.addEventListener('click', function(){ abrirModalBloqueio(); });
  }
}

/* ---- Salvar bloqueio ---- */
async function salvarBloqueio(e) {
  e.preventDefault();
  var tenantId = getCurrentTenantId();
  if (!tenantId) { showToast('Tenant não definido.', 'error'); return; }

  var profId = document.getElementById('bloq-profissional').value;
  if (!profId) { showToast('Selecione um profissional.', 'error'); return; }

  // Permissão colaborador
  if (currentUser.role === 'colaborador' && profId !== currentUser.profissionalId) {
    showToast('Colaborador só pode bloquear o próprio horário.', 'error');
    return;
  }

  var data = document.getElementById('bloq-data').value;
  if (!data) { showToast('Selecione uma data.', 'error'); return; }

  var diaInteiro = document.getElementById('bloq-dia-inteiro').checked;
  var iniH, iniM, fimH, fimM;
  if (diaInteiro) {
    iniH = '00'; iniM = '00';
    fimH = '23'; fimM = '59';
  } else {
    iniH = document.getElementById('bloq-hora-ini-h').value;
    iniM = document.getElementById('bloq-hora-ini-m').value;
    fimH = document.getElementById('bloq-hora-fim-h').value;
    fimM = document.getElementById('bloq-hora-fim-m').value;
  }
  var iniHHMM = iniH + ':' + iniM;
  var fimHHMM = fimH + ':' + fimM;

  if (bloqHHMMToMin(fimHHMM) <= bloqHHMMToMin(iniHHMM)) {
    showToast('Horário fim deve ser maior que o início.', 'error');
    return;
  }

  // Conflitos
  var confApt = bloqOverlapWithAppointments(profId, data, iniHHMM, fimHHMM, editingBloqueioId);
  if (confApt) {
    showToast('Conflito: já existe agendamento de "' + (confApt.cliente || '') + '" às ' + confApt.hora + '.', 'error');
    return;
  }
  var confBlq = bloqOverlapWithBloqueios(profId, data, iniHHMM, fimHHMM, editingBloqueioId);
  if (confBlq) {
    showToast('Conflito: já existe bloqueio neste intervalo (' + confBlq.hora_inicio + '–' + confBlq.hora_fim + ').', 'error');
    return;
  }

  var motivo = document.getElementById('bloq-motivo').value.trim();
  var row = {
    tenant_id: tenantId,
    profissional_id: profId,
    data: data,
    hora_inicio: iniHHMM + ':00',
    hora_fim: fimHHMM + ':00',
    motivo: motivo || null
  };

  try {
    var resp;
    if (editingBloqueioId) {
      resp = await supabaseClient.from('agenda_bloqueios').update(row).eq('id', editingBloqueioId);
    } else {
      resp = await supabaseClient.from('agenda_bloqueios').insert([row]).select();
    }
    if (resp.error) {
      console.error('Erro salvar bloqueio:', resp.error);
      showToast('Erro ao salvar bloqueio: ' + (resp.error.message || ''), 'error');
      return;
    }
    showToast(editingBloqueioId ? 'Bloqueio atualizado!' : 'Horário bloqueado com sucesso!');
    closeModal('modal-bloqueio');
    editingBloqueioId = null;
    await loadBloqueios();
    renderCalendar();
    renderDayDetail();
  } catch (err) {
    console.error(err);
    showToast('Erro inesperado ao salvar bloqueio.', 'error');
  }
}

/* ---- Excluir bloqueio ---- */
function confirmarExclusaoBloqueio() {
  if (!editingBloqueioId) return;
  openModal('modal-confirmar-exclusao-bloqueio');
}
async function excluirBloqueio() {
  if (!editingBloqueioId) return;
  try {
    var resp = await supabaseClient.from('agenda_bloqueios').delete().eq('id', editingBloqueioId);
    if (resp.error) {
      showToast('Erro ao excluir bloqueio.', 'error');
      console.error(resp.error);
      return;
    }
    showToast('Bloqueio excluído.');
    closeModal('modal-confirmar-exclusao-bloqueio');
    closeModal('modal-bloqueio');
    editingBloqueioId = null;
    await loadBloqueios();
    renderCalendar();
    renderDayDetail();
  } catch (err) {
    console.error(err);
    showToast('Erro inesperado ao excluir.', 'error');
  }
}

/* ---- Validação no save de agendamento: não permitir sobre bloqueio ---- */
(function(){
  if (typeof saveAppointment !== 'function') return;
  var _origSave = saveAppointment;
  saveAppointment = async function(e) {
    // Pré-validar antes de salvar: percorrer cada serviço/profissional do form e checar bloqueio
    try {
      var data = document.getElementById('ag-data').value;
      var hora = document.getElementById('ag-hora-h').value + ':' + document.getElementById('ag-minuto').value;
      // Coleta serviços do DOM (mesma lógica de collectServicos)
      var blocos = document.querySelectorAll('#servicos-container .servico-block');
      var cursor = bloqHHMMToMin(hora);
      var profsByName = {};
      (allProfissionais||[]).forEach(function(p){ profsByName[p.nome] = p.id; });
      for (var i = 0; i < blocos.length; i++) {
        var profSel = blocos[i].querySelector('.svc-profissional');
        var svcSel  = blocos[i].querySelector('.svc-servico');
        if (!profSel || !svcSel) continue;
        var profNome = profSel.value;
        var svcNome  = svcSel.value;
        var profId = profsByName[profNome];
        if (!profId || !svcNome) continue;
        var dur = (servicePrices[svcNome] && servicePrices[svcNome].duracao) || 30;
        var hh = Math.floor(cursor / 60);
        var mm = cursor % 60;
        var iniHHMM = pad(hh) + ':' + pad(mm);
        var fhh = Math.floor((cursor + dur) / 60);
        var fmm = (cursor + dur) % 60;
        var fimHHMM = pad(fhh) + ':' + pad(fmm);
        var conf = bloqOverlapWithBloqueios(profId, data, iniHHMM, fimHHMM, null);
        if (conf) {
          e.preventDefault();
          showToast('Não é possível agendar: horário bloqueado (' + conf.hora_inicio + '–' + conf.hora_fim + ').', 'error');
          return;
        }
        cursor += dur;
      }
    } catch (err) {
      console.warn('[bloqueio] validação pulada por erro:', err);
    }
    return _origSave.apply(this, arguments);
  };
})();

/* ---- Proteção contra duplo submit no salvar de agendamento ---- */
(function(){
  if (typeof saveAppointment !== 'function') return;
  var _innerSave = saveAppointment;
  var isSavingAppointment = false;

  function getSubmitBtn() {
    var form = document.getElementById('form-agendamento');
    if (!form) return null;
    return form.querySelector('button[type="submit"]');
  }

  saveAppointment = async function(e) {
    // Bloqueio síncrono — garante idempotência mesmo em cliques rápidos
    if (isSavingAppointment) {
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      return;
    }
    isSavingAppointment = true;

    var btn = getSubmitBtn();
    var originalText = null;
    if (btn) {
      originalText = btn.innerHTML;
      btn.disabled = true;
      btn.innerText = 'Salvando...';
    }

    try {
      return await _innerSave.apply(this, arguments);
    } catch (err) {
      console.error('[saveAppointment] erro:', err);
      throw err;
    } finally {
      // Reabilita após pequeno delay — evita rajadas de clique e
      // cobre tanto sucesso (modal fecha) quanto erro/validação (form continua aberto).
      setTimeout(function(){
        isSavingAppointment = false;
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = originalText || 'Salvar';
        }
      }, 250);
    }
  };
})();

/* ---- Menu rápido na agenda: clique em horário vazio ---- */
function wireAgendaQuickMenu() {
  var container = document.getElementById('day-appointments');
  if (!container || container.dataset.quickWired === '1') return;
  container.dataset.quickWired = '1';

  container.addEventListener('click', function(ev){
    var slot = ev.target.closest('.timeline-slot, .multi-agenda-cell');
    if (!slot) return;
    if (ev.target.closest('.timeline-block')) return;

    var hour = parseInt(slot.dataset.hour, 10);
    if (isNaN(hour)) return;

    var profNome = slot.dataset.prof || null;
    var profId = null;
    if (profNome) {
      var p = (allProfissionais||[]).find(function(x){return x.nome === profNome;});
      if (p) profId = p.id;
    } else if (currentUser.role === 'colaborador') {
      profId = currentUser.profissionalId;
    }

    showAgendaQuickMenu(ev.clientX, ev.clientY, {
      hour: hour,
      profissionalId: profId,
      data: currentYear + '-' + pad(currentMonth + 1) + '-' + pad(selectedDay)
    });
  });

  // Fechar menu ao clicar fora
  document.addEventListener('click', function(ev){
    var m = document.getElementById('agenda-quick-menu');
    if (!m || m.hidden) return;
    if (ev.target.closest('#agenda-quick-menu')) return;
    if (ev.target.closest('.timeline-slot, .multi-agenda-cell')) return;
    m.hidden = true;
  });
}

function showAgendaQuickMenu(x, y, ctx) {
  var menu = document.getElementById('agenda-quick-menu');
  if (!menu) return;
  menu.hidden = false;
  // Posicionar dentro do viewport
  var w = 220, h = 100;
  var left = Math.min(window.innerWidth - w - 8, x);
  var top = Math.min(window.innerHeight - h - 8, y);
  menu.style.left = left + 'px';
  menu.style.top = top + 'px';

  // Bind handlers (rebind a cada abertura)
  var btns = menu.querySelectorAll('button');
  btns.forEach(function(b){
    var clone = b.cloneNode(true);
    b.parentNode.replaceChild(clone, b);
  });
  menu.querySelector('[data-action="novo"]').addEventListener('click', function(){
    menu.hidden = true;
    // Abre fluxo padrão de novo agendamento, com hora pré-selecionada após identificação.
    // Para simplicidade, apenas dispara o fluxo padrão (modal de identificação).
    resetIdentificacaoModal();
    openModal('modal-identificacao');
    // Pré-define a hora padrão no modal de agendamento (será aplicada quando abrir)
    window.__bloqPrefillHora = pad(ctx.hour);
  });
  menu.querySelector('[data-action="bloquear"]').addEventListener('click', function(){
    menu.hidden = true;
    abrirModalBloqueio({
      data: ctx.data,
      iniH: pad(ctx.hour), iniM: '00',
      fimH: pad(Math.min(BUSINESS_HOUR_END, ctx.hour + 1)), fimM: '00',
      profissionalId: ctx.profissionalId
    });
  });
}

/* ---- Setup inicial dos listeners ---- */
document.addEventListener('DOMContentLoaded', function(){
  setupBloqueioListeners();
});
// Também tentar setup imediato (caso DOM já esteja pronto)
setTimeout(setupBloqueioListeners, 0);

/* Hook em openAgendamentoModal: aplicar prefill de hora vindo do menu rápido */
(function(){
  if (typeof openAgendamentoModal !== 'function') return;
  var _orig = openAgendamentoModal;
  openAgendamentoModal = function(agId, clienteNome, clienteTel) {
    _orig.call(this, agId, clienteNome, clienteTel);
    if (!agId && window.__bloqPrefillHora) {
      try {
        document.getElementById('ag-hora-h').value = window.__bloqPrefillHora;
        document.getElementById('ag-minuto').value = '00';
      } catch(_) {}
      window.__bloqPrefillHora = null;
    }
  };
})();

/* ============================================================
   COMISSÕES POR PROFISSIONAL
   - Tabela: comissoes_profissionais (tenant_id, profissional_id,
     percentual_estabelecimento, percentual_profissional)
   - Padrão quando não configurado: 50% / 50%
   - UX: ao digitar em um campo, o outro é ajustado para somar 100
   - Validação client + DB (CHECK soma = 100)
   ============================================================ */
var COMISSOES_CACHE = { tenantId: null, byProfId: {}, loadedAt: 0 };
var COMISSAO_DEFAULT = { percentual_estabelecimento: 50, percentual_profissional: 50 };

function abrirTelaComissoes() {
  switchPage('comissoes');
}

function voltarDaTelaComissoes() {
  switchPage('configuracoes');
  // reabrir aba "Geral"
  setTimeout(function(){
    var tab = document.querySelector('.config-tab[data-config-tab="geral"]');
    if (tab) tab.click();
  }, 30);
}

async function initComissoesPage() {
  var sel = document.getElementById('com-prof-select');
  if (!sel) return;
  // Popula select de profissionais ativos do tenant
  sel.innerHTML = '<option value="">Selecione um profissional…</option>';
  (allProfissionais || []).slice().sort(function(a,b){
    return String(a.nome||'').localeCompare(String(b.nome||''));
  }).forEach(function(p){
    if (p.ativo === false) return;
    var o = document.createElement('option');
    o.value = p.id;
    o.textContent = p.nome;
    sel.appendChild(o);
  });
  document.getElementById('com-fields').style.display = 'none';
  hideComissaoFeedback();

  // pré-carrega cache
  try { await loadComissoesCache(true); } catch(_) {}
}

async function loadComissoesCache(force) {
  var tenantId = (typeof getCurrentTenantId === 'function' ? getCurrentTenantId() : null)
                 || currentUser.tenantId
                 || localStorage.getItem('currentTenantId');
  if (!tenantId) return COMISSOES_CACHE;
  var fresh = (Date.now() - COMISSOES_CACHE.loadedAt) < 30000;
  if (!force && COMISSOES_CACHE.tenantId === tenantId && fresh) return COMISSOES_CACHE;

  COMISSOES_CACHE = { tenantId: tenantId, byProfId: {}, loadedAt: Date.now() };
  try {
    var resp = await supabaseClient
      .from('comissoes_profissionais')
      .select('profissional_id, percentual_estabelecimento, percentual_profissional')
      .eq('tenant_id', tenantId);
    if (resp.error) {
      console.warn('[comissoes] erro ao carregar:', resp.error.message);
      return COMISSOES_CACHE;
    }
    (resp.data || []).forEach(function(r){
      COMISSOES_CACHE.byProfId[r.profissional_id] = {
        percentual_estabelecimento: parseFloat(r.percentual_estabelecimento) || 0,
        percentual_profissional: parseFloat(r.percentual_profissional) || 0
      };
    });
  } catch(e) {
    console.warn('[comissoes] exceção ao carregar:', e);
  }
  return COMISSOES_CACHE;
}

function getComissaoForProfId(profId) {
  if (profId && COMISSOES_CACHE.byProfId[profId]) return COMISSOES_CACHE.byProfId[profId];
  return COMISSAO_DEFAULT;
}

async function onComissaoSelectProf() {
  var sel = document.getElementById('com-prof-select');
  var profId = sel.value;
  var fields = document.getElementById('com-fields');
  hideComissaoFeedback();
  if (!profId) { fields.style.display = 'none'; return; }
  fields.style.display = '';
  await loadComissoesCache(false);
  var c = getComissaoForProfId(profId);
  document.getElementById('com-perc-estab').value = formatComPct(c.percentual_estabelecimento);
  document.getElementById('com-perc-prof').value = formatComPct(c.percentual_profissional);
}

function formatComPct(n) {
  var v = parseFloat(n);
  if (!isFinite(v)) return '';
  // mantém limpo: inteiro sem casas decimais
  return (Math.round(v * 100) / 100).toString();
}

function onComissaoInput(origin) {
  var elE = document.getElementById('com-perc-estab');
  var elP = document.getElementById('com-perc-prof');
  var raw = (origin === 'estab') ? elE.value : elP.value;
  var v = parseFloat(String(raw).replace(',', '.'));
  if (!isFinite(v)) v = 0;
  if (v < 0) v = 0;
  if (v > 100) v = 100;
  var other = Math.round((100 - v) * 100) / 100;
  if (origin === 'estab') {
    elE.value = formatComPct(v);
    elP.value = formatComPct(other);
  } else {
    elP.value = formatComPct(v);
    elE.value = formatComPct(other);
  }
  hideComissaoFeedback();
}

function showComissaoFeedback(msg, type) {
  var el = document.getElementById('com-feedback');
  if (!el) return;
  el.textContent = msg;
  el.style.display = '';
  el.className = 'com-feedback' + (type === 'error' ? ' is-error' : ' is-success');
}
function hideComissaoFeedback() {
  var el = document.getElementById('com-feedback');
  if (el) el.style.display = 'none';
}

async function salvarComissaoProfissional() {
  var sel = document.getElementById('com-prof-select');
  var profId = sel ? sel.value : '';
  if (!profId) { showComissaoFeedback('Selecione um profissional.', 'error'); return; }

  var pe = parseFloat(String(document.getElementById('com-perc-estab').value).replace(',', '.'));
  var pp = parseFloat(String(document.getElementById('com-perc-prof').value).replace(',', '.'));
  if (!isFinite(pe) || !isFinite(pp)) {
    showComissaoFeedback('Preencha os dois percentuais.', 'error'); return;
  }
  if (pe < 0 || pp < 0 || pe > 100 || pp > 100) {
    showComissaoFeedback('Os percentuais devem estar entre 0 e 100.', 'error'); return;
  }
  var soma = Math.round((pe + pp) * 100) / 100;
  if (soma !== 100) {
    showComissaoFeedback('A soma das comissões deve ser 100% (atual: ' + soma + '%).', 'error'); return;
  }

  var tenantId = (typeof getCurrentTenantId === 'function' ? getCurrentTenantId() : null)
                 || currentUser.tenantId
                 || localStorage.getItem('currentTenantId');
  if (!tenantId) { showComissaoFeedback('Tenant não identificado.', 'error'); return; }

  var payload = {
    tenant_id: tenantId,
    profissional_id: profId,
    percentual_estabelecimento: pe,
    percentual_profissional: pp
  };
  try {
    var resp = await supabaseClient
      .from('comissoes_profissionais')
      .upsert(payload, { onConflict: 'tenant_id,profissional_id' })
      .select();
    if (resp.error) {
      showComissaoFeedback('Erro ao salvar: ' + resp.error.message, 'error');
      return;
    }
    COMISSOES_CACHE.byProfId[profId] = {
      percentual_estabelecimento: pe,
      percentual_profissional: pp
    };
    showComissaoFeedback('Comissão configurada com sucesso', 'success');
    if (typeof showToast === 'function') showToast('Comissão configurada com sucesso', 'success');
  } catch(e) {
    showComissaoFeedback('Erro inesperado: ' + (e && e.message || e), 'error');
  }
}

/* ===== Box do dashboard: Divisão de comissões =====
   profData: { [profNome]: { faturamento } }
   profNomeToId: { [profNome]: profId }
*/
async function renderDashComissoes(profData, profNomeToId, totalFaturamento) {
  var elTotal = document.getElementById('dash-com-total');
  var elE = document.getElementById('dash-com-estab');
  var elP = document.getElementById('dash-com-prof');
  var elEPct = document.getElementById('dash-com-estab-pct');
  var elPPct = document.getElementById('dash-com-prof-pct');
  if (!elTotal || !elE || !elP) return;

  await loadComissoesCache(false);

  var totalEstab = 0;
  var totalProf  = 0;
  Object.keys(profData || {}).forEach(function(nome){
    var fat = parseFloat((profData[nome] || {}).faturamento) || 0;
    if (fat <= 0) return;
    var profId = profNomeToId ? profNomeToId[nome] : null;
    var c = getComissaoForProfId(profId);
    totalEstab += fat * (c.percentual_estabelecimento / 100);
    totalProf  += fat * (c.percentual_profissional / 100);
  });

  var total = parseFloat(totalFaturamento) || (totalEstab + totalProf);
  elTotal.textContent = formatCurrency(total);
  elE.textContent = formatCurrency(totalEstab);
  elP.textContent = formatCurrency(totalProf);
  var pe = total > 0 ? (totalEstab / total) * 100 : 0;
  var pp = total > 0 ? (totalProf  / total) * 100 : 0;
  elEPct.textContent = (Math.round(pe * 10) / 10) + '%';
  elPPct.textContent = (Math.round(pp * 10) / 10) + '%';
}

/* ============================================================
   FEATURE FLAG: Comissões (local — localStorage)
   - Chave: ff_comissoes_ativo  ('1' ativo, '0' inativo)
   - Off por padrão
   - Controla:
     * visibilidade do botão "Configurar comissões" em Config>Geral
     * visibilidade da box de Divisão de comissões no Dashboard
     * bloqueio de navegação para a página interna de comissões
   ============================================================ */
var FF_COMISSOES_KEY = 'ff_comissoes_ativo';

function isFeatureComissoesAtiva() {
  try { return localStorage.getItem(FF_COMISSOES_KEY) === '1'; }
  catch(_) { return false; }
}

function aplicarFeatureFlagComissoes() {
  var ativo = isFeatureComissoesAtiva();

  // Toggle UI
  var chk = document.getElementById('ff-comissoes');
  if (chk) chk.checked = ativo;

  // Botão de configurar comissões + texto descritivo (Config > Geral).
  // Quando a feature está DESATIVADA, escondemos completamente o botão e
  // o texto "Defina o split por profissional", evitando confusão visual.
  var box = document.getElementById('comissoes-trigger-box');
  if (box) {
    box.style.display = ativo ? '' : 'none';
    box.setAttribute('data-feature-active', ativo ? '1' : '0');
    var btnCom = box.querySelector('button');
    if (btnCom) btnCom.title = ativo ? 'Configurar comissões' : 'Ative o módulo para configurar comissões';
  }

  // Box do dashboard
  document.querySelectorAll('.dash-comissoes-box').forEach(function(el){
    el.style.display = ativo ? '' : 'none';
  });

  // Se a feature foi desligada e o usuário está na página de comissões, volta
  if (!ativo) {
    var page = document.getElementById('page-comissoes');
    if (page && page.classList.contains('active')) {
      try { switchPage('configuracoes'); } catch(_) {}
    }
  }
}

function onToggleFeatureComissoes(el) {
  try {
    localStorage.setItem(FF_COMISSOES_KEY, el && el.checked ? '1' : '0');
  } catch(_) {}
  aplicarFeatureFlagComissoes();
}

/* Bloqueia abrirTelaComissoes quando a feature está desligada */
(function(){
  if (typeof abrirTelaComissoes !== 'function') return;
  var _orig = abrirTelaComissoes;
  abrirTelaComissoes = function() {
    if (!isFeatureComissoesAtiva()) {
      try { alert('Ative o módulo de comissões em Configurações > Geral.'); } catch(_) {}
      return;
    }
    return _orig.apply(this, arguments);
  };
})();

/* Aplica o flag assim que o DOM estiver pronto (e em re-renders de página) */
document.addEventListener('DOMContentLoaded', function(){
  try { aplicarFeatureFlagComissoes(); } catch (e) { console.error('[config] aplicarFeatureFlagComissoes DOMContentLoaded falhou:', e); }
  try { if (typeof renderHorarioSemanalUI === 'function') renderHorarioSemanalUI(); } catch (e) { console.error('[config] renderHorarioSemanalUI DOMContentLoaded falhou:', e); }
  try { if (typeof renderResumoHorarioComercial === 'function') renderResumoHorarioComercial(); } catch (e) { console.error('[config] renderResumoHorarioComercial DOMContentLoaded falhou:', e); }
});
setTimeout(function(){
  try { aplicarFeatureFlagComissoes(); } catch (e) { console.error('[config] aplicarFeatureFlagComissoes inicial falhou:', e); }
}, 0);

/* Reaplica após qualquer troca de página, garantindo que a box do dashboard
   não reapareça quando o dashboard for re-renderizado */
(function(){
  if (typeof switchPage !== 'function') return;
  var _orig = switchPage;
  switchPage = function(page) {
    var r = _orig.apply(this, arguments);
    setTimeout(aplicarFeatureFlagComissoes, 0);
    return r;
  };
})();

/* ============================================================
   DASHBOARD — Render "Por Profissional" como CARDS no MOBILE
   Não altera regras de negócio. Apenas espelha os dados já
   calculados na tabela em um layout vertical (visível só em
   telas <= 768px via CSS .dash-prof-cards-mobile).
   ============================================================ */
function renderDashProfCardsMobile(rows, comissoesAtivas) {
  var box = document.getElementById('dash-prof-cards-mobile');
  if (!box) return;

  if (!rows || !rows.length) {
    box.innerHTML = '<div style="text-align:center;color:var(--text-muted);padding:16px;font-size:0.9rem;">Sem dados no mês visível da agenda</div>';
    return;
  }

  var maxAtend = 1, maxServ = 1, maxFat = 1, maxCom = 1;
  rows.forEach(function(r){
    if (r.atendimentos > maxAtend) maxAtend = r.atendimentos;
    if (r.servicos     > maxServ)  maxServ  = r.servicos;
    if (r.faturamento  > maxFat)   maxFat   = r.faturamento;
    if (r.comissao != null && r.comissao > maxCom) maxCom = r.comissao;
  });

  function pct(val, max) {
    if (!max || max <= 0) return 0;
    var p = (Number(val) / Number(max)) * 100;
    if (!isFinite(p) || p < 0) p = 0;
    if (p > 100) p = 100;
    return p;
  }
  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }
  function initials(nome) {
    var parts = String(nome || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0,2).toUpperCase();
    return (parts[0][0] + parts[parts.length-1][0]).toUpperCase();
  }

  var fmtMoney = (typeof formatCurrency === 'function')
    ? formatCurrency
    : function(v){ return 'R$ ' + (Number(v)||0).toFixed(2); };

  var html = rows.map(function(r){
    var comissaoBlock = '';
    if (comissoesAtivas && r.comissao != null) {
      comissaoBlock =
        '<div class="dash-prof-metric comissao">' +
          '<div class="dash-prof-metric-row">' +
            '<span class="dash-prof-metric-label">Comissão</span>' +
            '<span class="dash-prof-metric-value">' + fmtMoney(r.comissao) + '</span>' +
          '</div>' +
          '<div class="dash-prof-metric-bar"><span style="width:' + pct(r.comissao, maxCom) + '%"></span></div>' +
        '</div>';
    }

    return '' +
      '<div class="dash-prof-card">' +
        '<div class="dash-prof-card-header">' +
          '<div class="dash-prof-card-avatar">' + escapeHtml(initials(r.nome)) + '</div>' +
          '<div class="dash-prof-card-name">' + escapeHtml(r.nome) + '</div>' +
        '</div>' +

        '<div class="dash-prof-metric atendimentos">' +
          '<div class="dash-prof-metric-row">' +
            '<span class="dash-prof-metric-label">Atendimentos</span>' +
            '<span class="dash-prof-metric-value">' + r.atendimentos + '</span>' +
          '</div>' +
          '<div class="dash-prof-metric-bar"><span style="width:' + pct(r.atendimentos, maxAtend) + '%"></span></div>' +
        '</div>' +

        '<div class="dash-prof-metric servicos">' +
          '<div class="dash-prof-metric-row">' +
            '<span class="dash-prof-metric-label">Serviços</span>' +
            '<span class="dash-prof-metric-value">' + r.servicos + '</span>' +
          '</div>' +
          '<div class="dash-prof-metric-bar"><span style="width:' + pct(r.servicos, maxServ) + '%"></span></div>' +
        '</div>' +

        '<div class="dash-prof-metric faturamento">' +
          '<div class="dash-prof-metric-row">' +
            '<span class="dash-prof-metric-label">Faturamento</span>' +
            '<span class="dash-prof-metric-value">' + fmtMoney(r.faturamento) + '</span>' +
          '</div>' +
          '<div class="dash-prof-metric-bar"><span style="width:' + pct(r.faturamento, maxFat) + '%"></span></div>' +
        '</div>' +

        comissaoBlock +
      '</div>';
  }).join('');

  box.innerHTML = html;
}


/* ============================================================
   MÓDULO PRODUTOS (v1)
   - Lista, cadastra, edita e ativa/inativa produtos.
   - Upload com Cropper.js (1:1) → bucket "produtos" no Storage.
   - Multi-tenant (usa getCurrentTenantId / supabaseClient).
   - NÃO implementa estoque/venda — é a base do cadastro.
   ============================================================ */
(function(){
  'use strict';

  var BUCKET_PROD = 'produtos';
  var produtoEditId = null;
  var produtoFiltro = 'ativos'; // 'ativos' | 'inativos'
  var produtoCropper = null;
  var produtoFotoBlob = null;     // Blob recém-cropado (pendente de upload)
  var produtoFotoDataUrl = null;  // DataURL para preview
  var produtoFotoUrlAtual = '';   // URL persistida (modo edição)
  var produtoFotoRemovida = false;

  // ---------- helpers ----------
  function el(id){ return document.getElementById(id); }
  function escHtml(s){
    return String(s == null ? '' : s)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }
  function money(v){
    var n = Number(v) || 0;
    return 'R$ ' + n.toFixed(2).replace('.', ',');
  }
  function toast(msg, type){
    if (typeof showToast === 'function') showToast(msg, type);
    else console.log('[toast]', msg);
  }
  function tid(){
    return (typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : null;
  }

  // ---------- LOAD / RENDER ----------
  async function loadProdutos(){
    var grid = el('produtos-grid');
    var empty = el('produtos-empty');
    if (!grid) return;
    grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;color:var(--text-muted);padding:24px;">Carregando produtos...</div>';
    if (empty) empty.hidden = true;

    var tenantId = tid();
    if (typeof supabaseClient === 'undefined' || !supabaseClient) {
      grid.innerHTML = '<div style="grid-column:1/-1;color:#ef4444;text-align:center;padding:24px;">Cliente Supabase indisponível.</div>';
      return;
    }
    var query = supabaseClient.from('produtos').select('*').order('created_at', { ascending: false });
    if (tenantId) query = query.eq('tenant_id', tenantId);
    query = query.eq('ativo', produtoFiltro === 'ativos');

    var resp = await query;
    if (resp.error) {
      console.error('[produtos] load erro:', resp.error);
      grid.innerHTML = '<div style="grid-column:1/-1;color:#ef4444;text-align:center;padding:24px;">Erro ao carregar produtos.</div>';
      return;
    }
    produtosCache = resp.data || [];
    renderProdutos(produtosCache);
  }

  var produtosCache = [];
  var produtosSearchTerm = '';
  function setupProdutosSearch(){
    if (typeof bindSearchBar !== 'function') return;
    bindSearchBar('produtos-search-input', 'produtos-search-clear', function(v){
      produtosSearchTerm = v;
      renderProdutos(produtosCache);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupProdutosSearch);
  else setupProdutosSearch();

  function renderProdutos(rows){
    setupProdutosSearch();
    var grid = el('produtos-grid');
    var empty = el('produtos-empty');
    if (!grid) return;

    var termo = (typeof normalizeSearch === 'function') ? normalizeSearch(produtosSearchTerm) : '';
    var filtradas = !termo ? (rows || []) : (rows || []).filter(function(p){
      return normalizeSearch(p && p.nome).indexOf(termo) !== -1;
    });

    if (!filtradas.length) {
      grid.innerHTML = '';
      if (empty) {
        empty.hidden = false;
        var titleEl = empty.querySelector('.produtos-empty-title');
        if (titleEl) {
          if (termo) {
            titleEl.textContent = 'Nenhum produto encontrado para "' + produtosSearchTerm + '".';
          } else {
            titleEl.textContent = (produtoFiltro === 'ativos')
              ? 'Nenhum produto cadastrado ainda.'
              : 'Nenhum produto inativo.';
          }
        }
        var emptyBtns = empty.querySelectorAll('button, a.btn, .btn');
        emptyBtns.forEach(function(b){
          b.style.display = (!termo && produtoFiltro === 'ativos') ? '' : 'none';
        });
      }
      return;
    }
    if (empty) empty.hidden = true;

    grid.innerHTML = filtradas.map(function(p){
      var thumb = p.foto_url
        ? '<img src="' + escHtml(p.foto_url) + '" alt="' + escHtml(p.nome) + '" loading="lazy">'
        : '<span class="placeholder"><i class="fa-regular fa-image"></i></span>';
      var statusLabel = p.ativo ? 'Ativo' : 'Inativo';
      var toggleBtn = p.ativo
        ? '<button class="produto-icon-btn is-danger" type="button" title="Inativar" onclick="window.toggleProdutoAtivo(\'' + p.id + '\', false)"><i class="fa-solid fa-ban"></i></button>'
        : '<button class="produto-icon-btn is-success" type="button" title="Reativar" onclick="window.toggleProdutoAtivo(\'' + p.id + '\', true)"><i class="fa-solid fa-rotate-left"></i></button>';

      return '' +
        '<div class="produto-card' + (p.ativo ? '' : ' is-inativo') + '">' +
          '<div class="produto-card-thumb">' +
            thumb +
          '</div>' +
          '<div class="produto-card-body">' +
            '<div class="produto-card-title-row">' +
              '<span class="produto-card-nome" title="' + escHtml(p.nome) + '">' + escHtml(p.nome) + '</span>' +
              '<span class="produto-card-status">' + statusLabel + '</span>' +
            '</div>' +
            '<div class="produto-card-valor">' + money(p.valor) + '</div>' +
          '</div>' +
          '<div class="produto-card-actions">' +
            '<button class="produto-icon-btn" type="button" title="Editar" onclick="window.editarProduto(\'' + p.id + '\')"><i class="fa-solid fa-pen"></i></button>' +
            toggleBtn +
          '</div>' +
        '</div>';
    }).join('');
  }

  // ---------- FILTRO ----------
  function setProdutoFiltro(f){
    produtoFiltro = (f === 'inativos') ? 'inativos' : 'ativos';
    document.querySelectorAll('.produtos-filter-chip').forEach(function(b){
      b.classList.toggle('is-active', b.getAttribute('data-prod-filter') === produtoFiltro);
    });
    loadProdutos();
  }

  // ---------- MODAL: novo / editar ----------
  function resetForm(){
    produtoEditId = null;
    produtoFotoBlob = null;
    produtoFotoDataUrl = null;
    produtoFotoUrlAtual = '';
    produtoFotoRemovida = false;
    var f = el('form-produto');
    if (f) f.reset();
    var ativo = el('produto-ativo'); if (ativo) ativo.checked = true;
    var selCat = el('produto-categoria'); if (selCat) selCat.value = '';
    var est = el('produto-tem-estoque'); if (est) est.checked = false;
    atualizarPreviewFoto();
  }

  function atualizarPreviewFoto(){
    var box = el('produto-foto-preview');
    var rmBtn = el('produto-foto-remove');
    if (!box) return;
    var src = produtoFotoDataUrl || (!produtoFotoRemovida ? produtoFotoUrlAtual : '');
    if (src) {
      box.innerHTML = '<img src="' + escHtml(src) + '" alt="Pré-visualização">';
      if (rmBtn) rmBtn.hidden = false;
    } else {
      box.innerHTML = '<i class="fa-regular fa-image"></i>';
      if (rmBtn) rmBtn.hidden = true;
    }
  }

  // ---------- CATEGORIAS DE PRODUTO (Etapa 3) ----------
  var produtoCategoriasCache = null;

  async function carregarCategoriasProduto(force){
    if (produtoCategoriasCache && !force) return produtoCategoriasCache;
    var tenantId = tid();
    if (!tenantId) return [];
    try {
      var resp = await supabaseClient
        .from('product_categories')
        .select('id, name')
        .eq('tenant_id', tenantId)
        .eq('is_active', true)
        .order('name', { ascending: true });
      if (resp.error) throw resp.error;
      produtoCategoriasCache = resp.data || [];
    } catch (err) {
      console.error('[produtos] erro ao carregar categorias:', err);
      produtoCategoriasCache = [];
    }
    return produtoCategoriasCache;
  }

  async function preencherSelectCategorias(selectedId){
    var sel = el('produto-categoria');
    if (!sel) return;
    var cats = await carregarCategoriasProduto();
    var html = '<option value="">Sem categoria</option>';
    for (var i = 0; i < cats.length; i++) {
      html += '<option value="' + escHtml(cats[i].id) + '">' + escHtml(cats[i].name) + '</option>';
    }
    sel.innerHTML = html;
    sel.value = selectedId || '';
    if (selectedId && sel.value !== selectedId) {
      // categoria inativa/removida vinculada ao produto: mantém visível
      sel.insertAdjacentHTML('beforeend',
        '<option value="' + escHtml(selectedId) + '">(categoria inativa)</option>');
      sel.value = selectedId;
    }
  }

  function openModalNovoProduto(){
    resetForm();
    var t = el('modal-produto-titulo');
    if (t) t.textContent = 'Novo produto';
    preencherSelectCategorias('');
    if (typeof openModal === 'function') openModal('modal-produto');
    else { var m = el('modal-produto'); if (m) m.classList.add('active'); }
  }

  async function editarProduto(id){
    resetForm();
    var resp = await supabaseClient.from('produtos').select('*').eq('id', id).maybeSingle();
    if (resp.error || !resp.data) { toast('Produto não encontrado.', 'error'); return; }
    var p = resp.data;
    produtoEditId = p.id;
    el('produto-nome').value = p.nome || '';
    el('produto-valor').value = p.valor != null ? p.valor : '';
    var custoInput = el('produto-custo');
    if (custoInput) custoInput.value = (p.custo != null) ? p.custo : '';
    el('produto-descricao').value = p.descricao || '';
    preencherSelectCategorias(p.category_id || '');
    el('produto-tem-estoque').checked = !!p.tem_estoque;
    el('produto-ativo').checked = !!p.ativo;
    produtoFotoUrlAtual = p.foto_url || '';
    atualizarPreviewFoto();
    var t = el('modal-produto-titulo');
    if (t) t.textContent = 'Editar produto';
    if (typeof openModal === 'function') openModal('modal-produto');
    else { var m = el('modal-produto'); if (m) m.classList.add('active'); }
  }

  function removerFotoProduto(){
    produtoFotoBlob = null;
    produtoFotoDataUrl = null;
    produtoFotoRemovida = true;
    atualizarPreviewFoto();
  }

  // ---------- UPLOAD + CROPPER (1:1) ----------
  function onFotoPicked(e){
    var file = e.target && e.target.files && e.target.files[0];
    if (!file) return;
    if (!/^image\/(jpe?g|png|webp)$/i.test(file.type)) {
      toast('Use JPG, PNG ou WEBP.', 'error');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast('Imagem muito grande (máx. 5MB).', 'error');
      e.target.value = '';
      return;
    }
    var reader = new FileReader();
    reader.onload = function(){ abrirCropProduto(reader.result); };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  function abrirCropProduto(dataUrl){
    var modal = el('modal-produto-crop');
    var img = el('produto-crop-img');
    if (!modal || !img) return;
    img.src = dataUrl;
    if (typeof openModal === 'function') openModal('modal-produto-crop');
    else modal.classList.add('active');

    setTimeout(function(){
      if (produtoCropper) { try { produtoCropper.destroy(); } catch(_){} produtoCropper = null; }
      if (typeof Cropper === 'undefined') { toast('Editor de imagem não carregado.', 'error'); return; }
      produtoCropper = new Cropper(img, {
        aspectRatio: 1,        // ✅ Crop quadrado obrigatório
        viewMode: 1,
        dragMode: 'move',
        autoCropArea: 1,
        background: false,
        movable: true,
        zoomable: true,
        rotatable: false,
        scalable: false,
        responsive: true,
        modal: true,
        cropBoxMovable: true,
        cropBoxResizable: true,
        toggleDragModeOnDblclick: false,
        guides: true,
        center: true
      });
    }, 50);
  }

  function cancelarCropProduto(){
    if (produtoCropper) { try { produtoCropper.destroy(); } catch(_){} produtoCropper = null; }
    if (typeof closeModal === 'function') closeModal('modal-produto-crop');
    else { var m = el('modal-produto-crop'); if (m) m.classList.remove('active'); }
  }

  function confirmarCropProduto(){
    if (!produtoCropper) return cancelarCropProduto();
    var canvas = produtoCropper.getCroppedCanvas({
      width: 512, height: 512,
      imageSmoothingEnabled: true,
      imageSmoothingQuality: 'high',
      fillColor: '#fff'
    });
    if (!canvas) { toast('Não foi possível recortar.', 'error'); return; }
    canvas.toBlob(function(blob){
      if (!blob) { toast('Falha ao gerar imagem.', 'error'); return; }
      produtoFotoBlob = blob;
      produtoFotoDataUrl = canvas.toDataURL('image/jpeg', 0.85);
      produtoFotoRemovida = false;
      atualizarPreviewFoto();
      cancelarCropProduto();
    }, 'image/jpeg', 0.85);
  }

  function produtoCropZoom(d){ if (produtoCropper) produtoCropper.zoom(d); }
  function produtoCropReset(){ if (produtoCropper) produtoCropper.reset(); }

  async function uploadFotoProduto(blob, tenantId){
    if (!blob) return null;
    var path = (tenantId || 'sem-tenant') + '/' + Date.now() + '_' + Math.random().toString(36).slice(2,9) + '.jpg';
    var up = await supabaseClient.storage.from(BUCKET_PROD).upload(path, blob, {
      contentType: 'image/jpeg', upsert: false, cacheControl: '31536000'
    });
    if (up.error) {
      console.error('[produtos] upload erro:', up.error);
      throw up.error;
    }
    var pub = supabaseClient.storage.from(BUCKET_PROD).getPublicUrl(path);
    return (pub && pub.data && pub.data.publicUrl) || null;
  }

  // ---------- SAVE ----------
  async function salvarProduto(e){
    if (e) e.preventDefault();
    var tenantId = tid();
    var nome = (el('produto-nome').value || '').trim();
    var valorStr = el('produto-valor').value;
    var valor = parseFloat(valorStr);
    var custoStr = (el('produto-custo') && el('produto-custo').value) || '';
    var custo = null;
    if (custoStr !== '' && custoStr != null) {
      var parsedCusto = parseFloat(String(custoStr).replace(',', '.'));
      if (isFinite(parsedCusto) && parsedCusto >= 0) {
        custo = parsedCusto;
      } else {
        toast('Preço de custo inválido.', 'error');
        return;
      }
    }
    var descricao = (el('produto-descricao').value || '').trim();
    var categoriaSel = el('produto-categoria');
    var categoryId = categoriaSel && categoriaSel.value ? categoriaSel.value : null;
    var temEstoque = el('produto-tem-estoque').checked;
    var ativo = el('produto-ativo').checked;

    if (!nome) { toast('Informe o nome.', 'error'); return; }
    if (!isFinite(valor) || valor < 0) { toast('Informe um valor válido.', 'error'); return; }

    var btn = e && e.target ? e.target.querySelector('button[type="submit"]') : null;
    var prevHtml = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Salvando...'; }

    try {
      // Upload da foto (se houver nova)
      var fotoUrl = produtoFotoUrlAtual;
      if (produtoFotoBlob) {
        try { fotoUrl = await uploadFotoProduto(produtoFotoBlob, tenantId); }
        catch (err) { toast('Erro ao enviar imagem.', 'error'); throw err; }
      } else if (produtoFotoRemovida) {
        fotoUrl = null;
      }

      var row = {
        nome: nome,
        valor: valor,
        custo: custo,
        descricao: descricao || null,
        category_id: categoryId,
        tem_estoque: temEstoque,
        ativo: ativo,
        foto_url: fotoUrl || null
      };

      var resp;
      if (produtoEditId) {
        resp = await supabaseClient.from('produtos').update(row).eq('id', produtoEditId);
      } else {
        row.tenant_id = tenantId;
        resp = await supabaseClient.from('produtos').insert([row]);
      }
      if (resp.error) throw resp.error;

      toast(produtoEditId ? 'Produto atualizado!' : 'Produto criado!', 'success');
      if (typeof closeModal === 'function') closeModal('modal-produto');
      // Garante que volta para a lista no filtro correspondente
      produtoFiltro = ativo ? 'ativos' : produtoFiltro;
      setProdutoFiltro(produtoFiltro);
    } catch (err) {
      console.error('[produtos] salvar erro:', err);
      toast((err && err.message) || 'Erro ao salvar produto.', 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.innerHTML = prevHtml; }
    }
  }

  // ---------- TOGGLE ATIVO ----------
  async function toggleProdutoAtivo(id, ativo){
    var resp = await supabaseClient.from('produtos').update({ ativo: ativo }).eq('id', id);
    if (resp.error) {
      console.error('[produtos] toggle erro:', resp.error);
      toast('Erro ao alterar status.', 'error');
      return;
    }
    toast(ativo ? 'Produto ativado!' : 'Produto inativado!', 'success');
    loadProdutos();
  }

  // ---------- HOOK switchPage ----------
  var _origSwitchPage = (typeof switchPage === 'function') ? switchPage : null;
  window.switchPage = function(page){
    if (_origSwitchPage) _origSwitchPage.apply(this, arguments);
    if (page === 'produtos') loadProdutos();
  };

  // ---------- BIND DOM ----------
  document.addEventListener('DOMContentLoaded', function(){
    var form = el('form-produto');
    if (form && !form.dataset.bound) {
      form.dataset.bound = '1';
      form.addEventListener('submit', salvarProduto);
    }
    var input = el('produto-foto-input');
    if (input && !input.dataset.bound) {
      input.dataset.bound = '1';
      input.addEventListener('change', onFotoPicked);
    }
  });

  // ---------- EXPORTS GLOBAIS (usados por onclick="...") ----------
  window.recarregarCategoriasProduto = function(){ produtoCategoriasCache = null; return carregarCategoriasProduto(true); };
  window.openModalNovoProduto    = openModalNovoProduto;
  window.editarProduto           = editarProduto;
  window.toggleProdutoAtivo      = toggleProdutoAtivo;
  window.setProdutoFiltro        = setProdutoFiltro;
  window.removerFotoProduto      = removerFotoProduto;
  window.cancelarCropProduto     = cancelarCropProduto;
  window.confirmarCropProduto    = confirmarCropProduto;
  window.produtoCropZoom         = produtoCropZoom;
  window.produtoCropReset        = produtoCropReset;
  window.loadProdutos            = loadProdutos;

  console.log('✅ Módulo PRODUTOS carregado');
})();

/* ============================================================
   MÓDULO ESTOQUE  (build 2026-05-02)
   - Lista produtos com tem_estoque=true e ativo=true
   - Saldo calculado via view produtos_estoque_saldo
   - Última movimentação via view produtos_estoque_ultima_mov
   - Movimentações: entrada / saida / ajuste
   - Saída valida saldo suficiente
   ============================================================ */
(function(){
  'use strict';

  function el(id){ return document.getElementById(id); }
  function escHtml(s){
    return String(s == null ? '' : s)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }
  function toast(msg, type){
    if (typeof showToast === 'function') showToast(msg, type);
    else console.log('[toast]', msg);
  }
  function tid(){
    return (typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : null;
  }
  function fmtQtd(n){
    n = Number(n) || 0;
    return Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',');
  }
  function fmtDateTime(iso){
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d)) return '';
    var dd = String(d.getDate()).padStart(2,'0');
    var mm = String(d.getMonth()+1).padStart(2,'0');
    var yy = d.getFullYear();
    var hh = String(d.getHours()).padStart(2,'0');
    var mi = String(d.getMinutes()).padStart(2,'0');
    return dd+'/'+mm+'/'+yy+' '+hh+':'+mi;
  }
  function tipoLabel(t){
    return t === 'entrada' ? 'Entrada' : t === 'saida' ? 'Saída' : 'Ajuste';
  }
  function openModalById(id){
    var m = el(id);
    if (m) m.classList.add('active');
  }

  // estado do módulo
  var produtosEstoqueCache = []; // [{id, nome, foto_url, tem_estoque, ativo, saldo, ultima:{tipo,created_at}}]
  var movRapidaContext = null;   // { produtoId, tipo }

  // ---------------- LOAD ----------------
  async function loadEstoque(){
    var list  = el('estoque-list');
    var empty = el('estoque-empty');
    if (!list) return;
    list.innerHTML = '<div style="text-align:center;color:var(--text-muted);padding:24px;">Carregando estoque...</div>';
    if (empty) empty.hidden = true;

    if (typeof supabaseClient === 'undefined' || !supabaseClient) {
      list.innerHTML = '<div style="color:#ef4444;text-align:center;padding:24px;">Cliente Supabase indisponível.</div>';
      return;
    }
    var tenantId = tid();

    // 1) produtos com estoque
    var qProd = supabaseClient.from('produtos')
      .select('id, nome, foto_url, valor, tem_estoque, ativo')
      .eq('tem_estoque', true)
      .eq('ativo', true)
      .order('nome', { ascending: true });
    if (tenantId) qProd = qProd.eq('tenant_id', tenantId);

    var [rProd, rSaldo, rUlt] = await Promise.all([
      qProd,
      supabaseClient.from('produtos_estoque_saldo').select('produto_id, saldo'),
      supabaseClient.from('produtos_estoque_ultima_mov').select('produto_id, tipo, created_at')
    ]);

    if (rProd.error) {
      console.error('[estoque] produtos erro:', rProd.error);
      list.innerHTML = '<div style="color:#ef4444;text-align:center;padding:24px;">Erro ao carregar produtos.</div>';
      return;
    }

    var saldoMap = {};
    (rSaldo.data || []).forEach(function(r){ saldoMap[r.produto_id] = Number(r.saldo) || 0; });
    var ultMap = {};
    (rUlt.data || []).forEach(function(r){ ultMap[r.produto_id] = r; });

    produtosEstoqueCache = (rProd.data || []).map(function(p){
      return {
        id: p.id,
        nome: p.nome,
        foto_url: p.foto_url,
        saldo: saldoMap[p.id] || 0,
        ultima: ultMap[p.id] || null
      };
    });

    renderEstoque();
  }

  var estoqueSearchTerm = '';
  function setupEstoqueSearch(){
    if (typeof bindSearchBar !== 'function') return;
    bindSearchBar('estoque-search-input', 'estoque-search-clear', function(v){
      estoqueSearchTerm = v;
      renderEstoque();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupEstoqueSearch);
  else setupEstoqueSearch();

  function renderEstoque(){
    setupEstoqueSearch();
    var list  = el('estoque-list');
    var empty = el('estoque-empty');
    if (!list) return;

    if (!produtosEstoqueCache.length) {
      list.innerHTML = '';
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;

    var termo = (typeof normalizeSearch === 'function') ? normalizeSearch(estoqueSearchTerm) : '';
    var filtrados = !termo ? produtosEstoqueCache : produtosEstoqueCache.filter(function(p){
      return normalizeSearch(p && p.nome).indexOf(termo) !== -1;
    });

    if (!filtrados.length) {
      list.innerHTML = '<div style="padding:24px;text-align:center;color:var(--text-muted);">Nenhum produto encontrado para "'+escHtml(estoqueSearchTerm)+'".</div>';
      return;
    }

    list.innerHTML = filtrados.map(function(p){
      var thumb = p.foto_url
        ? '<img src="'+escHtml(p.foto_url)+'" alt="'+escHtml(p.nome)+'" loading="lazy">'
        : '<i class="fa-regular fa-image"></i>';

      var saldo = Number(p.saldo) || 0;
      var saldoCls = saldo <= 0 ? 'is-zero' : (saldo < 5 ? 'is-low' : '');
      var saldoIcon = saldo <= 0 ? 'fa-circle-exclamation' : 'fa-box';

      var ult = p.ultima
        ? '<span class="estoque-ultima-mov"><i class="fa-regular fa-clock"></i> '
            + tipoLabel(p.ultima.tipo) + ' • ' + fmtDateTime(p.ultima.created_at) + '</span>'
        : '<span class="estoque-ultima-mov">Sem movimentações</span>';

      return ''+
        '<div class="estoque-item" data-id="'+p.id+'">'+
          '<div class="estoque-item-thumb">'+thumb+'</div>'+
          '<div class="estoque-item-info">'+
            '<div class="estoque-item-nome" title="'+escHtml(p.nome)+'">'+escHtml(p.nome)+'</div>'+
            '<div class="estoque-item-meta">'+
              '<span class="estoque-saldo-badge '+saldoCls+'">'+
                '<i class="fa-solid '+saldoIcon+'"></i> '+fmtQtd(saldo)+' em estoque'+
              '</span>'+
              ult+
            '</div>'+
          '</div>'+
          '<div class="estoque-actions">'+
            '<button class="estoque-action-btn is-entrada" type="button" title="Entrada rápida" onclick="window.openMovRapida(\''+p.id+'\',\'entrada\')"><i class="fa-solid fa-plus"></i></button>'+
            '<button class="estoque-action-btn is-saida" type="button" title="Saída rápida" onclick="window.openMovRapida(\''+p.id+'\',\'saida\')"><i class="fa-solid fa-minus"></i></button>'+
            '<button class="estoque-action-btn" type="button" title="Histórico" onclick="window.openHistoricoEstoque(\''+p.id+'\')"><i class="fa-solid fa-clock-rotate-left"></i></button>'+
          '</div>'+
        '</div>';
    }).join('');
  }

  // ---------------- MODAL: NOVA MOVIMENTAÇÃO COMPLETA ----------------
  async function openModalNovaMov(){
    var sel = el('mov-produto');
    var busca = el('mov-produto-busca');
    if (!sel) return;

    // garante cache atualizado
    if (!produtosEstoqueCache.length) await loadEstoque();

    function preencherSelect(filtro){
      filtro = (filtro || '').toLowerCase().trim();
      sel.innerHTML = produtosEstoqueCache
        .filter(function(p){ return !filtro || p.nome.toLowerCase().includes(filtro); })
        .map(function(p){
          return '<option value="'+p.id+'">'+escHtml(p.nome)+' — saldo: '+fmtQtd(p.saldo)+'</option>';
        }).join('');
    }
    preencherSelect('');
    if (busca) {
      busca.value = '';
      busca.oninput = function(){ preencherSelect(busca.value); };
    }

    el('mov-tipo').value = 'entrada';
    el('mov-quantidade').value = '';
    el('mov-observacao').value = '';

    openModalById('modal-mov-estoque');
  }

  async function salvarMovimentacao(e){
    e.preventDefault();
    var produtoId = (el('mov-produto').value || '').trim();
    var tipo      = el('mov-tipo').value;
    var qtd       = Number(el('mov-quantidade').value);
    var obs       = (el('mov-observacao').value || '').trim();

    if (!produtoId) { toast('Selecione um produto.', 'error'); return; }
    if (!qtd || qtd <= 0) { toast('Quantidade inválida.', 'error'); return; }

    await aplicarMovimentacao({ produtoId: produtoId, tipo: tipo, quantidade: qtd, observacao: obs });
  }

  async function aplicarMovimentacao(mov){
    var tenantId = tid();
    if (!tenantId) { toast('Tenant não identificado.', 'error'); return; }

    // Validação de saída: precisa ter saldo
    if (mov.tipo === 'saida') {
      var rSaldo = await supabaseClient
        .from('produtos_estoque_saldo')
        .select('saldo')
        .eq('produto_id', mov.produtoId)
        .maybeSingle();
      var saldoAtual = (rSaldo && rSaldo.data && Number(rSaldo.data.saldo)) || 0;
      if (mov.quantidade > saldoAtual) {
        toast('Estoque insuficiente. Saldo atual: '+fmtQtd(saldoAtual), 'error');
        return;
      }
    }

    var resp = await supabaseClient.from('estoque_movimentacoes').insert({
      tenant_id:  tenantId,
      produto_id: mov.produtoId,
      tipo:       mov.tipo,
      quantidade: mov.quantidade,
      observacao: mov.observacao || null
    });

    if (resp.error) {
      console.error('[estoque] inserir erro:', resp.error);
      toast('Erro ao salvar movimentação.', 'error');
      return;
    }

    toast('Movimentação registrada!', 'success');
    closeModal('modal-mov-estoque');
    closeModal('modal-mov-rapida');
    loadEstoque();
  }

  // ---------------- MOVIMENTAÇÃO RÁPIDA (entrada/saída) ----------------
  function openMovRapida(produtoId, tipo){
    var p = produtosEstoqueCache.find(function(x){ return x.id === produtoId; });
    if (!p) return;
    movRapidaContext = { produtoId: produtoId, tipo: tipo };

    var titulo = tipo === 'entrada' ? '➕ Entrada rápida' : '➖ Saída rápida';
    el('modal-mov-rapida-titulo').textContent = titulo;
    el('mov-rapida-produto-info').innerHTML =
      '<strong>'+escHtml(p.nome)+'</strong><br>'+
      'Saldo atual: <strong>'+fmtQtd(p.saldo)+'</strong>';
    el('mov-rapida-quantidade').value = '';

    var btn = el('btn-mov-rapida-submit');
    if (btn) btn.innerHTML = '<i class="fa-solid fa-check"></i> Confirmar '+(tipo==='entrada'?'entrada':'saída');

    openModalById('modal-mov-rapida');
    setTimeout(function(){ var q = el('mov-rapida-quantidade'); if (q) q.focus(); }, 50);
  }

  async function salvarMovRapida(e){
    e.preventDefault();
    if (!movRapidaContext) return;
    var qtd = Number(el('mov-rapida-quantidade').value);
    if (!qtd || qtd <= 0) { toast('Quantidade inválida.', 'error'); return; }
    await aplicarMovimentacao({
      produtoId:  movRapidaContext.produtoId,
      tipo:       movRapidaContext.tipo,
      quantidade: qtd,
      observacao: 'Movimentação rápida'
    });
  }

  // ---------------- HISTÓRICO ----------------
  async function openHistoricoEstoque(produtoId){
    var p = produtosEstoqueCache.find(function(x){ return x.id === produtoId; });
    el('modal-historico-titulo').textContent = 'Histórico — ' + (p ? p.nome : 'Produto');
    var box = el('estoque-historico-list');
    box.innerHTML = '<div style="text-align:center;color:var(--text-muted);padding:20px;">Carregando...</div>';
    openModalById('modal-historico-estoque');

    var tenantId = tid();
    var q = supabaseClient.from('estoque_movimentacoes')
      .select('id, tipo, quantidade, observacao, created_at')
      .eq('produto_id', produtoId)
      .order('created_at', { ascending: false })
      .limit(200);
    if (tenantId) q = q.eq('tenant_id', tenantId);

    var resp = await q;
    if (resp.error) {
      console.error('[estoque] historico erro:', resp.error);
      box.innerHTML = '<div style="color:#ef4444;text-align:center;padding:20px;">Erro ao carregar histórico.</div>';
      return;
    }
    var rows = resp.data || [];
    if (!rows.length) {
      box.innerHTML = '<div style="text-align:center;color:var(--text-muted);padding:20px;">Nenhuma movimentação registrada.</div>';
      return;
    }
    // Reescreve observações antigas que ainda contêm o UUID cru do agendamento.
    // Ex.: "Venda — agendamento 9f6813a7-..." → "Venda — atendimento"
    function _formatObsHist(obs){
      if (!obs) return '—';
      var s = String(obs);
      // Remove UUID v4 (com possíveis "..." de truncamento) deixando rótulo limpo
      var uuidRe = /\s*[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{0,12}\.{0,3}/i;
      s = s.replace(/agendamento\s+/i, 'atendimento ').replace(uuidRe, '').trim();
      // Limpa hífen/traço sobrando no fim ("Venda — atendimento —")
      s = s.replace(/[—-]\s*$/, '').trim();
      return s || '—';
    }
    box.innerHTML = rows.map(function(m){
      var sinal = m.tipo === 'saida' ? '-' : '+';
      var qtdCls = m.tipo === 'saida' ? 'is-neg' : 'is-pos';
      var obsTxt = _formatObsHist(m.observacao);
      return ''+
        '<div class="estoque-hist-row">'+
          '<div>'+
            '<div class="estoque-hist-tipo is-'+m.tipo+'">'+tipoLabel(m.tipo)+'</div>'+
            '<div class="estoque-hist-data">'+fmtDateTime(m.created_at)+'</div>'+
          '</div>'+
          '<div class="estoque-hist-obs" title="'+escHtml(obsTxt)+'">'+escHtml(obsTxt)+'</div>'+
          '<div class="estoque-hist-qtd '+qtdCls+'">'+sinal+fmtQtd(m.quantidade)+'</div>'+
        '</div>';
    }).join('');
  }

  // ---------------- HOOK switchPage ----------------
  var _origSwitchPage2 = (typeof window.switchPage === 'function') ? window.switchPage : null;
  window.switchPage = function(page){
    if (_origSwitchPage2) _origSwitchPage2.apply(this, arguments);
    if (page === 'estoque') loadEstoque();
  };

  // ---------------- BIND ----------------
  document.addEventListener('DOMContentLoaded', function(){
    var f1 = el('form-mov-estoque');
    if (f1 && !f1.dataset.bound) { f1.dataset.bound='1'; f1.addEventListener('submit', salvarMovimentacao); }
    var f2 = el('form-mov-rapida');
    if (f2 && !f2.dataset.bound) { f2.dataset.bound='1'; f2.addEventListener('submit', salvarMovRapida); }
  });

  // ---------------- EXPORTS ----------------
  window.openModalNovaMov     = openModalNovaMov;
  window.openMovRapida        = openMovRapida;
  window.openHistoricoEstoque = openHistoricoEstoque;
  window.loadEstoque          = loadEstoque;

  console.log('✅ Módulo ESTOQUE carregado');
})();


/* ============================================================
   MÓDULO VENDA DE PRODUTOS NO AGENDAMENTO  (build 2026-05-02)

   Regras (resumo):
   - Produtos são gravados em public.agendamento_produtos ao salvar/editar.
   - Estoque NÃO é alterado ao salvar/editar — só na CONCLUSÃO.
   - Conclusão é automática (regra de horário existente). Um varredor
     idempotente roda no mesmo intervalo de auto-refresh (60s) e dá baixa
     em produtos ainda sem estoque_movimentacao_id.
   - Cancelamento abre modal: se "levou" → mantém produtos, sem mexer
     em estoque; se "não levou" → repõe estoque com movimentação 'entrada'.
   - Dashboard: produtos só entram no faturamento se o agendamento
     estiver concluído.
   ============================================================ */
(function(){
  'use strict';

  console.log('▶ MÓDULO VENDA DE PRODUTOS NO AGENDAMENTO carregando...');

  // ----- helpers -----
  function el(id){ return document.getElementById(id); }
  function escHtml(s){
    return String(s == null ? '' : s)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }
  function money(v){
    var n = Number(v) || 0;
    return 'R$ ' + n.toFixed(2).replace('.', ',');
  }
  function fmtQtd(n){
    n = Number(n) || 0;
    return Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',');
  }
  function toast(msg, type){
    if (typeof showToast === 'function') showToast(msg, type);
    else console.log('[toast]', msg);
  }
  function tid(){
    return (typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : null;
  }

  // ----- estado / cache -----
  // produtosCache: lista canônica de produtos ativos do tenant + saldo atual
  // [{id, nome, valor, tem_estoque, ativo, saldo}]
  var produtosCache = [];
  // produtosCacheLoadedAt: timestamp do último load (para invalidação simples)
  var produtosCacheLoadedAt = 0;
  // Cache de produtos vendidos em agendamentos (alimentado por loadAppointments override)
  // { [agendamento_id]: [{id, produto_id, quantidade, preco_unitario, observacao, estoque_movimentacao_id}] }
  var produtosPorAgendamento = {};
  // counter de blocos no modal (para id único)
  var produtoAgBlockCounter = 0;
  // contexto do modal de cancelamento
  var __cancelProdCtx = null; // { agendamentoId, produtos:[...] }

  // expor pra debug/uso externo se precisar
  window.__produtosVendaState = {
    get cache(){ return produtosCache; },
    get porAgendamento(){ return produtosPorAgendamento; }
  };

  // ============================================================
  // 1) CARREGAR CACHE DE PRODUTOS (com saldo)
  // ============================================================
  async function loadProdutosVendaCache(force){
    if (typeof supabaseClient === 'undefined' || !supabaseClient) return [];
    var now = Date.now();
    if (!force && produtosCache.length && (now - produtosCacheLoadedAt) < 30000) {
      return produtosCache;
    }
    var tenantId = tid();
    try {
      var qProd = supabaseClient.from('produtos')
        .select('id, nome, valor, tem_estoque, ativo, foto_url')
        .eq('ativo', true)
        .order('nome', { ascending: true });
      if (tenantId) qProd = qProd.eq('tenant_id', tenantId);

      var [rProd, rSaldo] = await Promise.all([
        qProd,
        supabaseClient.from('produtos_estoque_saldo').select('produto_id, saldo')
      ]);

      if (rProd.error) {
        console.error('[venda-prod] erro produtos:', rProd.error);
        return produtosCache;
      }
      var saldoMap = {};
      (rSaldo && rSaldo.data || []).forEach(function(r){
        saldoMap[r.produto_id] = Number(r.saldo) || 0;
      });
      produtosCache = (rProd.data || []).map(function(p){
        return {
          id: p.id,
          nome: p.nome,
          valor: Number(p.valor) || 0,
          tem_estoque: !!p.tem_estoque,
          ativo: !!p.ativo,
          foto_url: p.foto_url || '',
          saldo: p.tem_estoque ? (saldoMap[p.id] || 0) : null
        };
      });
      produtosCacheLoadedAt = now;
    } catch (e) {
      console.error('[venda-prod] loadProdutosVendaCache fallback:', e);
    }
    return produtosCache;
  }

  function getProdutoFromCache(produtoId){
    for (var i = 0; i < produtosCache.length; i++) {
      if (produtosCache[i].id === produtoId) return produtosCache[i];
    }
    return null;
  }

  // ============================================================
  // 2) UI — bloco de produto no modal de agendamento
  // ============================================================
  function renderProdutoSelectOptions(selectedId){
    // Todos os ativos aparecem; os com estoque=0 ficam disabled em vermelho.
    var html = '<option value="">Selecione um produto...</option>';
    produtosCache.forEach(function(p){
      var labelExtra = '';
      var disabled = false;
      if (p.tem_estoque) {
        if ((p.saldo || 0) <= 0) {
          labelExtra = ' — Sem estoque disponível';
          disabled = true;
        } else {
          labelExtra = ' — saldo: ' + fmtQtd(p.saldo);
        }
      }
      html += '<option value="' + p.id + '"'
            + (p.id === selectedId ? ' selected' : '')
            + (disabled && p.id !== selectedId ? ' disabled' : '')
            + ' data-valor="' + p.valor + '"'
            + ' data-tem-estoque="' + (p.tem_estoque ? '1' : '0') + '"'
            + ' data-saldo="' + (p.saldo == null ? '' : p.saldo) + '">'
            + escHtml(p.nome) + escHtml(labelExtra)
            + '</option>';
    });
    return html;
  }

  function adicionarBlocoProdutoAg(dados){
    var container = el('produtos-ag-container');
    if (!container) return;
    var blockId = 'prodag-block-' + (produtoAgBlockCounter++);
    var wrapper = document.createElement('div');
    wrapper.className = 'produto-ag-block';
    wrapper.id = blockId;
    wrapper.setAttribute('data-ap-id', (dados && dados.id) || '');

    wrapper.innerHTML =
      '<div class="produto-ag-row">' +
        '<div class="form-group pa-produto">' +
          '<label>Produto</label>' +
          '<div class="prodag-combo">' +
            '<button type="button" class="prodag-combo-btn" onclick="window.toggleProdutoAgDropdown(this)">' +
              '<span class="prodag-combo-thumb"><i class="fa-solid fa-box"></i></span>' +
              '<span class="prodag-combo-label">Selecione um produto...</span>' +
              '<i class="fa-solid fa-chevron-down prodag-combo-caret"></i>' +
            '</button>' +
            '<div class="prodag-combo-menu" role="listbox"></div>' +
            '<select class="prodag-select" hidden aria-hidden="true">' +
              renderProdutoSelectOptions(dados && dados.produto_id) +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="form-group pa-qtd">' +
          '<label>Quantidade</label>' +
          '<input type="number" class="prodag-qtd" min="1" step="1" value="' +
            ((dados && dados.quantidade) || 1) + '" oninput="window.onProdutoAgQtdChange(this)">' +
        '</div>' +
        '<div class="form-group pa-subtotal">' +
          '<label>Subtotal</label>' +
          '<div class="produto-ag-subtotal prodag-subtotal">R$ 0,00</div>' +
        '</div>' +
        '<div class="form-group pa-remove">' +
          '<label>&nbsp;</label>' +
          '<button type="button" class="produto-ag-remove" title="Remover produto" ' +
            'onclick="window.removerBlocoProdutoAg(\'' + blockId + '\')">' +
            '<i class="fa-solid fa-xmark"></i></button>' +
        '</div>' +
      '</div>' +
      '<div class="produto-ag-warning"></div>';

    container.appendChild(wrapper);

    // Renderiza menu visual a partir do cache
    renderProdutoAgComboMenu(wrapper);

    // Snapshot do preço unitário
    if (dados && dados.preco_unitario != null) {
      wrapper.setAttribute('data-preco-unit', dados.preco_unitario);
    }

    // Sincroniza visual do botão com o select escondido
    syncProdutoAgComboButton(wrapper);

    var sel = wrapper.querySelector('.prodag-select');
    if (sel) onProdutoAgChange(sel);
  }

  // Renderiza a lista visual do dropdown (com fotos)
  function renderProdutoAgComboMenu(wrapper){
    var menu = wrapper.querySelector('.prodag-combo-menu');
    if (!menu) return;
    var html = '';
    html += '<div class="prodag-combo-item is-placeholder" data-prod-id="" role="option">' +
              '<span class="prodag-combo-thumb"><i class="fa-solid fa-box"></i></span>' +
              '<span class="prodag-combo-item-text">Selecione um produto...</span>' +
            '</div>';
    produtosCache.forEach(function(p){
      var disabled = p.tem_estoque && (p.saldo || 0) <= 0;
      var extra = '';
      if (p.tem_estoque) {
        extra = disabled
          ? '<span class="prodag-combo-item-meta is-danger">Sem estoque</span>'
          : '<span class="prodag-combo-item-meta">saldo: ' + escHtml(fmtQtd(p.saldo)) + '</span>';
      } else {
        extra = '<span class="prodag-combo-item-meta">' + money(p.valor) + '</span>';
      }
      var thumb = p.foto_url
        ? '<span class="prodag-combo-thumb"><img src="' + escHtml(p.foto_url) + '" alt=""></span>'
        : '<span class="prodag-combo-thumb"><i class="fa-solid fa-box"></i></span>';
      html += '<div class="prodag-combo-item' + (disabled ? ' is-disabled' : '') + '"' +
              ' data-prod-id="' + escHtml(p.id) + '" role="option"' +
              (disabled ? ' aria-disabled="true"' : '') + '>' +
                thumb +
                '<span class="prodag-combo-item-text">' + escHtml(p.nome) + '</span>' +
                extra +
              '</div>';
    });
    menu.innerHTML = html;

    // Click handlers
    menu.querySelectorAll('.prodag-combo-item').forEach(function(it){
      it.addEventListener('click', function(){
        if (it.classList.contains('is-disabled')) return;
        var id = it.getAttribute('data-prod-id') || '';
        var sel = wrapper.querySelector('.prodag-select');
        if (sel) {
          sel.value = id;
          syncProdutoAgComboButton(wrapper);
          closeAllProdutoAgDropdowns();
          onProdutoAgChange(sel);
        }
      });
    });
  }

  // Atualiza visual do botão com base no produto selecionado
  function syncProdutoAgComboButton(wrapper){
    var sel = wrapper.querySelector('.prodag-select');
    var btn = wrapper.querySelector('.prodag-combo-btn');
    if (!sel || !btn) return;
    var thumbEl = btn.querySelector('.prodag-combo-thumb');
    var labelEl = btn.querySelector('.prodag-combo-label');
    var p = sel.value ? getProdutoFromCache(sel.value) : null;
    if (p) {
      if (thumbEl) {
        thumbEl.innerHTML = p.foto_url
          ? '<img src="' + escHtml(p.foto_url) + '" alt="">'
          : '<i class="fa-solid fa-box"></i>';
      }
      if (labelEl) labelEl.textContent = p.nome;
      btn.classList.add('has-value');
    } else {
      if (thumbEl) thumbEl.innerHTML = '<i class="fa-solid fa-box"></i>';
      if (labelEl) labelEl.textContent = 'Selecione um produto...';
      btn.classList.remove('has-value');
    }
  }

  function toggleProdutoAgDropdown(btn){
    var combo = btn.closest('.prodag-combo');
    if (!combo) return;
    var isOpen = combo.classList.contains('is-open');
    closeAllProdutoAgDropdowns();
    if (!isOpen) {
      combo.classList.add('is-open');
    }
  }

  function closeAllProdutoAgDropdowns(){
    document.querySelectorAll('.prodag-combo.is-open').forEach(function(c){
      c.classList.remove('is-open');
    });
  }

  // Fecha ao clicar fora
  document.addEventListener('click', function(e){
    if (!e.target.closest('.prodag-combo')) {
      closeAllProdutoAgDropdowns();
    }
  });

  function removerBlocoProdutoAg(blockId){
    var w = el(blockId);
    if (w) w.remove();
  }

  function onProdutoAgChange(selectEl){
    var wrapper = selectEl.closest('.produto-ag-block');
    if (!wrapper) return;
    var prodId = selectEl.value;
    var p = getProdutoFromCache(prodId);
    var warningEl = wrapper.querySelector('.produto-ag-warning');
    var qtdEl = wrapper.querySelector('.prodag-qtd');

    if (!p) {
      wrapper.removeAttribute('data-preco-unit');
      if (warningEl) warningEl.innerHTML = '';
      atualizarSubtotalProdutoAg(wrapper);
      return;
    }

    // Snapshot do preço (sempre atualiza ao trocar produto)
    wrapper.setAttribute('data-preco-unit', String(p.valor || 0));

    // Validação de estoque (visual)
    if (p.tem_estoque && (p.saldo || 0) <= 0) {
      if (warningEl) warningEl.innerHTML =
        '<i class="fa-solid fa-circle-exclamation"></i> Produto sem estoque disponível';
      // Não removemos o select para manter o feedback, mas zeramos qtd
      if (qtdEl) qtdEl.value = '';
    } else if (p.tem_estoque) {
      if (warningEl) warningEl.innerHTML = '';
      // Limita qtd ao saldo
      if (qtdEl) {
        qtdEl.setAttribute('max', String(p.saldo));
        var atual = Number(qtdEl.value) || 0;
        if (atual > p.saldo) qtdEl.value = String(p.saldo);
      }
    } else {
      if (warningEl) warningEl.innerHTML = '';
      if (qtdEl) qtdEl.removeAttribute('max');
    }
    atualizarSubtotalProdutoAg(wrapper);
  }

  function onProdutoAgQtdChange(inputEl){
    var wrapper = inputEl.closest('.produto-ag-block');
    if (!wrapper) return;
    var sel = wrapper.querySelector('.prodag-select');
    var p = sel ? getProdutoFromCache(sel.value) : null;
    var warningEl = wrapper.querySelector('.produto-ag-warning');
    if (p && p.tem_estoque) {
      var qtd = Number(inputEl.value) || 0;
      if (qtd > (p.saldo || 0)) {
        if (warningEl) warningEl.innerHTML =
          '<i class="fa-solid fa-circle-exclamation"></i> Quantidade maior que o saldo (' + fmtQtd(p.saldo) + ')';
      } else {
        if (warningEl) warningEl.innerHTML = '';
      }
    }
    atualizarSubtotalProdutoAg(wrapper);
  }

  function atualizarSubtotalProdutoAg(wrapper){
    var sub = wrapper.querySelector('.prodag-subtotal');
    var sel = wrapper.querySelector('.prodag-select');
    var qtdEl = wrapper.querySelector('.prodag-qtd');
    var preco = parseFloat(wrapper.getAttribute('data-preco-unit')) || 0;
    var qtd = Number(qtdEl && qtdEl.value) || 0;
    if (!sel || !sel.value) {
      if (sub) sub.textContent = money(0);
      return;
    }
    if (sub) sub.textContent = money(preco * qtd);
  }

  function collectProdutosAg(){
    var blocks = document.querySelectorAll('#produtos-ag-container .produto-ag-block');
    var out = [];
    var erro = null;
    blocks.forEach(function(w){
      if (erro) return;
      var sel = w.querySelector('.prodag-select');
      var qtdEl = w.querySelector('.prodag-qtd');
      var produtoId = sel && sel.value;
      var qtd = Number(qtdEl && qtdEl.value) || 0;
      if (!produtoId) return; // bloco vazio é ignorado
      if (qtd <= 0) {
        erro = 'Informe a quantidade do produto.';
        return;
      }
      var p = getProdutoFromCache(produtoId);
      if (p && p.tem_estoque && qtd > (p.saldo || 0)) {
        erro = 'Estoque insuficiente para "' + p.nome + '" (saldo: ' + fmtQtd(p.saldo) + ').';
        return;
      }
      var preco = parseFloat(w.getAttribute('data-preco-unit'));
      if (!isFinite(preco)) preco = (p ? p.valor : 0);
      out.push({
        id: w.getAttribute('data-ap-id') || null, // existente?
        produto_id: produtoId,
        quantidade: qtd,
        preco_unitario: preco
      });
    });
    return { produtos: out, erro: erro };
  }

  // ============================================================
  // 3) PERSISTÊNCIA — agendamento_produtos
  // ============================================================
  async function saveProdutosDoAgendamento(agendamentoId, produtosArr){
    if (!agendamentoId) return false;
    var tenantId = tid();
    if (!tenantId) {
      console.error('[venda-prod] tenant não identificado');
      return false;
    }
    try {
      // Estratégia: comparar com o existente.
      // Se um item existente já tem estoque_movimentacao_id (já abateu), não
      // permitimos remoção/edição de quantidade — só adição. Mas como nossa
      // baixa só ocorre na conclusão, em geral não haverá vínculo durante edição.
      var rExist = await supabaseClient.from('agendamento_produtos')
        .select('id, produto_id, quantidade, preco_unitario, estoque_movimentacao_id')
        .eq('agendamento_id', agendamentoId);
      if (rExist.error) {
        console.error('[venda-prod] select existentes erro:', rExist.error);
      }
      var existentes = rExist.data || [];
      var keepIds = {};

      for (var i = 0; i < produtosArr.length; i++) {
        var p = produtosArr[i];
        if (p.id) {
          keepIds[p.id] = true;
          // UPDATE somente se NÃO houve baixa de estoque
          var ex = existentes.find(function(x){ return x.id === p.id; });
          if (ex && ex.estoque_movimentacao_id) {
            // já abateu: ignora alterações
            continue;
          }
          var rUpd = await supabaseClient.from('agendamento_produtos')
            .update({
              produto_id: p.produto_id,
              quantidade: p.quantidade,
              preco_unitario: p.preco_unitario
            })
            .eq('id', p.id)
            .eq('tenant_id', tenantId);
          if (rUpd.error) console.error('[venda-prod] update erro:', rUpd.error);
        } else {
          var rIns = await supabaseClient.from('agendamento_produtos').insert([{
            tenant_id: tenantId,
            agendamento_id: agendamentoId,
            produto_id: p.produto_id,
            quantidade: p.quantidade,
            preco_unitario: p.preco_unitario
          }]).select();
          if (rIns.error) console.error('[venda-prod] insert erro:', rIns.error);
        }
      }

      // DELETE dos itens removidos do form (que ainda não tinham baixa)
      var paraRemover = existentes.filter(function(ex){
        return !keepIds[ex.id] && !ex.estoque_movimentacao_id;
      }).map(function(ex){ return ex.id; });
      if (paraRemover.length > 0) {
        var rDel = await supabaseClient.from('agendamento_produtos')
          .delete()
          .in('id', paraRemover)
          .eq('tenant_id', tenantId);
        if (rDel.error) console.error('[venda-prod] delete erro:', rDel.error);
      }
      return true;
    } catch (e) {
      console.error('[venda-prod] saveProdutosDoAgendamento exceção:', e);
      return false;
    }
  }

  // ============================================================
  // 4) BAIXA / REPOSIÇÃO DE ESTOQUE (idempotente)
  // ============================================================
  // Monta um descritor legível do agendamento para usar como observação
  // de movimentações de estoque. Ex: "Maria Silva — 02/05/2026 14:00"
  async function _descreverAgendamentoParaEstoque(agendamentoId){
    try {
      // 1) Tenta no cache em memória (appointments) — mais rápido
      var ag = null;
      if (typeof appointments !== 'undefined' && Array.isArray(appointments)) {
        ag = appointments.find(function(a){ return a && a.id === agendamentoId; }) || null;
      }
      // 2) Fallback: busca no banco
      if (!ag) {
        var r = await supabaseClient.from('agendamentos')
          .select('cliente, data, hora')
          .eq('id', agendamentoId)
          .maybeSingle();
        if (!r.error && r.data) ag = r.data;
      }
      if (!ag) return null;

      var nome = (ag.cliente || ag.cliente_nome || '').toString().trim() || 'Cliente';
      var dataStr = '';
      try {
        if (ag.data) {
          var parts = String(ag.data).split('-'); // YYYY-MM-DD
          if (parts.length === 3) dataStr = parts[2] + '/' + parts[1] + '/' + parts[0];
          else dataStr = String(ag.data);
        }
      } catch(_) { dataStr = String(ag.data || ''); }
      var hora = (ag.hora || '').toString().slice(0,5);

      var quando = [dataStr, hora].filter(Boolean).join(' ');
      return quando ? (nome + ' — ' + quando) : nome;
    } catch(e){
      return null;
    }
  }

  async function darBaixaEstoqueAgendamento(agendamentoId){
    if (!agendamentoId) return;
    var tenantId = tid();
    if (!tenantId) return;
    try {
      var resp = await supabaseClient.from('agendamento_produtos')
        .select('id, produto_id, quantidade, observacao, estoque_movimentacao_id, produtos(nome, tem_estoque)')
        .eq('agendamento_id', agendamentoId)
        .is('estoque_movimentacao_id', null);
      if (resp.error) { console.error('[venda-prod] baixa select erro:', resp.error); return; }
      var pendentes = resp.data || [];
      if (!pendentes.length) return;

      // Descritor legível do agendamento (cliente + data/hora)
      var descritor = await _descreverAgendamentoParaEstoque(agendamentoId);
      var obsBase = descritor
        ? ('Venda — ' + descritor)
        : ('Venda — agendamento ' + agendamentoId);

      for (var i = 0; i < pendentes.length; i++) {
        var ap = pendentes[i];
        // Só baixa estoque se o produto tem controle de estoque
        if (!ap.produtos || !ap.produtos.tem_estoque) continue;
        var nomeProd = (ap.produtos && ap.produtos.nome) || 'Produto';
        var movResp = await supabaseClient.from('estoque_movimentacoes').insert({
          tenant_id: tenantId,
          produto_id: ap.produto_id,
          tipo: 'saida',
          quantidade: ap.quantidade,
          observacao: obsBase
        }).select();
        if (movResp.error) {
          console.error('[venda-prod] baixa insert mov erro:', movResp.error, 'produto:', nomeProd);
          continue;
        }
        var movId = movResp.data && movResp.data[0] && movResp.data[0].id;
        if (movId) {
          await supabaseClient.from('agendamento_produtos')
            .update({ estoque_movimentacao_id: movId })
            .eq('id', ap.id)
            .eq('tenant_id', tenantId);
        }
      }
      // Atualiza tela de estoque se aberta
      if (typeof window.loadEstoque === 'function') {
        try { window.loadEstoque(); } catch(_){}
      }
    } catch (e) {
      console.error('[venda-prod] darBaixaEstoqueAgendamento exceção:', e);
    }
  }

  async function reporEstoquePorCancelamento(agendamentoId){
    if (!agendamentoId) return;
    var tenantId = tid();
    if (!tenantId) return;
    try {
      // Repõe TODO produto que teve baixa neste agendamento (estoque_movimentacao_id != null)
      var resp = await supabaseClient.from('agendamento_produtos')
        .select('id, produto_id, quantidade, estoque_movimentacao_id, produtos(nome, tem_estoque)')
        .eq('agendamento_id', agendamentoId)
        .not('estoque_movimentacao_id', 'is', null);
      if (resp.error) { console.error('[venda-prod] repor select erro:', resp.error); return; }
      var arr = resp.data || [];
      if (!arr.length) return;

      var descritor = await _descreverAgendamentoParaEstoque(agendamentoId);
      var obsBase = descritor
        ? ('Reposição — cancelamento de ' + descritor)
        : ('Reposição — cancelamento do agendamento ' + agendamentoId);

      for (var i = 0; i < arr.length; i++) {
        var ap = arr[i];
        if (!ap.produtos || !ap.produtos.tem_estoque) continue;
        var movResp = await supabaseClient.from('estoque_movimentacoes').insert({
          tenant_id: tenantId,
          produto_id: ap.produto_id,
          tipo: 'entrada',
          quantidade: ap.quantidade,
          observacao: obsBase
        });
        if (movResp.error) console.error('[venda-prod] repor insert erro:', movResp.error);
      }
    } catch (e) {
      console.error('[venda-prod] reporEstoquePorCancelamento exceção:', e);
    }
  }

  // Repõe estoque também nos casos em que o cancelamento ocorre ANTES da
  // baixa (quase nunca, com baixa só na conclusão), ou repor especificamente
  // pelos produtos do agendamento informando que foram repostos.
  async function reporEstoqueAgendamentoSeCabivel(agendamentoId){
    // Para o caso "não levou": repõe os que tinham baixa.
    await reporEstoquePorCancelamento(agendamentoId);
  }

  // ============================================================
  // 5) REDE DE SEGURANÇA: varredor de agendamentos JÁ CONCLUÍDOS no banco
  //    cujos efeitos operacionais ficaram pendentes (falha de rede etc.).
  //    Não conclui nada — apenas repara. Idempotente: só baixa onde
  //    estoque_movimentacao_id IS NULL.
  // ============================================================
  var __varredorRodando = false;
  async function varrerConclusoesEDarBaixa(){
    if (__varredorRodando) return;
    if (typeof appointments === 'undefined' || !Array.isArray(appointments)) return;
    if (typeof isAppointmentCompleted !== 'function') return;
    __varredorRodando = true;
    try {
      var concluidos = appointments.filter(function(a){
        if (!a || !a.id) return false;
        if (typeof isAppointmentCancelled === 'function' && isAppointmentCancelled(a)) return false;
        if (!isAppointmentCompleted(a)) return false;
        var prods = produtosPorAgendamento[a.id] || [];
        var temProdutoPendente = prods.some(function(p){
          if (p.estoque_movimentacao_id) return false;
          var pr = getProdutoFromCache(p.produto_id);
          return pr && pr.tem_estoque;
        });
        var temPacotePendente = Array.isArray(a.servicos) && a.servicos.some(function(s){
          return s && s.origem === 'pacote_uso' && s.cliente_pacote_id && !s.credito_consumido;
        });
        // Efeitos operacionais pendentes de um atendimento já concluído:
        // baixa estoque e/ou consome crédito de pacote. Não altera receita.
        return temProdutoPendente || temPacotePendente;
      });
      for (var i = 0; i < concluidos.length; i++) {
        try { await consumirCreditosPacoteDoAgendamento(concluidos[i].id); }
        catch(e){ console.warn('[pacote][repair] consumo falhou:', e); }
        await darBaixaEstoqueAgendamento(concluidos[i].id);
      }
      if (concluidos.length > 0) {
        // Atualiza cache de produtos vendidos (saldos podem ter mudado)
        await loadProdutosVendaCache(true);
      }
    } finally {
      __varredorRodando = false;
    }
  }

  // Dispara a cada 60s (mesma cadência do auto-refresh visual)
  setInterval(varrerConclusoesEDarBaixa, 60000);
  // Também após 5s do load inicial (pega agendamentos antigos já concluídos)
  setTimeout(function(){
    loadProdutosVendaCache(true).then(function(){ varrerConclusoesEDarBaixa(); });
  }, 5000);

  // ============================================================
  // 6) OVERRIDES — abrir modal / salvar / carregar / cancelar
  // ============================================================

  // 6.1 — openAgendamentoModal: limpa container de produtos e carrega cache
  var __origOpenAg = window.openAgendamentoModal;
  window.openAgendamentoModal = function(agId, clienteNome, clienteTel){
    var ret = __origOpenAg ? __origOpenAg.apply(this, arguments) : undefined;
    var cont = el('produtos-ag-container');
    if (cont) cont.innerHTML = '';
    // Carrega/atualiza cache (não bloqueante para não atrasar o modal)
    loadProdutosVendaCache().catch(function(){});
    return ret;
  };

  // 6.2 — openAgendamentoParaEditar: popula produtos existentes
  var __origOpenEdit = window.openAgendamentoParaEditar;
  window.openAgendamentoParaEditar = function(a){
    var ret = __origOpenEdit ? __origOpenEdit.apply(this, arguments) : undefined;
    var cont = el('produtos-ag-container');
    if (cont) cont.innerHTML = '';
    // Aguarda cache pronto e popula
    loadProdutosVendaCache().then(function(){
      var prods = (a && a.id) ? (produtosPorAgendamento[a.id] || []) : [];
      prods.forEach(function(p){ adicionarBlocoProdutoAg(p); });
    });
    return ret;
  };

  // 6.3 — saveAppointment: depois de salvar o agendamento, persiste produtos
  var __origSave = window.saveAppointment;
  window.saveAppointment = async function(e){
    // Validação prévia (não bloqueia o save de serviços, mas avisa)
    var col = collectProdutosAg();
    if (col.erro) {
      e && e.preventDefault && e.preventDefault();
      toast(col.erro, 'error');
      return;
    }
    // Determinar agendamento alvo ANTES de chamar o original
    // (quando é edição, editingAppointmentId já está setado)
    var editingBefore = (typeof editingAppointmentId !== 'undefined') ? editingAppointmentId : null;

    // Chamar o handler original (que insere/atualiza serviços, mostra toast,
    // fecha o modal, recarrega lista). Após isso, descobrimos o agendamento.
    var ret = await (__origSave ? __origSave.apply(this, arguments) : Promise.resolve());

    try {
      var agendamentoId = editingBefore;
      if (!agendamentoId) {
        // Era inserção: não temos retorno direto. Buscamos o mais recente
        // do tenant para o cliente+data+hora informados (heurística).
        var data = el('ag-data') ? el('ag-data').value : null;
        var hora = (el('ag-hora-h') ? el('ag-hora-h').value : '') + ':' +
                   (el('ag-minuto') ? el('ag-minuto').value : '');
        var clienteNome = el('ag-cliente') ? el('ag-cliente').value.trim() : '';
        var tenantId = tid();
        if (data && tenantId && clienteNome) {
          var rNew = await supabaseClient.from('agendamentos')
            .select('id, created_at')
            .eq('tenant_id', tenantId)
            .eq('data', data)
            .eq('hora', hora)
            .eq('cliente_nome', clienteNome)
            .order('created_at', { ascending: false })
            .limit(1);
          if (!rNew.error && rNew.data && rNew.data[0]) {
            agendamentoId = rNew.data[0].id;
          }
        }
      }
      if (agendamentoId && col.produtos.length > 0) {
        await saveProdutosDoAgendamento(agendamentoId, col.produtos);
        // Atualiza cache local imediato
        produtosPorAgendamento[agendamentoId] = col.produtos.map(function(p){
          return {
            produto_id: p.produto_id,
            quantidade: p.quantidade,
            preco_unitario: p.preco_unitario,
            estoque_movimentacao_id: null
          };
        });
        // Recarrega pra refletir estado real
        if (typeof loadAppointments === 'function') {
          try { await loadAppointments(); } catch(_){}
        }
      } else if (agendamentoId && col.produtos.length === 0 && editingBefore) {
        // Edição salvou ZERO produtos: limpa os existentes que ainda não tiveram baixa
        await saveProdutosDoAgendamento(agendamentoId, []);
        produtosPorAgendamento[agendamentoId] = [];
      }
    } catch (err) {
      console.error('[venda-prod] erro pós-save:', err);
    }
    return ret;
  };

  // 6.4 — loadAppointments: também carrega produtos vendidos por agendamento
  var __origLoadAg = window.loadAppointments;
  window.loadAppointments = async function(){
    var ret = __origLoadAg ? await __origLoadAg.apply(this, arguments) : undefined;
    try {
      var tenantId = tid();
      if (!tenantId) return ret;
      var q = supabaseClient.from('agendamento_produtos')
        .select('id, agendamento_id, produto_id, quantidade, preco_unitario, observacao, estoque_movimentacao_id, cliente_levou')
        .eq('tenant_id', tenantId);
      var resp = await q;
      if (resp.error) { console.error('[venda-prod] load erro:', resp.error); return ret; }
      var byAg = {};
      (resp.data || []).forEach(function(r){
        if (!byAg[r.agendamento_id]) byAg[r.agendamento_id] = [];
        byAg[r.agendamento_id].push(r);
      });
      produtosPorAgendamento = byAg;
      // Anexa em appointments (objetos vivos)
      if (Array.isArray(appointments)) {
        appointments.forEach(function(a){
          a.produtos = byAg[a.id] || [];
        });
      }
    } catch (e) {
      console.error('[venda-prod] override loadAppointments exceção:', e);
    }
    return ret;
  };

  // 6.5 — deleteAppointment: intercepta para fluxo de cancelamento com produtos
  // OBS: o original deleta agendamento_servicos primeiro e depois agendamentos.
  // O ON DELETE CASCADE em agendamento_produtos cuida da limpeza dos vínculos,
  // mas precisamos PRIMEIRO repor o estoque (se aplicável) ANTES do CASCADE,
  // pois reporEstoquePorCancelamento depende dos vínculos para funcionar.
  // Solução: o fluxo de cancelamento via UI (sheetCancelarAgendamento /
  // confirmarExclusao) é interceptado pra abrir o modal antes.

  // Hook: confirmarExclusao (modal-confirmar-exclusao)
  var __origConfirmarExc = window.confirmarExclusao;
  window.confirmarExclusao = function(){
    var agId = (typeof editingAppointmentId !== 'undefined') ? editingAppointmentId : null;
    var prods = agId ? (produtosPorAgendamento[agId] || []) : [];
    if (prods.length > 0) {
      abrirModalCancelarComProdutos(agId, prods);
      return;
    }
    return __origConfirmarExc ? __origConfirmarExc.apply(this, arguments) : undefined;
  };

  // Hook: sheetCancelarAgendamento (mobile bottom-sheet)
  var __origSheetCancel = window.sheetCancelarAgendamento;
  window.sheetCancelarAgendamento = async function(){
    // __currentSheetAppointment é interno do script principal; tentamos via state global
    var a = window.__currentSheetAppointment ||
            (typeof __currentSheetAppointment !== 'undefined' ? __currentSheetAppointment : null);
    if (!a) {
      return __origSheetCancel ? __origSheetCancel.apply(this, arguments) : undefined;
    }
    var prods = produtosPorAgendamento[a.id] || [];
    if (prods.length > 0) {
      // Fecha o sheet primeiro
      if (typeof closeAgendamentoBottomSheet === 'function') closeAgendamentoBottomSheet();
      abrirModalCancelarComProdutos(a.id, prods);
      return;
    }
    return __origSheetCancel ? __origSheetCancel.apply(this, arguments) : undefined;
  };

  function abrirModalCancelarComProdutos(agendamentoId, produtos){
    __cancelProdCtx = { agendamentoId: agendamentoId, produtos: produtos };
    var listaEl = el('cancelar-prod-lista');
    if (listaEl) {
      listaEl.innerHTML = produtos.map(function(p){
        var pc = getProdutoFromCache(p.produto_id);
        var nome = pc ? pc.nome : 'Produto';
        var temEstoque = pc ? pc.tem_estoque : false;
        var jaAbatido = !!p.estoque_movimentacao_id;
        var info = '';
        if (temEstoque) {
          info = jaAbatido ? ' • Já baixado do estoque' : ' • Sem baixa de estoque ainda';
        } else {
          info = ' • Sem controle de estoque';
        }
        return '<div class="cp-item">' +
                 '<span>' + escHtml(nome) + '<small style="color:var(--text-muted)">' + info + '</small></span>' +
                 '<span class="cp-qtd">x ' + fmtQtd(p.quantidade) + '</span>' +
               '</div>';
      }).join('');
    }
    if (typeof openModal === 'function') openModal('modal-cancelar-com-produtos');
    else { var m = el('modal-cancelar-com-produtos'); if (m) m.classList.add('active'); }
  }

  async function confirmarCancelamentoComProdutos(clienteLevou){
    if (!__cancelProdCtx) return;
    var ctx = __cancelProdCtx;
    __cancelProdCtx = null;

    // Botões
    var btnSim = el('btn-cancel-prod-sim');
    var btnNao = el('btn-cancel-prod-nao');
    if (btnSim) btnSim.disabled = true;
    if (btnNao) btnNao.disabled = true;

    try {
      var tenantId = tid();
      // 🐞 DEBUG OBRIGATÓRIO — fluxo cancelamento/venda
      var __agAtual = (Array.isArray(appointments)
        ? appointments.find(function(x){ return x && x.id === ctx.agendamentoId; })
        : null);
      console.log('[venda-prod][cancelar] início', {
        id: ctx.agendamentoId,
        clienteLevou: !!clienteLevou,
        status: __agAtual && __agAtual.status,
        conclusion_type: __agAtual && __agAtual.conclusion_type
      });

      // 🛡️ IDEMPOTÊNCIA — se já está como "cancelado_com_venda", NÃO reprocessa
      // faturamento/conclusão. Apenas garante baixa de estoque idempotente
      // (só baixa onde estoque_movimentacao_id IS NULL) e marca cliente_levou.
      // Cobre execução duplicada do "Sim, levou os produtos".
      var jaEhCanceladoComVenda = !!(__agAtual
        && String(__agAtual.conclusion_type || '').trim().toLowerCase() === 'cancelado_com_venda');
      if (jaEhCanceladoComVenda && clienteLevou) {
        console.log('[venda-prod][cancelar] já é cancelado_com_venda — pulando re-update, só revalida estoque');
        try { await darBaixaEstoqueAgendamento(ctx.agendamentoId); } catch(_){}
        if (typeof closeModal === 'function') {
          try { closeModal('modal-cancelar-com-produtos'); } catch(_){}
          try { closeModal('modal-confirmar-exclusao'); } catch(_){}
          try { closeModal('modal-agendamento'); } catch(_){}
        }
        if (typeof loadAppointments === 'function') { try { await loadAppointments(); } catch(_){} }
        if (typeof renderCalendar === 'function') { try { renderCalendar(); } catch(_){} }
        if (typeof renderDayDetail === 'function') { try { renderDayDetail(); } catch(_){} }
        if (typeof loadDashboard === 'function') { try { await loadDashboard(); } catch(_){} }
        toast('Já estava registrado como venda de produtos.', 'success');
        return;
      }

      // Marca cliente_levou em todos os agendamento_produtos do agendamento
      if (tenantId) {
        await supabaseClient.from('agendamento_produtos')
          .update({ cliente_levou: !!clienteLevou })
          .eq('agendamento_id', ctx.agendamentoId)
          .eq('tenant_id', tenantId);
      }

      if (clienteLevou) {
        // ============================================================
        // CLIENTE LEVOU OS PRODUTOS:
        // - O serviço foi cancelado, MAS houve venda de produtos.
        // - Precisamos: (a) dar baixa no estoque, (b) registrar a
        //   receita dos produtos no dashboard.
        // - Para que o dashboard contabilize a venda (o hook do
        //   dashboard só soma agendamentos com status 'concluido'),
        //   marcamos o agendamento como CONCLUÍDO em vez de excluí-lo.
        //   O agendamento permanece no histórico como "venda de
        //   produto sem serviço prestado" (rastreável por
        //   conclusion_type='cancelado_com_venda').
        // ============================================================
        try {
          var updPayload = {
            status: 'concluido',
            concluded_at: new Date().toISOString(),
            conclusion_type: 'cancelado_com_venda',
            updated_at: new Date().toISOString()
          };
          var upd = await supabaseClient.from('agendamentos')
            .update(updPayload)
            .eq('id', ctx.agendamentoId);
          if (upd.error) {
            // Fallback se as colunas extras não existirem
            console.warn('[venda-prod] update concluído falhou (fallback):', upd.error);
            await supabaseClient.from('agendamentos')
              .update({ status: 'concluido', updated_at: new Date().toISOString() })
              .eq('id', ctx.agendamentoId);
          }
        } catch(e) {
          console.error('[venda-prod] erro marcando como concluído:', e);
        }

        // Baixa de estoque (idempotente)
        try { await darBaixaEstoqueAgendamento(ctx.agendamentoId); }
        catch(e){ console.warn('[venda-prod] baixa estoque falhou:', e); }

        // Fecha modais e atualiza UI
        if (typeof closeModal === 'function') {
          try { closeModal('modal-cancelar-com-produtos'); } catch(_){}
          try { closeModal('modal-confirmar-exclusao'); } catch(_){}
          try { closeModal('modal-agendamento'); } catch(_){}
        }
        if (typeof loadAppointments === 'function') {
          try { await loadAppointments(); } catch(_){}
        }
        // 🐞 DEBUG — confirma estado pós-reload (deve estar fora da agenda e fora do faturamento de serviço)
        try {
          var __agPos = appointments.find(function(x){ return x && x.id === ctx.agendamentoId; });
          console.log('[venda-prod][cancelar] pós-reload', {
            id: ctx.agendamentoId,
            status: __agPos && __agPos.status,
            conclusion_type: __agPos && __agPos.conclusion_type,
            isCancelled: typeof isAppointmentCancelled === 'function' && isAppointmentCancelled(__agPos),
            matchesFilter: typeof appointmentMatchesFilter === 'function' && appointmentMatchesFilter(__agPos)
          });
        } catch(_){}
        if (typeof renderCalendar === 'function') { try { renderCalendar(); } catch(_){} }
        if (typeof renderDayDetail === 'function') { try { renderDayDetail(); } catch(_){} }
        // ⚠️ ORDEM: aguardar loadDashboard para que a soma de produtos do hook
        // só rode DEPOIS do appointments atualizado.
        if (typeof loadDashboard === 'function') { try { await loadDashboard(); } catch(_){} }

        toast('Venda de produtos registrada. Agendamento finalizado.', 'success');
      } else {
        // ============================================================
        // CLIENTE NÃO LEVOU: repõe estoque (se houver baixa) e exclui.
        // ============================================================
        await reporEstoquePorCancelamento(ctx.agendamentoId);

        if (typeof window.excluirAgendamento === 'function') {
          await window.excluirAgendamento();
        } else if (typeof window.deleteAppointment === 'function') {
          await window.deleteAppointment(ctx.agendamentoId);
          if (typeof loadAppointments === 'function') await loadAppointments();
          if (typeof renderCalendar === 'function') renderCalendar();
          if (typeof renderDayDetail === 'function') renderDayDetail();
        }

        if (typeof closeModal === 'function') closeModal('modal-cancelar-com-produtos');
        toast('Agendamento cancelado.', 'success');
      }
    } catch (e) {
      console.error('[venda-prod] cancelamento erro:', e);
      toast('Erro ao cancelar agendamento.', 'error');
    } finally {
      if (btnSim) btnSim.disabled = false;
      if (btnNao) btnNao.disabled = false;
    }
  }

  // ============================================================
  // 7) DASHBOARD — adiciona faturamento de produtos (só concluídos)
  //    Adicionamos como acréscimo ao total exibido em #dash-faturamento
  //    APÓS o loadDashboard original rodar — assim não quebra a lógica
  //    de profissionais/serviços.
  // ============================================================
  var __origLoadDash = window.loadDashboard;
  window.loadDashboard = async function(){
    var ret = __origLoadDash ? await __origLoadDash.apply(this, arguments) : undefined;
    try {
      // Soma faturamento de produtos vendidos em agendamentos CONCLUÍDOS no range
      var range = (typeof getCalendarVisibleDateRange === 'function')
        ? getCalendarVisibleDateRange() : null;
      var fInicio = (typeof filtrosAplicados !== 'undefined' && filtrosAplicados.dataInicio)
        ? filtrosAplicados.dataInicio : (range ? range.start : null);
      var fFim = (typeof filtrosAplicados !== 'undefined' && filtrosAplicados.dataFim)
        ? filtrosAplicados.dataFim : (range ? range.end : null);

      if (!Array.isArray(appointments)) return ret;

      var totalProdutos = 0;
      var qtdProdutos = 0;
      appointments.forEach(function(a){
        if (!a || !a.id) return;
        // 🟣 EXCEÇÃO: "cancelado_com_venda" é tratado como cancelado em todo
        // o resto do app, mas AQUI ele DEVE entrar — afinal o cliente levou
        // o produto. Logo, só pulamos cancelados que NÃO sejam venda-de-produto.
        var ehVendaCancelada = (typeof isCanceladoComVenda === 'function') && isCanceladoComVenda(a);
        if (!ehVendaCancelada) {
          if (typeof isAppointmentCancelled === 'function' && isAppointmentCancelled(a)) return;
          if (typeof isAppointmentCompleted === 'function' && !isAppointmentCompleted(a)) return;
        }
        if (fInicio && fFim && a.data) {
          if (a.data < fInicio || a.data > fFim) return;
        }
        var prods = produtosPorAgendamento[a.id] || a.produtos || [];
        prods.forEach(function(p){
          var subtotal = (Number(p.preco_unitario) || 0) * (Number(p.quantidade) || 0);
          totalProdutos += subtotal;
          qtdProdutos += (Number(p.quantidade) || 0);
        });
      });

      // === NOVO: card dedicado de "Venda de Produtos" no dashboard ===
      var fmt = (typeof formatCurrency === 'function')
        ? formatCurrency
        : function(v){ return 'R$ ' + (Number(v)||0).toFixed(2).replace('.', ','); };

      var cardVal = el('dash-venda-produtos');
      if (cardVal) cardVal.textContent = fmt(totalProdutos);
      var cardSub = el('dash-venda-produtos-sub');
      if (cardSub) {
        cardSub.textContent = qtdProdutos > 0
          ? (qtdProdutos + ' ' + (qtdProdutos === 1 ? 'item vendido' : 'itens vendidos'))
          : 'Nenhum item vendido';
      }

      // 🐞 DEBUG — auditoria do dashboard hook
      console.log('[venda-prod][dash] soma produtos', {
        totalProdutos: totalProdutos,
        qtdProdutos: qtdProdutos,
        rangeInicio: fInicio,
        rangeFim: fFim
      });

      if (totalProdutos > 0) {
        var fatEl = el('dash-faturamento');
        if (fatEl) {
          // 🛡️ ANTI-DUPLA-SOMA: marca o nodo com a última soma de produtos aplicada.
          // Se loadDashboard rodar duas vezes seguidas (race), evitamos somar
          // produtos em cima de um total que JÁ inclui produtos.
          var atualTxt = (fatEl.textContent || '').replace(/[^\d,.-]/g, '').replace(/\./g,'').replace(',', '.');
          var atual = parseFloat(atualTxt) || 0;
          var jaSomado = parseFloat(fatEl.dataset.prodSum || '0') || 0;
          // O loadDashboard original SEMPRE regrava o textContent com o total de
          // serviços (sem produtos). Então se o valor lido NÃO contém produtos
          // ainda, jaSomado representa o resíduo de uma execução anterior — não
          // precisa subtrair. Apenas somamos os produtos atuais ao valor base.
          var novo = atual + totalProdutos;
          fatEl.textContent = fmt(novo);
          fatEl.dataset.prodSum = String(totalProdutos);
          fatEl.title = 'Inclui ' + fmt(totalProdutos) + ' em produtos vendidos';
        }
      } else {
        var fatEl0 = el('dash-faturamento');
        if (fatEl0) { fatEl0.dataset.prodSum = '0'; fatEl0.title = ''; }
      }
    } catch (e) {
      console.error('[venda-prod] dashboard hook exceção:', e);
    }
    return ret;
  };

  // ============================================================
  // 8) REALTIME — escuta agendamento_produtos
  // ============================================================
  function setupRealtimeAgProdutos(){
    if (typeof supabaseClient === 'undefined' || !supabaseClient) return;
    if (window.__realtimeAgProdutosBound) return;
    window.__realtimeAgProdutosBound = true;
    try {
      supabaseClient
        .channel('agendamento_produtos_rt')
        .on('postgres_changes',
            { event: '*', schema: 'public', table: 'agendamento_produtos' },
            function(){
              if (typeof loadAppointments === 'function') {
                Promise.resolve(loadAppointments()).catch(function(){});
              }
            })
        .subscribe();
    } catch (e) { console.warn('[venda-prod] realtime falhou:', e); }
  }

  // ============================================================
  // 9) BOOT
  // ============================================================
  document.addEventListener('DOMContentLoaded', function(){
    setTimeout(function(){
      loadProdutosVendaCache(true);
      setupRealtimeAgProdutos();
    }, 1500);
  });

  // ----- exports globais usados em onclick="..." -----
  window.adicionarBlocoProdutoAg = adicionarBlocoProdutoAg;
  window.removerBlocoProdutoAg   = removerBlocoProdutoAg;
  window.onProdutoAgChange       = onProdutoAgChange;
  window.onProdutoAgQtdChange    = onProdutoAgQtdChange;
  window.toggleProdutoAgDropdown = toggleProdutoAgDropdown;
  window.confirmarCancelamentoComProdutos = confirmarCancelamentoComProdutos;
  window.darBaixaEstoqueAgendamento = darBaixaEstoqueAgendamento;
  window.loadProdutosVendaCache  = loadProdutosVendaCache;

  console.log('✅ Módulo VENDA DE PRODUTOS NO AGENDAMENTO carregado');
})();


/* ============================================================
   CONCLUSÃO DE ATENDIMENTO (v2 — sem Auto Buffer)
   ------------------------------------------------------------
   REGRA ÚNICA DE NEGÓCIO:
     Um atendimento só é concluído quando o pagamento é confirmado.

   Não existe mais:
     • buffer de auto-conclusão / conclusão por horário
     • botão "Concluir atendimento"
     • modal "modal-concluir-atendimento"
     • conclusão apenas visual

   Este módulo expõe UMA operação lógica, chamada pelo botão
   "Confirmar e concluir" do modal de pagamento (pagamentos.js),
   depois de salvar os pagamentos:

     consumir pacote → baixar estoque → UPDATE agendamentos
     (status='concluido', concluded_at=NOW(), conclusion_type='manual')

   Comissão / faturamento / dashboard são derivados do status
   persistido — nada é calculado no cliente.
   ============================================================ */
(function(){
  'use strict';

  var __concluindo = Object.create(null);

  // ---------------------------------------------------------
  // Limpeza de resquícios do fluxo antigo no DOM.
  // (Se o HTML ainda contiver o botão/modal legados, eles são
  //  removidos para que não exista nenhum caminho alternativo
  //  de conclusão fora do pagamento.)
  // ---------------------------------------------------------
  function removerUILegadaDeConclusao(){
    ['btn-concluir-atendimento',
     'btn-confirmar-concluir-atendimento',
     'modal-concluir-atendimento'].forEach(function(id){
      var el = document.getElementById(id);
      if (el && el.parentNode) el.parentNode.removeChild(el);
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', removerUILegadaDeConclusao);
  } else {
    removerUILegadaDeConclusao();
  }

  function statusPersistidoConcluido(st){
    st = String(st || '').trim().toLowerCase();
    return st === 'concluido' || st === 'concluído';
  }
  function statusPersistidoCancelado(st){
    st = String(st || '').trim().toLowerCase();
    return st === 'cancelado' || st === 'excluido' || st === 'excluído' || st === 'desmarcado';
  }

  /**
   * Conclui o atendimento APÓS a confirmação do pagamento.
   * Executa, em sequência, os efeitos operacionais e só então
   * persiste o status. Idempotente.
   *
   * @param {string} agId
   * @param {{silent?:boolean, refresh?:boolean}} [opts]
   * @returns {Promise<boolean>} true se o agendamento está concluído no banco
   */
  async function concluirAtendimentoAposPagamento(agId, opts){
    opts = opts || {};
    if (!agId) return false;
    if (__concluindo[agId]) return false;
    __concluindo[agId] = true;

    try {
      // 1) Revalida o estado atual no banco (idempotência / concorrência)
      var checkResp = await supabaseClient.from('agendamentos')
        .select('id, status')
        .eq('id', agId)
        .maybeSingle();
      if (checkResp.error) {
        console.error('[concluir] check erro:', checkResp.error);
        if (!opts.silent && typeof showToast === 'function') showToast('Erro ao concluir atendimento.', 'error');
        return false;
      }
      var statusAtual = checkResp.data && checkResp.data.status;
      if (statusPersistidoConcluido(statusAtual)) return true;   // já concluído
      if (statusPersistidoCancelado(statusAtual)) {
        if (!opts.silent && typeof showToast === 'function') {
          showToast('Não é possível concluir um agendamento cancelado.', 'error');
        }
        return false;
      }

      // 2) Consome créditos de pacote pendentes (operacional)
      if (typeof consumirCreditosPacoteDoAgendamento === 'function') {
        try { await consumirCreditosPacoteDoAgendamento(agId); }
        catch(e) {
          console.error('[concluir] consumo de pacote falhou:', e);
          if (!opts.silent && typeof showToast === 'function') {
            showToast(e.message || 'Não foi possível consumir o crédito do pacote.', 'error');
          }
          return false;
        }
      }

      // 3) Baixa de estoque dos produtos vendidos (idempotente)
      if (typeof window.darBaixaEstoqueAgendamento === 'function') {
        try { await window.darBaixaEstoqueAgendamento(agId); }
        catch(e){ console.warn('[concluir] baixa de estoque falhou:', e); }
      }

      // 4) PERSISTE a conclusão — única gravação de status='concluido'
      var agora = new Date().toISOString();
      var upd = await supabaseClient.from('agendamentos')
        .update({
          status: 'concluido',
          concluded_at: agora,
          conclusion_type: 'manual',
          updated_at: agora
        })
        .eq('id', agId);
      if (upd.error) {
        console.error('[concluir] update falhou:', upd.error);
        if (!opts.silent && typeof showToast === 'function') showToast('Erro ao concluir atendimento.', 'error');
        return false;
      }

      // 5) Reflete no cache local imediatamente
      try {
        var agLocal = (window.appointments || []).find(function(x){ return x.id === agId; });
        if (agLocal) {
          agLocal.status = 'concluido';
          agLocal.concluded_at = agora;
          agLocal.conclusion_type = 'manual';
        }
      } catch(_){}

      // 6) Atualiza a interface (o chamador pode desativar com refresh:false)
      if (opts.refresh !== false) {
        if (typeof loadAppointments === 'function') { try { await loadAppointments(); } catch(_){} }
        if (typeof renderDayDetail === 'function')   { try { renderDayDetail(); } catch(_){} }
        if (typeof loadDashboard === 'function')     { try { loadDashboard(); } catch(_){} }
      }
      return true;

    } catch(e) {
      console.error('[concluir] exceção:', e);
      if (!opts.silent && typeof showToast === 'function') showToast('Erro ao concluir atendimento.', 'error');
      return false;
    } finally {
      delete __concluindo[agId];
    }
  }

  window.concluirAtendimentoAposPagamento = concluirAtendimentoAposPagamento;

  console.log('✅ Módulo CONCLUSÃO POR PAGAMENTO carregado');
})();


/* ============================================================
   PUSH NOTIFICATIONS — ATIVAÇÃO (v2)
   - Reaproveita supabaseClient existente do monolito
   - Converte VAPID public key (base64url) para Uint8Array
   - Evita duplicidade na tabela push_subscriptions (update por endpoint)
   - Expõe window.ativarNotificacoes(profissionalId, tenantId)
   ============================================================ */
(function () {
  // VAPID public key — substitua pela sua chave real
  window.__VAPID_PUBLIC_KEY__ = window.__VAPID_PUBLIC_KEY__ || 'COLE_SUA_VAPID_PUBLIC_KEY_AQUI';

  function __getSupabasePush() {
    if (typeof supabaseClient !== 'undefined' && supabaseClient) return supabaseClient;
    if (typeof window !== 'undefined' && window.supabaseClient) return window.supabaseClient;
    if (typeof supabase !== 'undefined' && supabase) return supabase;
    return null;
  }

  function __urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
    return outputArray;
  }

  // // Registro do Service Worker
  // if ('serviceWorker' in navigator) {
  //   navigator.serviceWorker.register('/sw.js')
  //     .then(() => console.log('Service Worker registrado 🔥'))
  //     .catch(err => console.error('Erro SW:', err));
  // }

  // Função global para ativar notificações
  window.ativarNotificacoes = async function (profissionalId, tenantId) {
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        alert('Push não suportado neste navegador.');
        return;
      }

      const sb = __getSupabasePush();
      if (!sb) {
        console.error('[push] supabaseClient não encontrado.');
        alert('Erro interno: cliente Supabase não inicializado.');
        return;
      }

      const vapid = window.__VAPID_PUBLIC_KEY__;
      if (!vapid || vapid.indexOf('COLE_SUA') === 0) {
        alert('VAPID public key não configurada (window.__VAPID_PUBLIC_KEY__).');
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        alert('Permissão negada 😢');
        return;
      }

      const reg = await navigator.serviceWorker.ready;

      // Reaproveita inscrição existente, se houver
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: __urlBase64ToUint8Array(vapid)
        });
      }

      const payload = {
        tenant_id: tenantId,
        profissional_id: profissionalId,
        endpoint: sub.endpoint,
        p256dh: btoa(String.fromCharCode.apply(null, new Uint8Array(sub.getKey('p256dh')))),
        auth:   btoa(String.fromCharCode.apply(null, new Uint8Array(sub.getKey('auth')))),
        user_agent: navigator.userAgent,
        updated_at: new Date().toISOString()
      };

      // Evita duplicidade: verifica se endpoint já existe
      const { data: existente, error: selErr } = await sb
        .from('push_subscriptions')
        .select('id')
        .eq('endpoint', sub.endpoint)
        .maybeSingle();

      if (selErr) console.warn('[push] select existente falhou:', selErr);

      if (existente && existente.id) {
        const { error: upErr } = await sb
          .from('push_subscriptions')
          .update(payload)
          .eq('id', existente.id);
        if (upErr) {
          console.error('[push] update falhou:', upErr);
          alert('Erro ao atualizar inscrição.');
          return;
        }
      } else {
        const { error: insErr } = await sb
          .from('push_subscriptions')
          .insert(payload);
        if (insErr) {
          console.error('[push] insert falhou:', insErr);
          alert('Erro ao salvar inscrição.');
          return;
        }
      }

      alert('Notificações ativadas 🔔');
    } catch (e) {
      console.error('[push] exceção em ativarNotificacoes:', e);
      alert('Erro ao ativar notificações: ' + (e && e.message ? e.message : e));
    }
  };

  console.log('✅ Módulo PUSH NOTIFICATIONS carregado');
})();

/* ============================================================
   DADOS CADASTRAIS DO TENANT (Configurações > Dados Cadastrais)
   - Carrega dados do tenant atual e popula formulário
   - Salva alterações na tabela `tenants`
   - Inclui máscara/CEP/ViaCEP
   ============================================================ */
(function dadosCadastraisTenantModule() {
  'use strict';

  var dcLogoFile = null;
  var dcLogoRemovido = false;

  function maskCepDc(input) {
    var v = (input.value || '').replace(/\D/g, '').substring(0, 8);
    if (v.length > 5)      input.value = v.substring(0,2) + '.' + v.substring(2,5) + '-' + v.substring(5);
    else if (v.length > 2) input.value = v.substring(0,2) + '.' + v.substring(2);
    else                   input.value = v;
  }

  function maskCpfCnpjDc(input) {
    var v = (input.value || '').replace(/\D/g, '').substring(0, 14);
    if (v.length <= 11) {
      // CPF
      if (v.length > 9)      input.value = v.substring(0,3)+'.'+v.substring(3,6)+'.'+v.substring(6,9)+'-'+v.substring(9);
      else if (v.length > 6) input.value = v.substring(0,3)+'.'+v.substring(3,6)+'.'+v.substring(6);
      else if (v.length > 3) input.value = v.substring(0,3)+'.'+v.substring(3);
      else                   input.value = v;
    } else {
      // CNPJ
      input.value = v.substring(0,2)+'.'+v.substring(2,5)+'.'+v.substring(5,8)+'/'+v.substring(8,12)+'-'+v.substring(12);
    }
  }

  async function buscarCepDc(cepRaw) {
    var fb = document.getElementById('dc-cep-feedback');
    var digits = String(cepRaw || '').replace(/\D/g, '');
    if (fb) { fb.style.display = 'none'; fb.textContent = ''; }
    if (digits.length !== 8) return;
    try {
      var resp = await fetch('https://viacep.com.br/ws/' + digits + '/json/');
      if (!resp.ok) throw new Error('http');
      var data = await resp.json();
      if (data.erro) {
        if (fb) { fb.style.display = 'block'; fb.textContent = 'CEP não encontrado.'; }
        return;
      }
      var lograd = document.getElementById('dc-logradouro');
      if (lograd) lograd.value = data.logradouro || lograd.value;
      var bairro = document.getElementById('dc-bairro');
      if (bairro) bairro.value = data.bairro || bairro.value;
      var cidade = document.getElementById('dc-cidade');
      if (cidade) cidade.value = data.localidade || cidade.value;
      var estado = document.getElementById('dc-estado');
      if (estado) estado.value = (data.uf || estado.value || '').toUpperCase();
    } catch (err) {
      if (fb) { fb.style.display = 'block'; fb.textContent = 'Não foi possível consultar o CEP. Preencha manualmente.'; }
    }
  }

  function bindDcInputs() {
    var cep = document.getElementById('dc-cep');
    if (cep && !cep.dataset.bound) {
      cep.addEventListener('input', function(){
        maskCepDc(this);
        var d = this.value.replace(/\D/g, '');
        if (d.length === 8) buscarCepDc(d);
      });
      cep.addEventListener('blur', function(){
        var d = this.value.replace(/\D/g, '');
        if (d.length === 8) buscarCepDc(d);
      });
      cep.dataset.bound = '1';
    }
    var cpf = document.getElementById('dc-cpf-cnpj');
    if (cpf && !cpf.dataset.bound) {
      cpf.addEventListener('input', function(){ maskCpfCnpjDc(this); });
      cpf.dataset.bound = '1';
    }
    var tel = document.getElementById('dc-telefone');
    if (tel && !tel.dataset.maskProfBound && typeof maskTelefoneProf === 'function') {
      maskTelefoneProf(tel);
    }
  }

  function formatCepDisplay(d) {
    if (!d) return '';
    var s = String(d).replace(/\D/g,'').padStart(8,'0').substring(0,8);
    return s.substring(0,2) + '.' + s.substring(2,5) + '-' + s.substring(5);
  }

  function setVal(id, v) { var el = document.getElementById(id); if (el) el.value = v == null ? '' : v; }

  async function carregarDadosCadastrais() {
    var tenantId = (typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : null;
    if (!tenantId) return;
    bindDcInputs();
    try {
      var resp = await supabaseClient.from('tenants').select('*').eq('id', tenantId).maybeSingle();
      if (resp.error) { console.warn('[dc] erro ao carregar tenant:', resp.error.message); return; }
      var t = resp.data || {};

      setVal('dc-razao-social',  t.razao_social || t.nome || '');
      setVal('dc-nome-fantasia', t.nome_fantasia || t.nome || '');
      setVal('dc-cpf-cnpj',      t.cpf_cnpj || '');
      // Telefone: normalizado no banco (55XXXXXXXXXXX) -> exibe com máscara
      var telEl = document.getElementById('dc-telefone');
      if (telEl) {
        if (typeof formatTelefoneProfDisplay === 'function') {
          telEl.value = formatTelefoneProfDisplay(t.telefone || '');
        } else {
          telEl.value = t.telefone || '';
        }
      }
      setVal('dc-email', t.email || '');

      // Endereço
      setVal('dc-cep',         formatCepDisplay(t.cep));
      setVal('dc-logradouro',  t.logradouro || '');
      setVal('dc-numero',      t.numero || '');
      setVal('dc-complemento', t.complemento || '');
      setVal('dc-bairro',      t.bairro || '');
      setVal('dc-cidade',      t.cidade || '');
      setVal('dc-estado',      (t.estado || '').toUpperCase());

      // Logo
      var prev = document.getElementById('dc-logo-preview');
      var btnRem = document.getElementById('btn-remover-dc-logo');
      if (t.logo_url) {
        if (prev) prev.innerHTML = '<img src="' + t.logo_url + '" alt="Logo" style="max-width:100%;max-height:100%;object-fit:cover;">';
        if (btnRem) btnRem.style.display = '';
      } else {
        if (prev) prev.innerHTML = '<i class="fa-solid fa-image"></i>';
        if (btnRem) btnRem.style.display = 'none';
      }
      dcLogoFile = null;
      dcLogoRemovido = false;
    } catch (e) {
      console.error('[dc] exceção ao carregar tenant:', e);
    }
  }

  window.onDcLogoChange = function(input) {
    if (input.files && input.files[0]) {
      dcLogoFile = input.files[0];
      dcLogoRemovido = false;
      var reader = new FileReader();
      reader.onload = function(e) {
        var prev = document.getElementById('dc-logo-preview');
        if (prev) prev.innerHTML = '<img src="' + e.target.result + '" alt="Logo" style="max-width:100%;max-height:100%;object-fit:cover;">';
        var btnRem = document.getElementById('btn-remover-dc-logo');
        if (btnRem) btnRem.style.display = '';
      };
      reader.readAsDataURL(input.files[0]);
    }
  };

  window.removerDcLogo = function() {
    dcLogoFile = null;
    dcLogoRemovido = true;
    var prev = document.getElementById('dc-logo-preview');
    if (prev) prev.innerHTML = '<i class="fa-solid fa-image"></i>';
    var btnRem = document.getElementById('btn-remover-dc-logo');
    if (btnRem) btnRem.style.display = 'none';
    var inp = document.getElementById('dc-logo-input');
    if (inp) inp.value = '';
  };

  async function uploadDcLogo(file, tenantId) {
    var fileExt = (file.name.split('.').pop() || 'png').toLowerCase();
    var uploadBody = file;
    var contentType = file.type || undefined;
    try {
      // Preserva transparência quando a origem for PNG/WebP; caso contrário, JPEG.
      var _srcType = (file.type || '').toLowerCase();
      var _outMime, _outExt, _quality;
      if (_srcType === 'image/png') { _outMime = 'image/png'; _outExt = 'png'; _quality = undefined; }
      else if (_srcType === 'image/webp') { _outMime = 'image/webp'; _outExt = 'webp'; _quality = 0.85; }
      else { _outMime = 'image/jpeg'; _outExt = 'jpg'; _quality = 0.85; }
      var _compressed = await __slotifyResizeImageToBlob(file, 512, 512, _outMime, _quality);
      if (_compressed && _compressed.type === _outMime) {
        uploadBody = _compressed;
        contentType = _outMime;
        fileExt = _outExt;
      } else {
        console.warn('[uploadDcLogo] compressão falhou, usando arquivo original');
      }
    } catch (_e) { console.warn('[uploadDcLogo] erro na compressão, usando arquivo original', _e); }
    var fileName = 'tenant-' + tenantId + '-' + Date.now() + '.' + fileExt;
    try {
      var _opts = { cacheControl: '31536000', upsert: false };
      if (contentType) _opts.contentType = contentType;
      var resp = await supabaseClient.storage.from('tenant-logos').upload(fileName, uploadBody, _opts);
      if (resp.error) { console.warn('[dc] upload logo falhou:', resp.error.message); return null; }
      var urlResp = supabaseClient.storage.from('tenant-logos').getPublicUrl(fileName);
      return urlResp.data.publicUrl;
    } catch (err) { console.warn('[dc] erro upload logo:', err); return null; }
  }

  window.salvarDadosCadastrais = async function() {
    var tenantId = (typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : null;
    var fb = document.getElementById('dc-feedback');
    function showFb(msg, color) {
      if (!fb) return;
      fb.style.display = 'block';
      fb.style.color = color || 'var(--text-muted)';
      fb.textContent = msg;
    }
    if (!tenantId) { showFb('Tenant não identificado.', '#DC2626'); return; }

    var razao  = (document.getElementById('dc-razao-social').value || '').trim();
    var fant   = (document.getElementById('dc-nome-fantasia').value || '').trim();
    var cpfCnp = (document.getElementById('dc-cpf-cnpj').value || '').trim();
    var telRaw = (document.getElementById('dc-telefone').value || '').trim();
    var email  = (document.getElementById('dc-email').value || '').trim();

    var telNorm = (typeof normalizeTelefoneBR === 'function') ? normalizeTelefoneBR(telRaw) : telRaw.replace(/\D/g,'');

    var cepDigits = (document.getElementById('dc-cep').value || '').replace(/\D/g,'');

    var payload = {
      razao_social:  razao || null,
      nome_fantasia: fant || null,
      nome:          fant || razao || null,
      cpf_cnpj:      cpfCnp || null,
      telefone:      telNorm || null,
      email:         email || null,
      cep:           cepDigits || null,
      logradouro:    (document.getElementById('dc-logradouro').value || '').trim() || null,
      numero:        (document.getElementById('dc-numero').value || '').trim() || null,
      complemento:   (document.getElementById('dc-complemento').value || '').trim() || null,
      bairro:        (document.getElementById('dc-bairro').value || '').trim() || null,
      cidade:        (document.getElementById('dc-cidade').value || '').trim() || null,
      estado:        ((document.getElementById('dc-estado').value || '').trim().toUpperCase().substring(0,2)) || null
    };

    showFb('Salvando...');

    try {
      // Upload de logo (se houver)
      if (dcLogoFile) {
        showFb('Enviando logo...');
        var logoUrl = await uploadDcLogo(dcLogoFile, tenantId);
        if (logoUrl) payload.logo_url = logoUrl;
      } else if (dcLogoRemovido) {
        payload.logo_url = null;
      }

      var upd = await supabaseClient.from('tenants').update(payload).eq('id', tenantId);
      if (upd.error) { showFb('Erro ao salvar: ' + upd.error.message, '#DC2626'); return; }

      showFb('Dados atualizados com sucesso!', '#16A34A');
      dcLogoFile = null;
      dcLogoRemovido = false;
      setTimeout(function(){ if (fb) fb.style.display = 'none'; }, 3000);

      if (typeof showToast === 'function') showToast('Dados cadastrais atualizados.', 'success');
    } catch (e) {
      showFb('Erro inesperado: ' + (e && e.message ? e.message : e), '#DC2626');
    }
  };

  // Carregar quando o usuário clicar na aba "Dados Cadastrais"
  document.addEventListener('click', function(ev){
    var btn = ev.target.closest && ev.target.closest('.config-tab[data-config-tab="dados-cadastrais"]');
    if (btn) {
      // Pequeno delay para garantir que painel ficou ativo
      setTimeout(function(){ try { carregarDadosCadastrais(); } catch(_) {} }, 50);
    }
  });

  // Expor para chamada manual / debugging
  window.carregarDadosCadastrais = carregarDadosCadastrais;

  console.log('✅ Módulo Dados Cadastrais (Tenant) carregado');
})();

/* ============================================================
   🎟️ PACOTE-FIX (ESTORNO NO CANCELAMENTO)
   ----------------------------------------------------------
   Quando um agendamento é CANCELADO (status='cancelado' /
   'excluido' / 'desmarcado') via CancelamentoAuth.solicitar,
   o fluxo NÃO passa por deleteAppointment — por isso os
   créditos de pacote consumidos não eram devolvidos.

   Este wrapper intercepta TODOS os cancelamentos e chama
   devolverCreditosPacoteDoAgendamento ANTES do onSuccess
   original. A função de devolução já é idempotente (flipa
   credito_consumido true→false de forma atômica), então
   reprocessamentos não geram estorno duplicado.

   Também cobre: deleteAppointment já tem seu próprio call,
   mas se o cancelamento foi feito antes do delete (ex.:
   cancelado → excluído), o estorno só roda uma vez graças
   à guarda de idempotência.
   ============================================================ */
(function installPacoteEstornoNoCancelamento() {
  'use strict';
  if (window.__SLOTIFY_PACOTE_ESTORNO_CANCEL__) return;
  window.__SLOTIFY_PACOTE_ESTORNO_CANCEL__ = true;

  function tentarInstalar() {
    if (!window.CancelamentoAuth || typeof window.CancelamentoAuth.solicitar !== 'function') {
      return false;
    }
    if (window.CancelamentoAuth.__pacoteEstornoWrapped__) return true;

    var original = window.CancelamentoAuth.solicitar.bind(window.CancelamentoAuth);

    window.CancelamentoAuth.solicitar = async function(opts) {
      opts = opts || {};
      var userOnSuccess = typeof opts.onSuccess === 'function' ? opts.onSuccess : null;
      var agId = opts.agendamentoId;

      // 🛡️ Bloqueio de integridade: só permite cancelar a VENDA de um pacote
      // quando TODAS as utilizações pertencem ao próprio agendamento que originou
      // a venda. Se existir qualquer utilização vinculada a OUTRO agendamento,
      // o cancelamento é bloqueado.
      if (agId && typeof checarBloqueioExclusaoPacoteVenda === 'function') {
        var guardCancel = await checarBloqueioExclusaoPacoteVenda(agId);
        if (guardCancel && guardCancel.ok === false) {
          var msgBloqueio = 'Não é possível cancelar esta venda de pacote. ' +
            'O pacote já foi utilizado por outro(s) agendamento(s). ' +
            'Cancele primeiro os agendamentos que consumiram este pacote.';
          if (typeof showToast === 'function') showToast(msgBloqueio, 'error');
          var errBloqueio = new Error(msgBloqueio);
          errBloqueio.code = 'PACOTE_VENDA_BLOQUEADA';
          errBloqueio.totalUsosExternos = guardCancel.totalUsosExternos;
          throw errBloqueio;
        }
      }

      opts.onSuccess = async function(res) {
        // 🎟️ Devolve créditos de pacote ANTES do callback original,
        // garantindo que o reload de appointments mostre o saldo atualizado.
        try {
          if (agId && typeof devolverCreditosPacoteDoAgendamento === 'function') {
            await devolverCreditosPacoteDoAgendamento(agId);
            console.log('%c🎟️ [pacote] estorno aplicado no cancelamento do agendamento', 'color:#10b981;font-weight:600', agId);
          }
        } catch (errEstorno) {
          console.warn('[pacote][estorno-cancel] falhou:', errEstorno);
        }
        // 🔧 REGRESSÃO CORRIGIDA: invalida (cancela) o pacote criado pela VENDA
        // deste agendamento. Sem isto, ao cancelar um agendamento que vendeu um
        // pacote, o pacote permanecia ativo no histórico do cliente.
        // Espelha o comportamento de deleteAppointment (linha ~8020).
        // A função é idempotente — segura para reprocessamentos.
        // O bloqueio acima (checarBloqueioExclusaoPacoteVenda) já garante que
        // este passo só roda quando NÃO há utilizações externas pendentes.
        try {
          if (agId && typeof invalidarPacotesVendidosNoAgendamento === 'function') {
            await invalidarPacotesVendidosNoAgendamento(agId);
            console.log('%c🎟️ [pacote] venda invalidada no cancelamento do agendamento', 'color:#10b981;font-weight:600', agId);
          }
        } catch (errInval) {
          console.warn('[pacote][invalidar-venda-cancel] falhou:', errInval);
        }
        if (userOnSuccess) return userOnSuccess(res);
      };

      return original(opts);
    };

    window.CancelamentoAuth.__pacoteEstornoWrapped__ = true;
    console.log('%c🎟️ pacote-estorno-cancel instalado em CancelamentoAuth.solicitar',
      'background:#10b981;color:#fff;padding:3px 7px;border-radius:4px;font-weight:700');
    return true;
  }

  // Tenta imediatamente; se o módulo ainda não carregou, espera com polling curto.
  if (!tentarInstalar()) {
    var tentativas = 0;
    var iv = setInterval(function() {
      tentativas++;
      if (tentarInstalar() || tentativas > 50) clearInterval(iv);
    }, 200);
  }
})();

/* ============================================================
   VISIBILIDADE DO MENU POR ROLE (v1 - somente UI)
   - Dashboard legado: removido do menu (feito no HTML).
   - Dashboard V2: apenas admin / master_admin.
   - Comissoes: apenas colaborador.
   Nao altera regras de negocio, rotas, RPCs ou componentes:
   apenas oculta/exibe os botoes do menu lateral.
   Reutiliza a role ja carregada em currentUser.role (getUserRole).
   ============================================================ */
(function () {
  var DASH_V2_PAGES = ['dashboard-v2', 'dashboardv2', 'dashboard_v2', 'dashv2'];
  var COMISSOES_PAGES = ['comissoes', 'comissoes-v2', 'comissoesv2', 'comissoes_v2'];

  function norm(txt) {
    return String(txt || '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().trim();
  }

  function classify(btn) {
    var page = norm(btn.getAttribute('data-page'));
    var id = norm(btn.id);
    var label = norm(btn.textContent);

    if (DASH_V2_PAGES.indexOf(page) !== -1 || /dashboard.?v2|dash.?v2/.test(id) || /dashboard\s*v?\s*2/.test(label)) {
      return 'dashboard-v2';
    }
    if (COMISSOES_PAGES.indexOf(page) !== -1 || /comissoes/.test(id) || /^comissoes/.test(label)) {
      return 'comissoes';
    }
    // Dashboard legado (caso algum script ainda injete o botao)
    if (page === 'dashboard' || /^dashboard$/.test(label)) return 'dashboard-legado';
    return null;
  }

  function currentRole() {
    try {
      if (window.currentUser && currentUser.role) return norm(currentUser.role);
    } catch (e) {}
    return '';
  }

  function applyMenuRoleVisibility() {
    var role = currentRole();
    if (!role) return;

    var isAdminRole = (role === 'admin' || role === 'master_admin');
    var isColaborador = (role === 'colaborador');

    document.querySelectorAll('.sidebar-nav .nav-btn').forEach(function (btn) {
      var kind = classify(btn);
      if (!kind) return;

      var visivel = true;
      if (kind === 'dashboard-legado') visivel = false;
      else if (kind === 'dashboard-v2') visivel = isAdminRole;
      else if (kind === 'comissoes') visivel = isColaborador;

      btn.style.display = visivel ? '' : 'none';
      if (!visivel) btn.setAttribute('aria-hidden', 'true');
      else btn.removeAttribute('aria-hidden');
    });
  }

  window.applyMenuRoleVisibility = applyMenuRoleVisibility;

  function observarMenu() {
    var nav = document.querySelector('.sidebar-nav');
    if (!nav) return false;
    applyMenuRoleVisibility();
    // Os menus do Dashboard V2 e de Comissoes sao injetados por scripts
    // assincronos; reaplicamos a visibilidade sempre que o menu mudar.
    try {
      new MutationObserver(function () { applyMenuRoleVisibility(); })
        .observe(nav, { childList: true, subtree: true });
    } catch (e) {}
    return true;
  }

  function boot() {
    if (!observarMenu()) {
      var t = 0;
      var iv = setInterval(function () {
        t++;
        if (observarMenu() || t > 50) clearInterval(iv);
      }, 200);
    }
    // Garante aplicacao apos a role ser resolvida de forma assincrona.
    var tentativas = 0;
    var iv2 = setInterval(function () {
      tentativas++;
      applyMenuRoleVisibility();
      if (currentRole() && tentativas > 10) clearInterval(iv2);
      if (tentativas > 50) clearInterval(iv2);
    }, 300);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
