// Seguimiento DU/DE: cuántas aplicaciones están al día o tienen pendientes por persona.
// "Seguimiento por país" es el reporte por país de goti.js.
const FOLLOWUP_PENDING_KEYS = ['sinPlan', 'conPlan', 'patching', 'kpmg', 'imp', 'pne'];
const FOLLOWUP_CONFIGS = {
  dude: { button: 'followupDudeButton', title: 'Seguimiento DU/DE', groupHeader: 'System Manager / Digital Enabler', unit: 'persona(s)', showCargo: true }
};

// Cantidad de registros de cada análisis por aplicación, calculada una sola vez.
function followupAppRows() {
  const rows = scopeApplicationRows(internalTables.get('DATO_APM') || []).filter((row) => !isExcludedApplication(row));
  return rows.map((row) => {
    const counts = COMPLIANCE_REPORTS.map((report) => report.count([row]));
    const pending = COMPLIANCE_REPORTS.some((report, index) => FOLLOWUP_PENDING_KEYS.includes(report.key) && counts[index] > 0);
    return { row, counts, pending };
  });
}
function followupGroupByPerson(apps) {
  const groups = new Map();
  apps.forEach((app) => {
    const seen = new Set();
    NOMINA_FIELDS.forEach(({ header, cargo }) => {
      const column = findExactField(app.row, header);
      const name = column ? String(app.row[column] ?? '').trim().replace(/\s+/g, ' ') : '';
      if (!name) return;
      const key = normalizeHeader(name);
      if (!groups.has(key)) groups.set(key, { name, cargos: new Set(), apps: [] });
      const group = groups.get(key);
      group.cargos.add(cargo);
      if (!seen.has(key)) { group.apps.push(app); seen.add(key); }
    });
  });
  return groups;
}
function followupSummaryRows(groups) {
  return [...groups.values()].map(({ name, cargos, apps }) => {
    const withPending = apps.filter((app) => app.pending).length;
    return {
      name,
      cargos: [...cargos].join(' · '),
      total: apps.length,
      withPending,
      upToDate: apps.length - withPending,
      percent: apps.length ? Math.round(((apps.length - withPending) / apps.length) * 100) : 0,
      counts: COMPLIANCE_REPORTS.map((report, index) => apps.reduce((sum, app) => sum + app.counts[index], 0))
    };
  }).sort((a, b) => b.withPending - a.withPending || b.total - a.total || a.name.localeCompare(b.name, 'es'));
}
function followupPercentClass(percent) {
  return percent >= 80 ? 'good' : percent >= 50 ? 'mid' : 'low';
}
function renderFollowup(config) {
  document.querySelectorAll('.followup-actions .button-green').forEach((button) => button.classList.toggle('selected', button.id === config.button));
  const panel = document.querySelector('#followupPanel');
  const message = document.querySelector('#followupMessage');
  const table = document.querySelector('#followupTable');
  panel.hidden = false;
  table.hidden = true;
  table.innerHTML = '';
  document.querySelector('#followupTitle').textContent = config.title;
  const apps = followupAppRows();
  if (!apps.length) {
    document.querySelector('#followupSummary').textContent = 'No se puede generar el seguimiento.';
    message.className = 'load-status error';
    message.textContent = 'Faltan datos: carga "Información del APM" en Cargas de datos.';
    message.hidden = false;
    return;
  }
  const groups = followupGroupByPerson(apps);
  const rows = followupSummaryRows(groups);
  const totalApps = apps.length;
  const totalPending = apps.filter((app) => app.pending).length;
  document.querySelector('#followupSummary').textContent = `${rows.length} ${config.unit} · ${totalApps} aplicaciones activas · ${totalPending} con pendientes · ${totalApps - totalPending} al día.`;
  const headers = ['#', config.groupHeader, ...(config.showCargo ? ['Cargo'] : []), 'N° APM', 'Con pendientes', 'Al día', '% al día', ...COMPLIANCE_REPORTS.map(({ short }) => short)];
  const body = rows.map((row, index) => `<tr><td>${index + 1}</td><td><strong>${escapeHtml(row.name)}</strong></td>${config.showCargo ? `<td>${escapeHtml(row.cargos)}</td>` : ''}<td>${row.total}</td><td><span class="count-pill ${row.withPending ? 'warn' : 'zero'}">${row.withPending}</span></td><td><span class="count-pill zero">${row.upToDate}</span></td><td><span class="pct-pill ${followupPercentClass(row.percent)}">${row.percent}%</span></td>${row.counts.map((value, i) => `<td class="count-col"><span class="count-pill ${value === 0 ? 'zero' : COMPLIANCE_REPORTS[i].tone === 'alert' ? 'alert' : COMPLIANCE_REPORTS[i].tone === 'info' ? 'info' : 'warn'}">${value}</span></td>`).join('')}</tr>`);
  const totalCounts = COMPLIANCE_REPORTS.map((report, index) => apps.reduce((sum, app) => sum + app.counts[index], 0));
  const totalPercent = Math.round(((totalApps - totalPending) / totalApps) * 100);
  body.push(`<tr class="followup-total"><td></td><td><strong>Total</strong></td>${config.showCargo ? '<td></td>' : ''}<td><strong>${totalApps}</strong></td><td><strong>${totalPending}</strong></td><td><strong>${totalApps - totalPending}</strong></td><td><span class="pct-pill ${followupPercentClass(totalPercent)}">${totalPercent}%</span></td>${totalCounts.map((value) => `<td class="count-col"><strong>${value}</strong></td>`).join('')}</tr>`);
  table.innerHTML = `<table class="compact-apps followup-table"><thead><tr>${headers.map((header, index) => `<th class="${index >= headers.length - COMPLIANCE_REPORTS.length ? 'count-col' : ''}">${escapeHtml(header)}</th>`).join('')}</tr></thead><tbody>${body.join('')}</tbody></table>`;
  table.hidden = false;
  const notes = ['"Con pendientes" cuenta las aplicaciones que tienen vulnerabilidades (con o sin plan), patching, tickets de auditoría o usuarios PNE. El Hacking Ético planificado es informativo y no cuenta como pendiente.'];
  if (config === FOLLOWUP_CONFIGS.dude) notes.push('Una persona que es System Manager y Digital Enabler de una misma aplicación se cuenta una sola vez.');
  message.className = 'load-status';
  message.textContent = notes.join(' ');
  message.hidden = false;
}
document.querySelector('#followupDudeButton').addEventListener('click', async () => { await internalTablesReady; renderFollowup(FOLLOWUP_CONFIGS.dude); });
