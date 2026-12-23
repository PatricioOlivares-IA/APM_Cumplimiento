// Seguimiento DU/DE (sección Seguimiento): replica el formato de la presentación "Governance Compliance DU/DE".
// "Seguimiento por país" es el reporte de la segunda mitad de este archivo; aquí se reutilizan sus funciones (gotiTable, gotiSlide, gotiTile...).
// Criterios comprobados contra la presentación de octubre 2026:
// - APM activos: todos salvo Estado Retired o Cancelled. Se incluyen los gestionados por el negocio.
// - Gestionados por ICT: "BSN Initiative managed by ICT" e "ICT Initiative (IT4IT)"; el resto es negocio o externo.
// - Un registro con más de un país es "Regional".
// - Plan anual de hacking ético: actividades con Reason "Annual Plan".
// System DU-DE solo ve sus APM, porque todas las tablas se leen con gotiTable.
const DUDE_MAIN_COUNTRIES = ['Argentina', 'Chile', 'Colombia'];
const DUDE_OTHER_BLOCK = 'Regional, Global y otros países';
const DUDE_NO_COUNTRY = 'Sin país';
const DUDE_COUNTRY_NAMES = { espana: 'España', peru: 'Perú', panama: 'Panamá', mexico: 'México' };
const DUDE_ICT_MANAGED = ['bsn initiative managed by ict', 'ict initiative (it4it)'];
const DUDE_COLORS = ['#0f5c8c', '#e07b39', '#2f9e6e', '#8a5fbf', '#d4a72c', '#c0504d', '#4bacc6', '#7f7f7f'];
const DUDE_AGENDA = ['Auditorías', 'Patching Program (QUALYS)', 'Plan Hacking Ético y vulnerabilidades', 'Incidencias Cyber CERT', 'Monitoreo BIA/RA', 'SpringLAB adopción', 'Monitoreo APM', 'Anexos'];

function dudeCountry(value) {
  const keys = gotiCountryKeys(value);
  if (!keys.length) return DUDE_NO_COUNTRY;
  if (keys.length > 1) return GOTI_REGIONAL;
  return DUDE_COUNTRY_NAMES[keys[0]] || String(value).trim();
}
function dudeBlock(value) { const country = dudeCountry(value); return DUDE_MAIN_COUNTRIES.includes(country) ? country : DUDE_OTHER_BLOCK; }
function dudeCountryOrder(names) {
  const rank = (name) => { const index = [...DUDE_MAIN_COUNTRIES, GOTI_REGIONAL].indexOf(name); return index >= 0 ? index : name === DUDE_NO_COUNTRY ? 9 : 5; };
  return [...new Set(names)].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, 'es'));
}
function dudeSum(rows, column) { return rows.reduce((total, row) => total + gotiNumber(row[column]), 0); }
function dudePercent(part, total) { return total ? `${Math.round((part / total) * 100)}%` : '0%'; }
function dudeDate(value) { const date = gotiToDate(value); return date ? formatReportValue(date) : '-'; }

// Tabla con el estilo de la presentación. Las celdas son texto; { html } se inserta tal cual.
function dudeTable(headers, rows, { tone = 'blue', numeric = [], total = null, empty = 'Sin registros.' } = {}) {
  if (!rows.length) return `<p class="dude-empty">${escapeHtml(empty)}</p>`;
  const cell = (tag) => (value, index) => `<${tag}${numeric.includes(index) ? ' class="num"' : ''}>${value?.html ?? escapeHtml(String(value ?? '') || '-')}</${tag}>`;
  return `<div class="dude-scroll" tabindex="0"><table class="dude-table ${tone}"><thead><tr>${headers.map(cell('th')).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map(cell('td')).join('')}</tr>`).join('')}</tbody>${total ? `<tfoot><tr>${total.map(cell('td')).join('')}</tr></tfoot>` : ''}</table></div>`;
}
// Cada entrada es [etiqueta, valor, detalle, tono propio]. "scale" fija el máximo para comparar varios gráficos.
function dudeBars(entries, tone = 'blue', scale = 0) {
  if (!entries.length) return '<p class="dude-empty">Sin registros.</p>';
  const max = scale || Math.max(...entries.map(([, value]) => value), 1);
  return `<div class="dude-bars">${entries.map(([label, value, detail, ownTone]) => `<div><span>${escapeHtml(label)}</span><i><b class="${ownTone || tone}" style="width:${(value / max) * 100}%"></b></i><strong>${gotiFormat(value)}${detail ? ` <small>${escapeHtml(detail)}</small>` : ''}</strong></div>`).join('')}</div>`;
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

function buildDudeData() {
  const apps = gotiTable('DATO_APM');
  const byCode = new Map(apps.map((row) => [normalizeApmCode(row['Digital Object Code']), row]));
  const active = apps.filter((row) => !['retired', 'cancelled'].includes(normalizeHeader(row.Estado)));
  return {
    apps, active, year: new Date().getFullYear(),
    retired: apps.filter((row) => !active.includes(row)),
    app: (code) => byCode.get(normalizeApmCode(code)),
    manager: (code) => byCode.get(normalizeApmCode(code))?.['System Manager'] || '-',
    kpmg: gotiTable('DATOS_AUDITORIA_KPMG_ICART'), pwc: gotiTable('DATOS_AUDITORIA_IMP_ICART'),
    withoutPlan: gotiTable('HE_SIN_PLAN'), withPlan: gotiTable('HE_CON_PLAN'), planned: gotiTable('HE_PLANIFICADO'),
    servers: gotiTable('DATOS_PATCHING_OP_SOFT'), previous: gotiTable('DATOS_PATCHING_ANTERIOR'), automatic: gotiTable('DATOS_PATCHING_AUTOMATICO'),
    manual: gotiTable('DATOS_PATCHING_MANUAL'), software: gotiTable('DATOS_PATCHING_SOFTWARE'), libraries: gotiTable('DATOS_PATCHING_DECVSECOPS'), controls: gotiTable('DATOS_RA_CONTROLES'),
    loaded: (table) => (internalTables.get(table) || []).length > 0,
    loads: {
      audits: gotiLastLoad(['Auditoria KPMG ICART', 'Auditoria IMP ICART']),
      he: gotiLastLoad(['Datos Hacking Etico', 'Datos patching', 'H.E planificado a ejecutar']),
      patch: gotiLastLoad(['Patching Program OP Soft', 'Datos de APM']),
      apm: gotiLastLoad(['Datos de APM'])
    }
  };
}

// 1 · Auditorías
function dudeAuditStates(rows, baseStates) {
  const extra = gotiCountBy(rows, (row) => row.Estado).map(([state]) => state).filter((state) => !baseStates.some((base) => normalizeHeader(base) === normalizeHeader(state)));
  const states = [...baseStates, ...extra];
  const count = (list, state) => list.filter((row) => (String(row.Estado ?? '').trim() ? normalizeHeader(row.Estado) === normalizeHeader(state) : state === '(sin dato)')).length;
  const countries = dudeCountryOrder(rows.map((row) => dudeCountry(row.Country)));
  const line = (label, list) => [label, ...states.map((state) => count(list, state) || '-'), list.length];
  return dudeBars(states.map((state) => [state, count(rows, state)]).filter(([, value]) => value))
    + dudeTable(['País', ...states, 'Total'], countries.map((country) => line(country, rows.filter((row) => dudeCountry(row.Country) === country))), { numeric: [...states, ''].map((_, index) => index + 1), total: line('Total', rows) });
}
function dudeAudits(data, add) {
  const delayed = data.kpmg.filter((row) => !gotiIsClosed(row) && gotiNumber(row['Delay Days']) > 0).sort((a, b) => gotiNumber(b['Delay Days']) - gotiNumber(a['Delay Days']));
  const line = (label, rows) => {
    const short = rows.filter((row) => gotiNumber(row['Delay Days']) <= GOTI_DELAY_LIMIT_DAYS).length;
    return [label, rows.length, short || '-', rows.length - short || '-'];
  };
  const countries = dudeCountryOrder(delayed.map((row) => dudeCountry(row.Country)));
  add(1, 'Estatus Auditorías Externas', 'KPMG y PWC', data.loads.audits, `
    <div class="goti-columns two">
      ${dudeBox(`Auditoría KPMG - FY ${gotiMainFiscalYear(data.kpmg) || data.year}`, 'navy', dudeAuditStates(data.kpmg, ['Closed', 'Integration', 'Open', 'Rework', 'Verified']))}
      ${dudeBox(`Monitoreo Independiente PWC - FY ${gotiMainFiscalYear(data.pwc) || data.year}`, 'green', dudeAuditStates(data.pwc, ['Closed', 'Further Analysis', 'Open', 'Proposal Reject', 'Verified']))}
      ${dudeBox('Auditoría KPMG — Tasks en Delay', 'navy', dudeTable(['País', 'Tasks Delay', 'Tasks ≤10 días', 'Tasks >10 días'], countries.map((country) => line(country, delayed.filter((row) => dudeCountry(row.Country) === country))), { numeric: [1, 2, 3], total: line('Total', delayed), empty: 'Sin tareas con retraso.' }))}
      ${dudeBox('Monitoreo PWC — Tasks en Delay', 'green', gotiMissing('retraso PWC', 'el Excel de PWC no trae la columna Delay Days.'))}
    </div>
    ${dudeBox('Notas importantes · Tareas KPMG a priorizar', 'navy', dudeTable(['Tarea', 'Aplicación', 'País', 'Estado', 'Días de retraso'], delayed.map((row) => [row['Número'], row.Application, dudeCountry(row.Country), row.Estado, gotiNumber(row['Delay Days'])]), { numeric: [4], empty: 'Sin tareas con retraso.' }))}
    ${dudeNote('Los Excel cargados definen los totales: si la exportación trae solo tareas abiertas, Closed y Verified quedan en "-".')}`);

  const internal = gotiTable('DATOS_AUDITORIA_INTERNA');
  const loaded = (internalTables.get('DATOS_AUDITORIA_INTERNA') || []).length > 0;
  add(1, 'Auditoría 26054 - Emergencias Sistemas GRIDs', 'Seguimiento de planes de acción: Argentina, Chile y Colombia', loaded ? gotiLastLoad(['Auditoria Interna']) : 'sin archivo', `
    <div class="goti-columns three">${DUDE_MAIN_COUNTRIES.map((country) => dudeBox(country, 'navy', loaded
    ? gotiList([`<b>${internal.filter((row) => { const field = findApplicationField(row, 'country') || findApplicationField(row, 'pais'); return field && dudeCountry(row[field]) === country; }).length}</b> registro(s) de auditoría interna. El detalle de planes y vencimientos se habilita al conocer las columnas del archivo.`])
    : gotiMissing('planes totales, planes ICT, ICT/BSN y vencimientos', 'falta el Excel "Auditoria Interna Enel".'))).join('')}</div>`);
}

// 5 · BIA / RA
function dudeMissingDate(data, field) { return data.active.filter((row) => !row[field]); }
function dudeBiaRa(data, add) {
  const bia = dudeMissingDate(data, 'BIA Validity Date');
  const ra = dudeMissingDate(data, 'Risk Analysis Validity Date');
  const both = bia.filter((row) => ra.includes(row)).length;
  const countries = dudeCountryOrder([...bia, ...ra].map((row) => dudeCountry(row.Country)));
  const entries = (rows) => countries.map((country) => { const count = rows.filter((row) => dudeCountry(row.Country) === country).length; return [country, count, dudePercent(count, rows.length)]; });
  const share = (rows) => dudePercent(rows.filter((row) => ['Chile', 'Colombia'].includes(dudeCountry(row.Country))).length, rows.length);
  add(5, 'BIA/RA faltantes y obsolescencia tecnológica', 'APM activos sin fecha de validez de BIA o Risk Analysis', data.loads.apm, `
    <div class="goti-tiles four">${gotiTile(bia.length, 'Sin BIA', '')}${gotiTile(ra.length, 'Sin RA', '', 'red')}${gotiTile(both, 'Sin ambos', '', 'purple')}${gotiTile('s/d', 'Con obsolescencia', 'Sin fuente cargada', 'green')}</div>
    <div class="goti-columns three">
      ${dudeBox('BIA faltantes por país', 'navy', dudeBars(entries(bia)))}
      ${dudeBox('Risk Analysis faltantes por país', 'red', dudeBars(entries(ra), 'red'))}
      ${dudeBox('Obsolescencia tecnológica', 'green', gotiMissing('sistemas propuestos para TUP', 'en la presentación se escribe a mano; ningún Excel trae esa lista.'))}
    </div>
    ${bia.length || ra.length ? dudeNote(`Chile y Colombia concentran ${share(bia)} de los BIA faltantes y ${share(ra)} de los RA faltantes. El detalle de los sistemas está en los anexos.`) : ''}`);
  dudeRiskControls(data, add);
}

// Archivo y período de una carga: un nombre terminado en "oct2026.xlsx" → "octubre 2026". Sin mes en el nombre, la fecha de carga.
function dudePeriod(historyType) {
  const record = latestLoadRecord(historyType);
  if (!record) return 'sin archivo';
  const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const match = normalizeHeader(record.Archivo).match(/(?:^|[^a-z])(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)[a-z]*[ _-]*(20\d{2})/);
  return match ? `${months.find((month) => month.startsWith(match[1]))} ${match[2]}` : dudeDate(record['Fecha ultima carga']);
}
function dudeSoftwareSum(rows) { return ['Java Managed', 'Java Not Managed', 'SW Other'].reduce((total, column) => total + dudeSum(rows, column), 0); }

// 2 · Patching. El país sale del código APM en la CMDB.
const DUDE_REBOOT_STATES = [['To be Included', 'lilac'], ['Reboot After Patching', 'ok'], ['Not Patched', 'orange'], ['No Reboot 1-30 Days', 'warn'], ['No Reboot +30 Days', 'red'], ['In Exception', 'sky']];
const DUDE_REBOOT_DONE = ['reboot after patching', 'in exception'];
function dudeAutomatic(data, add, country) {
  const automatic = data.servers.filter((row) => gotiNumber(row['OS Linux Automatic Tot.']) > 0);
  const byCountry = dudeCountryOrder(automatic.map(country)).map((name) => { const rows = automatic.filter((row) => country(row) === name); return [name, rows.length, `servidores · ${gotiFormat(dudeSum(rows, 'OS Linux Automatic Tot.'))} vuln.`]; });
  const pending = data.automatic.filter((row) => !DUDE_REBOOT_DONE.includes(normalizeHeader(row.State)));
  const period = dudePeriod('Patching automatico');
  const states = (rows) => {
    const known = DUDE_REBOOT_STATES.map(([state, tone]) => [state, rows.filter((row) => normalizeHeader(row.State) === normalizeHeader(state)).length, '', tone]);
    const others = gotiCountBy(rows.filter((row) => !DUDE_REBOOT_STATES.some(([state]) => normalizeHeader(state) === normalizeHeader(row.State))), (row) => row.State);
    return [...known, ...others].filter(([, value]) => value);
  };
  const max = Math.max(...dudeCountryOrder(data.automatic.map(country)).flatMap((name) => states(data.automatic.filter((row) => country(row) === name)).map(([, value]) => value)), 1);
  const reboot = data.automatic.length ? `
    <div class="goti-tiles four">${[...DUDE_MAIN_COUNTRIES, DUDE_OTHER_BLOCK].map((block, index) => gotiTile(gotiFormat(pending.filter((row) => dudeBlock(data.app(row['APM Code'])?.Country) === block).length), block, 'Servidores a gestionar', ['navy', 'red', 'orange', 'purple'][index])).join('')}</div>
    ${dudeBox(`Estado de los servidores por país · ${period}`, 'navy', `<div class="dude-state-grid">${dudeCountryOrder(data.automatic.map(country)).map((name) => `<div><h4>${escapeHtml(name)}</h4>${dudeBars(states(data.automatic.filter((row) => country(row) === name)), 'blue', max)}</div>`).join('')}</div>`)}
    ${dudeBox(`Servidores a gestionar · ${gotiFormat(pending.length)}`, 'red', dudeTable(['País', 'System Manager', 'APM Code', 'Application', 'Server', 'Estado', 'Último patching', 'Reinicio'], dudeCountryOrder(pending.map(country)).flatMap((name) => pending.filter((row) => country(row) === name)).map((row) => [country(row), data.app(row['APM Code'])?.['System Manager'] || row['System Manager'], row['APM Code'], row.Application, row.Server, row.State, row['Last Patching Date'], row['Reboot Date']]), { tone: 'critical' }))}
    ${dudeNote('"A gestionar" son todos los estados salvo Reboot After Patching e In Exception.')}`
    : dudeBox('Estado de reinicio de los servidores', 'green', gotiMissing('Reboot After Patching, Not Patched, No Reboot y To be Included', data.loaded('DATOS_PATCHING_AUTOMATICO') ? 'no hay servidores de tus aplicaciones en el archivo.' : 'ningún Excel oficial trae el estado de reinicio.'));
  add(2, 'Patching Program - QUALYS · Operating System Automático', 'Servidores pendientes de remediación', data.automatic.length ? period : data.loads.patch, `${reboot}
    ${dudeBox(`Servidores con vulnerabilidades automáticas · archivo de servidores cargado el ${data.loads.patch}`, 'navy', dudeBars(byCountry))}`);
}
// Compara el Excel de servidores actual con el de un mes anterior, con las mismas fórmulas.
function dudeMonthComparison(data, current, previous) {
  if (!data.loaded('DATOS_PATCHING_ANTERIOR')) return gotiMissing('comparación con el mes anterior', 'no hay un Excel oficial con los datos del mes anterior.');
  const manual = (rows) => dudeSum(rows, 'OS Linux Manual Tot.');
  const lines = [
    ['Operating System Manual · servidores', (rows) => rows.filter((row) => gotiNumber(row['OS Linux Manual Tot.']) > 0).length],
    ['Operating System Manual · vulnerabilidades', manual],
    ['Operating System Manual · sin plan', (rows) => manual(rows) - dudeSum(rows, 'Tot. OS Linux Manual Planned')],
    ['Software Server · servidores', (rows) => rows.filter((row) => dudeSoftwareSum([row]) > 0).length],
    ['Software Server · vulnerabilidades', dudeSoftwareSum]
  ];
  return dudeTable(['Indicador', dudePeriod('Patching mes anterior'), 'Archivo actual', 'Variación'], lines.map(([label, measure]) => {
    const before = measure(previous);
    const now = measure(current);
    const change = now - before;
    return [label, gotiFormat(before), gotiFormat(now), { html: `<b class="${change > 0 ? 'dude-up' : change < 0 ? 'dude-down' : ''}">${change > 0 ? '↑ +' : change < 0 ? '↓ −' : '= '}${gotiFormat(Math.abs(change))}</b>` }];
  }), { numeric: [1, 2, 3] });
}
function dudePatching(data, add) {
  const country = (row) => dudeCountry(data.app(row['APM Code'])?.Country);
  dudeAutomatic(data, add, country);
  // Una fila por APM y Tag Type (y software), como en la presentación.
  const group = (rows, extra = () => '') => {
    const groups = new Map();
    rows.forEach((row) => { const key = `${normalizeApmCode(row['APM Code'])}|${row['Tag Type'] ?? ''}|${extra(row)}`; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(row); });
    return [...groups.values()];
  };
  const base = ([row]) => [data.app(row['APM Code'])?.['System Manager'] || row['System Manger'] || row['System Manager'], row['APM Code'], row.Application, row['Tag Type']];
  const software = [['Java Managed', 'Java gestionado'], ['Java Not Managed', 'Java no gestionado'], ['SW Other', 'Otro software']];
  const blank = (count) => Array(count).fill({ html: '' });
  [...DUDE_MAIN_COUNTRIES, DUDE_OTHER_BLOCK].forEach((block) => {
    const inBlock = (row) => dudeBlock(data.app(row['APM Code'])?.Country) === block;
    const servers = data.servers.filter(inBlock);
    const manual = servers.filter((row) => gotiNumber(row['OS Linux Manual Tot.']) > 0);
    const withoutPlan = (rows) => dudeSum(rows, 'OS Linux Manual Tot.') - dudeSum(rows, 'Tot. OS Linux Manual Planned');
    const manualRows = group(manual).map((rows) => [...base(rows), dudeSum(rows, 'OS Linux Manual Patchable'), dudeSum(rows, 'OS Linux Manual Tot.'), withoutPlan(rows)]).sort((a, b) => b[5] - a[5]);
    const softwareServers = servers.filter((row) => dudeSoftwareSum([row]) > 0);
    const listed = data.software.filter((row) => inBlock(row) && !String(row['Treatment Type'] ?? '').trim());
    let softwareBox;
    if (data.loaded('DATOS_PATCHING_SOFTWARE')) {
      const rows = group(listed, (row) => row.Software).map((list) => [...base(list), list[0].Software, list.length]).sort((a, b) => b[5] - a[5]);
      softwareBox = dudeBox(`Software Server · pendientes de plan · ${dudePeriod('Patching software')}`, 'green', dudeTable(['System Manager', 'APM Code', 'Application', 'Tag Type', 'Software', 'Recuento de Server'], rows, { numeric: [5], tone: 'greenish', total: ['Total', ...blank(4), listed.length], empty: 'Sin software pendiente de plan.' }))
        + dudeNote(`El recuento suma una fila por hallazgo, como en la presentación; corresponde a ${new Set(listed.map((row) => row.Server)).size} servidores distintos. No incluye los que tienen tratamiento o excepción.`);
    } else {
      const rows = software.flatMap(([column, label]) => group(servers.filter((row) => gotiNumber(row[column]) > 0)).map((list) => [...base(list), label, list.length, dudeSum(list, column)])).sort((a, b) => b[5] - a[5] || b[6] - a[6]);
      softwareBox = dudeBox('Software Server', 'green', dudeTable(['System Manager', 'APM Code', 'Application', 'Tag Type', 'Software', 'Servidores', 'Vuln.'], rows, { numeric: [5, 6], tone: 'greenish', total: ['Total (servidores distintos)', ...blank(4), softwareServers.length, dudeSoftwareSum(servers)] }))
        + dudeNote('Ningún Excel oficial trae el nombre del software (Splunk, Oracle Java, Chrome…).');
    }
    add(2, `Estado de vulnerabilidades ICT ${block}`, 'Patching Program - QUALYS · Pendientes de planes de remediación', data.loads.patch, `
      <div class="goti-tiles two">${gotiTile(`${gotiFormat(manual.length)} / ${gotiFormat(dudeSum(manual, 'OS Linux Manual Tot.'))}`, 'Operating System Manual', 'Servidores / vulnerabilidades')}${gotiTile(`${gotiFormat(softwareServers.length)} / ${gotiFormat(dudeSoftwareSum(servers))}`, 'Software Server', 'Servidores / vulnerabilidades', 'green')}</div>
      ${dudeBox('Comparación con el mes anterior', 'purple', dudeMonthComparison(data, servers, data.previous.filter(inBlock)))}
      ${dudeBox('Operating System Manual', 'navy', dudeTable(['System Manager', 'APM Code', 'Application', 'Tag Type', 'Vuln. parchables', 'Total vuln.', 'Sin plan'], manualRows, { numeric: [4, 5, 6], total: ['Total', ...blank(3), dudeSum(manual, 'OS Linux Manual Patchable'), dudeSum(manual, 'OS Linux Manual Tot.'), withoutPlan(manual)] }))}
      ${softwareBox}`);
  });
}
// 5 · Controles RA sin plan
function dudeRiskControls(data, add) {
  const title = 'Monitoreo RA – Controles sin plan de remediación';
  const subtitle = 'Detalle por APM de los controles sin planes de acción pendientes';
  if (!data.loaded('DATOS_RA_CONTROLES')) { add(5, title, subtitle, 'sin archivo', gotiMissing('controles RA', 'ningún Excel oficial trae los controles sin tratamiento por país.')); return; }
  const rows = data.controls;
  const isPartial = (row) => normalizeHeader(row.Estado).startsWith('parcial');
  const relevance = (code) => { const app = data.app(code); return [['ICR Relevant', 'ICR'], ['Data protection relevant', 'GDPR']].filter(([field]) => ['true', 'yes', 'si', 'verdadero'].includes(normalizeHeader(app?.[field]))).map(([, label]) => label).join(' · '); };
  const count = (list) => { const partial = list.filter(isPartial).length; return [list.length - partial, partial, list.length]; };
  const countries = dudeCountryOrder(rows.map((row) => dudeCountry(row.Country)));
  const groups = gotiGroupByCode(rows, 'APM Code', 'APM Code').sort((a, b) => b.rows.length - a.rows.length);
  const relevantControls = groups.filter((group) => relevance(group.code)).reduce((total, group) => total + group.rows.length, 0);
  add(5, title, subtitle, dudePeriod('Controles RA sin plan'), `
    <div class="goti-tiles">${gotiTile(gotiFormat(rows.length), 'Controles sin plan', '', 'red')}${gotiTile(gotiFormat(groups.length), 'APM con controles pendientes', '')}${gotiTile(gotiFormat(relevantControls), 'En APM relevantes', 'ICR o GDPR según la CMDB', 'purple')}</div>
    <div class="goti-columns two">
      ${dudeBox('Controles RA sin tratamiento por país', 'red', dudeBars(countries.map((name) => [name, rows.filter((row) => dudeCountry(row.Country) === name).length]), 'red'))}
      ${dudeBox('Incumplimiento por país', 'navy', dudeTable(['País', 'Sin cumplimiento', 'Parcial', 'Total'], countries.map((name) => [name, ...count(rows.filter((row) => dudeCountry(row.Country) === name))]), { numeric: [1, 2, 3], total: ['Total general', ...count(rows)] }))}
    </div>
    ${dudeBox('Detalle por APM', 'navy', dudeTable(['País', 'APM Code', 'Aplicación', 'System Manager', 'Relevancia', 'Sin cumplimiento', 'Parcial', 'Total'], groups.map((group) => [dudeCountry(group.rows[0].Country), group.code, data.app(group.code)?.Nombre, data.manager(group.code), relevance(group.code), ...count(group.rows)]), { numeric: [5, 6, 7], total: ['Total', ...blankCells(4), ...count(rows)], empty: 'Sin controles pendientes.' }))}
    ${dudeNote('Se debe ingresar a cada RA y registrar un plan de remediación por cada control que no se cumple o se cumple de forma parcial.')}`);
}
function blankCells(count) { return Array(count).fill({ html: '' }); }
// 8 · Anexo de patching: resumen de los listados de detalle y DevSecOps
function dudePatchingAnnex(data, add) {
  const country = (code) => dudeBlock(data.app(code)?.Country);
  const lists = [
    ['Servidores automáticos', 'Patching automatico', data.automatic, 'APM Code', 'DATOS_PATCHING_AUTOMATICO'],
    ['Servidores manuales', 'Patching manual', data.manual, 'Apm Code', 'DATOS_PATCHING_MANUAL'],
    ['Software por servidor', 'Patching software', data.software, 'APM Code', 'DATOS_PATCHING_SOFTWARE'],
    ['Servidores · mes anterior', 'Patching mes anterior', data.previous, 'APM Code', 'DATOS_PATCHING_ANTERIOR'],
    ['DevSecOps · librerías', 'DevSecOps librerias', data.libraries, 'APM Code', 'DATOS_PATCHING_DECVSECOPS']
  ];
  const blocks = [...DUDE_MAIN_COUNTRIES, DUDE_OTHER_BLOCK];
  const groups = gotiGroupByCode(data.libraries, 'APM Code', 'APM Name').sort((a, b) => b.rows.length - a.rows.length);
  const measure = (rows) => { const critical = rows.filter((row) => /critic/.test(normalizeHeader(row.Severity))).length; return [critical, rows.length - critical, rows.length, new Set(rows.map((row) => row.Repository)).size]; };
  const manualRows = data.manual.filter((row) => !String(row.Treatment ?? '').trim()).sort((a, b) => gotiNumber(b['N. Tot. Vulns']) - gotiNumber(a['N. Tot. Vulns']));
  add(8, 'Patching Program - QUALYS · Archivos de detalle', 'Registros por país de cada listado, manuales por servidor y librerías de DevSecOps', data.loaded('DATOS_PATCHING_DECVSECOPS') ? dudePeriod('DevSecOps librerias') : 'sin archivo', `
    ${dudeBox('Listados cargados', 'navy', dudeTable(['Listado', 'Período', ...blocks, 'Total'], lists.map(([label, history, rows, column, table]) => [label, data.loaded(table) ? dudePeriod(history) : 'sin archivo', ...blocks.map((block) => gotiFormat(rows.filter((row) => country(row[column]) === block).length)), gotiFormat(rows.length)]), { numeric: [2, 3, 4, 5, 6] }))}
    ${data.loaded('DATOS_PATCHING_MANUAL') ? dudeBox(`Operating System Manual por servidor, sin tratamiento · ${dudePeriod('Patching manual')}`, 'navy', dudeTable(['País', 'System Manager', 'APM Code', 'Application', 'Server', 'Tag Type', 'Vuln. parchables', 'Total vuln.'], manualRows.map((row) => [dudeCountry(data.app(row['Apm Code'])?.Country), data.app(row['Apm Code'])?.['System Manager'] || row['System Manager'], row['Apm Code'], row.Application, row.Server, row['Tag Type'], row['N. Patchable Vulns'], row['N. Tot. Vulns']]), { numeric: [6, 7], total: ['Total', ...blankCells(5), dudeSum(manualRows, 'N. Patchable Vulns'), dudeSum(manualRows, 'N. Tot. Vulns')] })) : ''}
    ${dudeBox('DevSecOps · vulnerabilidades en librerías por APM', 'green', data.loaded('DATOS_PATCHING_DECVSECOPS')
    ? dudeTable(['País', 'APM Code', 'Aplicación', 'System Manager', 'Críticas', 'Altas', 'Total', 'Repositorios'], groups.map((group) => [dudeCountry(data.app(group.code)?.Country), group.code, group.name, data.app(group.code)?.['System Manager'] || group.rows[0]['System Manager'], ...measure(group.rows)]), { numeric: [4, 5, 6, 7], tone: 'greenish', total: ['Total', ...blankCells(3), ...measure(data.libraries)], empty: 'Sin librerías vulnerables.' })
    : gotiMissing('librerías', 'ningún Excel oficial trae las librerías.'))}
    ${dudeNote('En DevSecOps se cuenta cada fila del Excel: una misma vulnerabilidad se repite si aparece en varios repositorios o rutas.')}`);
}

// 3 · Hacking ético
function dudeHackingTable(data, rows, tone) {
  const groups = gotiGroupByCode(rows, 'APM_ApplicationCode', 'Application').sort((a, b) => b.rows.length - a.rows.length || a.name.localeCompare(b.name, 'es'));
  if (!groups.length) return '<p class="dude-empty">Sin vulnerabilidades pendientes de plan.</p>';
  return `<div class="dude-chart-row">${dudeDonut(groups.map((group) => group.rows.length), tone === 'critical' ? 'Critical' : 'High')}${dudeTable(['Código', 'Aplicación', 'Cant.', 'Último H.E', 'System Manager'], groups.map((group, index) => [
    group.code, { html: `<i class="dude-dot" style="background:${dudeColor(index)}"></i>${escapeHtml(group.name)}` }, group.rows.length, dudeDate(data.app(group.code)?.['Last Ethical Hacking Date']), data.manager(group.code)
  ]), { tone, numeric: [2] })}</div>`;
}
// Tabla de vencimientos: APM y prioridad contra año y trimestre.
function dudePlanTable(rows) {
  if (!rows.length) return '<p class="dude-empty">Sin vulnerabilidades con plan de acción.</p>';
  const quarterOf = (row) => { const date = gotiToDate(row['Expected end date']); return date ? `${date.getFullYear()}-Q${Math.floor(date.getMonth() / 3) + 1}` : 'Sin fecha'; };
  const quarters = [...new Set(rows.map(quarterOf))].sort();
  const years = [...new Set(quarters.map((quarter) => quarter.slice(0, 4)))].map((year) => ({ year, quarters: quarters.filter((quarter) => quarter.startsWith(year)) }));
  const undated = (year) => year === 'Sin ';
  const cells = (list) => years.map(({ year, quarters: own }) => own.map((quarter) => `<td class="num">${list.filter((row) => quarterOf(row) === quarter).length || ''}</td>`).join('') + (undated(year) ? '' : `<td class="num sub">${list.filter((row) => quarterOf(row).startsWith(year)).length || ''}</td>`)).join('') + `<td class="num"><b>${list.length}</b></td>`;
  const groups = gotiGroupByCode(rows, 'APM_ApplicationCode', 'Application').sort((a, b) => a.code.localeCompare(b.code));
  const body = groups.map((group) => {
    const priorities = [['Critical', 'C'], ['High', 'H']].map(([label, key]) => [label, group.rows.filter((row) => gotiPriority(row) === key)]).filter(([, list]) => list.length);
    return priorities.map(([label, list], index) => `<tr>${index ? '' : `<td rowspan="${priorities.length}">${escapeHtml(group.code)}</td><td rowspan="${priorities.length}">${escapeHtml(group.name)}</td>`}<td class="dude-${label.toLowerCase()}">${label}</td>${cells(list)}</tr>`).join('');
  }).join('');
  return `<div class="dude-scroll" tabindex="0"><table class="dude-table blue"><thead><tr><th rowspan="2">APM Code</th><th rowspan="2">Application</th><th rowspan="2">Prioridad</th>${years.map(({ year, quarters: own }) => `<th class="num" colspan="${undated(year) ? 1 : own.length + 1}">${undated(year) ? 'Sin fecha' : year}</th>`).join('')}<th class="num" rowspan="2">Total general</th></tr><tr>${years.map(({ year, quarters: own }) => (undated(year) ? '<th></th>' : `${own.map((quarter) => `<th class="num">${quarter.slice(5)}</th>`).join('')}<th class="num">Total</th>`)).join('')}</tr></thead><tbody>${body}</tbody><tfoot><tr><td colspan="3">Total general</td>${cells(rows)}</tr></tfoot></table></div>`;
}
function dudePlannedRows(data) {
  return gotiGroupByCode(data.planned, 'APM_ApplicationCode', 'Application').map((group) => ({ group, country: dudeCountry(group.rows[0].APM_Countries), manager: group.rows[0].APM_System_Manager || data.manager(group.code), days: dudeSum(group.rows, 'Days in New') }));
}
function dudeHacking(data, add) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  [...DUDE_MAIN_COUNTRIES, DUDE_OTHER_BLOCK].forEach((block) => {
    const pending = data.withoutPlan.filter((row) => dudeBlock(row.APM_Countries) === block);
    const planned = data.withPlan.filter((row) => dudeBlock(row.APM_Countries) === block);
    const critical = pending.filter((row) => gotiPriority(row) === 'C');
    const high = pending.filter((row) => gotiPriority(row) === 'H');
    const overdue = planned.filter((row) => { const date = gotiToDate(row['Expected end date']); return date && date < today; }).length;
    add(3, 'Plan Hacking Ético y vulnerabilidades', `Hacking Éticos ${data.year}, estado de vulnerabilidades ICT ${block}`, data.loads.he, `
      ${dudeBox(`Vulnerabilidades SIN PLAN de acción · ${critical.length} vuln. Critical`, 'red', dudeHackingTable(data, critical, 'critical'))}
      ${dudeBox(`Vulnerabilidades SIN PLAN de acción · ${high.length} vuln. High`, 'yellow', dudeHackingTable(data, high, 'high'))}
      ${dudeBox(`Vulnerabilidades CON PLAN de acción · ${planned.length} vuln.`, 'navy', dudePlanTable(planned))}
      ${overdue ? `<p class="goti-footnote goti-alert">${overdue} vulnerabilidad(es) con plan tienen la fecha comprometida ya vencida.</p>` : ''}
      ${dudeNote('Definir plan y fecha de remediación para las vulnerabilidades Critical/High pendientes. "Último H.E" sale de la CMDB (Last Ethical Hacking Date), porque el Excel de hacking ético no trae First Check Date.')}`);
  });
  const annual = data.planned.filter((row) => normalizeHeader(row.Reason).includes('annual plan'));
  const annualApps = gotiGroupByCode(annual, 'APM_ApplicationCode', 'Application').length;
  add(3, `Recordatorio HE ${data.year} - Planificados y pendientes de ejecutar`, `${annualApps} APM pendientes de ejecución de Hacking Ético – Plan ${data.year}`, data.loads.he, `
    ${dudeTable(['APM Code', 'Nombre', 'País', 'Status EH', 'Ticket AT', 'System Manager'], annual.map((row) => [row.APM_ApplicationCode, row.Application, dudeCountry(row.APM_Countries), row.State, row['EH Plan'], row.APM_System_Manager || data.manager(row.APM_ApplicationCode)]))}
    ${dudeNote('Aseguremos que se realice el chequeo o el re chequeo en la fecha planificada. Incluye las actividades con Reason "Annual Plan"; el listado completo está en los anexos.')}`);
  add(3, 'Cartas a Proveedores por Vulnerabilidades Critical/High', 'Envío de cartas por APM', 'sin archivo', gotiMissing('cartas a proveedores', 'ningún Excel trae el registro de cartas enviadas.'));
  const done = ['directly integrated', 'integrated by parent', 'integrated by other do', 'integrated by modules', 'out of scope', 'decommissioned'];
  const relevant = data.active.filter((row) => ['icr', 'gdpr'].includes(normalizeHeader(row['IMAC / IMOT Priorization'])));
  const imacPending = relevant.filter((row) => !done.includes(normalizeHeader(row['IMAC/ IMOT status'])));
  add(3, `MBO ${data.year} | Seguimiento de IMAC`, 'Estatus de implementación IMAC en nuestro perímetro', data.loads.apm, `
    <div class="goti-columns two">
      ${dudeBox('Estado IMAC · APM activos', 'navy', dudeBars(gotiCountBy(data.active, (row) => row['IMAC/ IMOT status'])))}
      ${dudeBox(`APM ICR o GDPR pendientes de integrar · ${imacPending.length}`, 'green', dudeTable(['País', 'APM', 'Nombre APM', 'System Manager', 'Estado IMAC'], imacPending.map((row) => [dudeCountry(row.Country), row['Digital Object Code'], row.Nombre, row['System Manager'], row['IMAC/ IMOT status']]), { tone: 'orange' }))}
    </div>${dudeNote('La presentación usa la lista del MBO, con fecha de integración y comentarios escritos a mano. Aquí se muestran las APM con prioridad ICR o GDPR según la CMDB.')}`);
}

// 4 · CERT, 6 · SpringLAB y 7 · Monitoreo APM
function dudeCert(data, add) {
  add(4, 'Incidencias Cyber CERT', 'Incidencias en curso y eventos / notificaciones', 'sin archivo', `
    <div class="goti-columns two">${dudeBox('Incidencias en curso con planificación', 'navy', gotiMissing('planes CERT', 'falta el Excel con N° de plan, EvNOT, estado, país y fecha.'))}${dudeBox('Eventos / Notificaciones', 'green', gotiMissing('notificaciones EvNOT', 'falta el Excel de notificaciones CERT.'))}</div>`);
}
function dudeSpringlab(data, add) {
  const states = gotiCountBy(data.active, (row) => row['Springlab status']).map(([state]) => state);
  const line = (label, rows) => [label, ...states.map((state) => rows.filter((row) => (String(row['Springlab status'] ?? '').trim() || '(sin dato)') === state).length || '-'), rows.length];
  add(6, 'SpringLAB adopción', 'APM activos según su estado en SpringLAB', data.loads.apm, `
    ${dudeTable(['País', ...states, 'Total'], dudeCountryOrder(data.active.map((row) => dudeCountry(row.Country))).map((country) => line(country, data.active.filter((row) => dudeCountry(row.Country) === country))), { numeric: [...states, ''].map((_, index) => index + 1), total: line('Total', data.active) })}
    ${dudeNote('La presentación nombra este tema en la agenda, pero no trae una diapositiva; se arma con la columna "Springlab status" de la CMDB.')}`);
}
function dudeMonitoring(data, add) {
  const isIct = (row) => DUDE_ICT_MANAGED.includes(normalizeHeader(row['Managed by']));
  const ict = data.active.filter(isIct);
  const entries = (rows) => dudeCountryOrder(rows.map((row) => dudeCountry(row.Country))).map((country) => [country, rows.filter((row) => dudeCountry(row.Country) === country).length]);
  add(7, 'Monitoreo APM', `Perímetro ICT Argentina, Chile, Colombia y CA · Total ${data.active.length} APM activos`, data.loads.apm, `
    <div class="goti-tiles">${gotiTile(ict.length, 'APM activos', 'Gestionados por ICT')}${gotiTile(data.active.length - ict.length, 'APM activos', 'Gestionados por negocio o externos', 'orange')}${gotiTile(data.retired.length, 'APM retirados o cancelados', 'Según Estado en la CMDB', 'purple')}</div>
    <div class="goti-columns three">${dudeBox('Gestionados por ICT', 'navy', dudeBars(entries(ict)))}${dudeBox('Gestionados por negocio o externos', 'orange', dudeBars(entries(data.active.filter((row) => !isIct(row))), 'orange'))}${dudeBox('Retirados o cancelados', 'purple', dudeBars(entries(data.retired), 'purple'))}</div>`);
  const inYear = (row, field) => gotiToDate(row[field])?.getFullYear() === data.year;
  const byDate = (field) => (a, b) => dudeCountry(a.Country).localeCompare(dudeCountry(b.Country), 'es') || gotiToDate(a[field]) - gotiToDate(b[field]);
  const production = data.active.filter((row) => ['definition', 'validated'].includes(normalizeHeader(row['Lifecycle Status'])) && inYear(row, 'Expected date to production')).sort(byDate('Expected date to production'));
  const retiring = data.active.filter((row) => inYear(row, 'Expected End of Life')).sort(byDate('Expected End of Life'));
  add(7, 'Monitoreo APM', `APM que deben pasar a producción o retirarse durante el ${data.year}`, data.loads.apm, `
    ${dudeBox(`APM que deben pasar a producción durante el ${data.year} · ${production.length}`, 'navy', dudeTable(['País', 'Lifecycle Status', 'System Manager', 'Code APM', 'Nombre', 'Expected date to production'], production.map((row) => [dudeCountry(row.Country), row['Lifecycle Status'], row['System Manager'], row['Digital Object Code'], row.Nombre, dudeDate(row['Expected date to production'])])))}
    ${dudeBox(`APM a retirar durante el ${data.year} · ${retiring.length}`, 'orange', dudeTable(['Code', 'Nombre', 'System Manager', 'Expected End of Life'], retiring.map((row) => [row['Digital Object Code'], row.Nombre, row['System Manager'], dudeDate(row['Expected End of Life'])]), { tone: 'orange' }))}`);
}

// 8 · Anexos
function dudeAnnexes(data, add) {
  const annex = (title, field) => {
    const rows = dudeMissingDate(data, field);
    add(8, title, `${rows.length} objetos digitales activos sin fecha de validez`, data.loads.apm, dudeTable(['Digital Object Code', 'Nombre', 'Estado', 'Lifecycle Status', 'País'], rows.map((row) => [row['Digital Object Code'], row.Nombre, row.Estado, row['Lifecycle Status'], dudeCountry(row.Country)])));
  };
  dudePatchingAnnex(data, add);
  annex('BIA pendientes por sistema', 'BIA Validity Date');
  annex('Risk Analysis pendientes por sistema', 'Risk Analysis Validity Date');
  const perimeter = (title, rows) => {
    const groups = new Map();
    rows.forEach((row) => { const key = normalizeHeader(row.Application); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(row); });
    add(8, title, `${groups.size} aplicaciones con tareas en el Excel cargado`, data.loads.audits, dudeTable(['Código', 'Nombre', 'País', 'Asignado a', 'Digital Enabler', 'System Manager', 'Tareas'], [...groups.values()].map((list) => {
      const text = String(list[0].Application ?? '').trim();
      const code = text.match(/\[([^\]]+)\]\s*$/)?.[1] || '';
      return [code, text.replace(/\s*\[[^\]]+\]\s*$/, ''), dudeCountry(list[0].Country), [...new Set(list.map((row) => row['Asignado a']).filter(Boolean))].join(', '), data.app(code)?.['Digital Enabler / Staff Referent'], code ? data.manager(code) : '-', list.length];
    }), { numeric: [6] }) + dudeNote('Solo aparecen las APM que tienen tareas en el archivo; el perímetro completo de la auditoría no viene en ningún Excel.'));
  };
  perimeter(`Auditorías – KPMG perímetro ${data.year}`, data.kpmg);
  perimeter(`Auditorías – PWC perímetro ${data.year}`, data.pwc);
  const planned = dudePlannedRows(data);
  const headers = ['País', 'Application', 'APM Code', 'System Manager', 'Suma de Days in New'];
  const toRow = ({ group, country, manager, days }) => [country, group.name, group.code, manager, days];
  const order = dudeCountryOrder(planned.map(({ country }) => country));
  add(8, `Recordatorio HE ${data.year} - Planificados y pendientes de ejecutar`, `${planned.length} APM pendientes de ejecución de Hacking Ético`, data.loads.he, dudeTable(headers, [...planned].sort((a, b) => order.indexOf(a.country) - order.indexOf(b.country) || a.group.name.localeCompare(b.group.name, 'es')).map(toRow), { tone: 'orange', numeric: [4] }));
  const late = planned.filter(({ days }) => days > GOTI_DELAY_LIMIT_DAYS).sort((a, b) => b.days - a.days);
  add(8, 'Tickets TO BE PLANNED – Ethical Hacking', `${late.length} APM con más de ${GOTI_DELAY_LIMIT_DAYS} días sin respuesta en Cyber Assurance Tool`, data.loads.he, dudeTable(headers, late.map(toRow), { tone: 'orange', numeric: [4] })
    + dudeNote('Se requiere responder las consultas del equipo de Assurance y finalizar la actividad mediante la opción "Request Validation".'));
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
  const add = (section, title, subtitle, updated, body) => slides.push({ section, title, subtitle, updated, body });
  [dudeAudits, dudePatching, dudeHacking, dudeCert, dudeBiaRa, dudeSpringlab, dudeMonitoring, dudeAnnexes].forEach((build) => build(data, add));
  let previous = 0;
  report.innerHTML = `<nav class="dude-agenda" aria-label="Agenda">${DUDE_AGENDA.map((label, index) => `<button type="button" data-dude-section="${index + 1}"><b>${index + 1}</b>${escapeHtml(label)}</button>`).join('')}</nav>`
    + slides.map(({ section, title, subtitle, updated, body }, index) => {
      const heading = section === previous ? '' : `<h3 class="dude-section" id="dudeSection${section}"><b>${section}</b>${escapeHtml(DUDE_AGENDA[section - 1])}</h3>`;
      previous = section;
      return `${heading}${gotiSlide(index + 1, title, subtitle, updated, body)}`;
    }).join('');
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
  if (button) document.querySelector(`#dudeSection${button.dataset.dudeSection}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
document.querySelector('#dudePrint').addEventListener('click', () => {
  document.body.classList.add('printing-goti');
  window.print();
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
  const riskBody = !risk.loaded ? gotiMissing('controles RA', 'ningún Excel oficial trae los controles sin plan.') : gotiList([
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
