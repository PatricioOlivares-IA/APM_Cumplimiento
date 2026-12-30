// Seguimiento DU/DE (sección Seguimiento): replica diapositiva por diapositiva la presentación "Governance Compliance DU/DE" (37 diapositivas,
// misma numeración, títulos, columnas y tipos de gráfico) con los datos de los Excel oficiales. Lo que ningún Excel trae queda como "Sin datos".
// "Seguimiento por país" es el reporte de la segunda mitad de este archivo; aquí se reutilizan sus funciones (gotiTable, gotiSlide, gotiTile...).
// Criterios comprobados contra la presentación de octubre 2026:
// - APM activos: todos salvo Estado Retired o Cancelled. Se incluyen los gestionados por el negocio.
// - Gestionados por ICT: "BSN Initiative managed by ICT" e "ICT Initiative (IT4IT)"; el resto es negocio o externo.
// - Colombia, Costa Rica, Panamá y Guatemala forman un solo grupo, "Colombia y Centroamérica".
// - Un registro con más de un país es "Regional", salvo que todos sean de ese grupo.
// - Plan anual de hacking ético: actividades con Reason "Annual Plan".
// System DU-DE solo ve sus APM, porque todas las tablas se leen con gotiTable.
// Colombia y Centroamérica las ve la misma persona: siempre se cuentan en conjunto.
const DUDE_COLOMBIA_CA = 'Colombia y Centroamérica';
const DUDE_COLOMBIA_CA_KEYS = ['colombia', 'costa rica', 'panama', 'guatemala'];
const DUDE_MAIN_COUNTRIES = ['Argentina', 'Chile', DUDE_COLOMBIA_CA];
const DUDE_OTHER_BLOCK = 'Regional - Global';
const DUDE_BLOCKS = [...DUDE_MAIN_COUNTRIES, DUDE_OTHER_BLOCK];
const DUDE_NO_COUNTRY = 'Sin país';
const DUDE_SHARED_SYSTEMS = 'Control M / Datamart';
const DUDE_COUNTRY_NAMES = { espana: 'España', peru: 'Perú', panama: 'Panamá', mexico: 'México' };
const DUDE_ICT_MANAGED = ['bsn initiative managed by ict', 'ict initiative (it4it)'];
const DUDE_COLORS = ['#0f5c8c', '#e07b39', '#2f9e6e', '#8a5fbf', '#d4a72c', '#c0504d', '#4bacc6', '#7f7f7f'];
const DUDE_AGENDA = ['Auditorías', 'Patching Program (QUALYS)', 'Plan Hacking Ético y vulnerabilidades', 'Incidencias Cyber CERT', 'Monitoreo BIA/RA', 'SpringLAB adopción', 'Monitoreo APM'];
const DUDE_ANNEX = 8;
const DUDE_NOTES_KEY = 'Seguimiento DU/DE';
const DUDE_NO_SOURCE = 'Sin datos: ningún Excel oficial trae esta información.';

function dudeCountry(value) {
  const keys = gotiCountryKeys(value);
  if (!keys.length) return DUDE_NO_COUNTRY;
  if (keys.every((key) => DUDE_COLOMBIA_CA_KEYS.includes(key))) return DUDE_COLOMBIA_CA;
  if (keys.length > 1) return GOTI_REGIONAL;
  return DUDE_COUNTRY_NAMES[keys[0]] || String(value).trim();
}
// En los listados por APM, el grupo indica además el país cuando no es solo Colombia.
function dudeCountryLabel(value) {
  const country = dudeCountry(value);
  return country === DUDE_COLOMBIA_CA && gotiCountryKeys(value).join() !== 'colombia' ? `${country} (${String(value).trim().replace(/\s*,\s*/g, ', ')})` : country;
}
function dudeBlock(value) { const country = dudeCountry(value); return DUDE_MAIN_COUNTRIES.includes(country) ? country : DUDE_OTHER_BLOCK; }
function dudeCountryOrder(names) {
  const rank = (name) => { const index = [...DUDE_MAIN_COUNTRIES, GOTI_REGIONAL].indexOf(name); return index >= 0 ? index : [DUDE_NO_COUNTRY, DUDE_SHARED_SYSTEMS].includes(name) ? 9 : 5; };
  return [...new Set(names)].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, 'es'));
}
function dudeSum(rows, column) { return rows.reduce((total, row) => total + gotiNumber(row[column]), 0); }
function dudePercent(part, total) { return total ? `${Math.round((part / total) * 100)}%` : '0%'; }
function dudeDate(value) { const date = gotiToDate(value); return date ? formatReportValue(date) : '-'; }
function dudeFlag(name) {
  const code = { Argentina: 'ar', Chile: 'cl', [DUDE_COLOMBIA_CA]: 'co' }[name] || 'rg';
  return `<i class="dude-flag ${code}" aria-hidden="true"></i>`;
}

// Tabla con el estilo de la presentación. Las celdas son texto; { html } se inserta tal cual. Sin filas, conserva los encabezados.
function dudeTable(headers, rows, { tone = 'blue', numeric = [], total = null, empty = 'Sin registros.' } = {}) {
  const cell = (tag) => (value, index) => `<${tag}${numeric.includes(index) ? ' class="num"' : ''}>${value?.html ?? escapeHtml(String(value ?? '') || '-')}</${tag}>`;
  const body = rows.length ? rows.map((row) => `<tr>${row.map(cell('td')).join('')}</tr>`).join('') : `<tr><td class="dude-nodata" colspan="${headers.length}">${escapeHtml(empty)}</td></tr>`;
  return `<div class="dude-scroll" tabindex="0"><table class="dude-table ${tone}"><thead><tr>${headers.map(cell('th')).join('')}</tr></thead><tbody>${body}</tbody>${total && rows.length ? `<tfoot><tr>${total.map(cell('td')).join('')}</tr></tfoot>` : ''}</table></div>`;
}
function dudeBlankCells(count) { return Array(count).fill({ html: '' }); }
// Barras horizontales: cada entrada es [etiqueta, valor].
function dudeBars(entries, tone = 'blue') {
  if (!entries.length) return '<p class="dude-empty">Sin registros.</p>';
  const max = Math.max(...entries.map(([, value]) => value), 1);
  return `<div class="dude-bars">${entries.map(([label, value]) => `<div><span>${escapeHtml(label)}</span><i><b class="${tone}" style="width:${(value / max) * 100}%"></b></i><strong>${gotiFormat(value)}</strong></div>`).join('')}</div>`;
}
// Columnas verticales: groups es [etiqueta, [valores]] y series es [nombre, color]. Con una serie, cada columna usa su propio color.
function dudeColumns(groups, series, label = (value) => gotiFormat(value)) {
  if (!groups.length) return '<p class="dude-empty">Sin registros.</p>';
  const max = Math.max(...groups.flatMap(([, values]) => values), 1);
  const legend = series.length > 1 ? `<p class="dude-legend">${series.map(([name, color]) => `<span><i style="background:${color}"></i>${escapeHtml(name)}</span>`).join('')}</p>` : '';
  return `${legend}<div class="dude-columns">${groups.map(([name, values], group) => `<div><div class="bars">${values.map((value, index) => `<div style="height:${(value / max) * 100}%;background:${series.length > 1 ? series[index][1] : dudeColor(group)}"><b>${escapeHtml(label(value, index))}</b></div>`).join('')}</div><span>${escapeHtml(name)}</span></div>`).join('')}</div>`;
}
function dudeColor(index) { return DUDE_COLORS[Math.min(index, DUDE_COLORS.length - 1)]; }
function dudeDonut(values, unit) {
  const total = values.reduce((sum, value) => sum + value, 0);
  let offset = 25;
  const arcs = values.map((value, index) => {
    const share = (value / total) * 100;
    const arc = `<circle cx="21" cy="21" r="15.915" fill="none" stroke="${dudeColor(index)}" stroke-width="6" stroke-dasharray="${share} ${100 - share}" stroke-dashoffset="${offset}"/>`;
    offset -= share;
    return arc;
  }).join('');
  return `<svg class="dude-donut" viewBox="0 0 42 42" role="img" aria-label="${total} ${escapeHtml(unit)}">${arcs}<text x="21" y="21.5" text-anchor="middle" class="big">${total}</text><text x="21" y="26" text-anchor="middle" class="small">${escapeHtml(unit)}</text></svg>`;
}
function dudeBox(title, tone, body) { return `<section class="goti-box"><h3 class="${tone}">${escapeHtml(title)}</h3>${body}</section>`; }
function dudeNote(text) { return `<p class="goti-footnote">${escapeHtml(text)}</p>`; }
function dudeCallout(items) { return `<div class="dude-callout">${items.map((item) => `<p>${escapeHtml(item)}</p>`).join('')}</div>`; }
// Desglose de "Colombia y Centroamérica": entries es [qué se cuenta, [valores de país de los registros]].
function dudeGroupNote(entries) {
  const lines = entries.map(([label, countries]) => {
    const keys = countries.filter((value) => dudeCountry(value) === DUDE_COLOMBIA_CA).map(gotiCountryKeys);
    const own = (key) => keys.filter((list) => list.length === 1 && list[0] === key).length;
    const parts = [['Colombia', own('colombia')], ['Panamá', own('panama')], ['Guatemala', own('guatemala')], ['Costa Rica', own('costa rica')], ['Varios países del grupo', keys.filter((list) => list.length > 1).length]];
    return keys.length ? `<b>${escapeHtml(label)}</b> ${parts.map(([name, count]) => `${name} ${gotiFormat(count)}`).join(' · ')}` : '';
  }).filter(Boolean);
  return lines.length ? `<div class="dude-callout dude-group">${[`${DUDE_COLOMBIA_CA} incluye:`, ...lines].map((line) => `<p>${line}</p>`).join('')}</div>` : '';
}

function buildDudeData() {
  const apps = gotiTable('DATO_APM');
  const byCode = new Map(apps.map((row) => [normalizeApmCode(row['Digital Object Code']), row]));
  const active = apps.filter((row) => !['retired', 'cancelled'].includes(normalizeHeader(row.Estado)));
  return {
    apps, active, year: new Date().getFullYear(),
    retired: apps.filter((row) => !active.includes(row)),
    app: (code) => byCode.get(normalizeApmCode(code)),
    manager: (code) => byCode.get(normalizeApmCode(code))?.['System Manager'] || '-',
    kpmg: gotiTable('DATOS_AUDITORIA_KPMG_ICART'), pwc: gotiTable('DATOS_AUDITORIA_IMP_ICART'), internal: gotiTable('DATOS_AUDITORIA_INTERNA'),
    withoutPlan: gotiTable('HE_SIN_PLAN'), withPlan: gotiTable('HE_CON_PLAN'), planned: gotiTable('HE_PLANIFICADO'),
    servers: gotiTable('DATOS_PATCHING_OP_SOFT'),
    loads: {
      audits: gotiLastLoad(['Auditoria KPMG ICART', 'Auditoria IMP ICART']),
      he: gotiLastLoad(['Datos Hacking Etico', 'Datos patching', 'H.E planificado a ejecutar']),
      patch: gotiLastLoad(['Patching Program OP Soft', 'Datos de APM']),
      apm: gotiLastLoad(['Datos de APM'])
    }
  };
}

// Diapositiva 3 · KPMG y PWC
function dudeAuditCountry(row) {
  const country = dudeCountry(row.Country);
  return country === DUDE_NO_COUNTRY && /datamart|control.?m\b/i.test(String(row.Application ?? '')) ? DUDE_SHARED_SYSTEMS : country;
}
function dudeAuditStates(rows, baseStates) {
  const extra = gotiCountBy(rows, (row) => row.Estado).map(([state]) => state).filter((state) => !baseStates.some(([base]) => normalizeHeader(base) === normalizeHeader(state)));
  const states = [...baseStates, ...extra.map((state) => [state, state])];
  const count = (list, state) => list.filter((row) => (String(row.Estado ?? '').trim() ? normalizeHeader(row.Estado) === normalizeHeader(state) : state === '(sin dato)')).length;
  const line = (label, list) => [label, ...states.map(([state]) => count(list, state) || '-'), list.length];
  return {
    chart: dudeColumns(states.map(([state, label]) => [label, [count(rows, state)]]).filter(([, [value]]) => value), [['Tareas', '']]),
    table: dudeTable(['País', ...states.map(([, label]) => label), 'Total'], dudeCountryOrder(rows.map(dudeAuditCountry)).map((country) => line(country, rows.filter((row) => dudeAuditCountry(row) === country))), { numeric: [...states, ''].map((_, index) => index + 1), total: line('Total', rows) })
  };
}
function dudeAudits(data, add) {
  const delayed = data.kpmg.filter((row) => !gotiIsClosed(row) && gotiNumber(row['Delay Days']) > 0).sort((a, b) => gotiNumber(b['Delay Days']) - gotiNumber(a['Delay Days']));
  const isLate = (row) => gotiNumber(row['Delay Days']) > GOTI_DELAY_LIMIT_DAYS;
  const line = (label, rows) => { const late = rows.filter(isLate).length; return [label, rows.length, rows.length - late || '-', late || '-']; };
  const delayHeaders = ['País', 'Tasks Delay', 'Tasks ≤10gg', 'Tasks >10gg'];
  const kpmg = dudeAuditStates(data.kpmg, [['Closed', 'Closed'], ['Integration', 'Integration'], ['Open', 'Open'], ['Rework', 'Rework'], ['Verified', 'Verified']]);
  const pwc = dudeAuditStates(data.pwc, [['Closed', 'Closed'], ['Further Analysis', 'F. Analysis'], ['Open', 'Open'], ['Proposal Reject', 'P. Reject'], ['Verified', 'Verified']]);
  add(1, 'Estatus Auditorías Externas', `KPMG y PWC - actualizado al ${data.loads.audits}`, data.loads.audits, `
    <div class="goti-columns two">
      ${dudeBox(`Auditoría KPMG - FY ${gotiMainFiscalYear(data.kpmg) || data.year}`, 'navy', kpmg.table)}
      ${dudeBox(`Monitoreo Independiente PWC - FY ${gotiMainFiscalYear(data.pwc) || data.year}`, 'navy', pwc.table)}
      ${dudeBox('Auditoría KPMG — Tasks en Delay', 'navy', `<div class="dude-split">${kpmg.chart}${dudeTable(delayHeaders, dudeCountryOrder(delayed.map(dudeAuditCountry)).map((country) => line(country, delayed.filter((row) => dudeAuditCountry(row) === country))), { numeric: [1, 2, 3], total: line('Total', delayed), empty: 'Sin tareas con retraso.' })}</div>`)}
      ${dudeBox('Monitoreo PWC — Tasks en Delay', 'navy', `<div class="dude-split">${pwc.chart}${dudeTable(delayHeaders, [], { empty: 'Sin datos: el Excel de PWC no trae los días de retraso.' })}</div>`)}
    </div>
    ${dudeGroupNote([['Tareas KPMG:', data.kpmg.map((row) => row.Country)], ['Tareas PWC:', data.pwc.map((row) => row.Country)]])}`);
}
// Auditoría interna: una diapositiva por cada código y país que trae el Excel.
function dudeInternalAudit(data, add) {
  const loaded = (internalTables.get('DATOS_AUDITORIA_INTERNA') || []).length > 0;
  const missing = '<p class="dude-empty">Sin datos: falta el Excel "Auditoria Interna Enel".</p>';
  const names = ['ICT', 'ICT/BSN', 'BSN'];
  const plural = (count, one, many) => `${gotiFormat(count)} ${count === 1 ? one : many}`;
  const rowsOf = (country) => data.internal.filter((row) => dudeCountry(row['País']) === country);
  const countriesOf = (code) => dudeCountryOrder(data.internal.filter((row) => ['Plan', 'Tarea'].includes(row.Tipo) && internalAuditCode(row) === code).map((row) => dudeCountry(row['País'])));
  const pages = loaded ? internalAuditCodes(data.internal).flatMap((code) => countriesOf(code).map((country) => [code, country])) : DUDE_MAIN_COUNTRIES.map((country) => ['26054', country]);
  if (!pages.length) add(1, 'Auditoría interna', 'Seguimientos planes de acción', gotiLastLoad(['Auditoria Interna']), '<p class="dude-empty">Sin tareas de auditoría interna asignadas.</p>', undefined, 'auditoria');
  pages.forEach(([code, country]) => {
    const audit = internalAuditSummary(rowsOf(country), code);
    const { plans, items, overdue, assigned, byDate } = audit;
    const [one, many, doneOne, doneMany] = audit.units;
    // Las notas de la 26054 conservan el número que tenían (4 a 6); las demás se guardan por código y país.
    const mainIndex = code === '26054' ? DUDE_MAIN_COUNTRIES.indexOf(country) : -1;
    const plan = (name) => (loaded ? gotiFormat(assigned(plans, name).length) : 's/d');
    const shares = names.map((name) => assigned(items, name).length);
    const business = assigned(audit.pending, 'BSN');
    const late = overdue.filter(audit.isApproval).length;
    const distribution = items.length
      ? `<div class="dude-split">${dudeDonut(shares, many)}<div class="dude-audit-legend">${names.map((name, index) => `<p><i style="background:${dudeColor(index)}"></i>${name}<b>${shares[index]} | ${dudePercent(shares[index], items.length)}</b></p>`).join('')}</div></div>`
      : '<p class="dude-empty">Sin registros.</p>';
    const messages = gotiList([
      `${plural(audit.done, `${one} ${doneOne}`, `${many} ${doneMany}`)} de ${gotiFormat(items.length)} y ${gotiFormat(audit.approval)} en aprobación del auditor`,
      overdue.length ? `<b>${plural(overdue.length, one, many)} con fecha vencida sin completar:</b> ${gotiFormat(late)} en aprobación del auditor y ${gotiFormat(overdue.length - late)} en curso` : '',
      audit.upcoming.length ? `Próximo vencimiento: ${plural(audit.upcoming[0][1], one, many)} el ${escapeHtml(audit.upcoming[0][0])}` : '',
      business.length ? `${plural(business.length, `${one} pendiente`, `${many} pendientes`)} a cargo solo del BSN (${escapeHtml(byDate(business).map(([date, count]) => `${count} el ${date}`).join(', '))})` : ''
    ]);
    add(1, internalAuditTitle(code, data.internal), `${country} - Seguimientos planes de acción`, loaded ? gotiLastLoad(['Auditoria Interna']) : 'sin archivo', `
      <div class="dude-wide-left"><div>
        <div class="goti-tiles">${gotiTile(loaded ? gotiFormat(plans.length) : 's/d', 'Planes totales', '')}${gotiTile(plan('ICT'), 'Planes asignados a ICT', '')}${gotiTile(plan('ICT/BSN'), 'Planes asignados a ICT/BSN', '')}</div>
        ${dudeBox(`Fecha de finalización de ${many === 'planes' ? 'los planes' : 'tareas por planes'}`, 'navy', `<p class="dude-sub">Cantidad de ${many} con cierre previsto por periodo</p>${loaded ? dudeColumns(byDate(items).map(([date, count]) => [date, [count]]), [[many, '']]) : missing}`)}
      </div><div>
        ${dudeBox(`Distribución ${many} por asignación`, 'navy', `<p class="dude-sub">Participación sobre ${loaded ? `${gotiFormat(items.length)} ${items.length === 1 ? one : many}` : 'el total de tareas'}</p>${loaded ? distribution : missing}`)}
        ${dudeBox('MENSAJE CLAVE', 'orange', loaded ? (items.length ? messages : '<p class="dude-empty">Sin registros.</p>') : missing)}
      </div></div>`, country, mainIndex >= 0 ? mainIndex + 4 : `${code}|${country}`);
  });
}
// Diapositiva 7 · BIA/RA y obsolescencia
function dudeMissingDate(data, field) { return data.active.filter((row) => !row[field]); }
function dudeBiaRa(data, add) {
  const bia = dudeMissingDate(data, 'BIA Validity Date');
  const ra = dudeMissingDate(data, 'Risk Analysis Validity Date');
  const both = bia.filter((row) => ra.includes(row)).length;
  const count = (rows, country) => rows.filter((row) => dudeCountry(row.Country) === country).length;
  const groups = dudeCountryOrder([...bia, ...ra].map((row) => dudeCountry(row.Country))).map((country) => [country === GOTI_REGIONAL ? 'Multipaís' : country, [count(bia, country), count(ra, country)]]);
  add(1, 'BIA/RA faltantes y obsolescencia tecnológica', 'Sistemas relevantes para energizarse, con acciones de actualización en curso', data.loads.apm, `
    <div class="dude-wide-left"><div>
      <div class="goti-tiles four">${gotiTile(bia.length, 'Sin BIA', '')}${gotiTile(ra.length, 'Sin RA', '', 'red')}${gotiTile(both, 'Sin ambos', '', 'purple')}${gotiTile('s/d', 'Con obsolescencia', '', 'orange')}</div>
      ${dudeBox('BIA y Risk Analysis faltantes por país', 'navy', `<p class="dude-sub">Número y participación sobre el total de cada categoría</p>${dudeColumns(groups, [['Sin BIA', '#0077a8'], ['Sin RA', '#e3000f']], (value, index) => `${value} | ${dudePercent(value, (index ? ra : bia).length)}`)}`)}
    </div>
      ${dudeBox('Obsolescencia tecnológica', 'orange', `<p class="dude-sub">Sistemas propuestos para inclusión y seguimiento en TUP</p><p class="dude-empty">${DUDE_NO_SOURCE}</p>`)}
    </div>
    ${dudeGroupNote([['Sin BIA:', bia.map((row) => row.Country)], ['Sin RA:', ra.map((row) => row.Country)]])}`);
}

// Diapositivas 9 a 13 · Patching. El país sale del código APM en la CMDB.
function dudeSoftwareSum(rows) { return ['Java Managed', 'Java Not Managed', 'SW Other'].reduce((total, column) => total + dudeSum(rows, column), 0); }
function dudeServersOf(data, block) { return data.servers.filter((row) => dudeBlock(data.app(row['APM Code'])?.Country) === block); }
function dudePatching(data, add) {
  const automatic = data.servers.filter((row) => gotiNumber(row['OS Linux Automatic Tot.']) > 0);
  const countryOf = (row) => data.app(row['APM Code'])?.Country;
  const country = (row) => dudeCountry(countryOf(row));
  const names = [...new Set(automatic.map(country))].sort((a, b) => b.localeCompare(a, 'es'));
  add(2, 'Patching Program - QUALYS', 'Estado de vulnerabilidades ICT Argentina, Chile, Colombia y Centroamérica, y Regional - Pendientes de remediación', data.loads.patch, `
    <div class="dude-wide-left">
      ${dudeBox('Operating System Automática · servidores con vulnerabilidades', 'navy', `${dudeBars(names.map((name) => [name, automatic.filter((row) => country(row) === name).length]))}<p class="dude-empty">Sin datos de To be Included, Reboot After Patching, Not Patched, No Reboot e In Exception: ningún Excel oficial trae el estado de reinicio.</p>`)}
      ${dudeBox('Totales a Gestionar', 'orange', `<div class="dude-flags">${DUDE_BLOCKS.map((block) => `<div>${dudeFlag(block)}<span>${escapeHtml(block)}</span><strong>${gotiFormat(dudeServersOf(data, block).filter((row) => automatic.includes(row)).length)} Server<small>${gotiFormat(dudeSum(dudeServersOf(data, block), 'OS Linux Automatic Tot.'))} Vuln</small></strong></div>`).join('')}</div>`)}
    </div>
    ${dudeGroupNote([['Servidores con vulnerabilidades automáticas:', automatic.map(countryOf)]])}
    ${dudeNote('Sin el estado de reinicio, "Totales a Gestionar" cuenta todos los servidores con vulnerabilidades automáticas abiertas. Vuln es la suma de OS Linux Automatic Tot.')}`);
  // Una fila por APM y Tag Type, como en la presentación.
  const group = (rows) => {
    const groups = new Map();
    rows.forEach((row) => { const key = `${normalizeApmCode(row['APM Code'])}|${row['Tag Type'] ?? ''}`; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(row); });
    return [...groups.values()];
  };
  const base = ([row]) => [data.app(row['APM Code'])?.['System Manager'] || row['System Manger'], row['APM Code'], row.Application, row['Tag Type']];
  const month = (now) => `<div class="dude-months"><div><span>Archivo actual</span><strong>${now}</strong></div><div class="old"><span>Mes anterior</span><strong>s/d</strong></div></div>`;
  DUDE_BLOCKS.forEach((block) => {
    const servers = dudeServersOf(data, block);
    const manual = servers.filter((row) => gotiNumber(row['OS Linux Manual Tot.']) > 0);
    const softwareServers = servers.filter((row) => dudeSoftwareSum([row]) > 0);
    const manualRows = group(manual).map((rows) => [...base(rows), dudeSum(rows, 'OS Linux Manual Patchable'), dudeSum(rows, 'OS Linux Manual Tot.')]).sort((a, b) => b[5] - a[5]);
    const softwareRows = ['Java Managed', 'Java Not Managed', 'SW Other'].flatMap((column) => group(servers.filter((row) => gotiNumber(row[column]) > 0)).map((rows) => [...base(rows), column, rows.length])).sort((a, b) => b[5] - a[5]);
    const total = dudeSum(manual, 'OS Linux Manual Tot.');
    const planned = dudeSum(manual, 'Tot. OS Linux Manual Planned');
    add(2, 'Patching Program - QUALYS', `Estado de vulnerabilidades ICT ${block} - Pendientes de planes de remediación`, data.loads.patch, `
      <h3 class="dude-heading">Operating System Manual</h3>
      <div class="dude-patch">${dudeTable(['System Manager', 'APM Code', 'Application', 'Tag Type', 'Suma Pat Vulns', 'Suma de N. Tot. Vulns'], manualRows, { numeric: [4, 5], tone: 'plain', total: ['Total', ...dudeBlankCells(3), gotiFormat(dudeSum(manual, 'OS Linux Manual Patchable')), gotiFormat(total)] })}${month(`${gotiFormat(total)} Vuln`)}</div>
      <h3 class="dude-heading">Software Server</h3>
      <div class="dude-patch">${dudeTable(['System Manager', 'APM Code', 'Application', 'Tag Type', 'Software', 'Recuento de Server'], softwareRows, { numeric: [5], tone: 'plain', total: ['Total', ...dudeBlankCells(4), gotiFormat(softwareServers.length)] })}${month(`${gotiFormat(softwareServers.length)} Server<br>${gotiFormat(dudeSoftwareSum(servers))} Vuln`)}</div>
      ${block === DUDE_COLOMBIA_CA ? dudeGroupNote([['Servidores con Operating System Manual:', manual.map(countryOf)], ['Servidores con Software Server:', softwareServers.map(countryOf)]]) : ''}
      ${dudeNote(`Del total de Operating System Manual, ${gotiFormat(planned)} ya tienen plan y ${gotiFormat(total - planned)} siguen pendientes. El Excel solo separa el software en Java Managed, Java Not Managed y SW Other; un servidor puede estar en más de un tipo, y el total lo cuenta una vez.`)}`, block);
  });
}

// Diapositivas 15 y 16 · CERT
function dudeCert(data, add) {
  add(4, 'Incidencias Cyber CERT', 'Incidencias en curso', 'sin archivo', `
    ${dudeCallout(['Al día de hoy se está trabajando para cumplir con las fechas planificadas, se mantiene monitoreo constante'])}
    <h3 class="dude-heading">Incidencias en curso con planificación</h3>
    ${dudeTable(['N° Plan', 'CRISE', 'Estado', 'Descripción incidencia', 'País', 'Fecha planificación'], [], { empty: DUDE_NO_SOURCE })}
    <h3 class="dude-heading">War Room TEAMS ante posible seguimiento de incidencias Cyber Security</h3>
    ${gotiList(['Chile', 'Argentina', 'Colombia'].map((country) => `War Room Cyber Incidencias ICT ${country}`))}`);
  add(4, 'Incidencias Cyber CERT', 'Eventos / Notificaciones', 'sin archivo', `
    ${dudeCallout(['Diariamente CERT crea o actualiza notificaciones asociadas a eventos, sobre las que vamos solicitando vuestro feedback'])}
    ${dudeTable(['Number', 'Producto afectado', 'Subject', 'Attention level', 'Environment', 'Category', 'Create Date', 'Comentario'], [], { empty: DUDE_NO_SOURCE })}`);
}

// Diapositivas 18 a 24 · Hacking ético
function dudeHackingTable(data, rows, tone) {
  const groups = gotiGroupByCode(rows, 'APM_ApplicationCode', 'Application').sort((a, b) => b.rows.length - a.rows.length || a.name.localeCompare(b.name, 'es'));
  const table = dudeTable(['Código', 'Aplicación', 'Cant.', 'First Check Date*', 'System Manager'], groups.map((group, index) => [
    group.code, { html: `<i class="dude-dot" style="background:${dudeColor(index)}"></i>${escapeHtml(group.name)}` }, group.rows.length, dudeDate(data.app(group.code)?.['Last Ethical Hacking Date']), data.manager(group.code)
  ]), { tone, numeric: [2], empty: 'Sin vulnerabilidades pendientes de plan.' });
  return `<div class="dude-chart-row"><div><strong>${rows.length} vuln. ${tone === 'critical' ? 'Critical' : 'High'}</strong>${groups.length ? dudeDonut(groups.map((group) => group.rows.length), tone === 'critical' ? 'Critical' : 'High') : ''}</div>${table}</div>`;
}
// Tabla de vencimientos: APM y prioridad contra año y trimestre.
function dudePlanTable(rows) {
  if (!rows.length) return '<p class="dude-empty">Sin vulnerabilidades con plan de acción.</p>';
  const quarterOf = (row) => { const date = gotiToDate(row['Expected end date']); return date ? `${date.getFullYear()}-Q${Math.floor(date.getMonth() / 3) + 1}` : 'Sin fecha'; };
  const quarters = [...new Set(rows.map(quarterOf))].sort();
  const years = [...new Set(quarters.map((quarter) => quarter.slice(0, 4)))].map((year) => ({ year, quarters: quarters.filter((quarter) => quarter.startsWith(year)) }));
  const undated = (year) => year === 'Sin ';
  const single = ({ year, quarters: own }) => undated(year) || own.length < 2;
  const cells = (list) => years.map(({ year, quarters: own }) => own.map((quarter) => `<td class="num">${list.filter((row) => quarterOf(row) === quarter).length || ''}</td>`).join('') + (single({ year, quarters: own }) ? '' : `<td class="num sub">${list.filter((row) => quarterOf(row).startsWith(year)).length || ''}</td>`)).join('') + `<td class="num"><b>${list.length}</b></td>`;
  const groups = gotiGroupByCode(rows, 'APM_ApplicationCode', 'Application').sort((a, b) => a.code.localeCompare(b.code));
  const body = groups.map((group) => {
    const priorities = [['Critical', 'C'], ['High', 'H']].map(([label, key]) => [label, group.rows.filter((row) => gotiPriority(row) === key)]).filter(([, list]) => list.length);
    return priorities.map(([label, list], index) => `<tr>${index ? '' : `<td rowspan="${priorities.length}">${escapeHtml(group.code)}</td><td rowspan="${priorities.length}">${escapeHtml(group.name)}</td>`}<td class="dude-${label.toLowerCase()}">${label}</td>${cells(list)}</tr>`).join('');
  }).join('');
  return `<div class="dude-scroll" tabindex="0"><table class="dude-table blue"><thead><tr><th rowspan="2">APM Code</th><th rowspan="2">Application</th><th rowspan="2">Prioridad</th>${years.map(({ year, quarters: own }) => `<th class="num" colspan="${single({ year, quarters: own }) ? 1 : own.length + 1}">${undated(year) ? 'Sin fecha' : year}</th>`).join('')}<th class="num" rowspan="2">Total general</th></tr><tr>${years.map(({ year, quarters: own }) => (undated(year) ? '<th></th>' : `${own.map((quarter) => `<th class="num">${quarter.slice(5)}</th>`).join('')}${single({ year, quarters: own }) ? '' : '<th class="num">Total</th>'}`)).join('')}</tr></thead><tbody>${body}</tbody><tfoot><tr><td colspan="3">Total general</td>${cells(rows)}</tr></tfoot></table></div>`;
}
function dudePlannedRows(data) {
  return gotiGroupByCode(data.planned, 'APM_ApplicationCode', 'Application').map((group) => ({ group, country: dudeCountry(group.rows[0].APM_Countries), label: dudeCountryLabel(group.rows[0].APM_Countries), manager: group.rows[0].APM_System_Manager || data.manager(group.code), days: dudeSum(group.rows, 'Days in New') }));
}
const DUDE_PLANNED_NOTES = ['Aseguremos que se realice el chequeo o el re chequeo en la fecha planificada', 'Por favor estar atentos a la herramienta Cyber Assurance Tool.'];
function dudeHacking(data, add) {
  DUDE_BLOCKS.forEach((block) => {
    const pending = data.withoutPlan.filter((row) => dudeBlock(row.APM_Countries) === block);
    const planned = data.withPlan.filter((row) => dudeBlock(row.APM_Countries) === block);
    add(3, 'Plan Hacking Ético y vulnerabilidades', `Hacking Éticos ${data.year}, estado de vulnerabilidades ICT ${block}`, data.loads.he, `
      <div class="goti-columns two dude-top"><div>
        <h3 class="dude-heading">Vulnerabilidades SIN PLAN de acción</h3>
        ${dudeHackingTable(data, pending.filter((row) => gotiPriority(row) === 'C'), 'critical')}
        ${dudeHackingTable(data, pending.filter((row) => gotiPriority(row) === 'H'), 'high')}
        ${dudeCallout(['Definir plan y fecha de remediación para vulnerabilidades Critical/High pendientes', 'Ingresar a planes en Cyber Assurance Tool'])}
      </div><div>
        <h3 class="dude-heading">Vulnerabilidades CON PLAN de acción</h3>
        ${dudePlanTable(planned)}
      </div></div>
      ${block === DUDE_COLOMBIA_CA ? dudeGroupNote([['Vulnerabilidades sin plan:', pending.map((row) => row.APM_Countries)], ['Vulnerabilidades con plan:', planned.map((row) => row.APM_Countries)]]) : ''}
      ${dudeNote('* Los Excel de hacking ético no traen First Check Date; se muestra la última fecha de hacking ético de la CMDB (Last Ethical Hacking Date).')}`, block);
  });
  const annual = data.planned.filter((row) => normalizeHeader(row.Reason).includes('annual plan'));
  const annualApps = gotiGroupByCode(annual, 'APM_ApplicationCode', 'Application').length;
  add(3, `Recordatorio HE ${data.year} - Planificados y pendientes de ejecutar.`, `${annualApps} APM Pendientes de Ejecución de Hacking Ético – PLAN ${data.year}`, data.loads.he, `
    ${dudeTable(['APM Code', 'Nome', 'Country', 'STATUS EH', 'TICKET AT', 'System Manager'], annual.map((row) => [row.APM_ApplicationCode, row.Application, dudeCountryLabel(row.APM_Countries), row.State, row['EH Plan'], row.APM_System_Manager || data.manager(row.APM_ApplicationCode)]))}
    ${dudeCallout(DUDE_PLANNED_NOTES)}`);
  add(3, 'Cartas a Proveedores por Vulnerabilidades Critical/High', 'Envío de cartas por APM', 'sin archivo', `
    ${dudeTable(['APM Code', 'Application', 'País', 'System Manager', 'Envío Carta', 'Comentario System Manager'], [], { tone: 'light', empty: DUDE_NO_SOURCE })}
    ${dudeCallout(['Por favor enviar a los proveedores y copiar a los responsables de Governance.'])}`);
  const done = ['directly integrated', 'integrated by parent', 'integrated by other do', 'integrated by modules', 'out of scope', 'decommissioned'];
  const imac = data.active.filter((row) => ['icr', 'gdpr'].includes(normalizeHeader(row['IMAC / IMOT Priorization'])) && !done.includes(normalizeHeader(row['IMAC/ IMOT status'])));
  const order = dudeCountryOrder(imac.map((row) => dudeCountry(row.Country)));
  imac.sort((a, b) => order.indexOf(dudeCountry(a.Country)) - order.indexOf(dudeCountry(b.Country)));
  add(3, `MBO ${data.year} | Seguimiento de IMAC y APMs Pendientes de Producción`, 'Estatus implementación IMAC en nuestro perímetro', data.loads.apm, `
    ${dudeBox('IMAC Integración - ICT Argentina, Chile, Colombia y Centroamérica', 'peach', dudeTable(['País', 'APM', 'Nombre APM', 'System Manager', 'Fecha integración', 'Comentarios'], imac.map((row) => [dudeCountryLabel(row.Country), row['Digital Object Code'], row.Nombre, row['System Manager'], 's/d', row['IMAC/ IMOT status']]), { tone: 'grey', empty: 'Sin APM pendientes de integrar.' }))}
    ${dudeNote('La lista del MBO y la fecha de integración no vienen en ningún Excel: se muestran las APM ICR o GDPR pendientes de integrar según la CMDB, y en Comentarios su estado IMAC.')}`);
}

// Diapositiva 26 · Controles RA
function dudeRiskControls(data, add) {
  add(5, 'Monitoreo RA – Controles sin plan de remediación', 'Número de controles sin planes de remediación en los RA', 'sin archivo', `
    ${dudeCallout(['En los RA de nuestro perímetro se detectan controles sin planes de remediación. Para solucionar este pendiente se debe ingresar a cada RA y colocar un plan de remediación por cada control que indicamos que no hacemos o se realiza de forma parcial.'])}
    <div class="goti-columns two">
      ${dudeBox('Detalle de los controles sin planes de acción pendientes', 'navy', dudeTable(['País', 'Controles'], DUDE_MAIN_COUNTRIES.map((country) => [country, 's/d']), { numeric: [1], total: ['Total general', 's/d'] }))}
      ${dudeBox('Controles RA Sin Tratamiento', 'navy', `<p class="dude-empty">${DUDE_NO_SOURCE}</p>`)}
    </div>
    ${dudeCallout(['Plan de seguimiento:', 'Nos reuniremos con todos los System Manager involucrados en APM relevantes (ICR, GDPR o BIA Relevante)'])}`);
}

// Diapositivas 28 y 29 · Monitoreo APM
function dudeMonitoring(data, add) {
  const isIct = (row) => DUDE_ICT_MANAGED.includes(normalizeHeader(row['Managed by']));
  const ict = data.active.filter(isIct);
  const business = data.active.filter((row) => !isIct(row));
  const perimeter = 'Perímetro ICT Argentina, Chile, Colombia y Centroamérica';
  const entries = (rows) => { const countries = rows.map((row) => dudeCountry(row.Country)); return [...new Set(countries)].sort((a, b) => b.localeCompare(a, 'es')).map((country) => [country, countries.filter((name) => name === country).length]); };
  add(7, `Monitoreo APM al ${data.loads.apm}`, perimeter, data.loads.apm, `
    <p class="dude-total">Total ${data.active.length} APM Activos</p>
    <div class="goti-columns two">
      ${dudeBox(`${ict.length} APM Activos – Gestionados por ICT`, 'navy', dudeBars(entries(ict)))}
      ${dudeBox(`${business.length} APM Activos – Gestionados por negocio o Externos`, 'navy', dudeBars(entries(business)))}
    </div>
    <div class="dude-center">${dudeBox(`${data.retired.length} APM Retirados o cancelados`, 'orange', dudeBars(entries(data.retired), 'peach'))}</div>
    ${dudeGroupNote([['APM activos:', data.active.map((row) => row.Country)], ['APM retirados o cancelados:', data.retired.map((row) => row.Country)]])}`);
  const inYear = (row, field) => gotiToDate(row[field])?.getFullYear() === data.year;
  const byDate = (field) => (a, b) => gotiToDate(a[field]) - gotiToDate(b[field]);
  const production = data.active.filter((row) => ['definition', 'validated'].includes(normalizeHeader(row['Lifecycle Status'])) && inYear(row, 'Expected date to production'));
  const order = dudeCountryOrder(production.map((row) => dudeCountry(row.Country)));
  production.sort((a, b) => order.indexOf(dudeCountry(a.Country)) - order.indexOf(dudeCountry(b.Country)) || a['Lifecycle Status'].localeCompare(b['Lifecycle Status']) || byDate('Expected date to production')(a, b));
  const retiring = data.active.filter((row) => inYear(row, 'Expected End of Life')).sort((a, b) => a['Digital Object Code'].localeCompare(b['Digital Object Code']));
  // País y estado se escriben solo cuando cambian, como en la presentación.
  const productionRows = production.map((row, index) => {
    const before = production[index - 1];
    const sameCountry = before && dudeCountryLabel(before.Country) === dudeCountryLabel(row.Country);
    return [sameCountry ? { html: '' } : dudeCountryLabel(row.Country), sameCountry && before['Lifecycle Status'] === row['Lifecycle Status'] ? { html: '' } : row['Lifecycle Status'], row['System Manager'], row['Digital Object Code'], dudeDate(row['Expected date to production'])];
  });
  const endOfLife = (row) => (gotiToDate(row['Expected End of Life']) < new Date() ? `** ${dudeDate(row['Expected End of Life'])} **` : dudeDate(row['Expected End of Life']));
  add(7, `Monitoreo APM al ${data.loads.apm}`, perimeter, data.loads.apm, `
    <h3 class="dude-heading">APM que deben pasar a producción durante el ${data.year}</h3>
    ${dudeTable(['Country', 'Lifecycle Status', 'System Manager', 'Code APM', 'Expected date to production'], productionRows)}
    <h3 class="dude-heading">APM a retirar durante el ${data.year}</h3>
    ${dudeTable(['Code', 'Nombre', 'System Manager', 'Expected End of Life'], retiring.map((row) => [row['Digital Object Code'], row.Nombre, row['System Manager'], endOfLife(row)]))}
    ${dudeCallout([`Destacamos APM que deben pasar a producción durante el ${data.year} y además APM que se deben retirar.`])}`);
}

// Diapositivas 31 a 37 · Anexos
function dudeAnnexes(data, add) {
  const sums = (servers) => [servers.length, dudeSum(servers, 'OS Linux Automatic Tot.'), dudeSum(servers, 'OS Linux Manual Tot.'), dudeSoftwareSum(servers), dudeSum(servers, 'OS Windows')].map(gotiFormat);
  add(DUDE_ANNEX, 'Patching Program - QUALYS', 'Resumen del archivo de detalle', data.loads.patch, `
    ${dudeTable(['País', 'Server', 'Operating System Automática', 'Operating System Manual', 'Software Server', 'Windows'], DUDE_BLOCKS.map((block) => [block, ...sums(dudeServersOf(data, block))]), { numeric: [1, 2, 3, 4, 5], total: ['Total', ...sums(data.servers)] })}
    ${dudeGroupNote([['Servidores:', data.servers.map((row) => data.app(row['APM Code'])?.Country)]])}
    ${dudeNote('La presentación adjunta aquí los listados de detalle. Las cuatro últimas columnas son vulnerabilidades.')}`);
  const annex = (title, label, field) => {
    const rows = dudeMissingDate(data, field);
    const order = dudeCountryOrder(rows.map((row) => dudeCountry(row.Country)));
    rows.sort((a, b) => order.indexOf(dudeCountry(a.Country)) - order.indexOf(dudeCountry(b.Country)));
    add(DUDE_ANNEX, title, `Objetos digitales sin fecha de validez de ${label} - actualizado al ${data.loads.apm}`, data.loads.apm, dudeTable(['Digital Object Code', 'Nombre', 'Estado', 'Lifecycle Status', 'Country'], rows.map((row) => [row['Digital Object Code'], row.Nombre, row.Estado, row['Lifecycle Status'], dudeCountryLabel(row.Country)])));
  };
  annex('BIA pendientes por sistema', 'BIA', 'BIA Validity Date');
  annex('Risk Analysis pendientes por sistema', 'Risk Analysis', 'Risk Analysis Validity Date');
  // "Application" viene como "NOMBRE [CÓDIGO]"; una fila por aplicación.
  const audited = (rows) => {
    const groups = new Map();
    rows.forEach((row) => { const key = normalizeHeader(row.Application); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(row); });
    return [...groups.values()].map((list) => {
      const text = String(list[0].Application ?? '').trim();
      const code = text.match(/\[([^\]]+)\]\s*$/)?.[1] || '';
      return { code: code || text, name: text.replace(/\s*\[[^\]]+\]\s*$/, ''), country: dudeAuditCountry(list[0]), assignee: [...new Set(list.map((row) => row['Asignado a']).filter(Boolean))].join(', '), enabler: data.app(code)?.['Digital Enabler / Staff Referent'], manager: code ? data.manager(code) : '-' };
    });
  };
  const kpmg = audited(data.kpmg);
  const pwc = audited(data.pwc);
  const order = dudeCountryOrder(kpmg.map(({ country }) => country));
  kpmg.sort((a, b) => order.indexOf(a.country) - order.indexOf(b.country) || a.code.localeCompare(b.code));
  pwc.sort((a, b) => a.code.localeCompare(b.code));
  const scope = dudeNote('Solo aparecen las APM con tareas en el Excel; el perímetro completo de la auditoría no viene en ningún archivo.');
  add(DUDE_ANNEX, `Auditorías – KPMG perímetro ${data.year}`, `${kpmg.length} aplicaciones`, data.loads.audits, dudeTable(['Digital Object Code', 'Nome', 'Country', 'Assignee DV', 'Assignee DE', 'System Manager'], kpmg.map((item) => [item.code, item.name, item.country, item.assignee, item.enabler, item.manager])) + scope);
  add(DUDE_ANNEX, `Auditorías – PWC perímetro ${data.year}`, `${pwc.length} aplicaciones`, data.loads.audits, dudeTable(['APM', 'In scope KPMG', 'Nome', 'System Manager', 'De Referent', 'Assignee'], pwc.map((item) => [item.code, kpmg.some(({ code }) => code === item.code) ? 'Sí' : 'No', item.name, item.manager, item.enabler, item.assignee])) + scope);
  const planned = dudePlannedRows(data);
  const headers = ['Countries', 'Application', 'APM Code', 'APM_System_Manager', 'Suma de Days in New'];
  const toRow = ({ group, label, manager, days }) => [label, group.name, group.code, manager, days];
  const countries = dudeCountryOrder(planned.map(({ country }) => country));
  add(DUDE_ANNEX, `Recordatorio HE ${data.year} - Planificados y pendientes de ejecutar.`, `${planned.length} APM Pendientes de Ejecución de Hacking Ético`, data.loads.he, dudeTable(headers, [...planned].sort((a, b) => countries.indexOf(a.country) - countries.indexOf(b.country) || a.group.name.localeCompare(b.group.name, 'es')).map(toRow), { tone: 'peach', numeric: [4] }) + dudeCallout(DUDE_PLANNED_NOTES));
  const late = planned.filter(({ days }) => days > GOTI_DELAY_LIMIT_DAYS).sort((a, b) => b.days - a.days);
  add(DUDE_ANNEX, 'Tickets TO BE PLANNED – Ethical Hacking', `Tickets con más de ${GOTI_DELAY_LIMIT_DAYS} días sin respuesta en Cyber Assurance Tool`, data.loads.he, dudeTable(headers, late.map(toRow), { tone: 'orange', numeric: [4] })
    + dudeCallout(['Se requiere responder las consultas del equipo de Assurance y finalizar la actividad mediante la opción “Request Validation”. Hasta completar este paso, no será posible avanzar con los tickets necesarios para la ejecución del EH solicitado.']));
}

function renderDudeReport() {
  const report = document.querySelector('#dudeReport');
  const message = document.querySelector('#followupMessage');
  const data = buildDudeData();
  if (!data.apps.length) {
    report.innerHTML = '';
    message.textContent = isScopedUser() ? 'No hay aplicaciones asociadas a tu usuario.' : 'Carga "Información del APM" para generar el reporte.';
    return;
  }
  message.textContent = `Formato de la presentación Governance DU/DE, con los datos de los Excel cargados. ${isScopedUser() ? 'Solo se incluyen tus aplicaciones.' : ''}`;
  const slides = [];
  const plain = (section, name, body) => slides.push(`<article class="panel goti-slide dude-plain ${name}" data-dude-start="${section}"><span class="dude-page">${slides.length + 1}</span>${body}</article>`);
  const agenda = (section) => plain(section, 'agenda', `<h2>Agenda</h2><ol>${DUDE_AGENDA.map((label, index) => `<li${index + 1 === section ? ' class="current" aria-current="true"' : ''}><b>${index + 1}</b>${escapeHtml(label)}</li>`).join('')}</ol>`);
  // Cada diapositiva con contenido tiene su cuadro de notas; donde la presentación ya trae una lista automática, el cuadro es adicional.
  // Las páginas de auditoría interna varían según el Excel: el resto guarda su nota con el número de la presentación (tres páginas de auditoría).
  let auditPages = 0;
  const notes = (noteId) => gotiNotesBlock(noteId ?? slides.length + 1 - auditPages + (auditPages ? DUDE_MAIN_COUNTRIES.length : 0), DUDE_NOTES_KEY, 'Notas importantes adicionales', 'Escribe las notas importantes de esta diapositiva.');
  const add = (section, title, subtitle, updated, body, flag, noteId) => {
    slides.push(gotiSlide(slides.length + 1, title, subtitle, updated, body + notes(noteId)).replace('<h2>', `<h2>${flag ? dudeFlag(flag) : ''}`));
    if (noteId !== undefined) auditPages += 1;
  };
  const month = new Date().toLocaleDateString('es-CL', { month: 'long' });
  plain(0, 'cover', `<h2>Seguimiento Governance DU/DE</h2><p>Compliance &amp; Cyber Security</p><p>ICT AR, CL, CO &amp; CA</p><p>${month[0].toUpperCase()}${month.slice(1)} ${data.year}</p>`);
  // Mismo orden que la presentación: CERT va antes que hacking ético y SpringLAB solo figura en la agenda.
  [[1, dudeAudits, dudeInternalAudit, dudeBiaRa], [2, dudePatching], [4, dudeCert], [3, dudeHacking], [5, dudeRiskControls], [7, dudeMonitoring]].forEach(([section, ...builders]) => {
    agenda(section);
    builders.forEach((build) => build(data, add));
  });
  plain(DUDE_ANNEX, 'cover', '<h2>ANEXOS</h2>');
  dudeAnnexes(data, add);
  report.innerHTML = `<nav class="dude-agenda" aria-label="Agenda">${[...DUDE_AGENDA, 'Anexos'].map((label, index) => (index === 5 ? '' : `<button type="button" data-dude-section="${index + 1}"><b>${index + 1}</b>${escapeHtml(label)}</button>`)).join('')}</nav>${slides.join('')}`;
}

document.querySelector('#followupDudeButton').addEventListener('click', async () => {
  await internalTablesReady;
  document.querySelectorAll('.followup-actions .button-green').forEach((button) => button.classList.toggle('selected', button.id === 'followupDudeButton'));
  document.querySelector('#countryReportPanel').hidden = true;
  document.querySelector('#followupPanel').hidden = false;
  renderDudeReport();
});
document.querySelector('#dudeReport').addEventListener('click', (event) => {
  const button = event.target.closest('[data-dude-section]');
  if (button) document.querySelector(`[data-dude-start="${button.dataset.dudeSection}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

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
  // La auditoría interna trae los nombres de los responsables: se muestran las tareas propias y sus planes.
  if (name === 'DATOS_AUDITORIA_INTERNA') {
    const own = internalAuditRows(String(currentUser.name || '-'));
    return [...own.plans, ...own.tasks];
  }
  const ownApps = scopeApplicationRows(internalTables.get('DATO_APM') || []);
  if (name === 'DATO_APM') return ownApps;
  const codes = new Set(ownApps.map((row) => normalizeApmCode(row['Digital Object Code'])).filter(Boolean));
  const codeColumn = GOTI_CODE_COLUMNS[name];
  if (codeColumn) return rows.filter((row) => codes.has(normalizeApmCode(row[codeColumn])));
  // Auditorías: el código viene dentro de un texto. AP08251 no debe coincidir con AP08251.16.
  const patterns = [...codes].map((code) => new RegExp(`(^|[^a-z0-9])${code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z0-9]|\\.\\d)`));
  const isOwn = (value) => { const text = normalizeApmCode(value); return patterns.some((pattern) => pattern.test(text)); };
  return rows.filter((row) => isOwn(row.Application));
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

// Auditoría interna: la usan los dos reportes. Los códigos salen del Excel, así que uno nuevo aparece solo al cargarlo.
// El Excel no trae el nombre de la auditoría: aquí van los conocidos; los demás usan la fase del proceso si es una sola.
const INTERNAL_AUDIT_NAMES = { 26054: 'Emergencias Sistemas GRIDs', 26055: 'Continuidad y Disponibilidad de las TLC EGP&TG' };
function internalAuditCode(row) { return String(row['Código Auditoría'] ?? '').trim() || 'sin código'; }
function internalAuditCodes(rows) {
  return [...new Set(rows.filter((row) => ['Plan', 'Tarea'].includes(row.Tipo)).map(internalAuditCode))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
}
function internalAuditTitle(code, rows) {
  const phases = [...new Set(rows.filter((row) => internalAuditCode(row) === code).map((row) => String(row['FASE DEL PROCESO'] ?? '').trim()).filter(Boolean))];
  const name = INTERNAL_AUDIT_NAMES[code] || (phases.length === 1 ? phases[0] : '');
  return `Auditoría ${code}${name ? ` - ${name}` : ''}`;
}
// "En aprobación del auditor" cuenta como pendiente. Si una auditoría todavía no tiene tareas, se resumen sus planes.
function internalAuditSummary(rows, code) {
  const own = rows.filter((row) => internalAuditCode(row) === code);
  const plans = own.filter((row) => row.Tipo === 'Plan');
  const tasks = own.filter((row) => row.Tipo === 'Tarea');
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const isDone = (row) => normalizeHeader(row.Estado).startsWith('complet');
  const isApproval = (row) => normalizeHeader(row.Estado).includes('aprobacion');
  const assigned = (list, name) => list.filter((row) => normalizeHeader(row['Asignación']) === normalizeHeader(name));
  const items = tasks.length ? tasks : plans;
  const pending = items.filter((row) => !isDone(row));
  const overdue = pending.filter((row) => row['Due Date'] && String(row['Due Date']) < today);
  const byDate = (list) => gotiCountBy(list, (row) => row['Due Date']).sort((a, b) => a[0].localeCompare(b[0])).map(([date, count]) => [formatReportValue(date), count]);
  return {
    code, plans, tasks, items, pending, overdue, assigned, byDate, isApproval,
    units: tasks.length ? ['tarea', 'tareas', 'completada', 'completadas'] : ['plan', 'planes', 'completado', 'completados'],
    done: items.length - pending.length,
    approval: items.filter(isApproval).length,
    upcoming: byDate(pending.filter((row) => String(row['Due Date'] ?? '') >= today))
  };
}

function buildGotiModel(selection) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const countryOfCode = new Map(gotiTable('DATO_APM').map((row) => [normalizeApmCode(row['Digital Object Code']), row.Country]));

  // Auditorías: KPMG y PWC (el archivo "Auditoria IMP ICART" es PWC).
  const kpmg = gotiTable('DATOS_AUDITORIA_KPMG_ICART').filter((row) => gotiMatchesCountry(row.Country, selection));
  const kpmgDelayed = kpmg.filter((row) => !gotiIsClosed(row) && gotiNumber(row['Delay Days']) > 0);
  const pwc = gotiTable('DATOS_AUDITORIA_IMP_ICART').filter((row) => gotiMatchesCountry(row.Country, selection));
  const internalRows = gotiTable('DATOS_AUDITORIA_INTERNA').filter((row) => gotiMatchesCountry(row['País'], selection));
  const internal = internalAuditCodes(internalRows).map((code) => ({ ...internalAuditSummary(internalRows, code), title: internalAuditTitle(code, internalRows) }));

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
      internalLoaded: (internalTables.get('DATOS_AUDITORIA_INTERNA') || []).length > 0, internal,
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
      linuxAuto: sum(serverRows, 'OS Linux Automatic Tot.'),
      windows: sum(serverRows, 'OS Windows'),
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
  if (typeof saved === 'string') return String(slide) === '1' ? saved : '';
  return saved?.[slide] || '';
}
function gotiSaveNote(country, slide, text) {
  const notes = gotiReadNotes();
  const current = typeof notes[country] === 'string' ? { 1: notes[country] } : notes[country];
  notes[country] = { ...current, [slide]: text };
  localStorage.setItem(GOTI_NOTES_STORAGE_KEY, JSON.stringify(notes));
}
function gotiNotesBlock(slide, country, title = 'Notas del período', placeholder = `Escribe las notas de ${country} para esta sección.`) {
  // Las escribe quien prepara el reporte del país completo; no se muestran a System DU-DE.
  if (isScopedUser()) return '';
  const draft = gotiNoteDrafts.get(`${country}|${slide}`);
  const pending = draft !== undefined;
  const text = pending ? draft : gotiSavedNote(country, slide);
  return `
    <section class="goti-box goti-notes-box" data-notes-key="${escapeHtml(country)}"><h3>${escapeHtml(title)}</h3><textarea class="goti-notes" data-goti-notes="${escapeHtml(slide)}" rows="3" aria-label="${escapeHtml(title)}, ${escapeHtml(slide)}" placeholder="${escapeHtml(placeholder)}">${escapeHtml(text)}</textarea><div class="goti-notes-actions"><span role="status">${pending ? 'Cambios sin guardar' : ''}</span><button class="button-secondary" type="button" data-goti-save="${escapeHtml(slide)}"${pending ? '' : ' disabled'}>Guardar</button><button class="button-secondary" type="button" data-goti-clear="${escapeHtml(slide)}"${text ? '' : ' disabled'}>Limpiar</button></div></section>`;
}

// Formato de la presentación GOTI: tareas por fecha de vencimiento y, dentro de cada fecha, por tema del plan.
function gotiInternalAudit(audit) {
  const planKey = (row) => `${row['País']}|${row.Plan}`;
  const planByKey = new Map(audit.plans.map((row) => [planKey(row), row]));
  // El tema es la primera línea del hallazgo, sin "Finding N –".
  const topic = (row) => String(row.FINDING ?? planByKey.get(planKey(row))?.FINDING ?? '').split('\n')[0].replace(/^finding\s*\d+\s*[–-]\s*/i, '').trim() || 'Sin hallazgo en la hoja de planes';
  const severalCountries = new Set(audit.items.map((row) => row['País'])).size > 1;
  const states = (rows) => {
    const pending = rows.filter((row) => audit.pending.includes(row));
    const approval = pending.filter(audit.isApproval).length;
    const running = pending.length - approval;
    const parts = [[rows.length - pending.length, audit.units[2], audit.units[3]], [approval, 'en aprobación del auditor', 'en aprobación del auditor'], [running, 'en curso', 'en curso']].filter(([count]) => count);
    return parts.map(([count, one, many]) => `${gotiFormat(count)} ${count === 1 ? one : many}`).join(', ');
  };
  const dates = [...new Set(audit.items.map((row) => String(row['Due Date'] ?? '')))].sort();
  const months = dates.map((date) => {
    const rows = audit.items.filter((row) => String(row['Due Date'] ?? '') === date);
    const late = audit.overdue.some((row) => String(row['Due Date']) === date);
    const items = [...new Set(rows.map(planKey))].map((key) => {
      const own = rows.filter((row) => planKey(row) === key);
      const [country, plan] = key.split('|');
      const assigned = [...new Set(own.map((row) => row['Asignación']))].join(' y ');
      return `<b>${own.length}</b> ${escapeHtml(topic(own[0]))} <small>${escapeHtml(`${severalCountries ? `${country} · ` : ''}Plan ${plan} · ${assigned} · ${states(own)}`)}</small>`;
    });
    return `<div class="goti-due${late ? ' late' : ''}"><p><b>${escapeHtml(date ? formatReportValue(date) : 'Sin fecha')}</b><span>${gotiFormat(rows.length)} ${rows.length === 1 ? audit.units[0] : audit.units[1]}</span>${late ? '<em>Fecha vencida</em>' : ''}</p>${gotiList(items)}</div>`;
  }).join('');
  return `<h4 class="goti-audit-code">${escapeHtml(audit.title)}</h4>${months}`;
}

function renderGotiAudits(model) {
  const { audits, scope } = model;
  const internalPending = audits.internal.filter((audit) => audit.tasks.length).reduce((total, audit) => total + audit.pending.length, 0);
  const internalDetail = audits.internal.map((audit) => (audit.tasks.length ? `${audit.code}: ${audit.pending.length}` : `${audit.code}: ${audit.pending.length} ${audit.pending.length === 1 ? 'plan' : 'planes'}`)).join(' · ');
  const internalBlock = audits.internalLoaded
    ? (audits.internal.length
      ? `${audits.internal.map(gotiInternalAudit).join('')}<p class="goti-footnote">Por completar = todo lo que no está completado, incluido lo que espera la aprobación del auditor. Si una auditoría no tiene tareas, se muestran sus planes.</p>`
      : '<p class="goti-footnote">Sin tareas de auditoría interna para esta selección.</p>')
    : gotiMissing('auditoría interna', 'carga "Auditoria Interna Enel" en Cargas de datos.');
  const fy = (year) => (year ? ` FY${escapeHtml(year)}` : '');
  return gotiSlide(1, 'Seguimiento de tareas y auditorías externas', `${scope} · Auditoría interna y auditorías externas KPMG / PWC`, model.loads.audits, `
    <div class="goti-tiles">
      ${gotiTile(audits.internalLoaded ? gotiFormat(internalPending) : 's/d', 'Auditoría interna · Tareas por completar', audits.internalLoaded ? internalDetail : 'Falta cargar el archivo')}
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
  const riskBody = !risk.loaded ? gotiMissing('controles RA', 'ningún Excel oficial trae los controles sin plan.') : gotiList([
    `<b>${gotiFormat(risk.total)} controles sin plan</b> en ${gotiFormat(risk.apps)} APM: ${gotiFormat(risk.total - risk.partial)} sin cumplimiento y ${gotiFormat(risk.partial)} con cumplimiento parcial`,
    risk.total ? `<b>En APM relevantes:</b> ${gotiFormat(risk.icr)} de ICR y ${gotiFormat(risk.dataProtection)} de Data Protection` : '',
    risk.topApps.length ? `<b>APM con más controles sin plan:</b> ${gotiNamedCounts(risk.topApps)}` : ''
  ]) + `<p class="goti-footnote">Datos de ${escapeHtml(gotiLastLoad(['Controles RA sin plan']))}. Un APM puede ser ICR y Data Protection a la vez.</p>`;

  const left = gotiList([
    `<b>Software Server:</b> ${gotiFormat(patch.software)} vulnerabilidades (Java y otros software)`,
    `<b>Linux Manual Patching:</b> ${gotiFormat(patch.linuxManual)} vulnerabilidades`,
    `<b>Linux Automatic Patching:</b> ${gotiFormat(patch.linuxAuto)} vulnerabilidades en ${gotiFormat(patch.linuxAutoServers)} servidores que requieren alguna gestión`,
    `<b>Windows:</b> ${gotiFormat(patch.windows)} vulnerabilidades`,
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
      <section class="goti-box"><h3 class="navy">Vulnerabilidades Patching Program</h3>${left}<p class="goti-footnote">Se cuentan todos los ambientes. Software Server suma Java Managed, Java Not Managed y SW Other; no incluye SW Dismiss.</p></section>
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
// Descarga de los reportes en PDF: cada diapositiva es una hoja A4 horizontal; si no cabe, sigue en otra sin cortar filas y repite los encabezados.
const PDF_LIBRARIES = [
  ['https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js', 'sha384-ZZ1pncU3bQe8y31yfZdMFdSpttDoPmOZg2wguVK9almUodir1PghgT0eY7Mrty8H'],
  ['https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js', 'sha384-en/ztfPSRkGfME4KIm05joYXynqzUgbsG5nMrj/xEFAHXkeZfO3yMK8QQ+mP7p1/']
];
const PDF_PAGE = { width: 277, height: 190, margin: 10 }; // Área útil en mm.
const PDF_SLIDE_WIDTH = 1400;
const PDF_SCALE = 1.6;
let pdfLibraries = null;
function loadPdfLibraries() {
  pdfLibraries ||= Promise.all(PDF_LIBRARIES.map(([src, integrity]) => new Promise((resolve, reject) => {
    const script = Object.assign(document.createElement('script'), { src, integrity, crossOrigin: 'anonymous', onload: resolve, onerror: () => reject(new Error(`No se pudo cargar ${src}`)) });
    document.head.append(script);
  }))).catch((error) => { pdfLibraries = null; throw error; });
  return pdfLibraries;
}
// Ajusta la copia de la diapositiva antes de dibujarla: notas como texto y estilos dentro de los gráficos SVG.
function preparePdfSlide(clone, slide, view) {
  clone.ownerDocument.body.classList.add('exporting-pdf');
  Object.assign(clone.style, { left: '0', position: 'absolute', top: '0', width: `${PDF_SLIDE_WIDTH}px` });
  const originals = slide.querySelectorAll('.goti-notes-box');
  clone.querySelectorAll('.goti-notes-box').forEach((box, index) => {
    const text = originals[index].querySelector('textarea').value.trim();
    if (!text) { box.remove(); return; }
    const note = clone.ownerDocument.createElement('div');
    note.className = 'goti-notes-text';
    text.split('\n').forEach((line) => { const row = clone.ownerDocument.createElement('p'); row.textContent = line || '\u00a0'; note.append(row); });
    box.querySelector('textarea').replaceWith(note);
  });
  clone.querySelectorAll('svg text').forEach((text) => { const { fill, font } = view.getComputedStyle(text); Object.assign(text.style, { fill, font }); });
}
// Zonas que no se deben cortar y tablas cuyo encabezado se repite, en píxeles desde el borde superior.
function measurePdfSlide(clone) {
  const { top, left, height } = clone.getBoundingClientRect();
  const span = (element, extra = 0) => { const box = element.getBoundingClientRect(); return [box.top - top, box.bottom - top + extra]; };
  const blocks = [...clone.querySelectorAll('tr, li, p, h4, svg, .goti-tile, .dude-bars > div, .dude-columns, .dude-months, .dude-flags > div, .dude-legend, .dude-total')].map((element) => span(element));
  clone.querySelectorAll('h3, h4, thead, .dude-heading').forEach((element) => blocks.push(span(element, 60)));
  const tables = [...clone.querySelectorAll('table')].filter((table) => table.tHead).map((table) => { const box = table.getBoundingClientRect(); return { head: span(table.tHead), body: span(table), x: box.left - left, width: box.width }; });
  return { height, blocks, tables };
}
function pdfSlideCuts({ height, blocks, tables }, pageHeight) {
  const pages = [];
  let start = 0;
  while (height - start > 1) {
    const open = tables.filter(({ head, body }) => start > head[1] - 1 && start < body[1] - 1);
    const header = Math.max(0, ...open.map(({ head }) => head[1] - head[0]));
    const limit = start + pageHeight - header;
    let end = Math.min(limit, height);
    if (end < height) {
      for (let block = true; block;) {
        block = blocks.find(([from, to]) => from < end - 0.5 && to > end + 0.5);
        if (block) [end] = block;
      }
      if (end <= start + 40) end = limit;
    }
    pages.push({ start, end, header, open });
    start = end;
  }
  return pages;
}
async function downloadReportPdf(button, report, fileName) {
  const slides = [...report.querySelectorAll('.goti-slide')];
  if (!slides.length) { showToast('No hay un reporte para descargar.'); return; }
  const label = button.textContent;
  button.disabled = true;
  try {
    button.textContent = 'Generando PDF…';
    await loadPdfLibraries();
    const pdf = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
    const pageHeight = (PDF_SLIDE_WIDTH * PDF_PAGE.height) / PDF_PAGE.width;
    let first = true;
    for (const [index, slide] of slides.entries()) {
      button.textContent = `Generando PDF… ${index + 1} de ${slides.length}`;
      let layout;
      const canvas = await window.html2canvas(slide, {
        backgroundColor: '#ffffff', logging: false, scale: PDF_SCALE, scrollX: 0, scrollY: 0, windowWidth: PDF_SLIDE_WIDTH, windowHeight: Math.round(pageHeight),
        ignoreElements: (element) => document.body.contains(element) && !element.contains(slide) && !slide.contains(element),
        onclone: (copy, clone) => { preparePdfSlide(clone, slide, copy.defaultView); layout = measurePdfSlide(clone); }
      });
      // Si se pasa por poco, se reduce para que quede en una sola hoja.
      const fits = layout.height <= pageHeight * 1.2;
      const pages = fits ? [{ start: 0, end: layout.height, header: 0, open: [] }] : pdfSlideCuts(layout, pageHeight);
      pages.forEach(({ start, end, header, open }) => {
        const page = document.createElement('canvas');
        page.width = canvas.width;
        page.height = Math.ceil((end - start + header) * PDF_SCALE);
        const context = page.getContext('2d');
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, page.width, page.height);
        const draw = (from, size, to, x = 0, span = PDF_SLIDE_WIDTH) => context.drawImage(canvas, ...[x, from, span, size, x, to, span, size].map((value) => value * PDF_SCALE));
        open.forEach(({ head, x, width }) => draw(head[0], head[1] - head[0], header - (head[1] - head[0]), x, width));
        draw(start, end - start, header);
        const width = Math.min(PDF_PAGE.width, (PDF_PAGE.height * page.width) / page.height);
        if (!first) pdf.addPage();
        first = false;
        pdf.addImage(page.toDataURL('image/jpeg', 0.9), 'JPEG', PDF_PAGE.margin + (PDF_PAGE.width - width) / 2, PDF_PAGE.margin, width, (width * page.height) / page.width);
      });
    }
    pdf.save(fileName);
    showToast('PDF descargado.');
  } catch (error) {
    console.error(error);
    showToast('No se pudo generar el PDF. Revisa tu conexión a internet e inténtalo de nuevo.');
  } finally {
    button.disabled = false;
    button.textContent = label;
  }
}
function reportPdfName(name) {
  const now = new Date();
  const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
  return `${name} ${date}.pdf`.replace(/[\\/:*?"<>|]/g, '-');
}
document.querySelector('#gotiPdf').addEventListener('click', (event) => downloadReportPdf(event.currentTarget, document.querySelector('#gotiReport'), reportPdfName(`Seguimiento por país - ${gotiSelectionLabel(gotiSelection.countries)}`)));
document.querySelector('#dudePdf').addEventListener('click', (event) => downloadReportPdf(event.currentTarget, document.querySelector('#dudeReport'), reportPdfName('Seguimiento DU-DE')));
// Notas de los dos reportes: data-notes-key es la selección de países o DUDE_NOTES_KEY.
document.querySelector('#followup').addEventListener('input', (event) => {
  if (!event.target.matches('[data-goti-notes]')) return;
  const box = event.target.closest('.goti-notes-box');
  const key = box.dataset.notesKey;
  const slide = event.target.dataset.gotiNotes;
  const changed = event.target.value !== gotiSavedNote(key, slide);
  if (changed) gotiNoteDrafts.set(`${key}|${slide}`, event.target.value); else gotiNoteDrafts.delete(`${key}|${slide}`);
  box.querySelector('[data-goti-save]').disabled = !changed;
  box.querySelector('[data-goti-clear]').disabled = !event.target.value;
  box.querySelector('[role="status"]').textContent = changed ? 'Cambios sin guardar' : '';
});
document.querySelector('#followup').addEventListener('click', (event) => {
  const button = event.target.closest('[data-goti-save]');
  if (!button) return;
  const slide = button.dataset.gotiSave;
  const box = button.closest('.goti-notes-box');
  const key = box.dataset.notesKey;
  try { gotiSaveNote(key, slide, box.querySelector('[data-goti-notes]').value); }
  catch { showToast('No se pudieron guardar las notas en el navegador.'); return; }
  gotiNoteDrafts.delete(`${key}|${slide}`);
  button.disabled = true;
  box.querySelector('[role="status"]').textContent = 'Guardado';
  showToast(`Notas de ${key} guardadas.`);
});
// Limpiar vacía el cuadro; la nota guardada solo se borra al presionar Guardar.
document.querySelector('#followup').addEventListener('click', (event) => {
  const button = event.target.closest('[data-goti-clear]');
  if (!button) return;
  const box = button.closest('.goti-notes-box');
  const field = box.querySelector('[data-goti-notes]');
  field.value = '';
  field.dispatchEvent(new Event('input', { bubbles: true }));
  if (!box.querySelector('[data-goti-save]').disabled) box.querySelector('[role="status"]').textContent = 'Presiona Guardar para borrar la nota guardada';
  field.focus();
});
