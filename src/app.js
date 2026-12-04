const path = require('path');
const express = require('express');
const routes = require('./routes');

const app = express();
const publicDir = path.join(__dirname, '..', 'public');

app.set('view engine', 'ejs');
app.set('views', path.join(publicDir, 'views'));
app.use(express.urlencoded({ extended: false }));
// Solo se publican css y js: las plantillas no quedan accesibles
app.use('/css', express.static(path.join(publicDir, 'css')));
app.use('/js', express.static(path.join(publicDir, 'js')));
app.use(routes);

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`http://localhost:${port}`));
