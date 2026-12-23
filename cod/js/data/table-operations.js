function replaceTableContents(table, records, persist = true) {
  const tableName = internalTableNames.get(table);
  internalPersistenceSuspended++;
  try {
    table.length = 0;
    records.forEach((record) => table.push(record));
  } finally {
    internalPersistenceSuspended--;
  }
  if (persist && tableName) scheduleInternalTableSave(tableName);
}
function ensureHeSinPlanFields(record) {
  const normalizedValues = new Map(Object.entries(record).map(([key, value]) => [normalizeHeader(key), value]));
  HE_SIN_PLAN_FIELDS.forEach((field) => {
    if (!Object.prototype.hasOwnProperty.call(record, field)) {
      record[field] = normalizedValues.get(normalizeHeader(field)) ?? null;
    }
  });
  return record;
}
function ensureHeConPlanFields(record) {
  const normalizedValues = new Map(Object.entries(record).map(([key, value]) => [normalizeHeader(key), value]));
  HE_CON_PLAN_FIELDS.forEach((field) => {
    if (!Object.prototype.hasOwnProperty.call(record, field)) {
      record[field] = normalizedValues.get(normalizeHeader(field)) ?? null;
    }
  });
  return record;
}
function ensureHePlanificadoFields(record) {
  const normalizedValues = new Map(Object.entries(record).map(([key, value]) => [normalizeHeader(key), value]));
  HE_PLANIFICADO_FIELDS.forEach((field) => {
    if (!Object.prototype.hasOwnProperty.call(record, field)) {
      record[field] = normalizedValues.get(normalizeHeader(field)) ?? null;
    }
  });
  return record;
}
function ensureDatosPatchingOpSoftFields(record) {
  const normalizedValues = new Map(Object.entries(record).map(([key, value]) => [normalizeHeader(key), value]));
  DATOS_PATCHING_OP_SOFT_FIELDS.forEach((field) => {
    if (!Object.prototype.hasOwnProperty.call(record, field)) {
      record[field] = normalizedValues.get(normalizeHeader(field)) ?? null;
    }
  });
  return record;
}
function ensureDatosAuditoriaKpmgIcartFields(record) {
  const normalizedValues = new Map(Object.entries(record).map(([key, value]) => [normalizeHeader(key), value]));
  DATOS_AUDITORIA_KPMG_ICART_FIELDS.forEach((field) => {
    if (!Object.prototype.hasOwnProperty.call(record, field)) {
      record[field] = normalizedValues.get(normalizeHeader(field)) ?? null;
    }
  });
  return record;
}
function ensureDatosAuditoriaImpIcartFields(record) {
  const normalizedValues = new Map(Object.entries(record).map(([key, value]) => [normalizeHeader(key), value]));
  DATOS_AUDITORIA_IMP_ICART_FIELDS.forEach((field) => {
    if (!Object.prototype.hasOwnProperty.call(record, field)) {
      record[field] = normalizedValues.get(normalizeHeader(field)) ?? null;
    }
  });
  return record;
}
function applyInternalTableSchema(tableName) {
  const schemaMigrations = {
    HE_SIN_PLAN: ensureHeSinPlanFields,
    HE_CON_PLAN: ensureHeConPlanFields,
    HE_PLANIFICADO: ensureHePlanificadoFields,
    DATOS_PATCHING_OP_SOFT: ensureDatosPatchingOpSoftFields,
    DATOS_AUDITORIA_KPMG_ICART: ensureDatosAuditoriaKpmgIcartFields,
    DATOS_AUDITORIA_IMP_ICART: ensureDatosAuditoriaImpIcartFields
  };
  const migrateRecord = schemaMigrations[tableName];
  if (migrateRecord) internalTables.get(tableName).forEach(migrateRecord);
}
function getLegacyTableRows(savedTables, tableName) {
  const aliases = {
    HE_SIN_PLAN: ['HE_SIN_PLAN', 'HE_SIN _PLAN', 'DATOS_HACKING_ETICO'],
    HE_CON_PLAN: ['HE_CON_PLAN', 'HE_CON _PLAN', 'DATOS_PATCHING'],
    HE_PLANIFICADO: ['HE_PLANIFICADO', 'DATOS_HE_PLANIFICADO']
  };
  for (const key of aliases[tableName] || [tableName]) {
    if (Array.isArray(savedTables[key])) return savedTables[key];
  }
  return null;
}
async function persistInternalTables(tableNames = INTERNAL_TABLE_NAMES) {
  await Promise.all(tableNames.map((name) => persistInternalTable(name)));
  if (tableNames.includes('DATO_APM')) await persistInternalMetadata('DATO_APM_COLUMNS', DATO_APM_COLUMNS);
}
async function restoreInternalTables() {
  let legacyText = null;
  let legacyTables = {};
  try {
    legacyText = localStorage.getItem(INTERNAL_TABLES_STORAGE_KEY);
    if (legacyText) legacyTables = JSON.parse(legacyText);
  } catch (error) {
    showToast(`No se pudo leer la copia anterior de las tablas: ${error.message || 'error de almacenamiento'}`);
  }
  try {
    const database = await openInternalDatabase();
    const migrationMarker = await readInternalStore(database, INTERNAL_METADATA_STORE, 'legacyMigrationComplete');
    const shouldMigrateLegacy = !migrationMarker?.value && Boolean(legacyText);
    const tablesToMigrate = [];
    let migrateColumns = false;
    internalPersistenceSuspended++;
    try {
      for (const tableName of INTERNAL_TABLE_NAMES) {
        const storedRows = await readInternalStore(database, tableName);
        const legacyRows = shouldMigrateLegacy ? getLegacyTableRows(legacyTables, tableName) : null;
        const useLegacyRows = storedRows.length === 0 && Array.isArray(legacyRows);
        const rows = useLegacyRows ? legacyRows : storedRows;
        replaceTableContents(internalTables.get(tableName), rows, false);
        applyInternalTableSchema(tableName);
        if (useLegacyRows) tablesToMigrate.push(tableName);
      }
      const savedColumns = await readInternalStore(database, INTERNAL_METADATA_STORE, 'DATO_APM_COLUMNS');
      if (Array.isArray(savedColumns?.value)) DATO_APM_COLUMNS = savedColumns.value;
      else if (shouldMigrateLegacy && Array.isArray(legacyTables.DATO_APM_COLUMNS)) {
        DATO_APM_COLUMNS = legacyTables.DATO_APM_COLUMNS;
        migrateColumns = true;
      }
    } finally {
      internalPersistenceSuspended--;
    }
    if (shouldMigrateLegacy) {
      await Promise.all(tablesToMigrate.map((name) => persistInternalTable(name)));
      if (migrateColumns) await persistInternalMetadata('DATO_APM_COLUMNS', DATO_APM_COLUMNS);
      await persistInternalMetadata('legacyMigrationComplete', true);
      try { localStorage.removeItem(INTERNAL_TABLES_STORAGE_KEY); } catch { showToast('La copia anterior permanece guardada porque el navegador no permitió eliminarla.'); }
    }
    if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
  } catch (error) {
    if (legacyText) {
      internalPersistenceSuspended++;
      try {
        INTERNAL_TABLE_NAMES.forEach((name) => {
          const rows = getLegacyTableRows(legacyTables, name);
          if (rows) {
            replaceTableContents(internalTables.get(name), rows, false);
            applyInternalTableSchema(name);
          }
        });
        if (Array.isArray(legacyTables.DATO_APM_COLUMNS)) DATO_APM_COLUMNS = legacyTables.DATO_APM_COLUMNS;
      } finally {
        internalPersistenceSuspended--;
      }
    }
    showToast(storageErrorMessage(error));
  }
  window.DATO_APM = DATO_APM;
  window.HE_SIN_PLAN = HE_SIN_PLAN;
  window.HE_CON_PLAN = HE_CON_PLAN;
  window.HE_PLANIFICADO = HE_PLANIFICADO;
  window.DATOS_PATCHING_OP_SOFT = DATOS_PATCHING_OP_SOFT;
  window.DATOS_PATCHING_DECVSECOPS = DATOS_PATCHING_DECVSECOPS;
  window.DATOS_AUDITORIA_KPMG_ICART = DATOS_AUDITORIA_KPMG_ICART;
  window.DATOS_AUDITORIA_IMP_ICART = DATOS_AUDITORIA_IMP_ICART;
  window.DATOS_AUDITORIA_INTERNA = DATOS_AUDITORIA_INTERNA;
  window.PNE_USUARIO = PNE_USUARIO;
}
