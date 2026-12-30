function refreshCountryOptions() {
  const select = document.querySelector('#filterCountry');
  if (!select) return;
  const selectedCountry = select.value;
  const scopedRows = scopeApplicationRows(DATO_APM);
  const countryField = scopedRows.length ? findApplicationField(scopedRows[0], 'country') : null;
  const values = scopedRows.map((row) => row[countryField]).filter((value) => value !== null && value !== undefined && String(value).trim() !== '');
  const uniqueCountries = new Map();
  values.filter((value) => !esRegional(value)).forEach((value) => {
    const key = normalizeHeader(value);
    if (!uniqueCountries.has(key)) uniqueCountries.set(key, String(value).trim());
  });
  const countries = [...uniqueCountries.values()].sort((left, right) => left.localeCompare(right));
  if (values.some(esRegional)) countries.push('Regional');
  select.innerHTML = '<option value="">Todos los países</option>' + countries.map((country) => `<option value="${escapeHtml(country)}">${escapeHtml(country)}</option>`).join('');
  if (countries.includes(selectedCountry)) select.value = selectedCountry;
}
const REGIONAL_OPTION = 'regional';
function esRegional(value) {
  const normalized = normalizeHeader(value);
  return normalized !== '' && normalized.includes(',');
}
// Los países compuestos solo coinciden con "Regional", para no duplicar conteos con cada país individual.
function matchesCountryFilter(value, selectedCountry) {
  if (!selectedCountry) return true;
  if (selectedCountry === REGIONAL_OPTION) return esRegional(value);
  return normalizeHeader(value) === selectedCountry;
}
// Vista resumida: columnas clave y cuántos registros tiene cada aplicación en cada análisis.
let applicationColumnsMode = 'summary';
let lastApplicationResults = null;
const COMPACT_APPLICATION_COLUMNS = [
  { header: 'Mi cargo', field: 'Mi cargo' },
  { header: 'Código', field: 'Digital Object Code', filter: 'digital object code' },
  { header: 'Aplicación', field: 'Nombre', filter: 'nombre' },
  { header: 'País', field: 'Country', filter: 'country' },
  { header: 'Estado', field: 'Estado' },
  { header: 'System Manager', field: 'System Manager', filter: 'system manager' },
  { header: 'Digital Enabler', field: 'Digital Enabler / Staff Referent', filter: 'digital enabler' }
];
function renderCompactApplicationTable(container, rows, highlightedColumns) {
  const highlighted = new Set(highlightedColumns.map(normalizeHeader));
  const columns = COMPACT_APPLICATION_COLUMNS.filter(({ field }) => rows.some((row) => findExactField(row, field)));
  const head = columns.map(({ header, field }) => `<th class="${highlighted.has(normalizeHeader(field)) ? 'filter-match' : ''}">${escapeHtml(header)}</th>`)
    .concat(COMPLIANCE_REPORTS.map(({ short, description }) => `<th class="count-col" title="${escapeHtml(description)}">${escapeHtml(short)}</th>`)).join('');
  const body = rows.map((row) => {
    const cells = columns.map(({ field }) => {
      const column = findExactField(row, field);
      const value = column ? row[column] : null;
      const wrap = ['Nombre', 'System Manager', 'Digital Enabler / Staff Referent'].includes(field);
      const cellClass = ` class="${wrap ? 'wrap' : ''}${highlighted.has(normalizeHeader(field)) ? ' filter-match' : ''}"`;
      if (field === 'Estado' && value) {
        return `<td${cellClass}><span class="tag ${normalizeHeader(value) === 'activo' ? 'green' : 'amber'}">${escapeHtml(formatReportValue(value))}</span></td>`;
      }
      return `<td${cellClass}>${escapeHtml(formatReportValue(value))}</td>`;
    });
    const counts = COMPLIANCE_REPORTS.map((report) => {
      const count = report.count([row]);
      const cls = count === 0 ? 'zero' : report.tone === 'alert' ? 'alert' : report.tone === 'info' ? 'info' : 'warn';
      return `<td class="count-col"><span class="count-pill ${cls}">${count}</span></td>`;
    });
    return `<tr>${cells.concat(counts).join('')}</tr>`;
  }).join('');
  container.innerHTML = `<table class="compact-apps"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
  container.hidden = rows.length === 0;
}
function renderApplicationResults(rows, highlightedColumns = [], emptyMessage = null) {
  lastApplicationResults = { rows, highlightedColumns, emptyMessage };
  const panel = document.querySelector('#applicationsResultsTable').closest('.panel.results');
  panel.hidden = false;
  const count = rows.length;
  document.querySelector('#applicationsCount').textContent = `${count} ${count === 1 ? 'aplicación encontrada' : 'aplicaciones encontradas'}`;
  const message = document.querySelector('#applicationsEmpty');
  const table = document.querySelector('#applicationsResultsTable');
  const toggle = document.querySelector('#toggleApplicationColumns');
  toggle.hidden = !count;
  toggle.textContent = applicationColumnsMode === 'summary' ? 'Ver todas las columnas' : 'Ver vista resumida';
  if (!count) {
    message.textContent = DATO_APM.length ? (emptyMessage || 'No se encontraron aplicaciones con los criterios ingresados') : 'No hay datos disponibles en DATOS_APM.';
    message.hidden = false;
    table.hidden = true;
    table.innerHTML = '';
    return;
  }
  message.hidden = true;
  if (applicationColumnsMode === 'summary') renderCompactApplicationTable(table, rows, highlightedColumns);
  else renderApmTable(table, rows, Object.keys(rows[0]), highlightedColumns);
}
document.querySelector('#toggleApplicationColumns').addEventListener('click', () => {
  applicationColumnsMode = applicationColumnsMode === 'summary' ? 'full' : 'summary';
  if (lastApplicationResults) renderApplicationResults(lastApplicationResults.rows, lastApplicationResults.highlightedColumns, lastApplicationResults.emptyMessage);
});
function clearHeSinPlanMatches() {
  const panel = document.querySelector('#heSinPlanMatchesPanel');
  document.querySelector('#heSinPlanMatchesTable').innerHTML = '';
  document.querySelector('#heSinPlanMatchesTable').hidden = true;
  document.querySelector('#heSinPlanMatchesEmpty').hidden = true;
  panel.hidden = true;
}
function clearHeConPlanMatches() {
  const panel = document.querySelector('#heConPlanMatchesPanel');
  document.querySelector('#heConPlanMatchesTable').innerHTML = '';
  document.querySelector('#heConPlanMatchesTable').hidden = true;
  document.querySelector('#heConPlanMatchesEmpty').hidden = true;
  panel.hidden = true;
}
function clearHePlanificadoMatches() {
  const panel = document.querySelector('#hePlanificadoMatchesPanel');
  document.querySelector('#hePlanificadoMatchesTable').innerHTML = '';
  document.querySelector('#hePlanificadoMatchesTable').hidden = true;
  document.querySelector('#hePlanificadoMatchesEmpty').hidden = true;
  panel.hidden = true;
}
function clearPatchingOpSoftMatches() {
  const panel = document.querySelector('#patchingOpSoftMatchesPanel');
  document.querySelector('#patchingOpSoftMatchesTable').innerHTML = '';
  document.querySelector('#patchingOpSoftMatchesTable').hidden = true;
  document.querySelector('#patchingOpSoftMatchesEmpty').hidden = true;
  panel.hidden = true;
}
function clearKpmgIcartMatches() {
  const panel = document.querySelector('#kpmgIcartMatchesPanel');
  document.querySelector('#kpmgIcartMatchesTable').innerHTML = '';
  document.querySelector('#kpmgIcartMatchesTable').hidden = true;
  document.querySelector('#kpmgIcartMatchesEmpty').hidden = true;
  panel.hidden = true;
}
function clearImpIcartMatches() {
  const panel = document.querySelector('#impIcartMatchesPanel');
  document.querySelector('#impIcartMatchesTable').innerHTML = '';
  document.querySelector('#impIcartMatchesTable').hidden = true;
  document.querySelector('#impIcartMatchesEmpty').hidden = true;
  panel.hidden = true;
}
function clearComplianceSummary() {
  document.querySelector('#complianceSummaryList').innerHTML = '';
  document.querySelector('#complianceSummaryPanel').hidden = true;
}
function countRelatedRecords(applicationRows, records, applicationCodeColumn = 'APM_ApplicationCode') {
  const codes = new Set(applicationRows.map((row) => {
    const codeField = findApplicationField(row, 'digital object code');
    return codeField ? normalizeHeader(row[codeField]) : '';
  }).filter(Boolean));
  const applicationCodeField = records.length ? findApplicationField(records[0], applicationCodeColumn) : null;
  return applicationCodeField
    ? records.filter((row) => codes.has(normalizeHeader(row[applicationCodeField]))).length
    : 0;
}
function findIcartApplicationMatches(applicationRows, records) {
  const codes = [...new Set(applicationRows.map((row) => {
    const codeField = findApplicationField(row, 'digital object code');
    return codeField ? normalizeHeader(row[codeField]) : '';
  }).filter(Boolean))].sort((left, right) => right.length - left.length || left.localeCompare(right));
  const applicationField = records.length
    ? findApplicationField(records[0], 'Application')
    : null;
  if (!applicationField) return [];
  return records.map((row) => {
    const application = normalizeHeader(row[applicationField]);
    const matchingCode = codes.find((code) => application.includes(code));
    return matchingCode ? { row, matchingCode } : null;
  }).filter(Boolean).sort((left, right) => left.matchingCode.localeCompare(right.matchingCode));
}
function findKpmgIcartMatches(applicationRows) {
  return findIcartApplicationMatches(applicationRows, DATOS_AUDITORIA_KPMG_ICART);
}
// Informes de cumplimiento: texto sencillo, unidad y criterio de color para cada análisis.
const COMPLIANCE_REPORTS = [
  { key: 'planificado', short: 'H.E planificado', title: 'Hacking Ético planificado', unit: 'actividades', tone: 'info', historyType: 'H.E planificado a ejecutar', reportId: 'hePlanificadoMatchesPanel', description: 'Pruebas de Hacking Ético ya programadas para tus aplicaciones.', count: (rows) => countRelatedRecords(rows, HE_PLANIFICADO) },
  { key: 'sinPlan', short: 'Vuln. sin plan', title: 'Vulnerabilidades sin plan', unit: 'vulnerabilidades', tone: 'alert', historyType: 'Datos Hacking Etico', reportId: 'heSinPlanMatchesPanel', description: 'Críticas y altas que aún no tienen plan de acción. Son lo más urgente.', count: (rows) => countRelatedRecords(rows, HE_SIN_PLAN) },
  { key: 'conPlan', short: 'Vuln. con plan', title: 'Vulnerabilidades con plan', unit: 'vulnerabilidades', tone: 'warn', historyType: 'Datos patching', reportId: 'heConPlanMatchesPanel', description: 'Críticas y altas que ya tienen un plan de acción en seguimiento.', count: (rows) => countRelatedRecords(rows, HE_CON_PLAN) },
  { key: 'patching', short: 'Patching', title: 'Patching en curso', unit: 'servidores', tone: 'warn', historyType: 'Patching Program OP Soft', reportId: 'patchingOpSoftMatchesPanel', description: 'Servidores con parches o vulnerabilidades abiertas del programa Patching OP Soft.', count: (rows) => countRelatedRecords(rows, DATOS_PATCHING_OP_SOFT, 'APM Code') },
  { key: 'kpmg', short: 'Audit. KPMG', title: 'Auditoría KPMG', unit: 'tickets', tone: 'warn', historyType: 'Auditoria KPMG ICART', reportId: 'kpmgIcartMatchesPanel', description: 'Tickets de la auditoría externa KPMG sobre controles ICART.', count: (rows) => findKpmgIcartMatches(rows).length },
  { key: 'imp', short: 'Audit. IMP', title: 'Auditoría IMP', unit: 'tickets', tone: 'warn', historyType: 'Auditoria IMP ICART', reportId: 'impIcartMatchesPanel', description: 'Tickets de la auditoría IMP sobre controles ICART.', count: (rows) => findIcartApplicationMatches(rows, DATOS_AUDITORIA_IMP_ICART).length },
  { key: 'pne', short: 'PNE', title: 'Usuarios PNE A2A Robot', unit: 'usuarios', tone: 'warn', historyType: 'PNE A2A Robot', reportId: 'pneUsuarioMatchesPanel', description: 'Usuarios PNE de tus aplicaciones que aún no están regularizados.', count: (rows) => findPneUsuarioMatches(rows).length }
];
const SUMMARY_TONE_LABELS = { alert: 'Requiere acción', warn: 'Para revisar', info: 'Informativo' };
function latestLoadLabel(historyType) {
  const latest = Historico_cargas.filter((record) => record['Tipo de información'] === historyType).reduce((found, record) => {
    const date = new Date(record['Fecha ultima carga']);
    return !Number.isNaN(date.getTime()) && (!found || date > found) ? date : found;
  }, null);
  return latest ? formatReportValue(latest) : 'Sin cargas';
}
function summaryCard({ title, count, unit, description, tone = 'neutral', chip, historyType, reportId }) {
  const hasDetail = reportId && count > 0 && document.getElementById(reportId);
  const toneClass = tone === 'neutral' || tone === 'info' ? tone : (count > 0 ? tone : 'ok');
  const chipText = chip || (tone === 'neutral' ? '' : count === 0 ? 'Sin pendientes' : SUMMARY_TONE_LABELS[tone]);
  return `<article class="summary-card ${toneClass}">
    <div class="summary-card-top"><h3>${escapeHtml(title)}</h3>${chipText ? `<span class="summary-chip">${escapeHtml(chipText)}</span>` : ''}</div>
    <div class="summary-number">${count.toLocaleString('es-CL')} <small>${escapeHtml(count === 1 ? (unit === 'aplicaciones' ? 'aplicación' : unit.replace(/(es|s)$/, '')) : unit)}</small></div>
    <p>${escapeHtml(description)}</p>
    <div class="summary-card-foot"><span>${historyType ? `Datos al ${escapeHtml(latestLoadLabel(historyType))}` : ''}</span>${hasDetail ? `<a class="compliance-summary-link" href="#${escapeHtml(reportId)}">Ver detalle ↓</a>` : ''}</div>
  </article>`;
}
function renderComplianceSummary(applicationRows) {
  const scoped = isScopedUser();
  const cargoCards = scoped
    ? NOMINA_FIELDS.map(({ cargo }) => ({ cargo, count: applicationRows.filter((row) => userCargosForRow(row).includes(cargo)).length }))
      .filter(({ count }) => count > 0)
      .map(({ cargo, count }) => summaryCard({ title: `Como ${cargo}`, count, unit: 'aplicaciones', description: `Aplicaciones donde figuras como ${cargo}.` }))
    : [];
  const cards = [
    summaryCard({ title: scoped ? 'Mis aplicaciones' : 'Aplicaciones', count: applicationRows.length, unit: 'aplicaciones', description: scoped ? 'Aplicaciones activas que tienes a cargo.' : 'Aplicaciones que cumplen la búsqueda.', historyType: 'Datos de APM', reportId: 'applicationsReportPanel' }),
    ...cargoCards,
    ...COMPLIANCE_REPORTS.map((report) => summaryCard({ ...report, count: report.count(applicationRows) })),
    ...(scoped ? [summaryCard({ title: 'Auditoría interna', count: internalAuditRows(currentUser.name).tasks.filter((row) => !normalizeHeader(row.Estado).startsWith('complet')).length, unit: 'tareas', tone: 'warn', historyType: 'Auditoria Interna', reportId: 'internalAuditPanel', description: 'Tareas sin completar donde aparece tu nombre.' })] : [])
  ];
  document.querySelector('#complianceSummaryIntro').textContent = scoped
    ? `Estado de los análisis de ${applicationRows.length === 1 ? 'tu aplicación' : `tus ${applicationRows.length} aplicaciones`}. El cero significa que no tienes pendientes.`
    : `Estado de los análisis de ${applicationRows.length} ${applicationRows.length === 1 ? 'aplicación' : 'aplicaciones'}. El cero significa que no hay pendientes.`;
  document.querySelector('#complianceSummaryList').innerHTML = cards.join('');
  document.querySelector('#complianceSummaryPanel').hidden = false;
}
function renderHeSinPlanMatches(applicationRows) {
  const panel = document.querySelector('#heSinPlanMatchesPanel');
  const status = document.querySelector('#heSinPlanMatchesEmpty');
  const table = document.querySelector('#heSinPlanMatchesTable');
  const codes = new Set(applicationRows.map((row) => {
    const codeField = findApplicationField(row, 'digital object code');
    return codeField ? normalizeHeader(row[codeField]) : '';
  }).filter(Boolean));
  const applicationCodeField = HE_SIN_PLAN.length ? findApplicationField(HE_SIN_PLAN[0], 'APM_ApplicationCode') : null;
  const matchingRows = applicationCodeField
    ? HE_SIN_PLAN.filter((row) => codes.has(normalizeHeader(row[applicationCodeField])))
    : [];
  const groupedRows = applicationCodeField
    ? [...matchingRows].sort((left, right) => normalizeHeader(left[applicationCodeField]).localeCompare(normalizeHeader(right[applicationCodeField])))
    : matchingRows;
  const columns = [...new Set(HE_SIN_PLAN.flatMap((row) => Object.keys(row)))];
  const orderedColumns = HE_SIN_PLAN_FIELDS.filter((field) => columns.some((column) => normalizeHeader(column) === normalizeHeader(field)))
    .concat(columns.filter((column) => !HE_SIN_PLAN_FIELDS.some((field) => normalizeHeader(column) === normalizeHeader(field))))
    .filter((column) => normalizeHeader(column) !== 'sys id team');
  panel.hidden = false;
  document.querySelector('#heSinPlanMatchesSummary').textContent = `${codes.size} código(s) único(s) consultado(s) · ${matchingRows.length} registro(s) HE encontrados.`;
  if (!matchingRows.length) {
    table.innerHTML = '';
    table.hidden = true;
    status.textContent = '✔ Sin vulnerabilidades sin plan de acción en estas aplicaciones.';
    status.hidden = false;
    return;
  }
  status.hidden = true;
  renderApmTable(table, groupedRows, orderedColumns, ['APM_ApplicationCode']);
}
function renderHeConPlanMatches(applicationRows) {
  const panel = document.querySelector('#heConPlanMatchesPanel');
  const status = document.querySelector('#heConPlanMatchesEmpty');
  const table = document.querySelector('#heConPlanMatchesTable');
  const codes = new Set(applicationRows.map((row) => {
    const codeField = findApplicationField(row, 'digital object code');
    return codeField ? normalizeHeader(row[codeField]) : '';
  }).filter(Boolean));
  const applicationCodeField = HE_CON_PLAN.length ? findApplicationField(HE_CON_PLAN[0], 'APM_ApplicationCode') : null;
  const matchingRows = applicationCodeField
    ? HE_CON_PLAN.filter((row) => codes.has(normalizeHeader(row[applicationCodeField])))
    : [];
  const groupedRows = applicationCodeField
    ? [...matchingRows].sort((left, right) => normalizeHeader(left[applicationCodeField]).localeCompare(normalizeHeader(right[applicationCodeField])))
    : matchingRows;
  const columns = [...new Set(HE_CON_PLAN.flatMap((row) => Object.keys(row)))];
  const orderedColumns = HE_CON_PLAN_FIELDS.filter((field) => columns.some((column) => normalizeHeader(column) === normalizeHeader(field)))
    .concat(columns.filter((column) => !HE_CON_PLAN_FIELDS.some((field) => normalizeHeader(column) === normalizeHeader(field))))
    .filter((column) => normalizeHeader(column) !== 'sys id team');
  panel.hidden = false;
  document.querySelector('#heConPlanMatchesSummary').textContent = `${codes.size} código(s) único(s) consultado(s) · ${matchingRows.length} registro(s) HE encontrados.`;
  if (!matchingRows.length) {
    table.innerHTML = '';
    table.hidden = true;
    status.textContent = '✔ Sin vulnerabilidades con plan de acción en estas aplicaciones.';
    status.hidden = false;
    return;
  }
  status.hidden = true;
  renderApmTable(table, groupedRows, orderedColumns, ['APM_ApplicationCode']);
}
function renderHePlanificadoMatches(applicationRows) {
  const panel = document.querySelector('#hePlanificadoMatchesPanel');
  const status = document.querySelector('#hePlanificadoMatchesEmpty');
  const table = document.querySelector('#hePlanificadoMatchesTable');
  const codes = new Set(applicationRows.map((row) => {
    const codeField = findApplicationField(row, 'digital object code');
    return codeField ? normalizeHeader(row[codeField]) : '';
  }).filter(Boolean));
  const applicationCodeField = HE_PLANIFICADO.length ? findApplicationField(HE_PLANIFICADO[0], 'APM_ApplicationCode') : null;
  const matchingRows = applicationCodeField
    ? HE_PLANIFICADO.filter((row) => codes.has(normalizeHeader(row[applicationCodeField])))
    : [];
  const groupedRows = applicationCodeField
    ? [...matchingRows].sort((left, right) => normalizeHeader(left[applicationCodeField]).localeCompare(normalizeHeader(right[applicationCodeField])))
    : matchingRows;
  const columns = [...new Set(HE_PLANIFICADO.flatMap((row) => Object.keys(row)))];
  const orderedColumns = HE_PLANIFICADO_FIELDS.filter((field) => columns.some((column) => normalizeHeader(column) === normalizeHeader(field)))
    .concat(columns.filter((column) => !HE_PLANIFICADO_FIELDS.some((field) => normalizeHeader(column) === normalizeHeader(field))))
    .filter((column) => normalizeHeader(column) !== 'sys id team');
  panel.hidden = false;
  document.querySelector('#hePlanificadoMatchesSummary').textContent = `${codes.size} código(s) único(s) consultado(s) · ${matchingRows.length} registro(s) encontrados.`;
  if (!matchingRows.length) {
    table.innerHTML = '';
    table.hidden = true;
    status.textContent = 'No hay Hacking Ético planificado para estas aplicaciones.';
    status.hidden = false;
    return;
  }
  status.hidden = true;
  renderApmTable(table, groupedRows, orderedColumns, ['APM_ApplicationCode']);
}
function renderPatchingOpSoftMatches(applicationRows) {
  const panel = document.querySelector('#patchingOpSoftMatchesPanel');
  const status = document.querySelector('#patchingOpSoftMatchesEmpty');
  const table = document.querySelector('#patchingOpSoftMatchesTable');
  const codes = new Set(applicationRows.map((row) => {
    const codeField = findApplicationField(row, 'digital object code');
    return codeField ? normalizeHeader(row[codeField]) : '';
  }).filter(Boolean));
  const applicationCodeField = DATOS_PATCHING_OP_SOFT.length ? findApplicationField(DATOS_PATCHING_OP_SOFT[0], 'APM Code') : null;
  const matchingRows = applicationCodeField
    ? DATOS_PATCHING_OP_SOFT.filter((row) => codes.has(normalizeHeader(row[applicationCodeField])))
    : [];
  const groupedRows = applicationCodeField
    ? [...matchingRows].sort((left, right) => normalizeHeader(left[applicationCodeField]).localeCompare(normalizeHeader(right[applicationCodeField])))
    : matchingRows;
  const columns = [...new Set(DATOS_PATCHING_OP_SOFT.flatMap((row) => Object.keys(row)))];
  const orderedColumns = DATOS_PATCHING_OP_SOFT_FIELDS.filter((field) => columns.some((column) => normalizeHeader(column) === normalizeHeader(field)))
    .concat(columns.filter((column) => !DATOS_PATCHING_OP_SOFT_FIELDS.some((field) => normalizeHeader(column) === normalizeHeader(field))));
  panel.hidden = false;
  document.querySelector('#patchingOpSoftMatchesSummary').textContent = `${codes.size} código(s) único(s) consultado(s) · ${matchingRows.length} registro(s) encontrados.`;
  if (!matchingRows.length) {
    table.innerHTML = '';
    table.hidden = true;
    status.textContent = '✔ Sin servidores en el programa de Patching para estas aplicaciones.';
    status.hidden = false;
    return;
  }
  status.hidden = true;
  renderApmTable(table, groupedRows, orderedColumns, ['APM Code']);
}
function renderKpmgIcartMatches(applicationRows) {
  const panel = document.querySelector('#kpmgIcartMatchesPanel');
  const status = document.querySelector('#kpmgIcartMatchesEmpty');
  const table = document.querySelector('#kpmgIcartMatchesTable');
  const codes = new Set(applicationRows.map((row) => {
    const codeField = findApplicationField(row, 'digital object code');
    return codeField ? normalizeHeader(row[codeField]) : '';
  }).filter(Boolean));
  const groupedMatches = findKpmgIcartMatches(applicationRows);
  const matchedRows = groupedMatches.map(({ row }) => row);
  const columns = [...new Set(DATOS_AUDITORIA_KPMG_ICART.flatMap((row) => Object.keys(row)))];
  const orderedColumns = DATOS_AUDITORIA_KPMG_ICART_FIELDS.filter((field) => columns.some((column) => normalizeHeader(column) === normalizeHeader(field)))
    .concat(columns.filter((column) => !DATOS_AUDITORIA_KPMG_ICART_FIELDS.some((field) => normalizeHeader(column) === normalizeHeader(field))))
    .filter((column) => normalizeHeader(column) !== 'additional comments');
  panel.hidden = false;
  document.querySelector('#kpmgIcartMatchesSummary').textContent = `${codes.size} código(s) único(s) consultado(s) · ${matchedRows.length} registro(s) encontrados.`;
  if (!matchedRows.length) {
    table.innerHTML = '';
    table.hidden = true;
    status.textContent = '✔ Sin tickets de la auditoría KPMG para estas aplicaciones.';
    status.hidden = false;
    return;
  }
  status.hidden = true;
  renderApmTable(table, matchedRows, orderedColumns, ['Application']);
}
function renderImpIcartMatches(applicationRows) {
  const panel = document.querySelector('#impIcartMatchesPanel');
  const status = document.querySelector('#impIcartMatchesEmpty');
  const table = document.querySelector('#impIcartMatchesTable');
  const codes = new Set(applicationRows.map((row) => {
    const codeField = findApplicationField(row, 'digital object code');
    return codeField ? normalizeHeader(row[codeField]) : '';
  }).filter(Boolean));
  const groupedMatches = findIcartApplicationMatches(applicationRows, DATOS_AUDITORIA_IMP_ICART);
  const matchedRows = groupedMatches.map(({ row }) => row);
  const columns = [...new Set(DATOS_AUDITORIA_IMP_ICART.flatMap((row) => Object.keys(row)))];
  const orderedColumns = DATOS_AUDITORIA_IMP_ICART_FIELDS.filter((field) => columns.some((column) => normalizeHeader(column) === normalizeHeader(field)))
    .concat(columns.filter((column) => !DATOS_AUDITORIA_IMP_ICART_FIELDS.some((field) => normalizeHeader(column) === normalizeHeader(field))))
    .filter((column) => normalizeHeader(column) !== 'additional comments');
  panel.hidden = false;
  document.querySelector('#impIcartMatchesSummary').textContent = `${codes.size} código(s) único(s) consultado(s) · ${matchedRows.length} registro(s) encontrados.`;
  if (!matchedRows.length) {
    table.innerHTML = '';
    table.hidden = true;
    status.textContent = '✔ Sin tickets de la auditoría IMP para estas aplicaciones.';
    status.hidden = false;
    return;
  }
  status.hidden = true;
  renderApmTable(table, matchedRows, orderedColumns, ['Application']);
}
const PNE_EXCLUDED_STATUSES = ['deleted', 'compliant'];
// Registros PNE_USUARIO de los códigos consultados, sin STATUS Deleted/Compliant y agrupados por APM CODE.
function findPneUsuarioMatches(applicationRows) {
  const codes = new Set(applicationRows.map((row) => {
    const codeField = findApplicationField(row, 'digital object code');
    return codeField ? normalizeHeader(row[codeField]) : '';
  }).filter(Boolean));
  return PNE_USUARIO
    .filter((row) => codes.has(normalizeHeader(row['APM CODE'])) && !PNE_EXCLUDED_STATUSES.includes(normalizeHeader(row.STATUS)))
    .sort((left, right) => normalizeHeader(left['APM CODE']).localeCompare(normalizeHeader(right['APM CODE'])));
}
function clearPneUsuarioMatches() {
  document.querySelector('#pneUsuarioMatchesTable').innerHTML = '';
  document.querySelector('#pneUsuarioMatchesTable').hidden = true;
  document.querySelector('#pneUsuarioMatchesEmpty').hidden = true;
  document.querySelector('#pneUsuarioMatchesPanel').hidden = true;
}
function renderPneUsuarioMatches(applicationRows) {
  const panel = document.querySelector('#pneUsuarioMatchesPanel');
  const status = document.querySelector('#pneUsuarioMatchesEmpty');
  const table = document.querySelector('#pneUsuarioMatchesTable');
  const codes = new Set(applicationRows.map((row) => {
    const codeField = findApplicationField(row, 'digital object code');
    return codeField ? normalizeHeader(row[codeField]) : '';
  }).filter(Boolean));
  const matchingRows = findPneUsuarioMatches(applicationRows);
  panel.hidden = false;
  document.querySelector('#pneUsuarioMatchesSummary').textContent = `${codes.size} código(s) único(s) consultado(s) · ${matchingRows.length} registro(s) encontrados.`;
  if (!matchingRows.length) {
    table.innerHTML = '';
    table.hidden = true;
    status.textContent = '✔ Sin usuarios PNE pendientes en estas aplicaciones.';
    status.hidden = false;
    return;
  }
  status.hidden = true;
  renderApmTable(table, matchingRows, PNE_USUARIO_FIELDS, ['APM CODE', 'STATUS']);
}
function clearApplicationResults() {
  const table = document.querySelector('#applicationsResultsTable');
  table.innerHTML = '';
  table.hidden = true;
  document.querySelector('#applicationsEmpty').hidden = true;
  document.querySelector('#applicationsCount').textContent = '0 aplicaciones encontradas';
  table.closest('.panel.results').hidden = true;
  clearComplianceSummary();
  clearHePlanificadoMatches();
  clearHeConPlanMatches();
  clearHeSinPlanMatches();
  clearPatchingOpSoftMatches();
  clearKpmgIcartMatches();
  clearImpIcartMatches();
  clearPneUsuarioMatches();
}
const EXCLUDED_APPLICATION_STATES = ['retired', 'cancelled'];
const EXCLUDED_MANAGED_BY = 'bsn initiative managed by bsn';
function isExcludedApplication(row) {
  const stateColumn = findApplicationField(row, 'estado');
  const managedByColumn = findApplicationField(row, 'managed by');
  return (stateColumn && EXCLUDED_APPLICATION_STATES.includes(normalizeHeader(row[stateColumn])))
    || (managedByColumn && normalizeHeader(row[managedByColumn]) === EXCLUDED_MANAGED_BY);
}
function searchApplications() {
  const textFilters = [...document.querySelectorAll('#applicationFilters [data-filter]')]
    .map((input) => ({ field: input.dataset.filter, value: normalizeHeader(input.value) }))
    .filter((filter) => filter.value);
  const selectedCountry = normalizeHeader(document.querySelector('#filterCountry').value);
  if (!textFilters.length && !selectedCountry && !isScopedUser()) {
    clearApplicationResults();
    const resultsPanel = document.querySelector('#applicationsResultsTable').closest('.panel.results');
    resultsPanel.hidden = false;
    document.querySelector('#applicationsEmpty').textContent = 'Ingresa un criterio de busqueda';
    document.querySelector('#applicationsEmpty').hidden = false;
    return;
  }
  const highlightedColumns = DATO_APM.length
    ? textFilters.map(({ field }) => findApplicationField(DATO_APM[0], field)).filter(Boolean)
    : [];
  const countryColumn = DATO_APM.length && selectedCountry ? findApplicationField(DATO_APM[0], 'country') : null;
  if (countryColumn) highlightedColumns.push(countryColumn);
  const results = scopeApplicationRows(DATO_APM).filter((row) => !isExcludedApplication(row) && textFilters.every(({ field, value }) => {
    const column = findApplicationField(row, field);
    return column && normalizeHeader(row[column]).includes(value);
  }) && matchesCountryFilter(row[findApplicationField(row, 'country')], selectedCountry))
    .map((row) => (isScopedUser() ? { 'Mi cargo': userCargosForRow(row).join(' y '), ...row } : row));
  renderApplicationResults(results, highlightedColumns, selectedCountry ? 'Sin registros para la selección.' : isScopedUser() ? 'No figuras como System Manager ni Digital Enabler en ninguna aplicación activa.' : null);
  if (results.length) {
    renderHePlanificadoMatches(results);
    renderHeConPlanMatches(results);
    renderHeSinPlanMatches(results);
    renderPatchingOpSoftMatches(results);
    renderKpmgIcartMatches(results);
    renderImpIcartMatches(results);
    renderPneUsuarioMatches(results);
  } else {
    clearComplianceSummary();
    clearHePlanificadoMatches();
    clearHeConPlanMatches();
    clearHeSinPlanMatches();
    clearPatchingOpSoftMatches();
    clearKpmgIcartMatches();
    clearImpIcartMatches();
    clearPneUsuarioMatches();
  }
  if (results.length) renderComplianceSummary(results);
}
document.querySelectorAll('[data-clear]').forEach((button) => button.addEventListener('click', () => { document.querySelectorAll(`#${button.dataset.clear} input`).forEach((input) => { input.value = ''; }); showToast('Filtros limpiados'); }));
document.querySelector('#searchApplicationsButton').addEventListener('click', async () => {
  await internalTablesReady;
  searchApplications();
});
document.querySelector('#clearApplicationFilters').addEventListener('click', async () => {
  document.querySelectorAll('#applicationFilters input').forEach((input) => { input.value = ''; });
  document.querySelector('#filterCountry').value = '';
  clearApplicationResults();
  if (isScopedUser()) {
    await internalTablesReady;
    searchApplications();
  }
});
// Auditoría interna: detalle completo del Excel. System DU-DE ve solo las filas donde aparece su nombre.
const INTERNAL_AUDIT_PEOPLE = [
  { header: 'Responsable / System Manager', cargo: 'System Manager' },
  { header: 'Digital Enabler', cargo: 'Digital Enabler' },
  { header: 'Data Owner', cargo: 'Data Owner' }
];
// ICT trabaja solo; ICT/BSN es una tarea compartida con apoyo.
const INTERNAL_AUDIT_ASSIGNMENTS = { ict: 'Independiente', 'ict/bsn': 'Compartida con apoyo' };
const INTERNAL_AUDIT_LABELS = { 'Código Auditoría': 'Auditoría', 'Asignación': 'ICT/BSN', 'Due Date': 'Vencimiento' };
const INTERNAL_AUDIT_FIRST_COLUMNS = ['País', 'Código Auditoría', 'Plan', 'Code APM', 'Nombre APM', 'Asignación', 'Estado', 'Due Date'];
function internalAuditCargos(row, name) {
  const person = normalizeHeader(name);
  return person ? INTERNAL_AUDIT_PEOPLE.filter(({ header }) => normalizeHeader(row[header]) === person).map(({ cargo }) => cargo) : [];
}
function internalAuditPlanKey(row) { return [row['País'], row['Código Auditoría'], row.Plan].join('|'); }
// Tareas de una persona y los planes a los que pertenecen. Sin persona, devuelve todo.
function internalAuditRows(name) {
  const rows = internalTables.get('DATOS_AUDITORIA_INTERNA') || [];
  const byType = (type) => rows.filter((row) => row.Tipo === type);
  if (name === null) return { tasks: byType('Tarea'), plans: byType('Plan'), recommendations: byType('Recomendación') };
  const tasks = byType('Tarea').filter((row) => internalAuditCargos(row, name).length);
  const keys = new Set(tasks.map(internalAuditPlanKey));
  return { tasks, plans: byType('Plan').filter((row) => keys.has(internalAuditPlanKey(row))), recommendations: [] };
}
function internalAuditTable(rows, name = null) {
  const today = new Date().toLocaleDateString('sv-SE');
  const all = [...new Set(rows.flatMap((row) => Object.keys(row)))].filter((column) => column !== 'Tipo');
  const columns = [...INTERNAL_AUDIT_FIRST_COLUMNS.filter((column) => all.includes(column)), ...all.filter((column) => !INTERNAL_AUDIT_FIRST_COLUMNS.includes(column))];
  const cell = (row, column) => {
    const text = escapeHtml(formatReportValue(row[column]));
    if (column === 'Asignación') {
      const note = INTERNAL_AUDIT_ASSIGNMENTS[normalizeHeader(row[column])];
      return `${text}${note ? `<small>${note}</small>` : ''}`;
    }
    const state = normalizeHeader(row.Estado);
    if (column === 'Estado' && state) return `<span class="tag ${state.startsWith('complet') ? 'green' : 'amber'}">${text}</span>`;
    if (column === 'Due Date' && row[column] && !state.startsWith('complet') && String(row[column]) < today) return `${text}<small class="late">Vencida</small>`;
    return text;
  };
  const head = [name ? '<th>Cargo</th>' : '', ...columns.map((column) => `<th>${escapeHtml(INTERNAL_AUDIT_LABELS[column] || column)}</th>`)].join('');
  const body = rows.map((row) => `<tr>${name ? `<td>${escapeHtml(internalAuditCargos(row, name).join(' y '))}</td>` : ''}${columns.map((column) => `<td>${cell(row, column)}</td>`).join('')}</tr>`).join('');
  return `<table class="audit-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}
function renderInternalAuditDetail() {
  const scoped = isScopedUser();
  const select = document.querySelector('#internalAuditPerson');
  const everything = internalAuditRows(null);
  document.querySelector('#internalAuditFilter').hidden = scoped || !everything.tasks.length;
  if (!scoped) {
    const people = new Map();
    everything.tasks.forEach((row) => INTERNAL_AUDIT_PEOPLE.forEach(({ header }) => {
      const name = String(row[header] ?? '').trim().replace(/\s+/g, ' ');
      if (name && !people.has(normalizeHeader(name))) people.set(normalizeHeader(name), name);
    }));
    const selected = people.has(select.value) ? select.value : '';
    select.innerHTML = '<option value="">Todas las personas</option>' + [...people].sort(([a], [b]) => a.localeCompare(b, 'es')).map(([key, name]) => `<option value="${escapeHtml(key)}">${escapeHtml(name)}</option>`).join('');
    select.value = selected;
  } else select.innerHTML = '';
  const name = scoped ? String(currentUser.name || '-') : select.value || null;
  const { tasks, plans, recommendations } = internalAuditRows(name);
  const count = (test) => tasks.filter(test).length;
  const assigned = (value) => count((row) => normalizeHeader(row['Asignación']) === value);
  const done = count((row) => normalizeHeader(row.Estado).startsWith('complet'));
  const approval = count((row) => normalizeHeader(row.Estado).includes('aprobacion'));
  document.querySelector('#internalAuditSummary').textContent = tasks.length
    ? `${tasks.length} ${tasks.length === 1 ? 'tarea' : 'tareas'}: ${done} completadas, ${approval} en aprobación del auditor y ${tasks.length - done - approval} en curso · ${assigned('ict')} de ICT (independientes), ${assigned('ict/bsn')} de ICT/BSN (compartidas con apoyo) y ${assigned('bsn')} de BSN`
    : '';
  const status = document.querySelector('#internalAuditEmpty');
  status.hidden = tasks.length > 0;
  status.textContent = !everything.tasks.length ? 'Todavía no se ha cargado el Excel de auditoría interna.' : 'No tienes tareas de auditoría interna asignadas a tu nombre.';
  const show = (id, rows, html) => {
    document.querySelector(`#${id}Title`).hidden = !rows.length;
    document.querySelector(`#${id}Table`).hidden = !rows.length;
    document.querySelector(`#${id}Table`).innerHTML = rows.length ? html : '';
  };
  show('internalAuditTasks', tasks, internalAuditTable(tasks, name));
  show('internalAuditPlans', plans, internalAuditTable(plans));
  show('internalAuditRecommendations', recommendations, internalAuditTable(recommendations));
  document.querySelector('#internalAuditPanel').hidden = false;
}
document.querySelector('#internalAuditPerson').addEventListener('change', renderInternalAuditDetail);
document.querySelectorAll('#applicationFilters input, #filterCountry').forEach((field) => field.addEventListener('keydown', async (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    await internalTablesReady;
    searchApplications();
  }
}));
