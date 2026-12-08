/* ==============================================================================
   京东 APP 仿站 —— 后端模块 backend/utils/auth.js
   作者：于清华   学号：24002120419   时间：2026-12-08
   ============================================================================== */

/* 认证工具：密码 scrypt 加盐哈希、token 生成与登录态校验
 * 密码不落明文；token 存 yu_tokens 表，前端通过 Authorization: Bearer <token> 携带
 */
const crypto = require('crypto');
const { db, hashPassword } = require('../db');
const { fail } = require('./response');

function verifyPassword(password, salt, hash) {
  const h = crypto.scryptSync(String(password), salt, 64).toString('hex');
  const a = Buffer.from(h, 'hex');
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function publicUser(u) {
  if (!u) return null;
  return {
    id: u.id, username: u.username, phone: u.phone,
    nickname: u.nickname, role: u.role, createdAt: u.created_at || u.createdAt || ''
  };
}

function createToken(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT INTO yu_tokens (token, user_id) VALUES (?,?)').run(token, userId);
  return token;
}

function getUserByToken(token) {
  if (!token) return null;
  return db.prepare(`SELECT u.* FROM yu_tokens t JOIN yu_users u ON u.id = t.user_id WHERE t.token = ?`).get(token);
}

function tokenFromReq(req) {
  const h = req.headers.authorization || '';
  return h.replace(/^Bearer\s+/i, '').trim();
}

function authRequired(req, res, next) {
  const user = getUserByToken(tokenFromReq(req));
  if (!user) return fail(res, 401, '未登录或登录状态已过期', null, 401);
  req.user = user;
  req.token = tokenFromReq(req);
  next();
}

function adminRequired(req, res, next) {
  if (!req.user || req.user.role !== 'admin') return fail(res, 403, '无后台管理权限', null, 403);
  next();
}

module.exports = {
  hashPassword, verifyPassword, publicUser,
  createToken, getUserByToken, tokenFromReq,
  authRequired, adminRequired
};
