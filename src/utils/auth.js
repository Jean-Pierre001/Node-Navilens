const { renderForbidden } = require('../middleware/errorPages')

// Deja pasar solo a usuarios con el permiso indicado
const can = (permission) => (req, res, next) => {
  const user = req.session.user

  if (!user) {
    if (req.path.startsWith('/api/')) {
      return res.status(401).json({ error: 'Iniciá sesión.' })
    }

    return res.redirect('/login')
  }

  if (!user.permissions.includes(permission)) {
    return renderForbidden(req, res)
  }

  next()
}

// Pone el usuario disponible en todas las vistas
const shareUser = (req, res, next) => {
  res.locals.user = req.session.user ?? null
  next()
}

module.exports = { can, shareUser }
