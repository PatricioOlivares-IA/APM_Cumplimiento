const RANKING_SOURCES = [
  { table: 'HE_SIN_PLAN', field: 'APM_ApplicationCode', label: 'H.E sin plan', hide: ['sys id team'] },
  { table: 'HE_CON_PLAN', field: 'APM_ApplicationCode', label: 'H.E con plan', hide: ['sys id team'] },
  { table: 'HE_PLANIFICADO', field: 'APM_ApplicationCode', label: 'H.E planificado ejecutar', hide: ['sys id team'] },
  { table: 'DATOS_PATCHING_OP_SOFT', field: 'APM Code', label: 'Patching Program en curso (n° serv)' },
  { table: 'DATOS_AUDITORIA_KPMG_ICART', field: 'Application', contains: true, label: 'N° ticket Audit KPMG', hide: ['additional comments'] },
  { table: 'DATOS_AUDITORIA_IMP_ICART', field: 'Application', contains: true, label: 'N° ticket Audit IMP', hide: ['additional comments'] },
  { table: 'PNE_USUARIO', field: 'APM CODE', label: 'PNE A2A Robot', highlight: ['STATUS'], include: (row) => !['deleted', 'compliant'].includes(normalizeHeader(row.STATUS)) }
];
const RANKING_CONFIGS = {
  systemManager: {
    groupField: 'system manager',
    groupColumn: 'System Manager',
    groupLabel: 'System Manager',
    emptyGroup: '(Sin System Manager)',
    groupKey: (value) => {
      const name = String(value ?? '').trim().replace(/\s+/g, ' ');
      return name ? { key: name.toLowerCase(), name } : null;
    },
    ids: { panel: 'rankingSystemManagerPanel', message: 'rankingSystemManagerMessage', table: 'rankingSystemManagerTable', unmatched: 'rankingUnmatched', summary: 'rankingSystemManagerSummary' }
  },
  country: {
    groupField: 'country',
    groupColumn: 'Country',
    groupLabel: 'Country',
    emptyGroup: '(Sin Country)',
    // Igual que el combo Country: los países compuestos se agrupan en "Regional".
    groupKey: (value) => {
      const name = String(value ?? '').trim().replace(/\s+/g, ' ');
      if (!name) return null;
      if (esRegional(name)) return { key: REGIONAL_OPTION, name: 'Regional' };
      return { key: normalizeHeader(name), name };
    },
    ids: { panel: 'rankingCountryPanel', message: 'rankingCountryMessage', table: 'rankingCountryTable', unmatched: 'rankingCountryUnmatched', summary: 'rankingCountrySummary' }
  }
};
function computeRanking(config) {
  const emptyTables = [];
  const allApmRows = scopeApplicationRows(internalTables.get('DATO_APM') || []);
  if (!allApmRows.length) return { missing: [isScopedUser() ? 'DATO_APM (no hay aplicaciones asociadas a tu usuario)' : 'DATO_APM'] };
  const apmRows = allApmRows.filter((row) => !isExcludedApplication(row));
  if (!apmRows.length) return { missing: ['DATO_APM (todas las aplicaciones están excluidas)'] };
  const codeField = findExactField(apmRows[0], 'digital object code') || findApplicationField(apmRows[0], 'digital object code');
  const groupField = findExactField(apmRows[0], config.groupField) || findApplicationField(apmRows[0], config.groupField);
  if (!codeField || !groupField) return { missing: [`DATO_APM (falta la columna ${!codeField ? 'Digital Object Code' : config.groupColumn})`] };

  const groupCodes = new Map();
  const knownCodes = new Set();
  apmRows.forEach((row) => {
    const code = normalizeApmCode(row[codeField]);
    const group = config.groupKey(row[groupField]) || { key: '\u0000empty', name: config.emptyGroup };
    if (!groupCodes.has(group.key)) groupCodes.set(group.key, { name: group.name, codes: new Set() });
    if (!code) return;
    groupCodes.get(group.key).codes.add(code);
    knownCodes.add(code);
  });

  const sortedCodes = [...knownCodes].sort((a, b) => b.length - a.length || a.localeCompare(b));
  const countsByTable = [];
  const unmatched = RANKING_SOURCES.map(() => 0);
  RANKING_SOURCES.forEach(({ table, field, contains, include }, index) => {
    const allRows = internalTables.get(table) || [];
    const rows = include ? allRows.filter(include) : allRows;
    const keyField = rows.length ? (findExactField(rows[0], field) || findApplicationField(rows[0], field)) : null;
    const counts = new Map();
    if (!allRows.length) emptyTables.push(table);
    if (keyField && contains) {
      // El campo Application trae texto libre que incluye el código APM: se busca el código más largo contenido.
      const cache = new Map();
      rows.forEach((row) => {
        const text = normalizeApmCode(row[keyField]);
        if (!text) return;
        if (!cache.has(text)) cache.set(text, findContainedCode(text, sortedCodes));
        const code = cache.get(text);
        if (code) counts.set(code, (counts.get(code) || 0) + 1);
        else unmatched[index] += 1;
      });
    } else if (keyField) {
      rows.forEach((row) => {
        const code = normalizeApmCode(row[keyField]);
        if (!code) return;
        counts.set(code, (counts.get(code) || 0) + 1);
        if (!knownCodes.has(code)) unmatched[index] += 1;
      });
    }
    countsByTable.push({ counts, hasField: !rows.length || Boolean(keyField) });
  });

  const ranking = [...groupCodes.values()].map(({ name, codes }) => {
    const breakdown = countsByTable.map(({ counts }) => {
      let sum = 0;
      codes.forEach((code) => { sum += counts.get(code) || 0; });
      return sum;
    });
    return { name, breakdown, apmCount: codes.size, total: breakdown.reduce((a, b) => a + b, 0) };
  }).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'es'));
  const missingFields = RANKING_SOURCES.filter((source, index) => !countsByTable[index].hasField).map(({ table, field }) => `${table} (${field})`);
  return { ranking, unmatched, missingFields, emptyTables };
}
async function renderRanking(config) {
  await internalTablesReady;
  Object.values(RANKING_CONFIGS).forEach((item) => { document.getElementById(item.ids.panel).hidden = item !== config; });
  const panel = document.getElementById(config.ids.panel);
  const message = document.getElementById(config.ids.message);
  const table = document.getElementById(config.ids.table);
  const unmatchedNote = document.getElementById(config.ids.unmatched);
  const summary = document.getElementById(config.ids.summary);
  panel.hidden = false;
  table.hidden = true;
  table.innerHTML = '';
  unmatchedNote.hidden = true;
  const result = computeRanking(config);
  if (result.missing) {
    summary.textContent = 'No se puede generar el ranking.';
    message.className = 'load-status error';
    message.textContent = `Faltan datos cargados en: ${result.missing.join(', ')}.`;
    message.hidden = false;
    return;
  }
  const { ranking, unmatched, missingFields, emptyTables } = result;
  const headers = ['Posición', config.groupColumn, 'N° APM a cargo', 'Total de tareas', ...RANKING_SOURCES.map(({ label }) => label)];
  summary.textContent = `${ranking.length} ${config.groupLabel}(s) · ${ranking.reduce((a, r) => a + r.total, 0)} registro(s) asignados.`;
  const bodyRows = ranking.map((row, index) => `<tr><td>${index + 1}</td><td>${escapeHtml(row.name)}</td><td style="background:#f3f4f6">${row.apmCount}</td><td style="background:#fff8d6"><strong>${row.total}</strong></td>${row.breakdown.map((value) => `<td>${value}</td>`).join('')}</tr>`);
  const columnTotals = RANKING_SOURCES.map((source, index) => ranking.reduce((sum, row) => sum + row.breakdown[index], 0));
  const apmTotal = ranking.reduce((sum, row) => sum + row.apmCount, 0);
  const tasksTotal = ranking.reduce((sum, row) => sum + row.total, 0);
  bodyRows.push(`<tr style="border-top:2px solid var(--line, #d7dde5)"><td></td><td><strong>Total</strong></td><td style="background:#f3f4f6"><strong>${apmTotal}</strong></td><td style="background:#fff8d6"><strong>${tasksTotal}</strong></td>${columnTotals.map((value) => `<td><strong>${value}</strong></td>`).join('')}</tr>`);
  table.innerHTML = `<table><thead><tr>${headers.map((header) => `<th${header === 'N° APM a cargo' ? ' style="background:#f3f4f6"' : header === 'Total de tareas' ? ' style="background:#fff8d6"' : ''}>${escapeHtml(header)}${header === 'Total de tareas' ? '<br><small style="font-size:10px;font-weight:400">Orden descendente <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true" style="vertical-align:middle"><path d="M5 1v7M2 5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></small>' : ''}</th>`).join('')}</tr></thead><tbody>${bodyRows.join('')}</tbody></table>`;
  table.hidden = false;
  const notes = [];
  if (emptyTables.length) notes.push(`Tablas sin datos (no incluidas en el cálculo): ${emptyTables.join(', ')}.`);
  if (missingFields.length) notes.push(`No se encontró la columna clave en: ${missingFields.join(', ')}. Esas tablas aportan 0.`);
  if (notes.length) {
    message.className = 'load-status';
    message.textContent = notes.join(' ');
    message.hidden = false;
  } else {
    message.hidden = true;
  }
}
function selectPerformanceButton(button) {
  document.querySelectorAll('.performance-actions .button-green').forEach((item) => item.classList.toggle('selected', item === button));
}
document.querySelectorAll('.performance-actions .button-green').forEach((button) => button.addEventListener('click', () => selectPerformanceButton(button)));
document.querySelector('#rankingSystemManagerButton').addEventListener('click', () => renderRanking(RANKING_CONFIGS.systemManager));
document.querySelector('#rankingCountryButton').addEventListener('click', () => renderRanking(RANKING_CONFIGS.country));
