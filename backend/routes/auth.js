/* ==============================================================================
   京东 APP 仿站 —— 后端模块 backend/routes/auth.js
   作者：于清华   学号：24002120419   时间：2026-12-08
   ============================================================================== */

/* 认证接口：注册 / 登录 / 当前用户 / 退出
 * 密码使用 scrypt 加盐哈希存储，登录成功返回 token
 */
const router = require('express').Router();
const { db } = require('../db');
const { ok, fail } = require('../utils/response');
const {
  hashPassword, verifyPassword, publicUser,
  createToken, authRequired
} = require('../utils/auth');

const RE_USER = /^[A-Za-z0-9_\u4e00-\u9fa5]{3,20}$/;
const RE_PHONE = /^1[3-9]\d{9}$/;

router.post('/register', (req, res) => {
  const { username, phone, password, nickname } = req.body || {};
  console.log('[AUTH/REGISTER]', JSON.stringify({ username, phone, nickname }));

  if (!RE_USER.test(String(username || ''))) return fail(res, 4101, '用户名需为 3-20 位字母、数字、下划线或中文');
  if (!RE_PHONE.test(String(phone || ''))) return fail(res, 4102, '请输入正确的 11 位手机号');
  if (String(password || '').length < 6 || String(password || '').length > 20) return fail(res, 4103, '密码长度需为 6-20 位');

  const dup = db.prepare('SELECT id FROM yu_users WHERE username = ? OR phone = ?').get(username, phone);
  if (dup) return fail(res, 4104, '用户名或手机号已被注册');

  const pwd = hashPassword(password);
  const info = db.prepare('INSERT INTO yu_users (username, phone, password_hash, salt, nickname, role) VALUES (?,?,?,?,?,?)')
    .run(username, phone, pwd.hash, pwd.salt, nickname || username, 'user');
  const user = db.prepare('SELECT * FROM yu_users WHERE id = ?').get(info.lastInsertRowid);
  const token = createToken(user.id);
  return ok(res, { token, user: publicUser(user) }, '注册成功');
});

router.post('/login', (req, res) => {
  const { account, password } = req.body || {};
  console.log('[AUTH/LOGIN]', JSON.stringify({ account }));
  if (!account || !password) return fail(res, 4110, '请输入账号和密码');

  const user = db.prepare('SELECT * FROM yu_users WHERE username = ? OR phone = ?').get(String(account), String(account));
  if (!user || !verifyPassword(password, user.salt, user.password_hash)) {
    return fail(res, 4111, '账号或密码错误');
  }
  const token = createToken(user.id);
  return ok(res, { token, user: publicUser(user) }, '登录成功');
});

router.get('/me', authRequired, (req, res) => ok(res, publicUser(req.user)));

router.post('/logout', authRequired, (req, res) => {
  db.prepare('DELETE FROM yu_tokens WHERE token = ?').run(req.token);
  return ok(res, null, '已退出登录');
});

module.exports = router;
