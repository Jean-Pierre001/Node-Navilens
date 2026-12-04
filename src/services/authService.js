// Usuarios fijos solo para el prototipo (contraseñas en texto plano)
const USERS = {
  admin:   { password: 'admin123',   permissions: ['create', 'read', 'admin'] },
  creador: { password: 'creador123', permissions: ['create', 'read'] },
  lector:  { password: 'lector123',  permissions: ['read'] },
};

function login(req, done) {
  const username = String(req.body?.username ?? '').trim().toLowerCase();
  const user = Object.hasOwn(USERS, username) ? USERS[username] : null;

  if (!user || user.password !== req.body?.password) {
    return done(null, { status: 401, error: 'Usuario o contraseña incorrectos.' });
  }

  // Sesión nueva al entrar
  req.session.regenerate((err) => {
    if (err) return done(err);
    req.session.user = { username, permissions: user.permissions };
    done(null, { redirect: user.permissions.includes('create') ? '/' : '/reader' });
  });
}

const logout = (req, done) => req.session.destroy(done);

module.exports = { login, logout };