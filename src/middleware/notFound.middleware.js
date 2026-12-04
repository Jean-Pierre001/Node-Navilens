export function notFound(req, res) {
  const message = `No se encontró el recurso solicitado (${req.method} ${req.originalUrl})`;

  res.status(404).format({
    "application/json": () => {
      res.json({
        error: "Not Found",
        message,
        statusCode: 404,
      });
    },
    "text/html": () => {
      res.send(`
        <!doctype html>
        <html lang="es">
          <head>
            <meta charset="utf-8" />
            <title>404 - Página no encontrada</title>
          </head>
          <body>
            <h1>404</h1>
            <p>${escapeHtml(message)}</p>
          </body>
        </html>
      `);
    },
    default: () => {
      res.type("text/plain").send(message);
    },
  });
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}