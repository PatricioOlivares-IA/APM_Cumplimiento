function renderApmTable(container, rows, columns, highlightedColumns = []) {
  const highlightedHeaders = new Set(highlightedColumns.map(normalizeHeader));
  const orderedColumns = columns.filter((column) => normalizeHeader(column) === 'system manager')
    .concat(['digital object code', 'nombre', 'country'].map((name) => columns.find((column) => normalizeHeader(column) === name)).filter(Boolean))
    .concat(columns.filter((column) => !['system manager', 'digital object code', 'nombre', 'country'].includes(normalizeHeader(column))));
  container.innerHTML = `<table><thead><tr>${orderedColumns.map((column) => `<th class="${highlightedHeaders.has(normalizeHeader(column)) ? 'filter-match' : ''}">${escapeHtml(column)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${orderedColumns.map((column) => {
    const value = row[column];
    const highlightClass = highlightedHeaders.has(normalizeHeader(column)) ? ' class="filter-match"' : '';
    if (normalizeHeader(column) === 'estado' && value !== null && value !== undefined && value !== '') {
      const stateClass = normalizeHeader(value) === 'activo' ? 'green' : normalizeHeader(value) === 'en revision' ? 'amber' : '';
      return `<td${highlightClass}>${stateClass ? `<span class="tag ${stateClass}">${escapeHtml(formatReportValue(value))}</span>` : escapeHtml(formatReportValue(value))}</td>`;
    }
    return `<td${highlightClass}>${escapeHtml(formatReportValue(value))}</td>`;
  }).join('')}</tr>`).join('')}</tbody></table>`;
  container.hidden = rows.length === 0;
}
