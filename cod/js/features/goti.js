// Seguimiento por país (sección Seguimiento): replica la estructura del resumen ejecutivo GOTI con los datos cargados.
// Criterios acordados con el supervisor (Preguntas para ajustar Seguimiento.txt):
// - País: selección múltiple. Cada país suma sus registros propios y, si está activado, los multipaís donde participa.
//   "Regional" reúne todos los multipaís (misma regla que esRegional). Un registro nunca se cuenta dos veces.
// - No se filtran APM por estado ni por "Managed by": se cuenta todo lo que trae cada Excel.
// - El código APM es la columna vertebral: cada código es independiente (AP08251.16 ≠ AP08251).
// - Todo se calcula contra la fecha de hoy (sin fechas de corte).
const GOTI_NOTES_STORAGE_KEY = 'APM_goti_notes';
const GOTI_DELAY_LIMIT_DAYS = 10;
const GOTI_REGIONAL = 'Regional';
const GOTI_CLOSED_STATES = ['closed', 'verified'];

// System DU-DE solo ve sus propias APM: aquí se filtran todas las tablas que usa el reporte.
const GOTI_CODE_COLUMNS = { HE_SIN_PLAN: 'APM_ApplicationCode', HE_CON_PLAN: 'APM_ApplicationCode', HE_PLANIFICADO: 'APM_ApplicationCode', DATOS_PATCHING_OP_SOFT: 'APM Code', DATOS_PATCHING_ANTERIOR: 'APM Code', DATOS_PATCHING_AUTOMATICO: 'APM Code', DATOS_PATCHING_MANUAL: 'Apm Code', DATOS_PATCHING_SOFTWARE: 'APM Code', DATOS_PATCHING_DECVSECOPS: 'APM Code', DATOS_RA_CONTROLES: 'APM Code' };
function gotiTable(name) {
  const rows = internalTables.get(name) || [];
  if (!isScopedUser()) return rows;
  const ownApps = scopeApplicationRows(internalTables.get('DATO_APM') || []);
  if (name === 'DATO_APM') return ownApps;
  const codes = new Set(ownApps.map((row) => normalizeApmCode(row['Digital Object Code'])).filter(Boolean));
  const codeColumn = GOTI_CODE_COLUMNS[name];
  if (codeColumn) return rows.filter((row) => codes.has(normalizeApmCode(row[codeColumn])));
  // Auditorías: el código viene dentro de un texto. AP08251 no debe coincidir con AP08251.16.
  const patterns = [...codes].map((code) => new RegExp(`(^|[^a-z0-9])${code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z0-9]|\\.\\d)`));
  return rows.filter((row) => {
    const text = normalizeApmCode(name === 'DATOS_AUDITORIA_INTERNA' ? Object.values(row).join(' ') : row.Application);
    return patterns.some((pattern) => pattern.test(text));
  });
}
// Los Excel de hacking ético traen algunos países en inglés y la CMDB en español.
const GOTI_COUNTRY_ALIASES = { brazil: 'brasil', spain: 'espana' };
function gotiCountryKeys(value) {
  return normalizeHeader(value).split(',').map((name) => name.trim()).filter(Boolean).map((name) => GOTI_COUNTRY_ALIASES[name] || name);
}
// Selección actual del reporte: países marcados y si se suman los multipaís donde participan.
const gotiSelection = { countries: ['Chile'], multi: true };
function gotiMatchesCountry(value, { countries, multi }) {
  const keys = gotiCountryKeys(value);
  if (keys.length > 1 && countries.includes(GOTI_REGIONAL)) return true;
  if (keys.length > 1 && !multi) return false;
  return countries.some((country) => keys.includes(gotiCountryKeys(country)[0]));
}
function gotiSelectionLabel(countries) {
  if (countries.length > 3) return `${countries.length} países`;
  return countries.length > 1 ? `${countries.slice(0, -1).join(', ')} y ${countries[countries.length - 1]}` : countries[0] || '';
}
// Las notas se guardan por selección de países (con un solo país, la clave es su nombre).
function gotiNotesKey() { return [...gotiSelection.countries].sort((a, b) => a.localeCompare(b, 'es')).join(', '); }
function gotiToDate(value) {
  if (value === null || value === undefined || value === '') return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
function gotiNumber(value) { const number = Number(value); return Number.isFinite(number) ? number : 0; }
function gotiFormat(value) { return Number(value || 0).toLocaleString('es-CL'); }
function gotiPriority(row) { return normalizeHeader(row.Prioridad).includes('critical') ? 'C' : 'H'; }
function gotiCountBy(rows, keyOf) {
  const counts = new Map();
  rows.forEach((row) => { const key = String(keyOf(row) ?? '').trim() || '(sin dato)'; counts.set(key, (counts.get(key) || 0) + 1); });
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
function gotiIsClosed(row) { return GOTI_CLOSED_STATES.includes(normalizeHeader(row.Estado)); }
function gotiMainFiscalYear(rows) { return gotiCountBy(rows, (row) => row['Fiscal Year'])[0]?.[0] || ''; }

// Agrupa filas por código APM y guarda el nombre para mostrar "Nombre · AP0xxxx".
function gotiGroupByCode(rows, codeColumn, nameColumn) {
  const groups = new Map();
  rows.forEach((row) => {
    const code = String(row[codeColumn] ?? '').trim();
    const key = normalizeApmCode(code) || '(sin código)';
    if (!groups.has(key)) groups.set(key, { code: code || 'sin código', name: String(row[nameColumn] ?? '').trim(), rows: [] });
    groups.get(key).rows.push(row);
  });
  return [...groups.values()];
}
function gotiAppLabel(group) { return group.name ? `${group.name} · ${group.code}` : group.code; }
function gotiTopByCode(rows, limit = 3) {
  return gotiGroupByCode(rows, 'APM_ApplicationCode', 'Application')
    .sort((a, b) => b.rows.length - a.rows.length || gotiAppLabel(a).localeCompare(gotiAppLabel(b)))
    .slice(0, limit)
    .map((group) => [gotiAppLabel(group), group.rows.length]);
}
// "SCADA · AP02087 (6H/1C)": vulnerabilidades por código APM separadas en altas y críticas.
function gotiAppsWithPriority(rows) {
  return gotiGroupByCode(rows, 'APM_ApplicationCode', 'Application')
    .map((group) => ({ label: gotiAppLabel(group), C: group.rows.filter((row) => gotiPriority(row) === 'C').length, H: group.rows.filter((row) => gotiPriority(row) === 'H').length }))
    .sort((a, b) => (b.C + b.H) - (a.C + a.H) || a.label.localeCompare(b.label))
    .map(({ label, C, H }) => `${label} (${[H ? `${H}H` : '', C ? `${C}C` : ''].filter(Boolean).join('/')})`);
}
function gotiLastLoad(historyTypes) {
  const dates = historyTypes.map((type) => latestLoadRecord(type)?.['Fecha ultima carga']).map(gotiToDate).filter(Boolean);
  if (!dates.length) return 'sin cargas registradas';
  return formatReportValue(new Date(Math.max(...dates.map((date) => date.getTime()))));
}

function buildGotiModel(selection) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const countryOfCode = new Map(gotiTable('DATO_APM').map((row) => [normalizeApmCode(row['Digital Object Code']), row.Country]));

  // Auditorías: KPMG y PWC (el archivo "Auditoria IMP ICART" es PWC).
  const kpmg = gotiTable('DATOS_AUDITORIA_KPMG_ICART').filter((row) => gotiMatchesCountry(row.Country, selection));
  const kpmgDelayed = kpmg.filter((row) => !gotiIsClosed(row) && gotiNumber(row['Delay Days']) > 0);
  const pwc = gotiTable('DATOS_AUDITORIA_IMP_ICART').filter((row) => gotiMatchesCountry(row.Country, selection));
  const internal = gotiTable('DATOS_AUDITORIA_INTERNA');
  const internalCountryField = internal.length ? findApplicationField(internal[0], 'country') || findApplicationField(internal[0], 'pais') : null;
  const internalRows = internalCountryField ? internal.filter((row) => gotiMatchesCountry(row[internalCountryField], selection)) : internal;

  // Hacking ético
  const withoutPlan = gotiTable('HE_SIN_PLAN').filter((row) => gotiMatchesCountry(row.APM_Countries, selection));
  const withPlan = gotiTable('HE_CON_PLAN').filter((row) => gotiMatchesCountry(row.APM_Countries, selection));
  const critical = withoutPlan.filter((row) => gotiPriority(row) === 'C');
  const high = withoutPlan.filter((row) => gotiPriority(row) === 'H');
  const codesOf = (rows) => new Set(rows.map((row) => normalizeApmCode(row.APM_ApplicationCode)).filter(Boolean)).size;
  const quarter = Math.floor(today.getMonth() / 3);
  const yearEnd = new Date(today.getFullYear() + 1, 0, 1);
  const dueDate = (row) => gotiToDate(row['Expected end date']);
  // Vencidas: fecha esperada anterior a hoy. No se repiten dentro del trimestre en curso.
  const overdue = withPlan.filter((row) => { const date = dueDate(row); return date && date < today; });
  const dueThisQuarter = withPlan.filter((row) => { const date = dueDate(row); return date && date >= today && date < yearEnd; });
  const dueNextYear = withPlan.filter((row) => dueDate(row)?.getFullYear() === today.getFullYear() + 1);
  // Pendientes de ejecutar: todos los estados; "sin responder" se mide con Days in New en las que siguen en New.
  const planned = gotiTable('HE_PLANIFICADO').filter((row) => gotiMatchesCountry(row.APM_Countries, selection));
  const plannedLate = gotiGroupByCode(
    planned.filter((row) => normalizeHeader(row.State) === 'new' && gotiNumber(row['Days in New']) > GOTI_DELAY_LIMIT_DAYS),
    'APM_ApplicationCode', 'Application'
  ).map((group) => `${gotiAppLabel(group)} (${Math.max(...group.rows.map((row) => gotiNumber(row['Days in New'])))} días)`);

  // Patching: el país sale del código APM en la CMDB. Un servidor repetido = más vulnerabilidades del mismo servidor.
  const serverRows = gotiTable('DATOS_PATCHING_OP_SOFT').filter((row) => gotiMatchesCountry(countryOfCode.get(normalizeApmCode(row['APM Code'])), selection));
  const sum = (rows, ...columns) => rows.reduce((total, row) => total + columns.reduce((acc, column) => acc + gotiNumber(row[column]), 0), 0);
  const uniqueServers = (rows) => new Set(rows.map((row) => normalizeHeader(row.Server)).filter(Boolean)).size;
  const vulnsByCode = gotiGroupByCode(serverRows, 'APM Code', 'Application')
    .map((group) => [gotiAppLabel(group), sum(group.rows, 'Tot. Vulns Open')])
    .filter(([, total]) => total > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  // Controles RA: el Excel dice "Regional" sin nombrar los países; la lista sale del código APM en la CMDB.
  const appByCode = new Map(gotiTable('DATO_APM').map((row) => [normalizeApmCode(row['Digital Object Code']), row]));
  const appOfControl = (row) => appByCode.get(normalizeApmCode(row['APM Code']));
  const controls = gotiTable('DATOS_RA_CONTROLES').filter((row) => {
    if (normalizeHeader(row.Country) !== 'regional') return gotiMatchesCountry(row.Country, selection);
    const countries = appOfControl(row)?.Country;
    return selection.countries.includes(GOTI_REGIONAL) || (gotiCountryKeys(countries).length > 1 && gotiMatchesCountry(countries, selection));
  });
  const relevantControls = (field) => controls.filter((row) => normalizeHeader(appOfControl(row)?.[field]) === 'true').length;

  return {
    country: gotiSelectionLabel(selection.countries),
    scope: selection.countries.join(', ') + (selection.multi && selection.countries.some((name) => name !== GOTI_REGIONAL) ? ' (incluye multipaís)' : ''),
    loads: {
      audits: gotiLastLoad(['Auditoria KPMG ICART', 'Auditoria IMP ICART', 'Auditoria Interna']),
      he: gotiLastLoad(['Datos Hacking Etico', 'Datos patching', 'H.E planificado a ejecutar']),
      patch: gotiLastLoad(['Patching Program OP Soft', 'Datos de APM'])
    },
    audits: {
      internalLoaded: (internalTables.get('DATOS_AUDITORIA_INTERNA') || []).length > 0, internalRows,
      kpmg, kpmgFiscalYear: gotiMainFiscalYear(kpmg),
      kpmgClosed: kpmg.filter((row) => normalizeHeader(row.Estado) === 'closed').length,
      kpmgStates: gotiCountBy(kpmg, (row) => row.Estado),
      kpmgDelayed: kpmgDelayed.length,
      kpmgShortDelay: kpmgDelayed.filter((row) => gotiNumber(row['Delay Days']) <= GOTI_DELAY_LIMIT_DAYS).length,
      kpmgLongDelay: kpmgDelayed.filter((row) => gotiNumber(row['Delay Days']) > GOTI_DELAY_LIMIT_DAYS).length,
      pwc, pwcFiscalYear: gotiMainFiscalYear(pwc),
      pwcClosed: pwc.filter((row) => normalizeHeader(row.Estado) === 'closed').length,
      pwcStates: gotiCountBy(pwc, (row) => row.Estado)
    },
    he: {
      critical, high, withPlan,
      withPlanCritical: withPlan.filter((row) => gotiPriority(row) === 'C').length,
      withPlanHigh: withPlan.filter((row) => gotiPriority(row) === 'H').length,
      criticalApps: codesOf(critical),
      highApps: codesOf(high),
      topCritical: gotiTopByCode(critical),
      topHigh: gotiTopByCode(high),
      // Desde hoy hasta fin de año (en el cuarto trimestre queda "Q4 AAAA").
      quarterLabel: `${quarter === 3 ? 'Q4' : `Q${quarter + 1}–Q4`} ${today.getFullYear()}`,
      nextYear: today.getFullYear() + 1,
      dueThisQuarter, dueNextYear, overdue,
      planned: planned.length,
      plannedApps: codesOf(planned),
      plannedLate
    },
    risk: {
      loaded: (internalTables.get('DATOS_RA_CONTROLES') || []).length > 0,
      total: controls.length,
      partial: controls.filter((row) => normalizeHeader(row.Estado).startsWith('parcial')).length,
      apps: gotiGroupByCode(controls, 'APM Code', 'APM Code').length,
      icr: relevantControls('ICR Relevant'),
      dataProtection: relevantControls('Data protection relevant'),
      topApps: gotiGroupByCode(controls, 'APM Code', 'APM Code').sort((a, b) => b.rows.length - a.rows.length).slice(0, 8)
        .map((group) => [`${appByCode.get(normalizeApmCode(group.code))?.Nombre || 'Sin nombre en la CMDB'} (${group.code})`, gotiFormat(group.rows.length)])
    },
    patch: {
      servers: uniqueServers(serverRows),
      software: sum(serverRows, 'Java Managed', 'Java Not Managed', 'SW Other'),
      linuxManual: sum(serverRows, 'OS Linux Manual Tot.'),
      linuxAutoServers: uniqueServers(serverRows.filter((row) => gotiNumber(row['OS Linux Automatic Tot.']) > 0)),
      topApps: vulnsByCode
    }
  };
}

function gotiTile(value, label, detail, tone = 'navy') {
  return `<div class="goti-tile ${tone}"><strong>${value}</strong><span>${escapeHtml(label)}</span>${detail ? `<small>${escapeHtml(detail)}</small>` : ''}</div>`;
}
function gotiMissing(label, source) {
  return `<p class="goti-missing">Sin datos de ${escapeHtml(label)}: ${escapeHtml(source)}</p>`;
}
function gotiList(items) {
  const filled = items.filter(Boolean);
  return filled.length ? `<ul class="goti-list">${filled.map((item) => `<li>${item}</li>`).join('')}</ul>` : '<p class="goti-missing">Sin registros para esta selección.</p>';
}
function gotiNamedCounts(entries) { return entries.map(([name, count]) => `${escapeHtml(name)} (${count})`).join(', '); }
function gotiStateList(states) { return gotiList(states.map(([state, count]) => `<b>${count}</b> ${escapeHtml(state)}`)); }
function gotiSlide(number, title, subtitle, updated, body) {
  return `<article class="panel goti-slide"><header class="goti-slide-head"><div><h2>${escapeHtml(title)}</h2><p>${escapeHtml(subtitle)}</p></div><span class="goti-updated">Fecha de actualización: ${escapeHtml(updated)}<b>${number}</b></span></header>${body}</article>`;
}

// Notas del período: una por diapositiva y país. Se guardan con el botón; lo no guardado se conserva al cambiar de país.
const gotiNoteDrafts = new Map();
function gotiReadNotes() {
  try { return JSON.parse(localStorage.getItem(GOTI_NOTES_STORAGE_KEY)) || {}; } catch { return {}; }
}
function gotiSavedNote(country, slide) {
  const saved = gotiReadNotes()[country];
  // Antes había una sola nota por país (texto): corresponde a la diapositiva 1.
  if (typeof saved === 'string') return slide === 1 ? saved : '';
  return saved?.[slide] || '';
}
function gotiSaveNote(country, slide, text) {
  const notes = gotiReadNotes();
  const current = typeof notes[country] === 'string' ? { 1: notes[country] } : notes[country];
  notes[country] = { ...current, [slide]: text };
  localStorage.setItem(GOTI_NOTES_STORAGE_KEY, JSON.stringify(notes));
}
function gotiNotesBlock(slide, country) {
  // Las escribe quien prepara el reporte del país completo; no se muestran a System DU-DE.
  if (isScopedUser()) return '';
  const draft = gotiNoteDrafts.get(`${country}|${slide}`);
  const pending = draft !== undefined;
  return `
    <section class="goti-box goti-notes-box"><h3>Notas del período</h3><textarea class="goti-notes" data-goti-notes="${slide}" rows="3" aria-label="Notas del período, diapositiva ${slide}" placeholder="Escribe las notas de ${escapeHtml(country)} para esta sección.">${escapeHtml(pending ? draft : gotiSavedNote(country, slide))}</textarea><div class="goti-notes-actions"><span role="status">${pending ? 'Cambios sin guardar' : ''}</span><button class="button-secondary" type="button" data-goti-save="${slide}"${pending ? '' : ' disabled'}>Guardar</button></div></section>`;
}

function renderGotiAudits(model) {
  const { audits, scope } = model;
  const internalBlock = audits.internalLoaded
    ? gotiList([`<b>${gotiFormat(audits.internalRows.length)}</b> registro(s) de auditoría interna para ${escapeHtml(scope)}.`, 'El detalle por plan y vencimiento se habilita al conocer las columnas del archivo.'])
    : gotiMissing('auditoría interna', 'carga "Auditoria Interna Enel" en Cargas de datos.');
  const fy = (year) => (year ? ` FY${escapeHtml(year)}` : '');
  return gotiSlide(1, 'Seguimiento de tareas y auditorías externas', `${scope} · Auditoría interna y auditorías externas KPMG / PWC`, model.loads.audits, `
    <div class="goti-tiles">
      ${gotiTile(audits.internalLoaded ? gotiFormat(audits.internalRows.length) : 's/d', 'Auditoría interna', audits.internalLoaded ? 'Registros de la selección' : 'Falta cargar el archivo')}
      ${gotiTile(`${audits.kpmgClosed} / ${audits.kpmgDelayed}`, 'KPMG (externa)', 'Tareas cerradas / con retraso', 'green')}
      ${gotiTile(`${audits.pwcClosed} / s/d`, 'PWC (independiente)', 'Tareas cerradas / con retraso', 'green')}
    </div>
    <div class="goti-columns two">
      <section class="goti-box"><h3 class="navy">Auditoría interna · Vencimientos</h3>${internalBlock}</section>
      <section class="goti-box"><h3 class="green">Auditorías externas · KPMG / PWC</h3>
        <div class="goti-columns two compact">
          <div><h4>KPMG (externa)${fy(audits.kpmgFiscalYear)} · ${audits.kpmg.length} tareas</h4>${gotiStateList(audits.kpmgStates)}<p class="goti-delay"><b>${audits.kpmgDelayed} con retraso</b><br>${audits.kpmgShortDelay} ≤${GOTI_DELAY_LIMIT_DAYS} días · ${audits.kpmgLongDelay} &gt;${GOTI_DELAY_LIMIT_DAYS} días</p></div>
          <div><h4>PWC (independiente)${fy(audits.pwcFiscalYear)} · ${audits.pwc.length} tareas</h4>${gotiStateList(audits.pwcStates)}<p class="goti-delay"><b>Retraso: s/d</b><br>El archivo no trae Delay Days</p></div>
        </div>
        <p class="goti-footnote">PWC sale del archivo "Auditoria IMP ICART". Con retraso = tareas no cerradas (ni Closed ni Verified) con Delay Days mayor a 0.</p>
      </section>
    </div>${gotiNotesBlock(1, gotiNotesKey())}`);
}

function renderGotiHacking(model) {
  const { he, country, scope } = model;
  const left = gotiList([
    `<b>${he.critical.length}</b> vulnerabilidades <b>Críticas</b> asociadas a ${he.criticalApps} APM`,
    `<b>${he.high.length}</b> vulnerabilidades <b>High</b> asociadas a ${he.highApps} APM`,
    he.topCritical.length ? `<b>Críticas</b> sin plan: mayor volumen en ${gotiNamedCounts(he.topCritical)}` : '',
    he.topHigh.length ? `<b>High</b> sin plan: mayor volumen en ${gotiNamedCounts(he.topHigh)}` : '',
    `<b>${he.plannedApps}</b> APM pendientes de ejecutar H.E (${he.planned} actividades)${he.plannedLate.length ? `, ${he.plannedLate.length} con más de ${GOTI_DELAY_LIMIT_DAYS} días sin responder: ${escapeHtml(he.plannedLate.join(', '))}` : ''}`
  ]);
  const group = (rows, label, prefix = 'con vencimiento en') => {
    if (!rows.length) return `<li><b>${escapeHtml(label)}</b>: sin vulnerabilidades.</li>`;
    const critical = rows.filter((row) => gotiPriority(row) === 'C').length;
    const apps = gotiAppsWithPriority(rows);
    return `<li><b>${apps.length} APM ${prefix} ${escapeHtml(label)} | ${rows.length} vulnerabilidades: ${critical} Critical y ${rows.length - critical} High:</b> ${escapeHtml(apps.join(', '))}</li>`;
  };
  const overdue = he.overdue.length ? group(he.overdue, 'vencidas', 'con vulnerabilidades').replace('<li>', '<li class="goti-alert">') : '';
  const right = `<ul class="goti-list">${group(he.dueThisQuarter, he.quarterLabel)}${group(he.dueNextYear, String(he.nextYear))}${overdue}</ul>`;
  return gotiSlide(2, 'Resumen Ejecutivo | Plan Hacking Ético y Vulnerabilidades', `Estado de vulnerabilidades ICT detectadas en hacking éticos — perímetro ${scope}`, model.loads.he, `
    <div class="goti-tiles">
      ${gotiTile(he.critical.length, `Críticas — ${country}`, 'Sin plan de acción')}
      ${gotiTile(he.high.length, `Altas — ${country}`, 'Sin plan de acción')}
      ${gotiTile(he.withPlan.length, `Con plan — ${country}`, `${he.withPlanCritical} Críticas · ${he.withPlanHigh} Altas`, 'green')}
    </div>
    <div class="goti-columns two">
      <section class="goti-box"><h3 class="navy">${escapeHtml(country)} — Hacking Éticos · Sin plan de acción</h3>${left}</section>
      <section class="goti-box"><h3 class="green">${escapeHtml(country)} — Hacking Éticos · Con plan de acción</h3>${right}<p class="goti-footnote">Vencimiento según Expected end date. Las vencidas (fecha anterior a hoy) se muestran aparte y no se repiten en ${escapeHtml(he.quarterLabel)}.</p></section>
    </div>${gotiNotesBlock(2, gotiNotesKey())}`);
}

function renderGotiPatching(model) {
  const { patch, risk, scope } = model;
  const riskBody = !risk.loaded ? gotiMissing('controles RA', 'falta el Excel "controles_ra".') : gotiList([
    `<b>${gotiFormat(risk.total)} controles sin plan</b> en ${gotiFormat(risk.apps)} APM: ${gotiFormat(risk.total - risk.partial)} sin cumplimiento y ${gotiFormat(risk.partial)} con cumplimiento parcial`,
    risk.total ? `<b>En APM relevantes:</b> ${gotiFormat(risk.icr)} de ICR y ${gotiFormat(risk.dataProtection)} de Data Protection` : '',
    risk.topApps.length ? `<b>APM con más controles sin plan:</b> ${gotiNamedCounts(risk.topApps)}` : ''
  ]) + `<p class="goti-footnote">Datos de ${escapeHtml(dudePeriod('Controles RA sin plan'))}. Un APM puede ser ICR y Data Protection a la vez.</p>`;

  const left = gotiList([
    `<b>Software Server:</b> ${gotiFormat(patch.software)} vulnerabilidades (Java y otros software)`,
    `<b>Linux Manual Patching:</b> ${gotiFormat(patch.linuxManual)} vulnerabilidades`,
    `<b>Linux Automatic Patching:</b> ${gotiFormat(patch.linuxAutoServers)} servidores que requieren alguna gestión`,
    patch.topApps.length ? `<b>Concentración en las siguientes aplicaciones:</b> ${gotiNamedCounts(patch.topApps.map(([name, total]) => [name, gotiFormat(total)]))}` : ''
  ]);
  return gotiSlide(3, 'Resumen Ejecutivo | Vulnerabilidades e Incidencias Cyber', `Patching Program, incidencias Cyber CERT y controles RA — ${scope}`, model.loads.patch, `
    <div class="goti-tiles four">
      ${gotiTile(gotiFormat(patch.software), 'Vulnerabilidades Software Server', `${gotiFormat(patch.servers)} servidores`)}
      ${gotiTile(gotiFormat(patch.linuxManual), 'Vulnerabilidades Linux Manual', '')}
      ${gotiTile('s/d', 'Incidencias Cyber CERT', 'Sin fuente cargada', 'green')}
      ${risk.loaded ? gotiTile(gotiFormat(risk.total), 'Controles RA sin plan', `${gotiFormat(risk.icr)} ICR · ${gotiFormat(risk.dataProtection)} Data Protection`, 'purple') : gotiTile('s/d', 'Controles RA sin plan', 'Sin fuente cargada', 'purple')}
    </div>
    <div class="goti-columns three">
      <section class="goti-box"><h3 class="navy">Vulnerabilidades Patching Program</h3>${left}<p class="goti-footnote">Se cuentan todos los ambientes. Software Server suma Java Managed, Java Not Managed y SW Other (criterio por confirmar).</p></section>
      <section class="goti-box"><h3 class="green">Incidencias Cyber CERT</h3>${gotiMissing('incidencias CERT', 'falta el Excel de notificaciones EvNOT.')}</section>
      <section class="goti-box"><h3 class="purple">Controles RA sin plan</h3>${riskBody}</section>
    </div>${gotiNotesBlock(3, gotiNotesKey())}`);
}

// Países que aparecen en la CMDB, con sus APM propias y los multipaís donde participan.
function refreshGotiCountryOptions() {
  const groups = new Map();
  let regional = 0;
  gotiTable('DATO_APM').forEach((row) => {
    const names = String(row.Country ?? '').split(',').map((name) => name.trim()).filter(Boolean);
    if (names.length > 1) regional += 1;
    names.forEach((name) => {
      const key = gotiCountryKeys(name)[0];
      if (!groups.has(key)) groups.set(key, { name, own: 0, multi: 0 });
      groups.get(key)[names.length > 1 ? 'multi' : 'own'] += 1;
    });
  });
  const options = [...groups.values()].sort((a, b) => b.own - a.own || b.multi - a.multi || a.name.localeCompare(b.name, 'es'))
    .map(({ name, own, multi }) => ({ name, detail: `${own} APM${multi ? ` + ${multi} multipaís` : ''}` }));
  if (regional) options.push({ name: GOTI_REGIONAL, detail: `${regional} APM, todos los multipaís` });
  gotiSelection.countries = gotiSelection.countries.filter((name) => options.some((option) => option.name === name));
  if (!gotiSelection.countries.length && options.length) gotiSelection.countries = [(options.find(({ name }) => name === 'Chile') || options[0]).name];
  document.querySelector('#gotiCountryList').innerHTML = options.map(({ name, detail }) => `<label><input type="checkbox" value="${escapeHtml(name)}"${gotiSelection.countries.includes(name) ? ' checked' : ''}><span>${escapeHtml(name)}</span><small>${escapeHtml(detail)}</small></label>`).join('');
  document.querySelector('#gotiMulti').checked = gotiSelection.multi;
}
function renderGoti() {
  const message = document.querySelector('#gotiMessage');
  const report = document.querySelector('#gotiReport');
  if (!gotiTable('DATO_APM').length) {
    report.innerHTML = '';
    message.textContent = isScopedUser() ? 'No hay aplicaciones asociadas a tu usuario.' : 'Carga "Información del APM" para generar el reporte.';
    message.hidden = false;
    return;
  }
  const { countries, multi } = gotiSelection;
  document.querySelector('#gotiCountryLabel').textContent = gotiSelectionLabel(countries) || 'Elige un país';
  if (!countries.length) {
    report.innerHTML = '';
    message.textContent = 'Elige al menos un país para ver el reporte.';
    message.hidden = false;
    return;
  }
  const model = buildGotiModel(gotiSelection);
  const scope = isScopedUser() ? 'Solo se incluyen tus aplicaciones.' : 'Se incluyen todas las APM, sin filtrar por estado.';
  const own = countries.filter((name) => name !== GOTI_REGIONAL);
  message.textContent = [
    own.length ? `Registros de ${own.join(', ')}${multi ? ', más los multipaís donde participa alguno de ellos' : ', sin los multipaís'}.` : '',
    countries.includes(GOTI_REGIONAL) ? 'Regional agrega todos los registros con más de un país.' : '',
    scope
  ].filter(Boolean).join(' ');
  message.hidden = false;
  report.innerHTML = renderGotiAudits(model) + renderGotiHacking(model) + renderGotiPatching(model);
}

// Se abre con el botón "Seguimiento por país" de la sección Seguimiento; "Seguimiento DU/DE" lo oculta.
document.querySelector('#followupCountryButton').addEventListener('click', async () => {
  await internalTablesReady;
  document.querySelectorAll('.followup-actions .button-green').forEach((button) => button.classList.toggle('selected', button.id === 'followupCountryButton'));
  document.querySelector('#followupPanel').hidden = true;
  document.querySelector('#countryReportPanel').hidden = false;
  refreshGotiCountryOptions();
  renderGoti();
});
document.querySelector('#followupDudeButton').addEventListener('click', () => { document.querySelector('#countryReportPanel').hidden = true; });
document.querySelector('#gotiCountry').addEventListener('change', () => {
  gotiSelection.countries = [...document.querySelectorAll('#gotiCountryList input:checked')].map((input) => input.value);
  gotiSelection.multi = document.querySelector('#gotiMulti').checked;
  renderGoti();
});
// El menú de países se cierra al hacer clic afuera o con Escape.
document.addEventListener('click', (event) => {
  const menu = document.querySelector('#gotiCountry');
  if (menu.open && !menu.contains(event.target)) menu.open = false;
});
document.querySelector('#gotiCountry').addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  event.currentTarget.open = false;
  event.currentTarget.querySelector('summary').focus();
});
document.querySelector('#gotiPrint').addEventListener('click', () => {
  document.body.classList.add('printing-goti');
  window.print();
});
window.addEventListener('afterprint', () => document.body.classList.remove('printing-goti'));
document.querySelector('#gotiReport').addEventListener('input', (event) => {
  if (!event.target.matches('[data-goti-notes]')) return;
  const country = gotiNotesKey();
  const slide = Number(event.target.dataset.gotiNotes);
  const changed = event.target.value !== gotiSavedNote(country, slide);
  if (changed) gotiNoteDrafts.set(`${country}|${slide}`, event.target.value); else gotiNoteDrafts.delete(`${country}|${slide}`);
  const box = event.target.closest('.goti-notes-box');
  box.querySelector('[data-goti-save]').disabled = !changed;
  box.querySelector('[role="status"]').textContent = changed ? 'Cambios sin guardar' : '';
});
document.querySelector('#gotiReport').addEventListener('click', (event) => {
  const button = event.target.closest('[data-goti-save]');
  if (!button) return;
  const country = gotiNotesKey();
  const slide = Number(button.dataset.gotiSave);
  const box = button.closest('.goti-notes-box');
  try { gotiSaveNote(country, slide, box.querySelector('[data-goti-notes]').value); }
  catch { showToast('No se pudieron guardar las notas en el navegador.'); return; }
  gotiNoteDrafts.delete(`${country}|${slide}`);
  button.disabled = true;
  box.querySelector('[role="status"]').textContent = 'Guardado';
  showToast(`Notas de ${country} guardadas.`);
});
