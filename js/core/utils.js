const toast = document.querySelector('#toast');
let toastTimer;
function showToast(message) { toast.textContent = message; toast.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2600); }
// Normaliza encabezados para comparar sin diferencias de formato o tildes.
function normalizeHeader(value) { return String(value ?? '').trim().replace(/\s+/g, ' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
function normalizeCell(value) { if (value === undefined || value === null || value === '') return null; if (value instanceof Date) return value.toISOString(); return value; }
function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character])); }
// El reporte usa la última carga guardada en DATO_APM y solo sus columnas importadas.
function formatReportValue(value) {
  if (value === null || value === undefined || value === '') return '-';
  if (value instanceof Date) return `${String(value.getDate()).padStart(2, '0')}/${String(value.getMonth() + 1).padStart(2, '0')}/${value.getFullYear()}`;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(value)) {
    const [year, month, day] = value.slice(0, 10).split('-');
    return `${day}/${month}/${year}`;
  }
  return String(value);
}
function findApplicationField(row, filterName) {
  const normalizedFilter = normalizeHeader(filterName);
  return Object.keys(row).find((column) => normalizeHeader(column) === normalizedFilter)
    || Object.keys(row).find((column) => normalizeHeader(column).includes(normalizedFilter));
}
function findContainedCode(text, sortedCodes) {
  const isWordChar = (character) => character !== undefined && /[\p{L}\p{N}]/u.test(character);
  for (const code of sortedCodes) {
    let position = text.indexOf(code);
    while (position !== -1) {
      if (!isWordChar(text[position - 1]) && !isWordChar(text[position + code.length])) return code;
      position = text.indexOf(code, position + 1);
    }
  }
  return null;
}
function normalizeApmCode(value) {
  if (value === null || value === undefined) return '';
  return String(value).trim().replace(/\s+/g, ' ').toLowerCase();
}
function findExactField(row, name) {
  const target = normalizeHeader(name);
  return Object.keys(row).find((column) => normalizeHeader(column) === target);
}
