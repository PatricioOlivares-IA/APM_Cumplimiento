const DASHBOARD_PALETTE = ['#00a86b', '#123e49', '#f0ae3f', '#4a96ad', '#d96959', '#7a6bd6', '#8fbf5a', '#b0b8b6'];
let dashboardDrilldowns = new Map();
function buildDashboardModel() {
  const allRows = scopeApplicationRows(internalTables.get('DATO_APM') || []);
  const apps = allRows.filter((row) => !isExcludedApplication(row));
  if (!apps.length) return { excluded: allRows.length };
  const codeField = findExactField(apps[0], 'digital object code') || findApplicationField(apps[0], 'digital object code');
  if (!codeField) return { error: 'DATO_APM no contiene la columna Digital Object Code.' };
  const appsByCode = new Map();
  apps.forEach((row) => {
    const code = normalizeApmCode(row[codeField]);
    if (!code) return;
    if (!appsByCode.has(code)) appsByCode.set(code, []);
    appsByCode.get(code).push(row);
  });
  const sortedCodes = [...appsByCode.keys()].sort((a, b) => b.length - a.length || a.localeCompare(b));
  const emptyTables = [];
  const related = RANKING_SOURCES.map(({ table, field, contains, include }) => {
    const allRows = internalTables.get(table) || [];
    const rows = include ? allRows.filter(include) : allRows;
    const byCode = new Map();
    if (!allRows.length) emptyTables.push(table);
    const keyField = rows.length ? (findExactField(rows[0], field) || findApplicationField(rows[0], field)) : null;
    const cache = new Map();
    if (keyField) rows.forEach((row) => {
      const text = normalizeApmCode(row[keyField]);
      if (!text) return;
      let code = null;
      if (contains) {
        if (!cache.has(text)) cache.set(text, findContainedCode(text, sortedCodes));
        code = cache.get(text);
      } else if (appsByCode.has(text)) code = text;
      if (!code) return;
      if (!byCode.has(code)) byCode.set(code, []);
      byCode.get(code).push(row);
    });
    return byCode;
  });
  return { apps, allCount: allRows.length, codeField, appsByCode, related, emptyTables };
}
function groupDashboardRows(rows, resolve) {
  const groups = new Map();
  rows.forEach((row) => {
    const group = resolve(row);
    if (!group) return;
    if (!groups.has(group.key)) groups.set(group.key, { name: group.name, rows: [] });
    groups.get(group.key).rows.push(row);
  });
  return [...groups.values()];
}
function registerDashboardDrill(title, sections) {
  const id = `drill${dashboardDrilldowns.size + 1}`;
  dashboardDrilldowns.set(id, { title, sections });
  return id;
}
function dashboardBarChart(entries) {
  if (!entries.length) return '<p class="load-status">Sin datos para mostrar.</p>';
  const max = Math.max(...entries.map((entry) => entry.value), 1);
  return `<div class="dash-bars">${entries.map((entry) => `<button type="button" class="dash-bar" ${entry.value ? `data-drill="${entry.drill}"` : 'disabled'}><span class="dash-bar-label" title="${escapeHtml(entry.label)}">${escapeHtml(entry.label)}</span><span class="dash-bar-track"><span class="dash-bar-fill" style="width:${(entry.value / max) * 100}%"></span></span><strong>${entry.value}</strong></button>`).join('')}</div>`;
}
function dashboardDonutChart(entries) {
  const total = entries.reduce((sum, entry) => sum + entry.value, 0);
  if (!total) return '<p class="load-status">Sin datos para mostrar.</p>';
  let cumulative = 0;
  const slices = entries.filter((entry) => entry.value).map((entry, index) => {
    const percent = (entry.value / total) * 100;
    const color = entry.color || DASHBOARD_PALETTE[index % DASHBOARD_PALETTE.length];
    const circle = `<circle cx="21" cy="21" r="15.9155" fill="transparent" stroke="${color}" stroke-width="5" stroke-dasharray="${percent} ${100 - percent}" stroke-dashoffset="${25 - cumulative}" data-drill="${entry.drill}"><title>${escapeHtml(entry.label)}: ${entry.value}</title></circle>`;
    cumulative += percent;
    return { entry, color, percent, circle };
  });
  return `<div class="dash-donut"><svg viewBox="0 0 42 42" role="img" aria-label="Gráfico de distribución">${slices.map((slice) => slice.circle).join('')}<text x="21" y="22.6" text-anchor="middle" font-size="6" font-weight="700" fill="#173538">${total}</text></svg><div class="dash-legend">${slices.map(({ entry, color, percent }) => `<button type="button" class="dash-legend-item" data-drill="${entry.drill}"><i style="background:${color}"></i><span>${escapeHtml(entry.label)}</span><strong>${entry.value} (${percent.toFixed(0)}%)</strong></button>`).join('')}</div></div>`;
}
function renderDashboard() {
  const message = document.querySelector('#dashboardMessage');
  const kpis = document.querySelector('#dashboardKpis');
  const grid = document.querySelector('#dashboardGrid');
  dashboardDrilldowns = new Map();
  document.querySelector('#dashboardDetailPanel').hidden = true;
  const model = buildDashboardModel();
  if (!model.apps || model.error) {
    message.className = 'load-status error dash-note';
    message.textContent = model.error || (model.excluded ? 'Todas las aplicaciones de DATO_APM están excluidas por estado o Managed by.' : 'No hay datos en DATO_APM. Carga la información desde "Cargas de datos".');
    message.hidden = false;
    kpis.innerHTML = '';
    grid.hidden = true;
    return;
  }
  grid.hidden = false;
  const { apps, allCount, codeField, appsByCode, related, emptyTables } = model;
  const codesOf = (rows) => new Set(rows.map((row) => normalizeApmCode(row[codeField])).filter(Boolean));
  const taskTotals = new Map();
  related.forEach((byCode) => byCode.forEach((rows, code) => taskTotals.set(code, (taskTotals.get(code) || 0) + rows.length)));
  const tasksOf = (rows) => [...codesOf(rows)].reduce((sum, code) => sum + (taskTotals.get(code) || 0), 0);
  // Detalle completo: filas de DATO_APM y los registros vinculados en cada tabla relacionada.
  const sectionsForApps = (apmRows) => {
    const codes = codesOf(apmRows);
    const sections = [{ title: 'DATO_APM', rows: apmRows }];
    RANKING_SOURCES.forEach(({ table, label, highlight, hide }, index) => {
      const rows = [...codes].flatMap((code) => related[index].get(code) || []);
      sections.push({ title: `${label} (${table})`, rows, highlight, hide });
    });
    return sections;
  };
  const countryField = findApplicationField(apps[0], 'country');
  const stateField = findExactField(apps[0], 'estado');
  const managerField = findExactField(apps[0], 'system manager') || findApplicationField(apps[0], 'system manager');
  const nameField = findExactField(apps[0], 'nombre');

  const countryGroups = groupDashboardRows(apps, (row) => RANKING_CONFIGS.country.groupKey(row[countryField]) || { key: '\u0000empty', name: '(Sin Country)' })
    .sort((a, b) => b.rows.length - a.rows.length || a.name.localeCompare(b.name, 'es'));
  const countryEntries = countryGroups.slice(0, 10).map(({ name, rows }) => ({ label: name, value: rows.length, drill: registerDashboardDrill(`Aplicaciones · ${name}`, [{ title: 'DATO_APM', rows }]) }));
  if (countryGroups.length > 10) {
    const otherRows = countryGroups.slice(10).flatMap((group) => group.rows);
    countryEntries.push({ label: `Otros (${countryGroups.length - 10})`, value: otherRows.length, drill: registerDashboardDrill('Aplicaciones · Otros países', [{ title: 'DATO_APM', rows: otherRows }]) });
  }
  document.querySelector('#dashChartCountry').innerHTML = dashboardBarChart(countryEntries);

  const stateEntries = groupDashboardRows(apps, (row) => {
    const name = String(row[stateField] ?? '').trim();
    return { key: normalizeHeader(name), name: name || '(Sin estado)' };
  }).sort((a, b) => b.rows.length - a.rows.length)
    .map(({ name, rows }) => ({ label: name, value: rows.length, drill: registerDashboardDrill(`Aplicaciones · Estado ${name}`, [{ title: 'DATO_APM', rows }]) }));
  document.querySelector('#dashChartState').innerHTML = dashboardDonutChart(stateEntries);

  const sourceEntries = RANKING_SOURCES.map(({ table, label, highlight, hide }, index) => {
    const rows = [...related[index].values()].flat();
    return { label, value: rows.length, drill: registerDashboardDrill(`Registros · ${label}`, [{ title: `${label} (${table})`, rows, highlight, hide }]) };
  });
  document.querySelector('#dashChartSource').innerHTML = dashboardBarChart(sourceEntries);

  const managerEntries = groupDashboardRows(apps, (row) => RANKING_CONFIGS.systemManager.groupKey(row[managerField]))
    .map(({ name, rows }) => ({ name, rows, value: tasksOf(rows) }))
    .filter((entry) => entry.value).sort((a, b) => b.value - a.value || a.name.localeCompare(b.name, 'es')).slice(0, 10)
    .map(({ name, rows, value }) => ({ label: name, value, drill: registerDashboardDrill(`System Manager · ${name}`, sectionsForApps(rows)) }));
  document.querySelector('#dashChartManager').innerHTML = dashboardBarChart(managerEntries);

  const appEntries = [...appsByCode.entries()].map(([code, rows]) => ({ code, rows, value: taskTotals.get(code) || 0 }))
    .filter((entry) => entry.value).sort((a, b) => b.value - a.value || a.code.localeCompare(b.code)).slice(0, 10)
    .map(({ rows, value }) => {
      const label = [rows[0][codeField], nameField ? rows[0][nameField] : ''].filter(Boolean).join(' · ');
      return { label, value, drill: registerDashboardDrill(`Aplicación · ${label}`, sectionsForApps(rows)) };
    });
  document.querySelector('#dashChartApps').innerHTML = dashboardBarChart(appEntries);

  const withPending = apps.filter((row) => taskTotals.get(normalizeApmCode(row[codeField])));
  const withoutPending = apps.filter((row) => !taskTotals.get(normalizeApmCode(row[codeField])));
  document.querySelector('#dashChartPending').innerHTML = dashboardDonutChart([
    { label: 'Con tareas', value: withPending.length, color: '#ef6c00', drill: registerDashboardDrill('Aplicaciones con tareas', sectionsForApps(withPending)) },
    { label: 'Sin tareas', value: withoutPending.length, color: '#008a5a', drill: registerDashboardDrill('Aplicaciones sin tareas', sectionsForApps(withoutPending)) }
  ]);

  const totalTasks = [...taskTotals.values()].reduce((sum, value) => sum + value, 0);
  const kpiItems = [
    ['APM activos', apps.length, `${allCount - apps.length} excluida(s)`],
    ['APM con tareas', withPending.length, `${Math.round((withPending.length / apps.length) * 100)}% de la cartera`],
    ['N° total de tareas', totalTasks, `${RANKING_SOURCES.length - emptyTables.length} de ${RANKING_SOURCES.length} fuentes con datos`],
    ['Países / regiones', countryGroups.length, '']
  ];
  kpis.innerHTML = kpiItems.map(([label, value, hint]) => `<div class="panel dash-kpi"><span>${escapeHtml(label)}</span><strong>${value}</strong><small>${escapeHtml(hint)}</small></div>`).join('');
  message.className = 'load-status dash-note';
  message.textContent = `Se excluyen aplicaciones Retired, Cancelled y "BSN Initiative managed by BSN".${emptyTables.length ? ` Tablas sin datos: ${emptyTables.join(', ')}.` : ''}`;
  message.hidden = false;
}
function openDashboardDetail(id) {
  const drill = dashboardDrilldowns.get(id);
  if (!drill) return;
  const panel = document.querySelector('#dashboardDetailPanel');
  const body = document.querySelector('#dashboardDetailBody');
  const sections = drill.sections.filter((section) => section.rows.length);
  document.querySelectorAll('#dashboard [data-drill]').forEach((item) => item.classList.toggle('active', item.dataset.drill === id));
  document.querySelector('#dashboardDetailTitle').textContent = drill.title;
  document.querySelector('#dashboardDetailSummary').textContent = sections.length
    ? sections.map((section) => `${section.title}: ${section.rows.length}`).join(' · ')
    : 'Sin registros relacionados.';
  body.innerHTML = '';
  sections.forEach((section) => {
    const heading = document.createElement('h3');
    heading.className = 'dash-detail-title';
    heading.textContent = `${section.title} · ${section.rows.length} registro(s)`;
    const box = document.createElement('div');
    box.className = 'apm-data-table';
    renderApmTable(box, section.rows, [...new Set(section.rows.flatMap((row) => Object.keys(row)))].filter((column) => !(section.hide || []).includes(normalizeHeader(column))), section.highlight || []);
    body.append(heading, box);
  });
  panel.hidden = false;
  panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
document.querySelector('#dashboard').addEventListener('click', (event) => {
  const target = event.target.closest('[data-drill]');
  if (target) openDashboardDetail(target.dataset.drill);
});
document.querySelector('#dashboardDetailClose').addEventListener('click', () => {
  document.querySelector('#dashboardDetailPanel').hidden = true;
  document.querySelectorAll('#dashboard [data-drill].active').forEach((item) => item.classList.remove('active'));
});
