document.querySelector('.top-date').textContent = new Date().toLocaleDateString('es-CL', { day: '2-digit', month: 'long', year: 'numeric' });
async function initializeStoredData() {
  await restoreInternalTables();
  if (DATO_APM.length && DATO_APM_COLUMNS.length) {
    renderApmData(DATO_APM_COLUMNS);
    document.querySelector('#apmLoadStatus').className = 'load-status success';
    document.querySelector('#apmLoadStatus').textContent = 'Datos de DATO_APM restaurados desde IndexedDB.';
  }
  if (PNE_USUARIO.length) {
    renderPneUsuarioData();
    document.querySelector('#pneUsuarioLoadStatus').className = 'load-status success';
    document.querySelector('#pneUsuarioLoadStatus').textContent = 'Datos de PNE_USUARIO restaurados desde IndexedDB.';
  }
  if (HE_SIN_PLAN.length) {
    renderHeSinPlanData();
    document.querySelector('#heSinPlanLoadStatus').className = 'load-status success';
    document.querySelector('#heSinPlanLoadStatus').textContent = 'Datos de HE_SIN_PLAN restaurados desde IndexedDB.';
  }
  if (HE_CON_PLAN.length) {
    renderHeConPlanData();
    document.querySelector('#heConPlanLoadStatus').className = 'load-status success';
    document.querySelector('#heConPlanLoadStatus').textContent = 'Datos de HE_CON_PLAN restaurados desde IndexedDB.';
  }
  if (HE_PLANIFICADO.length) {
    renderHePlanificadoData();
    document.querySelector('#hePlanificadoLoadStatus').className = 'load-status success';
    document.querySelector('#hePlanificadoLoadStatus').textContent = 'Datos de HE_PLANIFICADO restaurados desde IndexedDB.';
  }
  if (DATOS_PATCHING_OP_SOFT.length) {
    renderPatchingOpSoftData();
    document.querySelector('#patchingOpSoftLoadStatus').className = 'load-status success';
    document.querySelector('#patchingOpSoftLoadStatus').textContent = 'Datos de DATOS_PATCHING_OP_SOFT restaurados desde IndexedDB.';
  }
  if (DATOS_AUDITORIA_KPMG_ICART.length) {
    renderKpmgIcartData();
    document.querySelector('#kpmgIcartLoadStatus').className = 'load-status success';
    document.querySelector('#kpmgIcartLoadStatus').textContent = 'Datos de DATOS_AUDITORIA_KPMG_ICART restaurados desde IndexedDB.';
  }
  if (DATOS_AUDITORIA_IMP_ICART.length) {
    renderImpIcartData();
    document.querySelector('#impIcartLoadStatus').className = 'load-status success';
    document.querySelector('#impIcartLoadStatus').textContent = 'Datos de DATOS_AUDITORIA_IMP_ICART restaurados desde IndexedDB.';
  }
  refreshCountryOptions();
  clearApplicationResults();
  restoreLoadHistory();
  renderLoadHistory();
  initUploadCenter();
  seedUsersFromNominaOnce();
  renderUsersTable();
  // Si ya había una sesión abierta, lo recién dibujado en vistas no permitidas se vacía.
  purgeRestrictedViews();
}
internalTablesReady = initializeStoredData().catch((error) => showToast(storageErrorMessage(error)));
restoreStoredSession();
