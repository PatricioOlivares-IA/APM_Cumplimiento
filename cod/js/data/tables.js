let DATO_APM = createPersistentTable('DATO_APM');
window.DATO_APM = DATO_APM;
let DATO_APM_COLUMNS = [];
let HE_SIN_PLAN = createPersistentTable('HE_SIN_PLAN');
window.HE_SIN_PLAN = HE_SIN_PLAN;
let HE_CON_PLAN = createPersistentTable('HE_CON_PLAN');
window.HE_CON_PLAN = HE_CON_PLAN;
let HE_PLANIFICADO = createPersistentTable('HE_PLANIFICADO');
window.HE_PLANIFICADO = HE_PLANIFICADO;
let DATOS_PATCHING_OP_SOFT = createPersistentTable('DATOS_PATCHING_OP_SOFT');
window.DATOS_PATCHING_OP_SOFT = DATOS_PATCHING_OP_SOFT;
let DATOS_PATCHING_DECVSECOPS = createPersistentTable('DATOS_PATCHING_DECVSECOPS');
window.DATOS_PATCHING_DECVSECOPS = DATOS_PATCHING_DECVSECOPS;
// Listados de detalle de la presentación Governance: se leen siempre con internalTables.get().
['DATOS_PATCHING_ANTERIOR', 'DATOS_PATCHING_AUTOMATICO', 'DATOS_PATCHING_MANUAL', 'DATOS_PATCHING_SOFTWARE', 'DATOS_RA_CONTROLES'].forEach(createPersistentTable);
let DATOS_AUDITORIA_KPMG_ICART = createPersistentTable('DATOS_AUDITORIA_KPMG_ICART');
window.DATOS_AUDITORIA_KPMG_ICART = DATOS_AUDITORIA_KPMG_ICART;
let DATOS_AUDITORIA_IMP_ICART = createPersistentTable('DATOS_AUDITORIA_IMP_ICART');
window.DATOS_AUDITORIA_IMP_ICART = DATOS_AUDITORIA_IMP_ICART;
let DATOS_AUDITORIA_INTERNA = createPersistentTable('DATOS_AUDITORIA_INTERNA');
window.DATOS_AUDITORIA_INTERNA = DATOS_AUDITORIA_INTERNA;
let PNE_USUARIO = createPersistentTable('PNE_USUARIO');
window.PNE_USUARIO = PNE_USUARIO;
// Histórico en memoria: solo se agregan cargas que terminaron correctamente.
let Historico_cargas = [];
window.Historico_cargas = Historico_cargas;
