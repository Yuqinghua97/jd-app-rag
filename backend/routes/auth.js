/*
 * 姓名：于清华 | 学号：24002120419 | 时间：2026-12-09 | 大模型：Kimi-K3.1-Pro
 * 认证接口：注册、登录、当前用户和退出。
 */
const yqh_router = require('express').Router();
const { db: yqh_db } = require('../db');
const { ok: yqh_ok, fail: yqh_fail, asyncRoute: yqh_asyncRoute } = require('../utils/response');
const {
  hashPassword: yqh_hashPassword,
  verifyPassword: yqh_verifyPassword,
  publicUser: yqh_publicUser,
  createToken: yqh_createToken,
  authRequired: yqh_authRequired
} = require('../utils/auth');

const yqh_userPattern = /^[A-Za-z0-9_\u4e00-\u9fa5]{3,20}$/;
const yqh_phonePattern = /^1[3-9]\d{9}$/;

yqh_router.post('/register', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const { username: yqh_username, phone: yqh_phone, password: yqh_password, nickname: yqh_nickname } = yqh_req.body || {};
  console.log('[AUTH/REGISTER]', JSON.stringify({ username: yqh_username, phone: yqh_phone, nickname: yqh_nickname }));
  if (!yqh_userPattern.test(String(yqh_username || ''))) return yqh_fail(yqh_res, 4101, '用户名需为 3-20 位字母、数字、下划线或中文');
  if (!yqh_phonePattern.test(String(yqh_phone || ''))) return yqh_fail(yqh_res, 4102, '请输入正确的 11 位手机号');
  if (String(yqh_password || '').length < 6 || String(yqh_password || '').length > 20) return yqh_fail(yqh_res, 4103, '密码长度需为 6-20 位');
  const yqh_duplicate = await yqh_db.prepare('SELECT yqh_id FROM yqh_users WHERE yqh_username = ? OR yqh_phone = ?').get(yqh_username, yqh_phone);
  if (yqh_duplicate) return yqh_fail(yqh_res, 4104, '用户名或手机号已被注册');
  const yqh_pwd = yqh_hashPassword(yqh_password);
  const yqh_info = await yqh_db.prepare(`INSERT INTO yqh_users
    (yqh_username,yqh_phone,yqh_password_hash,yqh_salt,yqh_nickname,yqh_role) VALUES (?,?,?,?,?,?)`)
    .run(yqh_username, yqh_phone, yqh_pwd.hash, yqh_pwd.salt, yqh_nickname || yqh_username, 'user');
  const yqh_user = await yqh_db.prepare('SELECT * FROM yqh_users WHERE yqh_id = ?').get(yqh_info.lastInsertRowid);
  const yqh_token = await yqh_createToken(yqh_user.id);
  return yqh_ok(yqh_res, { token: yqh_token, user: yqh_publicUser(yqh_user) }, '注册成功');
}));

yqh_router.post('/login', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const { account: yqh_account, password: yqh_password } = yqh_req.body || {};
  console.log('[AUTH/LOGIN]', JSON.stringify({ account: yqh_account }));
  if (!yqh_account || !yqh_password) return yqh_fail(yqh_res, 4110, '请输入账号和密码');
  const yqh_user = await yqh_db.prepare('SELECT * FROM yqh_users WHERE yqh_username = ? OR yqh_phone = ?').get(String(yqh_account), String(yqh_account));
  if (!yqh_user || !yqh_verifyPassword(yqh_password, yqh_user.salt, yqh_user.password_hash)) return yqh_fail(yqh_res, 4111, '账号或密码错误');
  const yqh_token = await yqh_createToken(yqh_user.id);
  return yqh_ok(yqh_res, { token: yqh_token, user: yqh_publicUser(yqh_user) }, '登录成功');
}));

yqh_router.get('/me', yqh_authRequired, (yqh_req, yqh_res) => yqh_ok(yqh_res, yqh_publicUser(yqh_req.user)));

yqh_router.post('/logout', yqh_authRequired, yqh_asyncRoute(async (yqh_req, yqh_res) => {
  await yqh_db.prepare('DELETE FROM yqh_tokens WHERE yqh_token = ?').run(yqh_req.token);
  return yqh_ok(yqh_res, null, '已退出登录');
}));

module.exports = yqh_router;
