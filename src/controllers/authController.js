const authService = require('../services/authService');

exports.form = (req, res) => res.render('login', { error: null });

exports.login = (req, res, next) =>
  authService.login(req, (err, result) => {
    if (err) return next(err);
    if (result.error) return res.status(result.status).render('login', { error: result.error });
    res.redirect(result.redirect);
  });

exports.logout = (req, res, next) =>
  authService.logout(req, (err) => (err ? next(err) : res.redirect('/login')));