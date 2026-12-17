/*
 * Bella Vitta — Frontend Controller (Vanilla JS, zero dependencies)
 * TODO(security): This local academic demo communicates with local n8n over HTTP
 * without end-user authentication. For production deployment, place n8n behind HTTPS
 * and enable OAuth2/JWT authentication on the webhook endpoint.
 */
'use strict';

const API_URL = 'http://localhost:5678/webhook/bella-vitta-api';

const RUBRIC_CATEGORIES = [
  { key: 'recebimento_email', label: 'Recebimento de e-mail', weight: '10%' },
  { key: 'envio_email', label: 'Envio de e-mail', weight: '10%' },
  { key: 'catalogo_servicos', label: 'Catálogo de serviços', weight: '15%' },
  { key: 'criacao_agendamento', label: 'Criação de agendamentos', weight: '20%' },
  { key: 'consulta_agendamentos', label: 'Consulta de agendamentos', weight: '15%' },
  { key: 'exclusao_agendamento', label: 'Exclusão de agendamentos', weight: '15%' },
  { key: 'controle_financeiro', label: 'Controle financeiro', weight: '15%' },
];

const state = {
  logs: null,
  lastResponses: {
    catalogo_servicos: null,
    criacao_agendamento: null,
    consulta_agendamentos: null,
    exclusao_agendamento: null,
    controle_financeiro: null,
  },
};

// Safe PII masking for UI labels (exported JSON keeps full backend output for grading)
function maskEmail(email) {
  const str = String(email || '').trim();
  const parts = str.split('@');
  if (parts.length !== 2 || parts[0].length < 2) return '***';
  return parts[0].slice(0, 2) + '***@' + parts[1];
}

function formatDateBr(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
  const parts = isoDate.split('-');
  return parts[2] + '/' + parts[1] + '/' + parts[0];
}

function formatBrl(value) {
  const num = Number(value || 0);
  return 'R$ ' + num.toFixed(2).replace('.', ',');
}

function showToast(message, isError) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.className = 'toast ' + (isError ? 'err' : 'ok');
}

function setApiStatus(text, kind) {
  const el = document.getElementById('api-status');
  el.textContent = text;
  el.className = 'status-pill status-' + kind;
}

function downloadJson(filename, data) {
  const safeName = String(filename || 'evidencia.json').replace(/[^a-zA-Z0-9._-]/g, '_');
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('href', url);
  a.setAttribute('download', safeName);
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

async function callApi(action, payload) {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, payload: payload || {} }),
  });

  let data;
  try {
    data = await response.json();
  } catch {
    data = { success: false, message: 'Resposta inválida do servidor n8n.' };
  }
  return { status: response.status, data };
}

function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined && text !== null) el.textContent = String(text);
  return el;
}

function activateTab(tabName) {
  document.querySelectorAll('.tab').forEach((btn) => {
    const isActive = btn.getAttribute('data-tab') === tabName;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
  });
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === 'tab-' + tabName);
  });
}

function exportCategoryJson(categoryKey) {
  const logsForCat = state.logs?.byCategory?.[categoryKey] || [];
  const fallback = state.lastResponses[categoryKey] || null;
  const payload = {
    projeto: 'Bella Vitta — Salon Booking n8n Agent',
    categoria: categoryKey,
    exportadoEm: new Date().toISOString(),
    totalRegistros: logsForCat.length,
    registros: logsForCat,
    ultimaRespostaInterface: fallback,
  };
  downloadJson('bella-vitta-' + categoryKey + '.json', payload);
  showToast('JSON exportado: bella-vitta-' + categoryKey + '.json', false);
}

function renderRubricPanel() {
  const grid = document.getElementById('rubric-grid');
  grid.replaceChildren();
  const summary = state.logs?.summary || {};
  let covered = 0;

  RUBRIC_CATEGORIES.forEach((cat) => {
    const count = Number(summary[cat.key] || 0);
    if (count > 0) covered += 1;

    const card = createEl('div', 'rubric-item');
    const top = createEl('div', 'rubric-top');
    top.appendChild(createEl('span', 'rubric-title', cat.label));
    top.appendChild(createEl('span', 'rubric-weight', cat.weight));

    const footer = createEl('div', 'rubric-footer');
    const pill = createEl(
      'span',
      'status-pill ' + (count > 0 ? 'status-ok' : 'status-warn'),
      count > 0 ? count + ' registro(s)' : 'Pendente'
    );
    const dlBtn = createEl('button', 'btn btn-outline btn-sm', 'Baixar JSON');
    dlBtn.setAttribute('type', 'button');
    dlBtn.addEventListener('click', () => exportCategoryJson(cat.key));

    footer.appendChild(pill);
    footer.appendChild(dlBtn);
    card.appendChild(top);
    card.appendChild(footer);
    grid.appendChild(card);
  });

  document.getElementById('evidence-coverage').textContent = covered + ' / 7 categorias';
}

function renderEmailLogs() {
  const inBox = document.getElementById('email-in-list');
  const outBox = document.getElementById('email-out-list');
  inBox.replaceChildren();
  outBox.replaceChildren();

  const received = state.logs?.byCategory?.recebimento_email || [];
  const sent = state.logs?.byCategory?.envio_email || [];

  if (received.length === 0) {
    inBox.appendChild(createEl('p', 'muted', 'Nenhum e-mail recebido registrado ainda.'));
  } else {
    received.forEach((entry) => {
      const item = createEl('div', 'list-item');
      const info = createEl('div');
      info.appendChild(createEl('strong', '', entry.output?.assunto || '(Sem assunto)'));
      info.appendChild(
        createEl('div', 'list-meta', 'De: ' + maskEmail(entry.email_cliente) + ' • ' + (entry.createdAt || ''))
      );
      info.appendChild(createEl('div', 'list-meta', String(entry.output?.corpo || '').slice(0, 140)));
      item.appendChild(info);
      inBox.appendChild(item);
    });
  }

  if (sent.length === 0) {
    outBox.appendChild(createEl('p', 'muted', 'Nenhuma resposta enviada registrada ainda.'));
  } else {
    sent.forEach((entry) => {
      const item = createEl('div', 'list-item');
      const info = createEl('div');
      info.appendChild(createEl('strong', '', 'Resposta → ' + maskEmail(entry.email_cliente)));
      info.appendChild(createEl('div', 'list-meta', 'Status: ' + (entry.status || 'enviado') + ' • ' + (entry.createdAt || '')));
      info.appendChild(createEl('div', 'list-meta', String(entry.input?.body || '').slice(0, 160)));
      item.appendChild(info);
      outBox.appendChild(item);
    });
  }
}

async function loadLogs() {
  try {
    const { data } = await callApi('get_logs', {});
    if (data && data.success) {
      state.logs = data;
      setApiStatus('n8n conectado', 'ok');
      renderRubricPanel();
      renderEmailLogs();
    } else {
      setApiStatus('Erro na API', 'err');
    }
  } catch {
    setApiStatus('n8n offline', 'err');
    showToast('Não foi possível conectar ao n8n em localhost:5678. Verifique se o Docker está rodando.', true);
  }
}

async function loadServices() {
  const grid = document.getElementById('services-grid');
  const select = document.getElementById('book-service');
  grid.replaceChildren(createEl('p', 'muted', 'Carregando catálogo...'));

  try {
    const { data } = await callApi('list_services', {});
    state.lastResponses.catalogo_servicos = data;
    document.getElementById('json-services').textContent = JSON.stringify(data, null, 2);

    grid.replaceChildren();
    select.replaceChildren();

    const defaultOpt = createEl('option', '', 'Selecione um serviço...');
    defaultOpt.setAttribute('value', '');
    select.appendChild(defaultOpt);

    const services = Array.isArray(data.services) ? data.services : [];
    services.forEach((svc) => {
      const opt = createEl('option', '', svc.name + ' (' + svc.priceFormatted + ')');
      opt.setAttribute('value', svc.name);
      select.appendChild(opt);

      const card = createEl('div', 'service-card');
      const header = createEl('div');
      header.appendChild(createEl('h3', '', svc.name));
      header.appendChild(createEl('div', 'muted', 'Duração: ' + svc.durationMinutes + ' min'));
      card.appendChild(header);

      const price = createEl('div', 'service-price', svc.priceFormatted);
      card.appendChild(price);

      const bookBtn = createEl('button', 'btn btn-secondary btn-sm', 'Agendar este serviço');
      bookBtn.setAttribute('type', 'button');
      bookBtn.addEventListener('click', () => {
        select.value = svc.name;
        activateTab('booking');
      });
      card.appendChild(bookBtn);
      grid.appendChild(card);
    });

    await loadLogs();
  } catch {
    grid.replaceChildren(createEl('p', 'muted', 'Erro ao consultar o catálogo.'));
    showToast('Falha ao consultar o catálogo de serviços.', true);
  }
}

async function handleCreateBooking(event) {
  event.preventDefault();
  const btn = document.getElementById('btn-submit-booking');
  const box = document.getElementById('booking-result');
  btn.disabled = true;

  const payload = {
    nome_cliente: document.getElementById('book-name').value.trim(),
    email_cliente: document.getElementById('book-email').value.trim(),
    nome_servico: document.getElementById('book-service').value.trim(),
    data_agendamento: formatDateBr(document.getElementById('book-date').value),
    hora_agendamento: document.getElementById('book-time').value.trim(),
  };

  try {
    const { data } = await callApi('create_appointment', payload);
    state.lastResponses.criacao_agendamento = data;
    document.getElementById('json-booking').textContent = JSON.stringify(data, null, 2);

    box.className = 'result-box ' + (data.success ? 'ok' : 'err');
    if (data.success) {
      box.textContent =
        'Agendamento confirmado! ID: ' +
        data.id_agendamento +
        ' — ' +
        data.nome_servico +
        ' em ' +
        data.data_agendamento +
        ' às ' +
        data.hora_agendamento +
        ' (' +
        data.valor_formatado +
        ').';
      showToast('Agendamento criado com sucesso!', false);
    } else {
      box.textContent = data.message || 'Não foi possível criar o agendamento.';
      showToast('Agendamento recusado pelas regras do salão.', true);
    }
    await loadLogs();
  } catch {
    box.className = 'result-box err';
    box.textContent = 'Erro de comunicação ao tentar agendar.';
  } finally {
    btn.disabled = false;
  }
}

async function handleLookup(event) {
  event.preventDefault();
  const btn = document.getElementById('btn-submit-lookup');
  const container = document.getElementById('lookup-results');
  btn.disabled = true;
  container.replaceChildren(createEl('p', 'muted', 'Consultando Google Calendar...'));

  const payload = {
    email_cliente: document.getElementById('lookup-email').value.trim(),
    include_past: document.getElementById('lookup-past').checked,
  };

  try {
    const { data } = await callApi('list_appointments', payload);
    state.lastResponses.consulta_agendamentos = data;
    document.getElementById('json-lookup').textContent = JSON.stringify(data, null, 2);
    container.replaceChildren();

    const list = Array.isArray(data.appointments) ? data.appointments : [];
    if (!data.success) {
      container.appendChild(createEl('p', 'muted', data.message || 'Erro na consulta.'));
    } else if (list.length === 0) {
      container.appendChild(createEl('p', 'muted', data.message || 'Nenhum agendamento encontrado.'));
    } else {
      list.forEach((appt) => {
        const item = createEl('div', 'list-item');
        const info = createEl('div');
        info.appendChild(createEl('strong', '', appt.nome_servico + ' — ' + appt.data_agendamento + ' às ' + appt.hora_agendamento));
        info.appendChild(
          createEl(
            'div',
            'list-meta',
            'ID: ' + appt.id_agendamento + ' • Status: ' + appt.status + (appt.valor_formatado ? ' • ' + appt.valor_formatado : '')
          )
        );
        item.appendChild(info);

        const quickCancel = createEl('button', 'btn btn-outline btn-sm', 'Ir para Cancelar');
        quickCancel.setAttribute('type', 'button');
        quickCancel.addEventListener('click', () => {
          document.getElementById('cancel-email').value = payload.email_cliente;
          document.getElementById('cancel-id').value = appt.id_agendamento;
          activateTab('cancel');
        });
        item.appendChild(quickCancel);
        container.appendChild(item);
      });
    }
    await loadLogs();
  } catch {
    container.replaceChildren(createEl('p', 'muted', 'Erro ao consultar agendamentos.'));
  } finally {
    btn.disabled = false;
  }
}

async function handleCancel(event) {
  event.preventDefault();
  const btn = document.getElementById('btn-submit-cancel');
  const box = document.getElementById('cancel-result');
  btn.disabled = true;

  const payload = {
    email_cliente: document.getElementById('cancel-email').value.trim(),
    id_agendamento: document.getElementById('cancel-id').value.trim(),
    data_agendamento: formatDateBr(document.getElementById('cancel-date').value),
    hora_agendamento: document.getElementById('cancel-time').value.trim(),
  };

  try {
    const { data } = await callApi('cancel_appointment', payload);
    state.lastResponses.exclusao_agendamento = data;
    document.getElementById('json-cancel').textContent = JSON.stringify(data, null, 2);

    box.className = 'result-box ' + (data.success ? 'ok' : 'err');
    box.textContent = data.message || (data.success ? 'Agendamento cancelado.' : 'Não foi possível cancelar.');
    showToast(data.success ? 'Agendamento cancelado com sucesso!' : 'Cancelamento não concluído.', !data.success);
    await loadLogs();
  } catch {
    box.className = 'result-box err';
    box.textContent = 'Erro de comunicação ao tentar cancelar.';
  } finally {
    btn.disabled = false;
  }
}

async function loadFinance() {
  const finBody = document.getElementById('finance-tbody');
  const histBody = document.getElementById('history-tbody');
  finBody.replaceChildren();
  histBody.replaceChildren();

  try {
    const { data } = await callApi('get_finance', {});
    state.lastResponses.controle_financeiro = data;
    document.getElementById('json-finance').textContent = JSON.stringify(data, null, 2);

    document.getElementById('kpi-active').textContent = String(data.totalActiveBookings ?? 0);
    document.getElementById('kpi-cancelled').textContent = String(data.totalCancelledBookings ?? 0);
    document.getElementById('kpi-revenue').textContent = data.totalRevenueFormatted || 'R$ 0,00';

    const entries = Array.isArray(data.entries) ? data.entries : [];
    if (entries.length === 0) {
      const tr = createEl('tr');
      const td = createEl('td', 'muted', 'Nenhum agendamento ativo na planilha do Google Sheets.');
      td.setAttribute('colspan', '7');
      tr.appendChild(td);
      finBody.appendChild(tr);
    } else {
      entries.forEach((e) => {
        const tr = createEl('tr');
        tr.appendChild(createEl('td', '', e.id_agendamento));
        tr.appendChild(createEl('td', '', e.data_agendamento));
        tr.appendChild(createEl('td', '', e.hora_agendamento));
        tr.appendChild(createEl('td', '', e.nome_cliente));
        tr.appendChild(createEl('td', '', maskEmail(e.email_cliente)));
        tr.appendChild(createEl('td', '', e.nome_servico));
        tr.appendChild(createEl('td', '', formatBrl(e.valor_servico)));
        finBody.appendChild(tr);
      });
    }

    const history = Array.isArray(data.history) ? data.history : [];
    if (history.length === 0) {
      const tr = createEl('tr');
      const td = createEl('td', 'muted', 'Nenhum registro em appointments_logs.');
      td.setAttribute('colspan', '6');
      tr.appendChild(td);
      histBody.appendChild(tr);
    } else {
      history.forEach((h) => {
        const tr = createEl('tr');
        tr.appendChild(createEl('td', '', h.id_agendamento));
        const stTd = createEl('td');
        stTd.appendChild(
          createEl('span', 'status-pill ' + (h.status === 'cancelado' ? 'status-err' : 'status-ok'), h.status)
        );
        tr.appendChild(stTd);
        tr.appendChild(createEl('td', '', h.source || 'email'));
        tr.appendChild(createEl('td', '', h.data_agendamento + ' ' + h.hora_agendamento));
        tr.appendChild(createEl('td', '', h.nome_servico));
        tr.appendChild(createEl('td', '', formatBrl(h.valor_servico)));
        histBody.appendChild(tr);
      });
    }

    await loadLogs();
  } catch {
    showToast('Erro ao carregar o controle financeiro.', true);
  }
}

function init() {
  document.querySelectorAll('.tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab');
      activateTab(target);
      if (target === 'finance') loadFinance();
      if (target === 'emails') loadLogs();
    });
  });

  document.getElementById('btn-refresh-logs').addEventListener('click', loadLogs);
  document.getElementById('btn-load-services').addEventListener('click', loadServices);
  document.getElementById('btn-load-finance').addEventListener('click', loadFinance);

  document.getElementById('btn-dl-services').addEventListener('click', () => exportCategoryJson('catalogo_servicos'));
  document.getElementById('btn-dl-booking').addEventListener('click', () => exportCategoryJson('criacao_agendamento'));
  document.getElementById('btn-dl-lookup').addEventListener('click', () => exportCategoryJson('consulta_agendamentos'));
  document.getElementById('btn-dl-cancel').addEventListener('click', () => exportCategoryJson('exclusao_agendamento'));
  document.getElementById('btn-dl-finance').addEventListener('click', () => exportCategoryJson('controle_financeiro'));
  document.getElementById('btn-dl-email-in').addEventListener('click', () => exportCategoryJson('recebimento_email'));
  document.getElementById('btn-dl-email-out').addEventListener('click', () => exportCategoryJson('envio_email'));

  document.getElementById('btn-download-all').addEventListener('click', () => {
    const consolidated = {
      projeto: 'Bella Vitta — Salon Booking n8n Agent',
      exportadoEm: new Date().toISOString(),
      resumoCategorias: state.logs?.summary || {},
      evidenciasPorCategoria: state.logs?.byCategory || {},
    };
    downloadJson('bella-vitta-evidencias-completas.json', consolidated);
    showToast('Arquivo consolidado baixado com sucesso!', false);
  });

  document.getElementById('form-booking').addEventListener('submit', handleCreateBooking);
  document.getElementById('form-lookup').addEventListener('submit', handleLookup);
  document.getElementById('form-cancel').addEventListener('submit', handleCancel);

  loadServices();
}

document.addEventListener('DOMContentLoaded', init);
