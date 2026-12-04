export function showReader(req, res) {
  res.render("reader", { code: req.params.code || "" });
}