// Seguimiento por país (sección Seguimiento): replica la estructura del resumen ejecutivo GOTI con los datos cargados.
// Regla de país: solo registros cuyo país es exactamente el elegido (los multipaís quedan fuera).
const GOTI_NOTES_STORAGE_KEY = 'APM_goti_notes';
const GOTI_DELAY_LIMIT_DAYS = 10;

function gotiTable(name) { return internalTables.get(name) || []; }
function gotiSameCountry(value, country) { return normalizeHeader(value) === normalizeHeader(country); }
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
// "SCADA (6H/1C)": vulnerabilidades por aplicación separadas en altas y críticas.
function gotiAppsWithPriority(rows) {
  const apps = new Map();
  rows.forEach((row) => {
    const name = String(row.Application || '(sin aplicación)').trim();
    if (!apps.has(name)) apps.set(name, { C: 0, H: 0 });
    apps.get(name)[gotiPriority(row)] += 1;
  });
  return [...apps.entries()]
    .sort((a, b) => (b[1].C + b[1].H) - (a[1].C + a[1].H) || a[0].localeCompare(b[0]))
    .map(([name, { C, H }]) => `${name} (${[H ? `${H}H` : '', C ? `${C}C` : ''].filter(Boolean).join('/')})`);
}
function gotiLastLoad(historyTypes) {
  const dates = historyTypes.map((type) => latestLoadRecord(type)?.['Fecha ultima carga']).map(gotiToDate).filter(Boolean);
  if (!dates.length) return 'sin cargas registradas';
  const latest = new Date(Math.max(...dates.map((date) => date.getTime())));
  return formatReportValue(latest);
}

function buildGotiModel(country) {
  const today = new Date();
  const apps = gotiTable('DATO_APM').filter((row) => !isExcludedApplication(row));
  const countryOfCode = new Map(gotiTable('DATO_APM').map((row) => [normalizeApmCode(row['Digital Object Code']), row.Country]));
  const managerOfCode = new Map(gotiTable('DATO_APM').map((row) => [normalizeApmCode(row['Digital Object Code']), row['System Manager']]));

  // Auditorías
  const kpmg = gotiTable('DATOS_AUDITORIA_KPMG_ICART').filter((row) => gotiSameCountry(row.Country, country));
  const kpmgDelayed = kpmg.filter((row) => gotiNumber(row['Delay Days']) > 0);
  const imp = gotiTable('DATOS_AUDITORIA_IMP_ICART').filter((row) => gotiSameCountry(row.Country, country));
  const internal = gotiTable('DATOS_AUDITORIA_INTERNA');
  const internalCountryField = internal.length ? findApplicationField(internal[0], 'country') || findApplicationField(internal[0], 'pais') : null;
  const internalRows = internalCountryField ? internal.filter((row) => gotiSameCountry(row[internalCountryField], country)) : internal;

  // Hacking ético
  const withoutPlan = gotiTable('HE_SIN_PLAN').filter((row) => gotiSameCountry(row.APM_Countries, country));
  const withPlan = gotiTable('HE_CON_PLAN').filter((row) => gotiSameCountry(row.APM_Countries, country));
  const critical = withoutPlan.filter((row) => gotiPriority(row) === 'C');
  const high = withoutPlan.filter((row) => gotiPriority(row) === 'H');
  const quarter = Math.floor(today.getMonth() / 3);
  const quarterStart = new Date(today.getFullYear(), quarter * 3, 1);
  const yearEnd = new Date(today.getFullYear() + 1, 0, 1);
  const dueThisQuarter = withPlan.filter((row) => { const date = gotiToDate(row['Expected end date']); return date && date >= quarterStart && date < yearEnd && date.getFullYear() === today.getFullYear(); });
  const dueNextYear = withPlan.filter((row) => gotiToDate(row['Expected end date'])?.getFullYear() === today.getFullYear() + 1);
  const overdue = withPlan.filter((row) => { const date = gotiToDate(row['Expected end date']); return date && date < today; });
  const planned = gotiTable('HE_PLANIFICADO').filter((row) => gotiSameCountry(row.APM_Countries, country) && normalizeHeader(row.State) === 'new');
  const plannedLate = planned.filter((row) => gotiNumber(row['Days in New']) > GOTI_DELAY_LIMIT_DAYS);

  // Patching (el país sale del código APM en la CMDB)
  const servers = gotiTable('DATOS_PATCHING_OP_SOFT').filter((row) => gotiSameCountry(countryOfCode.get(normalizeApmCode(row['APM Code'])), country));
  const sum = (rows, ...columns) => rows.reduce((total, row) => total + columns.reduce((acc, column) => acc + gotiNumber(row[column]), 0), 0);
  const vulnsByApp = new Map();
  servers.forEach((row) => { const name = String(row.Application || '').trim(); vulnsByApp.set(name, (vulnsByApp.get(name) || 0) + gotiNumber(row['Tot. Vulns Open'])); });

  // CMDB: IMAC y relevancia
  const countryApps = apps.filter((row) => gotiSameCountry(row.Country, country));
  const imacStatus = (row) => normalizeHeader(row['IMAC/ IMOT status']);
  const imacInScope = countryApps.filter((row) => imacStatus(row) && imacStatus(row) !== 'out of scope');
  const imacIntegrated = imacInScope.filter((row) => imacStatus(row).startsWith('integrated') || imacStatus(row) === 'directly integrated');
  const imacPending = imacInScope.filter((row) => !imacIntegrated.includes(row));
  const isTrue = (value) => normalizeHeader(value) === 'true';

  // Casos críticos: System Manager con más vulnerabilidades de H.E sin plan.
  const managers = gotiCountBy(withoutPlan, (row) => managerOfCode.get(normalizeApmCode(row.APM_ApplicationCode)) || 'Sin System Manager en la CMDB');

  return {
    country, today,
    loads: {
      audits: gotiLastLoad(['Auditoria KPMG ICART', 'Auditoria IMP ICART', 'Auditoria Interna']),
      he: gotiLastLoad(['Datos Hacking Etico', 'Datos patching', 'H.E planificado a ejecutar']),
      patch: gotiLastLoad(['Patching Program OP Soft', 'Datos de APM'])
    },
    audits: {
      internalLoaded: internal.length > 0, internalRows,
      kpmg, kpmgStates: gotiCountBy(kpmg, (row) => row.Estado),
      kpmgDelayed: kpmgDelayed.length,
      kpmgShortDelay: kpmgDelayed.filter((row) => gotiNumber(row['Delay Days']) <= GOTI_DELAY_LIMIT_DAYS).length,
      kpmgLongDelay: kpmgDelayed.filter((row) => gotiNumber(row['Delay Days']) > GOTI_DELAY_LIMIT_DAYS).length,
      imp, impStates: gotiCountBy(imp, (row) => row.Estado)
    },
    he: {
      critical, high, withPlan,
      withPlanCritical: withPlan.filter((row) => gotiPriority(row) === 'C').length,
      withPlanHigh: withPlan.filter((row) => gotiPriority(row) === 'H').length,
      criticalApps: new Set(critical.map((row) => row.Application)).size,
      highApps: new Set(high.map((row) => row.Application)).size,
      topCritical: gotiCountBy(critical, (row) => row.Application).slice(0, 3),
      topHigh: gotiCountBy(high, (row) => row.Application).slice(0, 3),
      // Desde el trimestre en curso hasta fin de año (en el cuarto trimestre queda "Q4 AAAA").
      quarterLabel: `${quarter === 3 ? 'Q4' : `Q${quarter + 1}–Q4`} ${today.getFullYear()}`,
      nextYear: today.getFullYear() + 1,
      dueThisQuarter, dueNextYear, overdue,
      plannedApps: new Set(planned.map((row) => row.Application)).size,
      plannedLate: gotiCountBy(plannedLate, (row) => row.Application).map(([name]) => {
        const days = Math.max(...plannedLate.filter((row) => row.Application === name).map((row) => gotiNumber(row['Days in New'])));
        return `${name} (${days} días)`;
      })
    },
    patch: {
      servers: servers.length,
      software: sum(servers, 'Java Managed', 'Java Not Managed', 'SW Other'),
      linuxManual: sum(servers, 'OS Linux Manual Tot.'),
      linuxAutoServers: servers.filter((row) => gotiNumber(row['OS Linux Automatic Tot.']) > 0).length,
      windows: sum(servers, 'OS Windows'),
      topApps: [...vulnsByApp.entries()].filter(([, total]) => total > 0).sort((a, b) => b[1] - a[1]).slice(0, 8)
    },
    cmdb: {
      apps: countryApps.length,
      icr: countryApps.filter((row) => isTrue(row['ICR Relevant'])).length,
      dataProtection: countryApps.filter((row) => isTrue(row['Data protection relevant'])).length,
      imacInScope: imacInScope.length, imacIntegrated: imacIntegrated.length,
      imacPending: imacPending.map((row) => `${row.Nombre} (${row['IMAC/ IMOT status']})`),
      managers: managers.slice(0, 3)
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
  return filled.length ? `<ul class="goti-list">${filled.map((item) => `<li>${item}</li>`).join('')}</ul>` : '<p class="goti-missing">Sin registros para este país.</p>';
}
function gotiNamedCounts(entries) { return entries.map(([name, count]) => `${escapeHtml(name)} (${count})`).join(', '); }
function gotiSlide(number, title, subtitle, updated, body) {
  return `<article class="panel goti-slide"><header class="goti-slide-head"><div><h2>${escapeHtml(title)}</h2><p>${escapeHtml(subtitle)}</p></div><span class="goti-updated">Fecha de actualización: ${escapeHtml(updated)}<b>${number}</b></span></header>${body}</article>`;
}

function renderGotiAudits(model) {
  const { audits, country } = model;
  const kpmgStates = audits.kpmgStates.map(([state, count]) => `<b>${count}</b> ${escapeHtml(state)}`);
  const impStates = audits.impStates.map(([state, count]) => `<b>${count}</b> ${escapeHtml(state)}`);
  const internalBlock = audits.internalLoaded
    ? gotiList([`<b>${gotiFormat(audits.internalRows.length)}</b> registro(s) de auditoría interna para ${escapeHtml(country)}.`, 'El detalle por plan y vencimiento se habilita al conocer las columnas del archivo.'])
    : gotiMissing('auditoría interna', 'carga "Auditoria Interna Enel" en Cargas de datos.');
  const notes = (() => { try { return JSON.parse(localStorage.getItem(GOTI_NOTES_STORAGE_KEY) || '{}')[country] || ''; } catch { return ''; } })();
  return gotiSlide(1, 'Seguimiento de tareas y auditorías externas', `${country} · Auditoría interna y auditorías externas KPMG / IMP`, model.loads.audits, `
    <div class="goti-tiles">
      ${gotiTile(audits.internalLoaded ? gotiFormat(audits.internalRows.length) : 's/d', 'Auditoría interna', audits.internalLoaded ? 'Registros del país' : 'Falta cargar el archivo')}
      ${gotiTile(`${audits.kpmg.length} / ${audits.kpmgDelayed}`, 'KPMG', 'Tareas abiertas / con retraso', 'green')}
      ${gotiTile(audits.imp.length, 'IMP ICART', 'Tareas abiertas', 'green')}
    </div>
    <div class="goti-columns two">
      <section class="goti-box"><h3 class="navy">Auditoría interna · Vencimientos</h3>${internalBlock}</section>
      <section class="goti-box"><h3 class="green">Auditorías externas · KPMG / IMP</h3>
        <div class="goti-columns two compact">
          <div><h4>KPMG · ${audits.kpmg.length} tareas abiertas</h4>${gotiList(kpmgStates)}<p class="goti-delay"><b>${audits.kpmgDelayed} con retraso</b><br>${audits.kpmgShortDelay} ≤${GOTI_DELAY_LIMIT_DAYS} días · ${audits.kpmgLongDelay} &gt;${GOTI_DELAY_LIMIT_DAYS} días</p></div>
          <div><h4>IMP ICART · ${audits.imp.length} tareas abiertas</h4>${gotiList(impStates)}</div>
        </div>
        <p class="goti-footnote">Las exportaciones cargadas solo traen tareas abiertas: para mostrar las cerradas del año fiscal hay que exportar sin filtro. PWC no tiene fuente cargada.</p>
      </section>
    </div>
    <section class="goti-box"><h3>Notas del período</h3><textarea class="goti-notes" data-goti-notes rows="3" placeholder="Hitos manuales: self-assessment, auditorías iniciadas, etc. Se guardan para ${escapeHtml(country)} en este navegador.">${escapeHtml(notes)}</textarea></section>`);
}

function renderGotiHacking(model) {
  const { he, country } = model;
  const left = gotiList([
    `<b>${he.critical.length}</b> vulnerabilidades <b>Críticas</b> asociadas a ${he.criticalApps} APM`,
    `<b>${he.high.length}</b> vulnerabilidades <b>High</b> asociadas a ${he.highApps} APM`,
    he.topCritical.length ? `<b>Críticas</b> sin plan: mayor volumen en ${gotiNamedCounts(he.topCritical)}` : '',
    he.topHigh.length ? `<b>High</b> sin plan: mayor volumen en ${gotiNamedCounts(he.topHigh)}` : '',
    `<b>${he.plannedApps}</b> APM pendientes de ejecutar H.E${he.plannedLate.length ? `, ${he.plannedLate.length} con más de ${GOTI_DELAY_LIMIT_DAYS} días sin responder: ${escapeHtml(he.plannedLate.join(', '))}` : ''}`
  ]);
  const group = (rows, label) => {
    if (!rows.length) return `<li><b>${escapeHtml(label)}</b>: sin vulnerabilidades con vencimiento en el período.</li>`;
    const critical = rows.filter((row) => gotiPriority(row) === 'C').length;
    const apps = gotiAppsWithPriority(rows);
    return `<li><b>${apps.length} APM con vencimiento en ${escapeHtml(label)} | ${rows.length} vulnerabilidades: ${critical} Critical y ${rows.length - critical} High:</b> ${escapeHtml(apps.join(', '))}</li>`;
  };
  const right = `<ul class="goti-list">${group(he.dueThisQuarter, he.quarterLabel)}${group(he.dueNextYear, String(he.nextYear))}${he.overdue.length ? `<li class="goti-alert"><b>${he.overdue.length}</b> vulnerabilidades con plan ya vencido (fecha esperada anterior a hoy).</li>` : ''}</ul>`;
  return gotiSlide(2, 'Resumen Ejecutivo | Plan Hacking Ético y Vulnerabilidades', `Estado de vulnerabilidades ICT detectadas en hacking éticos — perímetro ${country}`, model.loads.he, `
    <div class="goti-tiles">
      ${gotiTile(he.critical.length, `Críticas — ${country}`, 'Sin plan de acción')}
      ${gotiTile(he.high.length, `Altas — ${country}`, 'Sin plan de acción')}
      ${gotiTile(he.withPlan.length, `Con plan — ${country}`, `${he.withPlanCritical} Críticas · ${he.withPlanHigh} Altas`, 'green')}
    </div>
    <div class="goti-columns two">
      <section class="goti-box"><h3 class="navy">${escapeHtml(country)} — Hacking Éticos · Sin plan de acción</h3>${left}</section>
      <section class="goti-box"><h3 class="green">${escapeHtml(country)} — Hacking Éticos · Con plan de acción</h3>${right}</section>
    </div>`);
}

function renderGotiPatching(model) {
  const { patch, cmdb, country } = model;
  const left = gotiList([
    `<b>Software Server:</b> ${gotiFormat(patch.software)} vulnerabilidades (Java y otros software)`,
    `<b>Linux Manual Patching:</b> ${gotiFormat(patch.linuxManual)} vulnerabilidades`,
    `<b>Linux Automatic Patching:</b> ${gotiFormat(patch.linuxAutoServers)} servidores que requieren alguna gestión`,
    patch.windows ? `<b>Windows:</b> ${gotiFormat(patch.windows)} vulnerabilidades` : '',
    patch.topApps.length ? `<b>Concentración en las siguientes aplicaciones:</b> ${gotiNamedCounts(patch.topApps.map(([name, total]) => [name, gotiFormat(total)]))}` : ''
  ]);
  const imacPercent = cmdb.imacInScope ? Math.round((cmdb.imacIntegrated / cmdb.imacInScope) * 100) : 0;
  const right = gotiList([
    `<b>Integración IMAC:</b> ${cmdb.imacIntegrated} de ${cmdb.imacInScope} APM en alcance (${imacPercent}%)`,
    cmdb.imacPending.length ? `<b>Pendientes de integrar:</b> ${escapeHtml(cmdb.imacPending.slice(0, 8).join(', '))}${cmdb.imacPending.length > 8 ? ` y ${cmdb.imacPending.length - 8} más` : ''}` : '',
    `<b>APM relevantes:</b> ${cmdb.icr} ICR Relevant · ${cmdb.dataProtection} Data Protection (de ${cmdb.apps} activos)`,
    cmdb.managers.length ? `<b>Casos críticos</b> (más vulnerabilidades H.E sin plan): ${gotiNamedCounts(cmdb.managers)}` : ''
  ]);
  return gotiSlide(3, 'Resumen Ejecutivo | Vulnerabilidades, Incidencias Cyber e IMAC', `Patching Program, incidencias Cyber CERT y estatus IMAC — ${country}`, model.loads.patch, `
    <div class="goti-tiles four">
      ${gotiTile(gotiFormat(patch.software), 'Vulnerabilidades Software Server', `${patch.servers} servidores del país`)}
      ${gotiTile(gotiFormat(patch.linuxManual), 'Vulnerabilidades Linux Manual', '')}
      ${gotiTile('s/d', 'Incidencias Cyber CERT', 'Sin fuente cargada', 'green')}
      ${gotiTile(`${imacPercent}%`, 'Integración IMAC', `${cmdb.imacIntegrated} de ${cmdb.imacInScope} APM`, 'purple')}
    </div>
    <div class="goti-columns three">
      <section class="goti-box"><h3 class="navy">Vulnerabilidades Patching Program</h3>${left}<p class="goti-footnote">La comparación con el mes anterior requiere guardar un histórico de cargas.</p></section>
      <section class="goti-box"><h3 class="green">Incidencias Cyber CERT</h3>${gotiMissing('incidencias CERT', 'no hay un archivo de notificaciones EvNOT cargado.')}</section>
      <section class="goti-box"><h3 class="purple">IMAC y relevancia de APM</h3>${right}${gotiMissing('controles RA sin plan', 'falta el Excel de Risk Analysis.')}</section>
    </div>`);
}

function refreshGotiCountryOptions() {
  const select = document.querySelector('#gotiCountry');
  const previous = select.value;
  const counts = gotiCountBy(gotiTable('DATO_APM').filter((row) => !isExcludedApplication(row) && !String(row.Country || '').includes(',')), (row) => row.Country)
    .filter(([name]) => name !== '(sin dato)');
  select.innerHTML = counts.map(([name, count]) => `<option value="${escapeHtml(name)}">${escapeHtml(name)} (${count} APM)</option>`).join('');
  const preferred = [previous, 'Chile'].find((name) => counts.some(([country]) => country === name));
  if (preferred) select.value = preferred;
}

function renderGoti() {
  const message = document.querySelector('#gotiMessage');
  const report = document.querySelector('#gotiReport');
  if (!gotiTable('DATO_APM').length) {
    report.innerHTML = '';
    message.textContent = 'Carga "Información del APM" para generar el reporte.';
    message.hidden = false;
    return;
  }
  refreshGotiCountryOptions();
  const country = document.querySelector('#gotiCountry').value;
  const model = buildGotiModel(country);
  message.textContent = `Se consideran los registros cuyo país es exactamente ${country}; los registros multipaís no se incluyen.`;
  message.hidden = false;
  report.innerHTML = renderGotiAudits(model) + renderGotiHacking(model) + renderGotiPatching(model);
}

// Se abre con el botón "Seguimiento por país" de la sección Seguimiento; "Seguimiento DU/DE" lo oculta.
document.querySelector('#followupCountryButton').addEventListener('click', async () => {
  await internalTablesReady;
  document.querySelectorAll('.followup-actions .button-green').forEach((button) => button.classList.toggle('selected', button.id === 'followupCountryButton'));
  document.querySelector('#followupPanel').hidden = true;
  document.querySelector('#countryReportPanel').hidden = false;
  renderGoti();
});
document.querySelector('#followupDudeButton').addEventListener('click', () => { document.querySelector('#countryReportPanel').hidden = true; });
document.querySelector('#gotiCountry').addEventListener('change', () => renderGoti());
document.querySelector('#gotiPrint').addEventListener('click', () => {
  document.body.classList.add('printing-goti');
  window.print();
});
window.addEventListener('afterprint', () => document.body.classList.remove('printing-goti'));
document.querySelector('#gotiReport').addEventListener('input', (event) => {
  if (!event.target.matches('[data-goti-notes]')) return;
  const country = document.querySelector('#gotiCountry').value;
  let notes = {};
  try { notes = JSON.parse(localStorage.getItem(GOTI_NOTES_STORAGE_KEY) || '{}'); } catch { notes = {}; }
  notes[country] = event.target.value;
  try { localStorage.setItem(GOTI_NOTES_STORAGE_KEY, JSON.stringify(notes)); } catch { showToast('No se pudieron guardar las notas en el navegador.'); }
});
