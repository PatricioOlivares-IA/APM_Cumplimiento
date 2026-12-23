// Login simulado (mockup): las credenciales y permisos viven en el navegador, sin validación real en servidor.
const SESSION_STORAGE_KEY = 'APM_session';
const PERMISSIONS_STORAGE_KEY = 'APM_role_permissions_v2';
// Las pantallas salen de los botones del menú: al agregar un botón con data-view aparece solo en los permisos.
const VIEW_DEFINITIONS = [...document.querySelectorAll('.menu-button[data-view]')].map((button) => ({
  id: button.dataset.view,
  label: button.querySelector('span:last-child')?.textContent.trim() || button.dataset.view
}));
const ALL_VIEW_IDS = VIEW_DEFINITIONS.map((view) => view.id);
const DEFAULT_ROLE_PERMISSIONS = {
  'Administrador': ALL_VIEW_IDS,
  'Jefatura': ['applications', 'dashboard', 'performance', 'followup'],
  'System DU-DE': ['applications']
};
// Pantallas que existían antes de guardar la lista "__known": sus permisos guardados se respetan tal cual.
const LEGACY_VIEW_IDS = ['applications', 'dashboard', 'performance', 'uploads', 'users'];
let currentUser = null;
let rolePermissions = loadRolePermissions();

// El rol System DU-DE solo ve las aplicaciones donde figura como System Manager o Digital Enabler.
const SCOPED_ROLE = 'System DU-DE';
function isScopedUser() {
  return currentUser?.role === SCOPED_ROLE;
}
function userCargosForRow(row) {
  const me = normalizeHeader(currentUser?.name);
  if (!me) return [];
  const cargos = [];
  NOMINA_FIELDS.forEach(({ header, cargo }) => {
    const column = findExactField(row, header);
    if (column && normalizeHeader(row[column]) === me) cargos.push(cargo);
  });
  return cargos;
}
function scopeApplicationRows(rows) {
  return isScopedUser() ? rows.filter((row) => userCargosForRow(row).length) : rows;
}

function loadRolePermissions() {
  let stored = null;
  try { stored = JSON.parse(localStorage.getItem(PERMISSIONS_STORAGE_KEY)); } catch { stored = null; }
  // Una pantalla nueva (no conocida al guardar) toma su valor por defecto; las conocidas respetan lo guardado.
  const known = Array.isArray(stored?.__known) ? stored.__known : LEGACY_VIEW_IDS;
  const permissions = {};
  userRoles.forEach((role) => {
    const saved = Array.isArray(stored?.[role]) ? stored[role] : null;
    permissions[role] = ALL_VIEW_IDS.filter((id) => (saved && known.includes(id) ? saved.includes(id) : DEFAULT_ROLE_PERMISSIONS[role].includes(id)));
  });
  permissions.Administrador = [...ALL_VIEW_IDS];
  return permissions;
}
function persistRolePermissions() {
  try { localStorage.setItem(PERMISSIONS_STORAGE_KEY, JSON.stringify({ ...rolePermissions, __known: ALL_VIEW_IDS })); }
  catch { showToast('No se pudieron guardar los permisos en el navegador.'); }
}
function allowedViews(role) {
  return rolePermissions[role] || [];
}

function activeViewId() {
  return document.querySelector('.menu-button.active')?.dataset.view;
}
function goToView(viewId) {
  document.querySelector(`.menu-button[data-view="${viewId}"]`)?.click();
}
// Saludo con el primer nombre y el primer apellido.
function greetingName(user) {
  const parts = user.firstName !== undefined ? user : splitFullName(user.name, user.country);
  return [String(parts.firstName || '').split(/\s+/)[0], parts.lastName].filter(Boolean).join(' ') || user.name;
}
function initials(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('');
}

function applySession({ keepView = false } = {}) {
  document.body.classList.toggle('auth-locked', !currentUser);
  document.body.classList.toggle('scoped-user', isScopedUser());
  if (!currentUser) return;
  const allowed = allowedViews(currentUser.role);
  document.querySelectorAll('.menu-button').forEach((button) => { button.hidden = !allowed.includes(button.dataset.view); });
  purgeRestrictedViews();
  document.querySelector('#sessionName').textContent = currentUser.name;
  document.querySelector('#sessionRole').textContent = currentUser.role;
  document.querySelector('#sessionAvatar').textContent = initials(currentUser.name);
  document.querySelector('#applicationsTitle').textContent = `Hola, ${greetingName(currentUser)}`;
  refreshCountryOptions();
  const target = keepView && allowed.includes(activeViewId()) ? activeViewId() : allowed[0];
  if (target) goToView(target);
}

function startSession(user) {
  currentUser = user;
  sessionStorage.setItem(SESSION_STORAGE_KEY, String(user.id));
  applySession();
}
// Al cerrar sesión se recarga la página: la siguiente persona parte sin nada de lo que vio la anterior.
const LOGOUT_MESSAGE_KEY = 'APM_logout_message';
function logout(message) {
  currentUser = null;
  sessionStorage.removeItem(SESSION_STORAGE_KEY);
  if (message) sessionStorage.setItem(LOGOUT_MESSAGE_KEY, message);
  applySession();
  window.location.reload();
}
function showPendingLogoutMessage() {
  const message = sessionStorage.getItem(LOGOUT_MESSAGE_KEY);
  if (!message) return;
  sessionStorage.removeItem(LOGOUT_MESSAGE_KEY);
  showToast(message);
}
// Revalida al usuario en sesión tras cambios en usuarios o permisos.
function refreshSession() {
  if (!currentUser) return;
  const user = users.find((item) => item.id === currentUser.id);
  if (!user || user.status !== 'Activo') { logout('Tu sesión se cerró porque el usuario fue deshabilitado o eliminado.'); return; }
  currentUser = user;
  if (!allowedViews(user.role).length) { logout('Tu perfil no tiene vistas habilitadas.'); return; }
  applySession({ keepView: true });
}

function showLoginError(message) {
  const error = document.querySelector('#loginError');
  error.textContent = message;
  error.hidden = false;
}
// Releer lo guardado evita usar datos viejos si el Administrador los cambió desde otra pestaña.
function reloadSharedState() {
  rolePermissions = loadRolePermissions();
  const storedUsers = loadStoredUsers();
  if (storedUsers) users = storedUsers;
}
document.querySelector('#loginForm').addEventListener('submit', (event) => {
  event.preventDefault();
  reloadSharedState();
  const email = document.querySelector('#loginEmail').value.trim().toLowerCase();
  const password = document.querySelector('#loginPassword').value;
  const user = users.find((item) => item.email.toLowerCase() === email && item.password === password);
  if (!user) { showLoginError('Correo o clave incorrectos.'); return; }
  if (user.status !== 'Activo') { showLoginError('El usuario está inactivo. Contacta a un Administrador.'); return; }
  if (!allowedViews(user.role).length) { showLoginError('Tu perfil no tiene vistas habilitadas. Contacta a un Administrador.'); return; }
  document.querySelector('#loginError').hidden = true;
  document.querySelector('#loginForm').reset();
  hidePasswords();
  if (user.password === DEFAULT_USER_PASSWORD) { askPasswordChange(user); return; }
  startSession(user);
});
document.querySelector('#logoutButton').addEventListener('click', () => logout());

// Primer ingreso o clave restablecida: la clave temporal se cambia antes de entrar.
let pendingPasswordUser = null;
function askPasswordChange(user) {
  pendingPasswordUser = user;
  document.querySelector('#passwordChangeForm').reset();
  document.querySelector('#passwordChangeError').hidden = true;
  document.querySelector('#passwordChangeDialog').showModal();
}
document.querySelector('#passwordChangeForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const error = document.querySelector('#passwordChangeError');
  const password = document.querySelector('#newPassword').value;
  const confirmation = document.querySelector('#newPasswordConfirm').value;
  let message = '';
  if (password.length < 6) message = 'La clave debe tener al menos 6 caracteres.';
  else if (password !== confirmation) message = 'Las claves no coinciden.';
  else if (password === DEFAULT_USER_PASSWORD) message = 'La nueva clave debe ser distinta a la clave temporal.';
  if (message) { error.textContent = message; error.hidden = false; return; }
  const user = users.find((item) => item.id === pendingPasswordUser?.id);
  pendingPasswordUser = null;
  document.querySelector('#passwordChangeDialog').close();
  if (!user) { showLoginError('El usuario ya no existe. Contacta a un Administrador.'); return; }
  user.password = password;
  persistUsers();
  startSession(user);
  showToast('Clave actualizada.');
});
document.querySelector('#cancelPasswordChange').addEventListener('click', () => {
  pendingPasswordUser = null;
  document.querySelector('#passwordChangeDialog').close();
});
document.querySelector('#passwordChangeDialog').addEventListener('close', () => { pendingPasswordUser = null; });

// Vacía lo que otras vistas hayan dibujado (por ejemplo, de una sesión anterior) si el perfil no puede verlas.
function purgeRestrictedViews() {
  if (!currentUser) return;
  const allowed = allowedViews(currentUser.role);
  document.querySelectorAll('section.view').forEach((view) => {
    if (allowed.includes(view.id)) return;
    view.querySelectorAll('.apm-data-table, tbody, #dashboardKpis, [id^="dashChart"], #dashboardDetailBody, #gotiReport, #dudeReport').forEach((element) => { element.innerHTML = ''; });
    view.querySelectorAll('.panel.results').forEach((panel) => { panel.hidden = true; });
  });
}
function hidePasswords() {
  document.querySelectorAll('[data-toggle-password]').forEach((toggle) => {
    document.getElementById(toggle.dataset.togglePassword).type = 'password';
    toggle.classList.remove('visible');
    toggle.setAttribute('aria-pressed', 'false');
    toggle.setAttribute('aria-label', 'Mostrar clave');
  });
}
document.querySelectorAll('[data-toggle-password]').forEach((toggle) => toggle.addEventListener('click', () => {
  const input = document.getElementById(toggle.dataset.togglePassword);
  const visible = input.type === 'password';
  input.type = visible ? 'text' : 'password';
  toggle.classList.toggle('visible', visible);
  toggle.setAttribute('aria-pressed', String(visible));
  toggle.setAttribute('aria-label', visible ? 'Ocultar clave' : 'Mostrar clave');
}));

function renderRolesTable() {
  document.querySelector('#rolesTableHead').innerHTML = `<tr><th>VISTA</th>${userRoles.map((role) => `<th>${escapeHtml(role)}</th>`).join('')}</tr>`;
  document.querySelector('#rolesTableBody').innerHTML = VIEW_DEFINITIONS.map((view) => `<tr><td>${escapeHtml(view.label)}</td>${userRoles.map((role) => {
    const locked = role === 'Administrador';
    return `<td><input class="role-toggle" type="checkbox" data-role="${escapeHtml(role)}" data-view="${view.id}" aria-label="${escapeHtml(view.label)} para ${escapeHtml(role)}"${rolePermissions[role].includes(view.id) ? ' checked' : ''}${locked ? ' disabled' : ''}></td>`;
  }).join('')}</tr>`).join('');
}
document.querySelector('#rolesTableBody').addEventListener('change', (event) => {
  const toggle = event.target.closest('.role-toggle');
  if (!toggle) return;
  const { role, view } = toggle.dataset;
  const views = new Set(rolePermissions[role]);
  if (toggle.checked) views.add(view); else views.delete(view);
  rolePermissions[role] = ALL_VIEW_IDS.filter((id) => views.has(id));
  persistRolePermissions();
  showToast(`Permisos de ${role} actualizados.`);
  if (currentUser?.role === role) refreshSession();
});
document.querySelector('#resetRolePermissions').addEventListener('click', () => {
  rolePermissions = Object.fromEntries(userRoles.map((role) => [role, [...DEFAULT_ROLE_PERMISSIONS[role]]]));
  persistRolePermissions();
  renderRolesTable();
  showToast('Permisos restablecidos a los valores por defecto.');
  refreshSession();
});

renderRolesTable();
// Cambios hechos en otra pestaña: se aplican al instante en la sesión abierta.
window.addEventListener('storage', (event) => {
  if (event.key !== PERMISSIONS_STORAGE_KEY && event.key !== USERS_STORAGE_KEY) return;
  reloadSharedState();
  renderRolesTable();
  renderUsersTable();
  refreshSession();
});
function restoreStoredSession() {
  showPendingLogoutMessage();
  const storedSessionId = Number(sessionStorage.getItem(SESSION_STORAGE_KEY));
  const storedUser = users.find((user) => user.id === storedSessionId && user.status === 'Activo');
  if (storedUser && allowedViews(storedUser.role).length) startSession(storedUser);
}
