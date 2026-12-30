document.querySelectorAll('.users-tab').forEach((tab) => tab.addEventListener('click', () => {
  document.querySelectorAll('.users-tab').forEach((item) => {
    const selected = item === tab;
    item.setAttribute('aria-selected', String(selected));
    item.tabIndex = selected ? 0 : -1;
  });
  document.querySelector('#usersPanel').hidden = tab.id !== 'usersTab';
  document.querySelector('#rolesPanel').hidden = tab.id !== 'rolesTab';
  document.querySelector('#createUserButton').hidden = tab.id !== 'usersTab';
}));
const userRoles = ['Administrador', 'System DU-DE', 'Jefatura'];
const DEFAULT_USER_PASSWORD = 'Apm2026';
const USERS_STORAGE_KEY = 'APM_users';
// Cuentas de acceso que no dependen de las nóminas de Excel: un Administrador y una Jefatura.
const DEMO_PASSWORD = 'Demo2026';
const ACCESS_USERS = [
  { id: 1, firstName: 'Demo', lastName: 'Administrador', motherLastName: '', name: 'Demo Administrador', email: 'admin.demo@apm.com', area: '', corporate: '', country: 'Chile', role: 'Administrador', status: 'Activo', password: DEMO_PASSWORD },
  { id: 2, firstName: 'Demo', lastName: 'Jefatura', motherLastName: '', name: 'Demo Jefatura', email: 'jefatura.demo@apm.com', area: '', corporate: '', country: 'Argentina', role: 'Jefatura', status: 'Activo', password: DEMO_PASSWORD }
];
const USERS_NOMINA_MIGRATION_FLAG = 'APM_users_nomina_v1';
const USERS_NOMINA_SEEDED_FLAG = 'APM_users_nomina_seeded';
function loadStoredUsers() {
  try {
    const stored = JSON.parse(localStorage.getItem(USERS_STORAGE_KEY));
    return Array.isArray(stored) && stored.length ? stored : null;
  } catch { return null; }
}
function persistUsers() {
  try { localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users)); }
  catch { showToast('No se pudieron guardar los usuarios en el navegador.'); }
}
let users = loadStoredUsers() || ACCESS_USERS.map((user) => ({ ...user }));
// Migración única: elimina los perfiles que no provienen de las nóminas y conserva solo las cuentas de acceso.
if (!localStorage.getItem(USERS_NOMINA_MIGRATION_FLAG)) {
  users = ACCESS_USERS.map((access) => ({ ...access, ...users.find((user) => user.email.toLowerCase() === access.email) }));
  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
    localStorage.removeItem(USERS_NOMINA_SEEDED_FLAG);
    localStorage.setItem(USERS_NOMINA_MIGRATION_FLAG, '1');
  } catch { /* sin almacenamiento disponible */ }
}
let nextUserId = Math.max(0, ...users.map((user) => user.id)) + 1;
// Migración única: el correo pasa a ser el nombre completo y se reparte el nombre según el país.
const USERS_FULLNAME_EMAIL_FLAG = 'APM_users_fullname_email_v1';
if (!localStorage.getItem(USERS_FULLNAME_EMAIL_FLAG)) {
  const accessEmails = ACCESS_USERS.map((access) => access.email);
  const usedEmails = new Set(users.filter((user) => accessEmails.includes(user.email)).map((user) => user.email));
  users = users.map((user) => (accessEmails.includes(user.email) ? user
    : { ...user, ...splitFullName(user.name, user.country), email: uniqueEmail(user.name, usedEmails) }));
  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
    localStorage.setItem(USERS_FULLNAME_EMAIL_FLAG, '1');
  } catch { /* sin almacenamiento disponible */ }
}
let currentUserPage = 1;
let pendingUserConfirmation = null;
const userCsvColumns = [
  ['Nombre', 'name'], ['Email', 'email'], ['Área/Gerencia', 'area'], ['Corporativo', 'corporate'],
  ['País', 'country'], ['Rol', 'role'], ['Estado', 'status']
];
const NOMINA_FIELDS = [
  { header: 'System Manager', cargo: 'System Manager' },
  { header: 'Digital Enabler / Staff Referent', cargo: 'Digital Enabler' }
];
// Personas de las nóminas (Información del APM) con sus cargos, cantidad de APM activos y país principal.
function nominaPeople() {
  const rows = internalTables.get('DATO_APM') || [];
  const people = new Map();
  const columns = rows.length ? NOMINA_FIELDS.map((field) => ({ ...field, column: findExactField(rows[0], field.header) })).filter((field) => field.column) : [];
  const countryColumn = rows.length ? findExactField(rows[0], 'Country') : null;
  rows.forEach((row) => {
    const active = !isExcludedApplication(row);
    columns.forEach(({ column, cargo }) => {
      const name = String(row[column] ?? '').trim().replace(/\s+/g, ' ');
      if (!name) return;
      const key = normalizeHeader(name);
      if (!people.has(key)) people.set(key, { name, cargos: {}, countries: new Map() });
      const person = people.get(key);
      person.cargos[cargo] = person.cargos[cargo] || 0;
      if (!active) return;
      person.cargos[cargo] += 1;
      const country = countryColumn ? String(row[countryColumn] ?? '').trim() : '';
      if (country && !country.includes(',')) person.countries.set(country, (person.countries.get(country) || 0) + 1);
    });
  });
  // Personas del Excel de auditoría interna, incluidos los Data Owner, con su cantidad de tareas.
  if (!(internalTables.get('DATOS_AUDITORIA_INTERNA') || []).length) return people;
  internalAuditRows(null).tasks.forEach((row) => {
    const names = new Map(INTERNAL_AUDIT_PEOPLE.map(({ header }) => String(row[header] ?? '').trim().replace(/\s+/g, ' ')).filter(Boolean).map((name) => [normalizeHeader(name), name]));
    names.forEach((name, key) => {
      if (!people.has(key)) people.set(key, { name, cargos: {}, countries: new Map([[row['País'], 1]]) });
      const { cargos } = people.get(key);
      cargos['Auditoría interna'] = (cargos['Auditoría interna'] || 0) + 1;
    });
  });
  return people;
}
function cargoSummary(person) {
  if (!person) return '';
  return Object.entries(person.cargos).map(([cargo, count]) => `${cargo} (${count})`).join(' · ');
}
function titleCaseName(name) {
  return String(name).toLowerCase().replace(/(^|\s)(\S)/g, (match, space, letter) => space + letter.toUpperCase());
}
function emailSlug(value) { return normalizeHeader(value).replace(/[^a-z0-9]/g, ''); }
// El correo usa el nombre completo (nombre.segundonombre.apellido...@apm.com) para evitar confusiones entre personas.
function emailBaseFromName(fullName) {
  return String(fullName).trim().split(/\s+/).map(emailSlug).filter(Boolean).join('.') || 'usuario';
}
function uniqueEmail(fullName, usedEmails) {
  const base = emailBaseFromName(fullName);
  let email = `${base}@apm.com`;
  for (let suffix = 2; usedEmails.has(email); suffix += 1) email = `${base}${suffix}@apm.com`;
  usedEmails.add(email);
  return email;
}
// Crea una cuenta System DU-DE por cada persona de las nóminas que aún no tiene usuario.
function syncUsersFromNomina() {
  const people = nominaPeople();
  const knownNames = new Set(users.map((user) => normalizeHeader(user.name)));
  const usedEmails = new Set(users.map((user) => user.email.toLowerCase()));
  let created = 0;
  people.forEach((person, key) => {
    if (knownNames.has(key)) return;
    const topCountry = [...person.countries.entries()].sort((a, b) => b[1] - a[1])[0];
    const country = topCountry ? topCountry[0] : 'Regional';
    const fullName = titleCaseName(person.name);
    const parts = splitFullName(fullName, country);
    users.push({
      id: nextUserId++, ...parts, name: joinFullName(parts), email: uniqueEmail(fullName, usedEmails), area: '', corporate: '',
      country, role: 'System DU-DE', status: 'Activo', password: DEFAULT_USER_PASSWORD
    });
    created += 1;
  });
  if (created) persistUsers();
  return created;
}
function seedUsersFromNominaOnce() {
  if (localStorage.getItem(USERS_NOMINA_SEEDED_FLAG) || !(internalTables.get('DATO_APM') || []).length) return 0;
  const created = syncUsersFromNomina();
  try { localStorage.setItem(USERS_NOMINA_SEEDED_FLAG, '1'); } catch { /* sin almacenamiento disponible */ }
  currentUserPage = 1;
  renderUsersTable();
  return created;
}
function isLastActiveAdmin(user) {
  return user.role === 'Administrador' && user.status === 'Activo'
    && !users.some((item) => item.id !== user.id && item.role === 'Administrador' && item.status === 'Activo');
}
function filteredUsers() {
  const query = normalizeHeader(document.querySelector('#userSearch').value);
  const role = document.querySelector('#userRoleFilter').value;
  const status = document.querySelector('#userStatusFilter').value;
  return users.filter((user) => {
    const searchFields = [user.name, user.email, user.area, user.corporate].map(normalizeHeader);
    return (!query || searchFields.some((value) => value.includes(query)))
      && (!role || user.role === role)
      && (!status || user.status === status);
  });
}
function visibleUsers() {
  const matches = filteredUsers();
  const pageSize = Number(document.querySelector('#userPageSize').value);
  const pageCount = Math.max(1, Math.ceil(matches.length / pageSize));
  currentUserPage = Math.min(currentUserPage, pageCount);
  const start = (currentUserPage - 1) * pageSize;
  return { matches, pageCount, pageRows: matches.slice(start, start + pageSize), start };
}
function renderUsersTable() {
  const { matches, pageCount, pageRows, start } = visibleUsers();
  const body = document.querySelector('#usersTableBody');
  const people = nominaPeople();
  if (!pageRows.length) {
    body.innerHTML = '<tr><td class="users-empty" colspan="6">No hay usuarios que coincidan con los filtros.</td></tr>';
  } else {
    body.innerHTML = pageRows.map((user) => `<tr>
      <td><span class="users-cell-main">${escapeHtml(user.name)}</span><span class="users-cell-sub">${escapeHtml(user.email)}</span></td>
      <td>${escapeHtml(user.country)}</td><td>${escapeHtml(user.role)}</td>
      <td>${escapeHtml(cargoSummary(people.get(normalizeHeader(user.name)))) || '<span class="users-cell-sub">—</span>'}</td>
      <td><span class="tag ${user.status === 'Activo' ? 'green' : 'amber'}">${escapeHtml(user.status)}</span></td>
      <td><div class="users-row-actions">
        <button class="user-row-action" type="button" data-user-action="edit" data-user-id="${user.id}">Editar</button>
        <button class="user-row-action" type="button" data-user-action="disable" data-user-id="${user.id}">Deshabilitar</button>
        <button class="user-row-action" type="button" data-user-action="reset" data-user-id="${user.id}">Restablecer clave</button>
        <button class="user-row-action danger" type="button" data-user-action="delete" data-user-id="${user.id}">Eliminar</button>
      </div></td>
    </tr>`).join('');
  }
  const first = matches.length ? start + 1 : 0;
  const last = Math.min(start + pageRows.length, matches.length);
  document.querySelector('#usersPageSummary').textContent = `Mostrando ${first}-${last} de ${matches.length} usuarios`;
  document.querySelector('#usersPageNumber').textContent = `Página ${currentUserPage} de ${pageCount}`;
  document.querySelector('#usersPreviousPage').disabled = currentUserPage <= 1;
  document.querySelector('#usersNextPage').disabled = currentUserPage >= pageCount;
}
// Sin datos separados, se infiere: en Argentina lo habitual es un solo apellido; en el resto, dos apellidos.
function splitFullName(name, country = '') {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return { firstName: parts[0] || '', lastName: '', motherLastName: '' };
  if (parts.length === 2) return { firstName: parts[0], lastName: parts[1], motherLastName: '' };
  if (parts.length === 3 && normalizeHeader(country) === 'argentina') return { firstName: parts.slice(0, 2).join(' '), lastName: parts[2], motherLastName: '' };
  return { firstName: parts.slice(0, -2).join(' '), lastName: parts[parts.length - 2], motherLastName: parts[parts.length - 1] };
}
function joinFullName({ firstName, lastName, motherLastName }) {
  return [firstName, lastName, motherLastName].map((part) => String(part || '').trim()).filter(Boolean).join(' ');
}
function showUserEditor(userId = '') {
  const form = document.querySelector('#userEditForm');
  const user = users.find((item) => item.id === Number(userId));
  form.reset();
  hidePasswords();
  document.querySelector('#userEditId').value = user ? String(user.id) : '';
  document.querySelector('#userEditTitle').textContent = user ? 'Editar usuario' : 'Crear usuario';
  const nameParts = user ? (user.firstName !== undefined ? user : splitFullName(user.name, user.country)) : {};
  document.querySelector('#userEditFirstName').value = nameParts.firstName || '';
  document.querySelector('#userEditLastName').value = nameParts.lastName || '';
  document.querySelector('#userEditMotherLastName').value = nameParts.motherLastName || '';
  document.querySelector('#userEditEmail').value = user?.email || '';
  document.querySelector('#userEditEmail').dataset.touched = user ? '1' : '';
  const countrySelect = document.querySelector('#userEditCountry');
  countrySelect.querySelectorAll('option[data-extra]').forEach((option) => option.remove());
  // Conserva países previos (p. ej. importados) que no están en la lista fija.
  if (user?.country && ![...countrySelect.options].some((option) => option.value === user.country)) {
    const extra = new Option(user.country, user.country);
    extra.dataset.extra = '';
    countrySelect.add(extra);
  }
  countrySelect.value = user?.country || '';
  document.querySelector('#userEditRole').value = user?.role || userRoles[0];
  document.querySelector('#userEditStatus').value = user?.status || 'Activo';
  document.querySelector('#userEditStatusField').hidden = !user;
  const passwordInput = document.querySelector('#userEditPassword');
  passwordInput.required = !user;
  passwordInput.placeholder = user ? 'Dejar vacío para mantenerla' : 'Mínimo 6 caracteres';
  document.querySelector('#userEditError').hidden = true;
  updateNominaHint();
  document.querySelector('#userEditDialog').showModal();
}
function editorFullName() {
  return joinFullName({
    firstName: document.querySelector('#userEditFirstName').value,
    lastName: document.querySelector('#userEditLastName').value,
    motherLastName: document.querySelector('#userEditMotherLastName').value
  });
}
// Indica en vivo si el nombre escrito existe en las nóminas y con qué cargo.
function updateNominaHint() {
  const hint = document.querySelector('#userEditNominaHint');
  const fullName = editorFullName();
  const existing = users.find((item) => item.id === Number(document.querySelector('#userEditId').value));
  document.querySelector('#userEditError').hidden = true;
  if (!fullName) { hint.hidden = true; return; }
  const person = nominaPeople().get(normalizeHeader(fullName));
  hint.hidden = false;
  if (person) {
    hint.className = 'load-status success user-nomina-hint';
    hint.textContent = `✔ Encontrado en las nóminas: ${cargoSummary(person)}.`;
  } else if (existing && normalizeHeader(existing.name) === normalizeHeader(fullName)) {
    hint.className = 'load-status user-nomina-hint';
    hint.textContent = 'Cuenta de acceso: no requiere estar en las nóminas.';
  } else {
    hint.className = 'load-status error user-nomina-hint';
    hint.textContent = '✖ No aparece en las nóminas cargadas. El nombre completo debe coincidir.';
  }
}
// En usuarios nuevos, propone el correo con el nombre completo mientras no se edite a mano.
function suggestEmail() {
  const emailInput = document.querySelector('#userEditEmail');
  if (emailInput.dataset.touched) return;
  const fullName = editorFullName();
  emailInput.value = fullName ? `${emailBaseFromName(fullName)}@apm.com` : '';
}
document.querySelector('#userEditEmail').addEventListener('input', (event) => { event.currentTarget.dataset.touched = '1'; });
['#userEditFirstName', '#userEditLastName', '#userEditMotherLastName'].forEach((selector) => document.querySelector(selector).addEventListener('input', () => { suggestEmail(); updateNominaHint(); }));
function showUserConfirmation(message, confirmText, callback) {
  pendingUserConfirmation = callback;
  document.querySelector('#userConfirmMessage').textContent = message;
  document.querySelector('#acceptUserConfirm').textContent = confirmText;
  document.querySelector('#userConfirmDialog').showModal();
}
document.querySelector('#createUserButton').addEventListener('click', () => showUserEditor());
document.querySelector('#cancelUserEdit').addEventListener('click', () => document.querySelector('#userEditDialog').close());
document.querySelector('#userEditForm').addEventListener('submit', (event) => {
  event.preventDefault();
  if (!event.currentTarget.reportValidity()) return;
  const id = Number(document.querySelector('#userEditId').value);
  const existing = users.find((item) => item.id === id);
  const email = document.querySelector('#userEditEmail').value.trim();
  const fullName = editorFullName();
  const nameChanged = !existing || normalizeHeader(existing.name) !== normalizeHeader(fullName);
  if (nameChanged) {
    const people = nominaPeople();
    const error = document.querySelector('#userEditError');
    if (!people.size) {
      error.textContent = 'Primero carga "Información del APM" en Cargas de datos: los usuarios deben existir en las nóminas.';
      error.hidden = false;
      return;
    }
    if (!people.has(normalizeHeader(fullName))) {
      error.textContent = `"${fullName}" no existe en las nóminas cargadas (System Manager, Digital Enabler o auditoría interna). Revisa que el nombre completo coincida.`;
      error.hidden = false;
      return;
    }
  }
  if (users.some((item) => item.id !== id && item.email.toLowerCase() === email.toLowerCase())) {
    showToast('Ya existe un usuario con ese correo.');
    return;
  }
  if (users.some((item) => item.id !== id && normalizeHeader(item.name) === normalizeHeader(fullName))) {
    showToast('Ya existe un usuario con ese nombre completo.');
    return;
  }
  const nameParts = {
    firstName: document.querySelector('#userEditFirstName').value.trim(),
    lastName: document.querySelector('#userEditLastName').value.trim(),
    motherLastName: document.querySelector('#userEditMotherLastName').value.trim()
  };
  const user = {
    area: '',
    corporate: '',
    password: DEFAULT_USER_PASSWORD,
    ...existing,
    id: id || nextUserId++,
    ...nameParts,
    name: joinFullName(nameParts),
    email,
    country: document.querySelector('#userEditCountry').value.trim(),
    role: document.querySelector('#userEditRole').value,
    password: document.querySelector('#userEditPassword').value || existing?.password || DEFAULT_USER_PASSWORD,
    status: existing ? document.querySelector('#userEditStatus').value : 'Activo'
  };
  if (existing && isLastActiveAdmin(existing) && (user.role !== 'Administrador' || user.status !== 'Activo')) {
    showToast('Debe existir al menos un Administrador activo.');
    return;
  }
  if (id) users = users.map((item) => item.id === id ? user : item);
  else users.unshift(user);
  persistUsers();
  currentUserPage = 1;
  document.querySelector('#userEditDialog').close();
  renderUsersTable();
  showToast(id ? 'Usuario actualizado.' : 'Usuario creado.');
  if (id && currentUser?.id === id) refreshSession();
});
document.querySelector('#cancelUserConfirm').addEventListener('click', () => {
  pendingUserConfirmation = null;
  document.querySelector('#userConfirmDialog').close();
});
document.querySelector('#acceptUserConfirm').addEventListener('click', () => {
  const callback = pendingUserConfirmation;
  pendingUserConfirmation = null;
  document.querySelector('#userConfirmDialog').close();
  if (callback) callback();
});
document.querySelector('#usersTableBody').addEventListener('click', (event) => {
  const button = event.target.closest('[data-user-action]');
  if (!button) return;
  const user = users.find((item) => item.id === Number(button.dataset.userId));
  if (!user) return;
  if (button.dataset.userAction === 'edit') showUserEditor(user.id);
  if (button.dataset.userAction === 'disable') {
    if (isLastActiveAdmin(user)) { showToast('Debe existir al menos un Administrador activo.'); return; }
    showUserConfirmation('¿Desea deshabilitar este usuario?', 'Deshabilitar', () => {
      user.status = 'Inactivo';
      persistUsers();
      renderUsersTable();
      showToast('Usuario deshabilitado.');
      if (currentUser?.id === user.id) refreshSession();
    });
  }
  if (button.dataset.userAction === 'reset') {
    user.password = DEFAULT_USER_PASSWORD;
    persistUsers();
    showToast(`Clave restablecida a la clave temporal: ${DEFAULT_USER_PASSWORD}`);
  }
  if (button.dataset.userAction === 'delete') {
    if (isLastActiveAdmin(user)) { showToast('Debe existir al menos un Administrador activo.'); return; }
    showUserConfirmation(`¿Desea eliminar a ${user.name}? Esta acción no se puede deshacer.`, 'Eliminar', () => {
      users = users.filter((item) => item.id !== user.id);
      persistUsers();
      renderUsersTable();
      showToast('Usuario eliminado.');
      if (currentUser?.id === user.id) refreshSession();
    });
  }
});
['#userRoleFilter', '#userStatusFilter', '#userPageSize'].forEach((selector) => document.querySelector(selector).addEventListener('change', () => {
  currentUserPage = 1;
  renderUsersTable();
}));
document.querySelector('#userSearch').addEventListener('input', () => {
  currentUserPage = 1;
  renderUsersTable();
});
document.querySelector('#usersPreviousPage').addEventListener('click', () => {
  currentUserPage--;
  renderUsersTable();
});
document.querySelector('#usersNextPage').addEventListener('click', () => {
  currentUserPage++;
  renderUsersTable();
});
document.querySelector('#downloadUsersCsv').addEventListener('click', () => {
  const { pageRows } = visibleUsers();
  const csvRows = [userCsvColumns.map(([header]) => header), ...pageRows.map((user) => userCsvColumns.map(([, field]) => user[field]))];
  const csv = `\uFEFF${csvRows.map((row) => row.map((value) => `"${String(value ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n')}`;
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `usuarios_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
});
document.querySelector('#importUsersCsv').addEventListener('click', () => document.querySelector('#usersCsvFile').click());
document.querySelector('#syncNominaUsers').addEventListener('click', async () => {
  await internalTablesReady;
  if (!(internalTables.get('DATO_APM') || []).length) {
    showToast('Primero carga "Información del APM" en Cargas de datos.');
    return;
  }
  const created = syncUsersFromNomina();
  currentUserPage = 1;
  renderUsersTable();
  showToast(created ? `Se crearon ${created} usuario(s) desde las nóminas. Clave temporal: ${DEFAULT_USER_PASSWORD}` : 'Todas las personas de las nóminas ya tienen usuario.');
});
document.querySelector('#usersCsvFile').addEventListener('change', async (event) => {
  const input = event.currentTarget;
  const file = input.files[0];
  if (!file) return;
  try {
    const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array', raw: true });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const sourceRows = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false });
    const people = nominaPeople();
    if (!people.size) {
      showToast('Primero carga "Información del APM": los usuarios deben existir en las nóminas.');
      return;
    }
    const candidates = sourceRows.map((row) => {
      const values = new Map(Object.entries(row).map(([key, value]) => [normalizeHeader(key), value]));
      const valueOf = (...keys) => keys.map((key) => values.get(normalizeHeader(key))).find((value) => value !== undefined) ?? '';
      const roleValue = String(valueOf('Rol', 'Role')).trim();
      const matchingRole = userRoles.find((role) => normalizeHeader(role) === normalizeHeader(roleValue));
      const name = String(valueOf('Nombre', 'Usuario', 'User', 'Name')).trim();
      return {
        id: 0,
        ...splitFullName(name, String(valueOf('País', 'Pais', 'Country')).trim()),
        name,
        email: String(valueOf('Email', 'Correo', 'Correo electrónico', 'Mail')).trim(),
        area: String(valueOf('Área/Gerencia', 'Area/Gerencia', 'Área', 'Area', 'Gerencia')).trim(),
        corporate: String(valueOf('Corporativo', 'Corporate')).trim(),
        country: String(valueOf('País', 'Pais', 'Country')).trim(),
        role: matchingRole || roleValue || userRoles[0],
        status: normalizeHeader(valueOf('Estado', 'Status')) === 'inactivo' ? 'Inactivo' : 'Activo',
        password: DEFAULT_USER_PASSWORD
      };
    }).filter((user) => (user.name || user.email) && !users.some((item) => item.email.toLowerCase() === user.email.toLowerCase()));
    const imported = candidates.filter((user) => people.has(normalizeHeader(user.name)));
    const skipped = candidates.length - imported.length;
    imported.forEach((user) => { user.id = nextUserId++; });
    if (!imported.length) {
      showToast(skipped ? `Ningún usuario del CSV existe en las nóminas (${skipped} omitido(s)).` : 'El CSV no contiene usuarios válidos.');
      return;
    }
    users.push(...imported);
    persistUsers();
    currentUserPage = 1;
    renderUsersTable();
    showToast(`Importación completada: ${imported.length} usuario(s)${skipped ? `; ${skipped} omitido(s) por no estar en las nóminas` : ''}.`);
  } catch (error) {
    showToast('No se pudo leer el archivo CSV.');
  } finally {
    input.value = '';
  }
});
renderUsersTable();
