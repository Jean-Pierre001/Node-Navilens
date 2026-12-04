import path from "node:path";
import express from "express";
import { config } from "./config/config.js";
import routes from "./routes/routes.js";
import { notFound } from "./middleware/notFound.middleware.js";

const app = express();

app.set("trust proxy", 1);
app.set("view engine", "ejs");
app.set("views", config.publicDir);

app.use(express.urlencoded({ extended: false }));

// Solo se publican estas carpetas, así las vistas .ejs no quedan expuestas
for (const dir of ["css", "js", "img"]) {
  app.use(`/${dir}`, express.static(path.join(config.publicDir, dir)));
}
app.use("/vendor/jsqr", express.static(config.jsqrDir));

app.use(routes);
app.use(notFound);

app.listen(config.port, () => console.log(`Servidor en http://localhost:${config.port}`));