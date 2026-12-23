// Cuentas creadas desde la nómina en la última carga de "Información del APM".
let lastNominaAccountsCreated = 0;
function renderApmData(importedColumns) {
  const panel = document.querySelector('#apmDataPanel');
  document.querySelector('#apmDataSummary').textContent = `${DATO_APM.length} fila(s) cargada(s) · ${importedColumns.length} columna(s) importada(s).`;
  renderApmTable(document.querySelector('#apmDataTable'), DATO_APM, importedColumns);
  panel.hidden = false;
}
function renderHeSinPlanData() {
  const panel = document.querySelector('#heSinPlanDataPanel');
  const columnsInData = [...new Set(HE_SIN_PLAN.flatMap((row) => Object.keys(row)))];
  const columns = HE_SIN_PLAN_FIELDS.filter((field) => columnsInData.some((column) => normalizeHeader(column) === normalizeHeader(field)))
    .concat(columnsInData.filter((column) => !HE_SIN_PLAN_FIELDS.some((field) => normalizeHeader(column) === normalizeHeader(field))));
  document.querySelector('#heSinPlanDataSummary').textContent = `${HE_SIN_PLAN.length} fila(s) cargada(s) · ${columns.length} columna(s) mostrada(s).`;
  renderApmTable(document.querySelector('#heSinPlanDataTable'), HE_SIN_PLAN, columns);
  panel.hidden = false;
}
function renderHeConPlanData() {
  const panel = document.querySelector('#heConPlanDataPanel');
  const columnsInData = [...new Set(HE_CON_PLAN.flatMap((row) => Object.keys(row)))];
  const columns = HE_CON_PLAN_FIELDS.filter((field) => columnsInData.some((column) => normalizeHeader(column) === normalizeHeader(field)))
    .concat(columnsInData.filter((column) => !HE_CON_PLAN_FIELDS.some((field) => normalizeHeader(column) === normalizeHeader(field))));
  document.querySelector('#heConPlanDataSummary').textContent = `${HE_CON_PLAN.length} fila(s) cargada(s) · ${columns.length} columna(s) mostrada(s).`;
  renderApmTable(document.querySelector('#heConPlanDataTable'), HE_CON_PLAN, columns);
  panel.hidden = false;
}
function renderHePlanificadoData() {
  const panel = document.querySelector('#hePlanificadoDataPanel');
  const columnsInData = [...new Set(HE_PLANIFICADO.flatMap((row) => Object.keys(row)))];
  const columns = HE_PLANIFICADO_FIELDS.filter((field) => columnsInData.some((column) => normalizeHeader(column) === normalizeHeader(field)))
    .concat(columnsInData.filter((column) => !HE_PLANIFICADO_FIELDS.some((field) => normalizeHeader(column) === normalizeHeader(field))));
  document.querySelector('#hePlanificadoDataSummary').textContent = `${HE_PLANIFICADO.length} fila(s) cargada(s) · ${columns.length} columna(s) mostrada(s).`;
  renderApmTable(document.querySelector('#hePlanificadoDataTable'), HE_PLANIFICADO, columns);
  panel.hidden = false;
}
function renderPatchingOpSoftData() {
  const panel = document.querySelector('#patchingOpSoftDataPanel');
  const columnsInData = [...new Set(DATOS_PATCHING_OP_SOFT.flatMap((row) => Object.keys(row)))];
  const columns = DATOS_PATCHING_OP_SOFT_FIELDS.filter((field) => columnsInData.some((column) => normalizeHeader(column) === normalizeHeader(field)))
    .concat(columnsInData.filter((column) => !DATOS_PATCHING_OP_SOFT_FIELDS.some((field) => normalizeHeader(column) === normalizeHeader(field))));
  document.querySelector('#patchingOpSoftDataSummary').textContent = `${DATOS_PATCHING_OP_SOFT.length} fila(s) cargada(s) · ${columns.length} columna(s) mostrada(s).`;
  renderApmTable(document.querySelector('#patchingOpSoftDataTable'), DATOS_PATCHING_OP_SOFT, columns);
  panel.hidden = false;
}
function renderKpmgIcartData() {
  const panel = document.querySelector('#kpmgIcartDataPanel');
  const columnsInData = [...new Set(DATOS_AUDITORIA_KPMG_ICART.flatMap((row) => Object.keys(row)))];
  const columns = DATOS_AUDITORIA_KPMG_ICART_FIELDS.filter((field) => columnsInData.some((column) => normalizeHeader(column) === normalizeHeader(field)))
    .concat(columnsInData.filter((column) => !DATOS_AUDITORIA_KPMG_ICART_FIELDS.some((field) => normalizeHeader(column) === normalizeHeader(field))));
  document.querySelector('#kpmgIcartDataSummary').textContent = `${DATOS_AUDITORIA_KPMG_ICART.length} fila(s) cargada(s) · ${columns.length} columna(s) mostrada(s).`;
  renderApmTable(document.querySelector('#kpmgIcartDataTable'), DATOS_AUDITORIA_KPMG_ICART, columns);
  panel.hidden = false;
}
function renderImpIcartData() {
  const panel = document.querySelector('#impIcartDataPanel');
  const columnsInData = [...new Set(DATOS_AUDITORIA_IMP_ICART.flatMap((row) => Object.keys(row)))];
  const columns = DATOS_AUDITORIA_IMP_ICART_FIELDS.filter((field) => columnsInData.some((column) => normalizeHeader(column) === normalizeHeader(field)))
    .concat(columnsInData.filter((column) => !DATOS_AUDITORIA_IMP_ICART_FIELDS.some((field) => normalizeHeader(column) === normalizeHeader(field))));
  document.querySelector('#impIcartDataSummary').textContent = `${DATOS_AUDITORIA_IMP_ICART.length} fila(s) cargada(s) · ${columns.length} columna(s) mostrada(s).`;
  renderApmTable(document.querySelector('#impIcartDataTable'), DATOS_AUDITORIA_IMP_ICART, columns);
  panel.hidden = false;
}
function formatLoadDate(date) {
  const twoDigits = (value) => String(value).padStart(2, '0');
  return `${twoDigits(date.getDate())}/${twoDigits(date.getMonth() + 1)}/${date.getFullYear()} – ${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}:${twoDigits(date.getSeconds())}`;
}
function renderLoadHistory() {
  const panel = document.querySelector('#loadHistoryPanel');
  const body = document.querySelector('#loadHistoryRows');
  const sortedRecords = [...Historico_cargas].sort((left, right) => right['Fecha ultima carga'] - left['Fecha ultima carga']);
  panel.hidden = false;
  body.innerHTML = sortedRecords.length
    ? sortedRecords.map((record) => `<tr><td>${escapeHtml(record['Tipo de información'])}</td><td>${escapeHtml(record.Archivo)}</td><td>${escapeHtml(formatLoadDate(record['Fecha ultima carga']))}</td><td>${escapeHtml(record.Registros)}</td><td><span class="tag green">${escapeHtml(record.Estado)}</span></td></tr>`).join('')
    : '<tr><td colspan="5" class="load-status">Aún no hay cargas registradas.</td></tr>';
  renderUploadOverview();
}
function restoreLoadHistory() {
  try {
    const savedRecords = JSON.parse(localStorage.getItem('Historico_cargas') || '[]');
    Historico_cargas = Array.isArray(savedRecords) ? savedRecords
      .map((record) => ({ ...record, 'Fecha ultima carga': new Date(record['Fecha ultima carga']) }))
      .filter((record) => record['Fecha ultima carga'] instanceof Date && !Number.isNaN(record['Fecha ultima carga'].getTime())) : [];
  } catch {
    Historico_cargas = [];
  }
  window.Historico_cargas = Historico_cargas;
}
function addLoadHistory(type, fileName, recordCount) {
  Historico_cargas.push({
    'Tipo de información': type,
    Archivo: fileName,
    'Fecha ultima carga': new Date(),
    Registros: recordCount,
    Estado: 'Procesado'
  });
  window.Historico_cargas = Historico_cargas;
  try {
    localStorage.setItem('Historico_cargas', JSON.stringify(Historico_cargas));
  } catch {
    showToast('La carga se registró, pero no se pudo guardar el histórico en este navegador');
  }
  renderLoadHistory();
}
async function loadOtherExcel(file, type, targetTable) {
  const tableName = internalTableNames.get(targetTable);
  const isHeSinPlan = targetTable === HE_SIN_PLAN;
  const isHeConPlan = targetTable === HE_CON_PLAN;
  const isHePlanificado = targetTable === HE_PLANIFICADO;
  const isDatosPatchingOpSoft = targetTable === DATOS_PATCHING_OP_SOFT;
  const isDatosAuditoriaKpmgIcart = targetTable === DATOS_AUDITORIA_KPMG_ICART;
  const isDatosAuditoriaImpIcart = targetTable === DATOS_AUDITORIA_IMP_ICART;
  const heStatus = isHeSinPlan ? document.querySelector('#heSinPlanLoadStatus') : isHeConPlan ? document.querySelector('#heConPlanLoadStatus') : isHePlanificado ? document.querySelector('#hePlanificadoLoadStatus') : isDatosPatchingOpSoft ? document.querySelector('#patchingOpSoftLoadStatus') : isDatosAuditoriaKpmgIcart ? document.querySelector('#kpmgIcartLoadStatus') : isDatosAuditoriaImpIcart ? document.querySelector('#impIcartLoadStatus') : null;
  if (heStatus) {
    heStatus.className = 'load-status';
    heStatus.textContent = `Procesando ${file.name}...`;
  }
  if (isHePlanificado) document.querySelector('#hePlanificadoDataPanel').hidden = false;
  if (isDatosPatchingOpSoft) document.querySelector('#patchingOpSoftDataPanel').hidden = false;
  if (isDatosAuditoriaKpmgIcart) document.querySelector('#kpmgIcartDataPanel').hidden = false;
  if (isDatosAuditoriaImpIcart) document.querySelector('#impIcartDataPanel').hidden = false;
  try {
    const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
    const sheetName = workbook.SheetNames.find((name) => {
      const sheet = workbook.Sheets[name];
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null, raw: true });
      return rows.some((row) => row.some((cell) => cell !== null && cell !== undefined && cell !== ''));
    });
    if (!sheetName) throw new Error('El Excel no contiene hojas con datos.');
    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { header: 1, defval: null, raw: true });
    const firstDataRow = rows.findIndex((row) => row.some((cell) => cell !== null && cell !== undefined && cell !== ''));
    const headers = rows[firstDataRow].map((header, index) => String(header ?? '').trim() || `Columna ${index + 1}`);
    const schemaFields = isHeSinPlan ? HE_SIN_PLAN_FIELDS : isHeConPlan ? HE_CON_PLAN_FIELDS : isHePlanificado ? HE_PLANIFICADO_FIELDS : isDatosPatchingOpSoft ? DATOS_PATCHING_OP_SOFT_FIELDS : isDatosAuditoriaKpmgIcart ? DATOS_AUDITORIA_KPMG_ICART_FIELDS : isDatosAuditoriaImpIcart ? DATOS_AUDITORIA_IMP_ICART_FIELDS : [];
    const fieldsByHeader = new Map(schemaFields.map((field) => [normalizeHeader(field), field]));
    const loadedRows = rows.slice(firstDataRow + 1)
      .filter((row) => row.some((cell) => cell !== null && cell !== undefined && cell !== ''))
      // Si dos columnas se llaman igual (H.E planificado trae APM_ApplicationCode dos veces), gana el primer valor no vacío.
      .map((row) => headers.reduce((record, header, index) => {
        const field = fieldsByHeader.get(normalizeHeader(header)) || header;
        const value = normalizeCell(row[index]);
        if (!(field in record) || record[field] === null) record[field] = value;
        return record;
      }, {}));
    if (!loadedRows.length) throw new Error('El Excel no contiene registros para cargar.');
    if (isHeSinPlan) loadedRows.forEach(ensureHeSinPlanFields);
    if (isHeConPlan) loadedRows.forEach(ensureHeConPlanFields);
    if (isHePlanificado) loadedRows.forEach(ensureHePlanificadoFields);
    if (isDatosPatchingOpSoft) loadedRows.forEach(ensureDatosPatchingOpSoftFields);
    if (isDatosAuditoriaKpmgIcart) loadedRows.forEach(ensureDatosAuditoriaKpmgIcartFields);
    if (isDatosAuditoriaImpIcart) loadedRows.forEach(ensureDatosAuditoriaImpIcartFields);
    const previousRows = toPlainData(targetTable);
    replaceTableContents(targetTable, loadedRows, false);
    try {
      await persistInternalTable(tableName, targetTable);
    } catch (error) {
      replaceTableContents(targetTable, previousRows, false);
      throw error;
    }
    if (isHeSinPlan) {
      renderHeSinPlanData();
      heStatus.className = 'load-status success';
      heStatus.textContent = `Carga completada desde "${sheetName}". ${HE_SIN_PLAN.length} registro(s) disponibles en HE_SIN_PLAN.`;
    } else if (isHeConPlan) {
      renderHeConPlanData();
      heStatus.className = 'load-status success';
      heStatus.textContent = `Carga completada desde "${sheetName}". ${HE_CON_PLAN.length} registro(s) disponibles en HE_CON_PLAN.`;
    } else if (isHePlanificado) {
      renderHePlanificadoData();
      heStatus.className = 'load-status success';
      heStatus.textContent = `Carga completada desde "${sheetName}". ${HE_PLANIFICADO.length} registro(s) disponibles en HE_PLANIFICADO.`;
    } else if (isDatosPatchingOpSoft) {
      renderPatchingOpSoftData();
      heStatus.className = 'load-status success';
      heStatus.textContent = `Carga completada desde "${sheetName}". ${DATOS_PATCHING_OP_SOFT.length} registro(s) disponibles en DATOS_PATCHING_OP_SOFT.`;
    } else if (isDatosAuditoriaKpmgIcart) {
      renderKpmgIcartData();
      heStatus.className = 'load-status success';
      heStatus.textContent = `Carga completada desde "${sheetName}". ${DATOS_AUDITORIA_KPMG_ICART.length} registro(s) disponibles en DATOS_AUDITORIA_KPMG_ICART.`;
    } else if (isDatosAuditoriaImpIcart) {
      renderImpIcartData();
      heStatus.className = 'load-status success';
      heStatus.textContent = `Carga completada desde "${sheetName}". ${DATOS_AUDITORIA_IMP_ICART.length} registro(s) disponibles en DATOS_AUDITORIA_IMP_ICART.`;
    }
    const recordCount = loadedRows.length;
    addLoadHistory(type, file.name, recordCount);
    showToast(`${type} cargado correctamente (${recordCount} registros)`);
  } catch (error) {
    if (heStatus) {
      heStatus.className = 'load-status error';
      heStatus.textContent = error.message || 'No se pudo procesar el archivo Excel.';
      if (isHeSinPlan) {
        document.querySelector('#heSinPlanDataSummary').textContent = HE_SIN_PLAN.length
          ? `${HE_SIN_PLAN.length} fila(s) conservada(s) de la carga anterior.`
          : 'No hay datos cargados para mostrar.';
        document.querySelector('#heSinPlanDataPanel').hidden = false;
      } else if (isHeConPlan) {
        document.querySelector('#heConPlanDataSummary').textContent = HE_CON_PLAN.length
          ? `${HE_CON_PLAN.length} fila(s) conservada(s) de la carga anterior.`
          : 'No hay datos cargados para mostrar.';
        document.querySelector('#heConPlanDataPanel').hidden = false;
      } else if (isHePlanificado) {
        document.querySelector('#hePlanificadoDataSummary').textContent = HE_PLANIFICADO.length
          ? `${HE_PLANIFICADO.length} fila(s) conservada(s) de la carga anterior.`
          : 'No hay datos cargados para mostrar.';
        document.querySelector('#hePlanificadoDataPanel').hidden = false;
      } else if (isDatosPatchingOpSoft) {
        document.querySelector('#patchingOpSoftDataSummary').textContent = DATOS_PATCHING_OP_SOFT.length
          ? `${DATOS_PATCHING_OP_SOFT.length} fila(s) conservada(s) de la carga anterior.`
          : 'No hay datos cargados para mostrar.';
        document.querySelector('#patchingOpSoftDataPanel').hidden = false;
      } else if (isDatosAuditoriaKpmgIcart) {
        document.querySelector('#kpmgIcartDataSummary').textContent = DATOS_AUDITORIA_KPMG_ICART.length
          ? `${DATOS_AUDITORIA_KPMG_ICART.length} fila(s) conservada(s) de la carga anterior.`
          : 'No hay datos cargados para mostrar.';
        document.querySelector('#kpmgIcartDataPanel').hidden = false;
      } else if (isDatosAuditoriaImpIcart) {
        document.querySelector('#impIcartDataSummary').textContent = DATOS_AUDITORIA_IMP_ICART.length
          ? `${DATOS_AUDITORIA_IMP_ICART.length} fila(s) conservada(s) de la carga anterior.`
          : 'No hay datos cargados para mostrar.';
        document.querySelector('#impIcartDataPanel').hidden = false;
      }
    }
    showToast(error?.name === 'QuotaExceededError' ? storageErrorMessage(error) : error.message || 'No se pudo procesar el archivo Excel');
  }
}
// Listados que se cargan tal como se exportan: se busca la hoja que trae las columnas obligatorias
// y se guardan solo las columnas que usa la app. Si una columna se repite, gana el primer valor no vacío.
let lastUploadError = '';
async function loadListExcel(file, type) {
  lastUploadError = '';
  try {
    const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
    let found = null;
    for (const name of workbook.SheetNames) {
      const rows = XLSX.utils.sheet_to_json(workbook.Sheets[name], { header: 1, defval: null, raw: true });
      const start = rows.findIndex((row) => row.some((cell) => cell !== null && cell !== ''));
      if (start < 0) continue;
      const headers = rows[start].map(normalizeHeader);
      if (type.required.every((column) => headers.includes(normalizeHeader(column)))) { found = { rows: rows.slice(start + 1), headers }; break; }
    }
    if (!found) throw new Error(`Ninguna hoja trae las columnas ${type.required.join(', ')}.`);
    const mapping = type.columns.map((column) => [column, found.headers.flatMap((header, index) => (header === normalizeHeader(column) ? [index] : []))]);
    const loadedRows = found.rows
      .filter((row) => row.some((cell) => cell !== null && cell !== ''))
      .map((row) => Object.fromEntries(mapping.map(([column, indexes]) => [column, indexes.map((index) => normalizeCell(row[index])).find((value) => value !== null) ?? null])));
    if (!loadedRows.length) throw new Error('El Excel no contiene registros para cargar.');
    const table = internalTables.get(type.table);
    const previousRows = toPlainData(table);
    replaceTableContents(table, loadedRows, false);
    try {
      await persistInternalTable(type.table, table);
    } catch (error) {
      replaceTableContents(table, previousRows, false);
      throw error;
    }
    addLoadHistory(type.historyType, file.name, loadedRows.length);
    showToast(`${type.label} cargado correctamente (${loadedRows.length} registros)`);
  } catch (error) {
    lastUploadError = error?.name === 'QuotaExceededError' ? storageErrorMessage(error) : error.message || 'No se pudo procesar el archivo Excel.';
    showToast(lastUploadError);
  }
}
async function loadApmExcel(file) {
  const status = document.querySelector('#apmLoadStatus');
  const panel = document.querySelector('#apmDataPanel');
  const table = document.querySelector('#apmDataTable');
  status.className = 'load-status';
  status.textContent = `Procesando ${file.name}...`;
  panel.hidden = false;
  try {
    const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
    const sheetName = workbook.SheetNames.find((name) => name.trim().toLowerCase() === 'page 1') || workbook.SheetNames.find((name) => {
      const sheetRows = XLSX.utils.sheet_to_json(workbook.Sheets[name], { header: 1, defval: null, raw: true });
      return sheetRows.some((row) => row.some((cell) => cell !== null && cell !== ''));
    });
    if (!sheetName) throw new Error('El archivo no contiene hojas con datos.');
    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { header: 1, defval: null, raw: true });
    if (!rows.length || rows.every((row) => !row.some((cell) => cell !== null && cell !== ''))) throw new Error(`La hoja "${sheetName}" está vacía.`);
    const headers = rows[0].map((header) => String(header ?? '').trim().replace(/\s+/g, ' '));
    const internalColumnsByHeader = new Map(expectedApmColumns.map((column) => [normalizeHeader(column), column]));
    const columnMappings = headers.map((header, index) => ({ header, index, column: internalColumnsByHeader.get(normalizeHeader(header)) }));
    const compatibleColumns = columnMappings.filter((mapping) => mapping.column);
    const importedColumns = [...new Set(compatibleColumns.map((mapping) => mapping.column))];
    const ignoredColumns = columnMappings.filter((mapping) => !mapping.column).map((mapping) => mapping.header || '(sin encabezado)');
    if (!importedColumns.length) {
      throw new Error('No se encontraron columnas compatibles con la tabla interna. No se cargaron datos.');
    }
    const loadedRows = rows.slice(1)
      .filter((row) => row.some((cell) => cell !== null && cell !== undefined && cell !== ''))
      .map((row) => {
        const record = Object.fromEntries(expectedApmColumns.map((column) => [column, null]));
        compatibleColumns.forEach(({ index, column }) => { record[column] = normalizeCell(row[index]); });
        return record;
      });
    if (!loadedRows.length) {
      status.className = 'load-status error';
      status.textContent = 'El archivo contiene columnas compatibles, pero no hay filas con datos para mostrar. No se cargó ningún registro.';
      showToast('El Excel no contiene filas con datos');
      return;
    }
    const previousRows = toPlainData(DATO_APM);
    const previousColumns = DATO_APM_COLUMNS;
    replaceTableContents(DATO_APM, loadedRows, false);
    DATO_APM_COLUMNS = importedColumns;
    window.DATO_APM = DATO_APM;
    try {
      await persistInternalTable('DATO_APM', DATO_APM, { key: 'DATO_APM_COLUMNS', value: DATO_APM_COLUMNS });
    } catch (error) {
      replaceTableContents(DATO_APM, previousRows, false);
      DATO_APM_COLUMNS = previousColumns;
      throw error;
    }
    renderApmData(importedColumns);
    refreshCountryOptions();
    clearApplicationResults();
    // Crea al instante las cuentas de los System Manager y Digital Enabler nuevos de la nómina.
    lastNominaAccountsCreated = syncUsersFromNomina();
    try { localStorage.setItem(USERS_NOMINA_SEEDED_FLAG, '1'); } catch { /* sin almacenamiento disponible */ }
    addLoadHistory('Datos de APM', file.name, DATO_APM.length);
    status.className = 'load-status success';
    status.textContent = `Carga completada desde "${sheetName}". Columnas ignoradas: ${ignoredColumns.length ? ignoredColumns.join(', ') : 'ninguna'}.`;
    showToast('Información del APM cargada correctamente');
  } catch (error) {
    status.className = 'load-status error';
    status.textContent = error?.name === 'QuotaExceededError' ? storageErrorMessage(error) : error.message || 'No fue posible leer el archivo Excel.';
    showToast(error?.name === 'QuotaExceededError' ? storageErrorMessage(error) : 'No se pudo cargar el archivo Excel');
  }
}
async function loadPneUsuarioExcel(file) {
  const status = document.querySelector('#pneUsuarioLoadStatus');
  status.className = 'load-status';
  status.textContent = `Procesando ${file.name}...`;
  document.querySelector('#pneUsuarioDataPanel').hidden = false;
  try {
    const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
    const sheetName = workbook.SheetNames.find((name) => name.trim().toLowerCase() === 'page 1') || workbook.SheetNames.find((name) => {
      const sheetRows = XLSX.utils.sheet_to_json(workbook.Sheets[name], { header: 1, defval: null, raw: true });
      return sheetRows.some((row) => row.some((cell) => cell !== null && cell !== ''));
    });
    if (!sheetName) throw new Error('El archivo no contiene hojas con datos.');
    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { header: 1, defval: null, raw: true });
    if (!rows.length || rows.every((row) => !row.some((cell) => cell !== null && cell !== ''))) throw new Error(`La hoja "${sheetName}" está vacía.`);
    const headers = rows[0].map((header) => String(header ?? '').trim().replace(/\s+/g, ' '));
    const internalColumnsByHeader = new Map(PNE_USUARIO_FIELDS.map((column) => [normalizeHeader(column), column]));
    const columnMappings = headers.map((header, index) => ({ header, index, column: internalColumnsByHeader.get(normalizeHeader(header)) }));
    const compatibleColumns = columnMappings.filter((mapping) => mapping.column);
    const ignoredColumns = columnMappings.filter((mapping) => !mapping.column).map((mapping) => mapping.header || '(sin encabezado)');
    if (!compatibleColumns.length) throw new Error('No se encontraron columnas compatibles con la tabla interna. No se cargaron datos.');
    const loadedRows = rows.slice(1)
      .filter((row) => row.some((cell) => cell !== null && cell !== undefined && cell !== ''))
      .map((row) => {
        const record = Object.fromEntries(PNE_USUARIO_FIELDS.map((column) => [column, null]));
        compatibleColumns.forEach(({ index, column }) => { record[column] = normalizeCell(row[index]); });
        return record;
      });
    if (!loadedRows.length) {
      status.className = 'load-status error';
      status.textContent = 'El archivo contiene columnas compatibles, pero no hay filas con datos para mostrar. No se cargó ningún registro.';
      showToast('El Excel no contiene filas con datos');
      return;
    }
    const previousRows = toPlainData(PNE_USUARIO);
    replaceTableContents(PNE_USUARIO, loadedRows, false);
    try {
      await persistInternalTable('PNE_USUARIO', PNE_USUARIO);
    } catch (error) {
      replaceTableContents(PNE_USUARIO, previousRows, false);
      throw error;
    }
    renderPneUsuarioData();
    addLoadHistory('PNE A2A Robot', file.name, PNE_USUARIO.length);
    status.className = 'load-status success';
    status.textContent = `Carga completada desde "${sheetName}". Columnas ignoradas: ${ignoredColumns.length ? ignoredColumns.join(', ') : 'ninguna'}.`;
    showToast('PNE A2A Robot cargado correctamente');
  } catch (error) {
    status.className = 'load-status error';
    status.textContent = error?.name === 'QuotaExceededError' ? storageErrorMessage(error) : error.message || 'No fue posible leer el archivo Excel.';
    showToast(error?.name === 'QuotaExceededError' ? storageErrorMessage(error) : 'No se pudo cargar el archivo Excel');
  }
}
function renderPneUsuarioData() {
  document.querySelector('#pneUsuarioDataSummary').textContent = `${PNE_USUARIO.length} fila(s) cargada(s) · ${PNE_USUARIO_FIELDS.length} columna(s) mostrada(s).`;
  renderApmTable(document.querySelector('#pneUsuarioDataTable'), PNE_USUARIO, PNE_USUARIO_FIELDS, ['STATUS']);
  document.querySelector('#pneUsuarioDataPanel').hidden = false;
}
async function clearInternalTable(tableName) {
  const table = internalTables.get(tableName);
  if (!table) return;
  const previousRows = toPlainData(table);
  const previousColumns = DATO_APM_COLUMNS;
  replaceTableContents(table, [], false);
  if (tableName === 'DATO_APM') DATO_APM_COLUMNS = [];
  try {
    await persistInternalTable(tableName, table, tableName === 'DATO_APM' ? { key: 'DATO_APM_COLUMNS', value: [] } : null);
  } catch (error) {
    replaceTableContents(table, previousRows, false);
    DATO_APM_COLUMNS = previousColumns;
    showToast(storageErrorMessage(error));
    return;
  }
  clearApplicationResults();
  refreshCountryOptions();
  const reportByTable = {
    DATO_APM: ['apmDataPanel', 'apmDataTable', 'apmDataSummary', 'apmLoadStatus'],
    PNE_USUARIO: ['pneUsuarioDataPanel', 'pneUsuarioDataTable', 'pneUsuarioDataSummary', 'pneUsuarioLoadStatus'],
    HE_SIN_PLAN: ['heSinPlanDataPanel', 'heSinPlanDataTable', 'heSinPlanDataSummary', 'heSinPlanLoadStatus'],
    HE_CON_PLAN: ['heConPlanDataPanel', 'heConPlanDataTable', 'heConPlanDataSummary', 'heConPlanLoadStatus'],
    HE_PLANIFICADO: ['hePlanificadoDataPanel', 'hePlanificadoDataTable', 'hePlanificadoDataSummary', 'hePlanificadoLoadStatus'],
    DATOS_PATCHING_OP_SOFT: ['patchingOpSoftDataPanel', 'patchingOpSoftDataTable', 'patchingOpSoftDataSummary', 'patchingOpSoftLoadStatus'],
    DATOS_AUDITORIA_KPMG_ICART: ['kpmgIcartDataPanel', 'kpmgIcartDataTable', 'kpmgIcartDataSummary', 'kpmgIcartLoadStatus'],
    DATOS_AUDITORIA_IMP_ICART: ['impIcartDataPanel', 'impIcartDataTable', 'impIcartDataSummary', 'impIcartLoadStatus']
  };
  const [panelId, tableId, summaryId, statusId] = reportByTable[tableName] || [];
  if (panelId) {
    document.querySelector(`#${panelId}`).hidden = true;
    document.querySelector(`#${tableId}`).innerHTML = '';
    document.querySelector(`#${summaryId}`).textContent = 'Sin datos cargados.';
    document.querySelector(`#${statusId}`).className = 'load-status success';
    document.querySelector(`#${statusId}`).textContent = 'Datos eliminados de IndexedDB.';
  }
  showToast(`Datos de ${tableName} eliminados de este navegador.`);
  renderUploadOverview();
}
const UPLOAD_TYPES = [
  { table: 'DATO_APM', label: 'Información del APM', historyType: 'Datos de APM', statusId: 'apmLoadStatus', source: 'cmdb_ci_business_app_*.xlsx', filePattern: /^cmdb_ci_business_app/i, description: 'Datos principales, responsables, país y atributos de cada aplicación.', columns: expectedApmColumns, load: (file) => loadApmExcel(file) },
  { table: 'PNE_USUARIO', label: 'PNE A2A Robot', historyType: 'PNE A2A Robot', statusId: 'pneUsuarioLoadStatus', source: 'Pne Export*.xlsx', filePattern: /^p[nr]e export/i, description: 'Usuarios PNE: estado, acción planificada, APM asociado y justificación.', columns: PNE_USUARIO_FIELDS, load: (file) => loadPneUsuarioExcel(file) },
  { table: 'HE_SIN_PLAN', label: 'Vuln H.E sin plan', historyType: 'Datos Hacking Etico', statusId: 'heSinPlanLoadStatus', source: 'sn_grc_eh_vulnerability_SP.xlsx', filePattern: /^sn_grc_eh_vulnerability_sp/i, description: 'Vulnerabilidades críticas y altas sin plan de acción.', columns: HE_SIN_PLAN_FIELDS },
  { table: 'HE_CON_PLAN', label: 'Vuln H.E con plan', historyType: 'Datos patching', statusId: 'heConPlanLoadStatus', source: 'sn_grc_eh_vulnerability_CP.xlsx', filePattern: /^sn_grc_eh_vulnerability_cp/i, description: 'Vulnerabilidades críticas y altas con plan de acción.', columns: HE_CON_PLAN_FIELDS },
  { table: 'HE_PLANIFICADO', label: 'H.E planificado a ejecutar', historyType: 'H.E planificado a ejecutar', statusId: 'hePlanificadoLoadStatus', source: 'x_eneld_eh_new_eh_plan*.xlsx', filePattern: /^x_eneld_eh_new_eh_plan/i, description: 'Actividades de Hacking Ético planificadas a ejecutar.', columns: HE_PLANIFICADO_FIELDS },
  { table: 'DATOS_PATCHING_OP_SOFT', label: 'Patching Program OP Soft', historyType: 'Patching Program OP Soft', statusId: 'patchingOpSoftLoadStatus', source: 'export_server_overview_list*.xlsx', filePattern: /^export_server_overview_list/i, description: 'Servidores y vulnerabilidades abiertas del programa de patching OP Soft.', columns: DATOS_PATCHING_OP_SOFT_FIELDS },
  { table: 'DATOS_PATCHING_ANTERIOR', label: 'Patching · mes anterior', historyType: 'Patching mes anterior', source: 'anterior_export_server_overview_list*.xlsx', filePattern: /^anterior_export_server_overview_list/i, description: 'El export_server_overview_list de un mes anterior, para comparar. Antepone "anterior_" al nombre del archivo; si no, reemplazaría al actual.', columns: DATOS_PATCHING_OP_SOFT_FIELDS, required: ['Server', 'APM Code', 'OS Linux Manual Tot.'] },
  { table: 'DATOS_PATCHING_AUTOMATICO', label: 'Patching · servidores automáticos', historyType: 'Patching automatico', source: 'automatic_server_list*.xlsx', filePattern: /^automatic_server_list/i, description: 'Estado de parchado y reinicio de los servidores con patching automático.', columns: DATOS_PATCHING_AUTOMATICO_FIELDS, required: ['Server', 'APM Code', 'State', 'Reboot Date'] },
  { table: 'DATOS_PATCHING_MANUAL', label: 'Patching · servidores manuales', historyType: 'Patching manual', source: 'patch_list*.xlsx', filePattern: /^patch_list/i, description: 'Vulnerabilidades de sistema operativo manual por servidor, con su tratamiento.', columns: DATOS_PATCHING_MANUAL_FIELDS, required: ['Server', 'Apm Code', 'N. Tot. Vulns'] },
  { table: 'DATOS_PATCHING_SOFTWARE', label: 'Patching · software por servidor', historyType: 'Patching software', source: 'software_list*.xlsx', filePattern: /^software_list/i, description: 'Software vulnerable de cada servidor (Java, Splunk, Chrome…), con su tratamiento.', columns: DATOS_PATCHING_SOFTWARE_FIELDS, required: ['Server', 'APM Code', 'Software'] },
  { table: 'DATOS_PATCHING_DECVSECOPS', label: 'DevSecOps · librerías', historyType: 'DevSecOps librerias', source: 'devsecops_libraries*.xlsx', filePattern: /^devsecops/i, description: 'Librerías con vulnerabilidades críticas y altas por aplicación.', columns: DATOS_PATCHING_DECVSECOPS_FIELDS, required: ['APM Code', 'Library', 'CVE', 'Severity'] },
  { table: 'DATOS_RA_CONTROLES', label: 'Controles RA sin plan', historyType: 'Controles RA sin plan', source: 'controles_ra*.xlsx', filePattern: /^controles_ra/i, description: 'Controles de Risk Analysis sin plan de remediación.', columns: DATOS_RA_CONTROLES_FIELDS, required: ['Control Code', 'APM Code', 'RA State', 'Country'] },
  { table: 'DATOS_AUDITORIA_INTERNA', label: 'Auditoria Interna Enel', historyType: 'Auditoria Interna', description: 'Tareas y controles de la auditoría interna de Enel.' },
  { table: 'DATOS_AUDITORIA_IMP_ICART', label: 'Auditoria IMP ICART', historyType: 'Auditoria IMP ICART', statusId: 'impIcartLoadStatus', source: 'u_imp_monitoring_rev_control_test_instance_task*.xlsx', filePattern: /^u_imp_monitoring_rev_control_test_instance_task/i, description: 'Tareas de revisión de controles de la auditoría IMP ICART.', columns: DATOS_AUDITORIA_IMP_ICART_FIELDS },
  { table: 'DATOS_AUDITORIA_KPMG_ICART', label: 'Auditoria KPMG ICART', historyType: 'Auditoria KPMG ICART', statusId: 'kpmgIcartLoadStatus', source: 'u_rev_control_test_instance_task*.xlsx', filePattern: /^u_rev_control_test_instance_task/i, description: 'Tareas de revisión de controles de la auditoría KPMG ICART.', columns: DATOS_AUDITORIA_KPMG_ICART_FIELDS }
];
function selectedUploadType() {
  return UPLOAD_TYPES.find((type) => type.table === document.querySelector('#uploadType').value) || UPLOAD_TYPES[0];
}
function latestLoadRecord(historyType) {
  return Historico_cargas.filter((record) => record['Tipo de información'] === historyType)
    .sort((left, right) => right['Fecha ultima carga'] - left['Fecha ultima carga'])[0];
}
function renderUploadHint() {
  const type = selectedUploadType();
  const parts = [escapeHtml(type.description)];
  if (type.source) parts.push(`Archivo habitual: <code>${escapeHtml(type.source)}</code>.`);
  if (type.columns) parts.push(`Se esperan ${type.columns.length} columnas.`);
  document.querySelector('#uploadTypeHint').innerHTML = parts.join(' ');
}
function renderUploadOverview() {
  const body = document.querySelector('#uploadStatusRows');
  if (!body) return;
  const selected = document.querySelector('#uploadType').value;
  body.innerHTML = UPLOAD_TYPES.map((type) => {
    const count = internalTables.get(type.table)?.length || 0;
    const last = count ? latestLoadRecord(type.historyType) : null;
    return `<tr class="${type.table === selected ? 'selected' : ''}" data-upload-select="${type.table}" tabindex="0">
      <td><span class="users-cell-main">${escapeHtml(type.label)}</span></td>
      <td><span class="tag ${count ? 'green' : 'amber'}">${count ? 'Cargado' : 'Pendiente'}</span></td>
      <td>${count ? count.toLocaleString('es-CL') : '—'}</td>
      <td>${last ? escapeHtml(formatLoadDate(last['Fecha ultima carga'])) : '—'}</td>
      <td>${count ? `<button class="user-row-action danger" type="button" data-upload-clear="${type.table}">Limpiar</button>` : ''}</td>
    </tr>`;
  }).join('');
}
function showUploadResult(kind, message) {
  const result = document.querySelector('#uploadResult');
  result.className = `load-status ${kind}`;
  result.textContent = message;
}
async function handleUploadFile(file) {
  if (!file) return;
  if (!/\.(xlsx|xls)$/i.test(file.name)) {
    showUploadResult('error', `"${file.name}" no es un archivo Excel. Selecciona un archivo .xlsx o .xls.`);
    return;
  }
  await internalTablesReady;
  const previous = selectedUploadType();
  const detected = UPLOAD_TYPES.find((item) => item.filePattern?.test(file.name));
  if (detected) {
    document.querySelector('#uploadType').value = detected.table;
    renderUploadHint();
    renderUploadOverview();
  }
  const type = selectedUploadType();
  const autoDetected = detected && detected !== previous ? ` Tipo detectado por el nombre del archivo: ${type.label}.` : '';
  const existing = internalTables.get(type.table)?.length || 0;
  if (existing && !window.confirm(`Ya hay ${existing} registro(s) de "${type.label}". ¿Reemplazarlos con el contenido de "${file.name}"?`)) {
    showUploadResult('', 'Carga cancelada: se conservaron los datos anteriores.');
    return;
  }
  const dropzone = document.querySelector('#uploadDropzone');
  dropzone.classList.add('busy');
  showUploadResult('', `Procesando "${file.name}"...${autoDetected}`);
  const historyBefore = Historico_cargas.length;
  lastNominaAccountsCreated = 0;
  try {
    lastUploadError = '';
    await (type.load ? type.load(file) : type.required ? loadListExcel(file, type) : loadOtherExcel(file, type.historyType, internalTables.get(type.table)));
  } finally {
    dropzone.classList.remove('busy');
  }
  const loaded = Historico_cargas.length > historyBefore;
  const sourceStatus = type.statusId ? document.querySelector(`#${type.statusId}`) : null;
  if (loaded) {
    const accounts = lastNominaAccountsCreated ? ` Se crearon ${lastNominaAccountsCreated} cuenta(s) nuevas de System Manager / Digital Enabler (clave temporal: ${DEFAULT_USER_PASSWORD}).` : '';
    showUploadResult('success', `✔ ${type.label} actualizado: ${internalTables.get(type.table).length.toLocaleString('es-CL')} registro(s) cargados desde "${file.name}".${autoDetected}${accounts}${type.statusId ? ' Revisa el detalle más abajo.' : ''}`);
  } else {
    const detail = sourceStatus?.classList.contains('error') ? sourceStatus.textContent : lastUploadError || 'Revisa que sea el Excel correcto para este tipo de información.';
    showUploadResult('error', `✖ No se pudo cargar "${file.name}". ${detail}`);
  }
  renderUploadOverview();
  renderUsersTable();
}
async function confirmClearUpload(tableName) {
  const type = UPLOAD_TYPES.find((item) => item.table === tableName);
  await internalTablesReady;
  if (window.confirm(`¿Eliminar todos los datos guardados de "${type?.label || tableName}" en este navegador? Esta acción no se puede deshacer.`)) {
    await clearInternalTable(tableName);
    showUploadResult('', `Datos de "${type?.label || tableName}" eliminados.`);
  }
}
function initUploadCenter() {
  const select = document.querySelector('#uploadType');
  const input = document.querySelector('#uploadFile');
  const dropzone = document.querySelector('#uploadDropzone');
  select.innerHTML = UPLOAD_TYPES.map((type) => `<option value="${type.table}">${escapeHtml(type.label)}</option>`).join('');
  select.addEventListener('change', () => { renderUploadHint(); renderUploadOverview(); showUploadResult('', ''); });
  input.addEventListener('change', async () => {
    const [file] = input.files;
    input.value = '';
    await handleUploadFile(file);
  });
  dropzone.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); input.click(); }
  });
  ['dragenter', 'dragover'].forEach((name) => dropzone.addEventListener(name, (event) => { event.preventDefault(); dropzone.classList.add('dragging'); }));
  ['dragleave', 'drop'].forEach((name) => dropzone.addEventListener(name, (event) => { event.preventDefault(); dropzone.classList.remove('dragging'); }));
  dropzone.addEventListener('drop', (event) => handleUploadFile(event.dataTransfer.files[0]));
  const body = document.querySelector('#uploadStatusRows');
  const selectRow = (row) => {
    select.value = row.dataset.uploadSelect;
    renderUploadHint();
    renderUploadOverview();
    showUploadResult('', '');
    dropzone.focus();
  };
  body.addEventListener('click', (event) => {
    const clear = event.target.closest('[data-upload-clear]');
    if (clear) { confirmClearUpload(clear.dataset.uploadClear); return; }
    const row = event.target.closest('[data-upload-select]');
    if (row) selectRow(row);
  });
  body.addEventListener('keydown', (event) => {
    const row = event.target.closest('[data-upload-select]');
    if (row && event.target === row && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); selectRow(row); }
  });
  renderUploadHint();
  renderUploadOverview();
}
