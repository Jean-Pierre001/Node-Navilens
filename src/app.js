
const path = require('path')
const express = require('express')
const session = require('express-session')
const routes = require('./routes')
const { shareUser } = require('./utils/auth')
const { notFound } = require('./middleware/errorPages')

const app = express()
const publicDir = path.join(__dirname, '..', 'public')

app.set('view engine', 'ejs')
app.set('views', path.join(publicDir, 'views'))

app.use(express.urlencoded({ extended: false }))

// Configuración de sesiones
app.use(session({
  secret: process.env.SESSION_SECRET || 'clave-desarrollo-cambiar',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: false
  }
}))

// Usuario disponible en todas las vistas
app.use(shareUser)

// Archivos públicos
app.use('/css', express.static(path.join(publicDir, 'css')))
app.use('/js', express.static(path.join(publicDir, 'js')))

// Rutas
app.use(routes)

// Página accesible para direcciones inexistentes
app.use(notFound)

const port = process.env.PORT || 3000
app.listen(port, () => console.log(`http://localhost:${port}`))
