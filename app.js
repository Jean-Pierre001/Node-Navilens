const path = require('node:path');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.static(path.join(__dirname, 'public')));
app.use('/vendor/jsqr', express.static(path.join(__dirname, 'node_modules/jsqr/dist')));

app.get('/health', (req, res) => res.send('ok'));
app.get('/', (req, res) => res.send('Proyecto configurado'));

app.listen(PORT, () => console.log(`Servidor en http://localhost:${PORT}`));
