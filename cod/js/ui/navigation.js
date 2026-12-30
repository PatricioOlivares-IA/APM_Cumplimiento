const labels = { applications: 'Mis aplicaciones', dashboard: 'Cuadro de mando', performance: 'Reporte de Performance', create: 'Crear nuevo APM', uploads: 'Cargas de datos', users: 'Gestión de usuarios' };
document.querySelectorAll('.menu-button').forEach((button) => button.addEventListener('click', () => {
  const view = button.dataset.view;
  // Solo se abre una vista si el perfil en sesión tiene permiso para verla.
  if (!currentUser || !allowedViews(currentUser.role).includes(view)) return;
  document.querySelectorAll('.menu-button').forEach((item) => item.classList.remove('active'));
  document.querySelectorAll('.view').forEach((item) => item.classList.remove('active'));
  button.classList.add('active');
  document.querySelector(`#${view}`).classList.add('active');
  document.querySelector('#breadcrumb').textContent = labels[view] || button.querySelector('span:last-child')?.textContent.trim() || view;
  if (view === 'performance') {
    document.querySelector('#rankingSystemManagerPanel').hidden = true;
    document.querySelector('#rankingCountryPanel').hidden = true;
    selectPerformanceButton(null);
    internalTablesReady = internalTablesReady.then(() => restoreInternalTables()).catch((error) => showToast(storageErrorMessage(error)));
  }
  if (view === 'followup') {
    document.querySelector('#followupPanel').hidden = true;
    document.querySelector('#countryReportPanel').hidden = true;
    document.querySelectorAll('.followup-actions .button-green').forEach((item) => item.classList.remove('selected'));
    internalTablesReady = internalTablesReady.then(() => restoreInternalTables()).catch((error) => showToast(storageErrorMessage(error)));
  }
  if (view === 'dashboard') {
    internalTablesReady = internalTablesReady.then(() => restoreInternalTables()).then(() => renderDashboard()).catch((error) => showToast(storageErrorMessage(error)));
  }
  if (view === 'applications') {
    document.querySelectorAll('#applicationFilters input').forEach((input) => { input.value = ''; });
    document.querySelector('#filterCountry').value = '';
    clearApplicationResults();
    internalTablesReady = internalTablesReady.then(() => {
      renderInternalAuditDetail();
      if (isScopedUser()) searchApplications();
    }).catch((error) => showToast(storageErrorMessage(error)));
  }
}));
document.querySelectorAll('[data-message]').forEach((button) => button.addEventListener('click', () => showToast(button.dataset.message)));
