/*
 * 姓名：于清华 | 学号：24002120419 | 时间：2026-12-09 | 大模型：Kimi-K3.1-Pro
 * 认证工具：密码校验、令牌签发及登录权限验证。
 */
const yqh_crypto = require('crypto');
const { db: yqh_db, hashPassword: yqh_hashPassword } = require('../db');
const { fail: yqh_fail } = require('./response');

function yqh_verifyPassword(yqh_password, yqh_salt, yqh_hash) {
  const yqh_actual = Buffer.from(yqh_crypto.scryptSync(String(yqh_password), yqh_salt, 64).toString('hex'), 'hex');
  const yqh_expected = Buffer.from(yqh_hash, 'hex');
  return yqh_actual.length === yqh_expected.length && yqh_crypto.timingSafeEqual(yqh_actual, yqh_expected);
}

function yqh_publicUser(yqh_user) {
  if (!yqh_user) return null;
  return {
    id: yqh_user.id,
    username: yqh_user.username,
    phone: yqh_user.phone,
    nickname: yqh_user.nickname,
    role: yqh_user.role,
    createdAt: yqh_user.created_at || yqh_user.createdAt || ''
  };
}

async function yqh_createToken(yqh_userId) {
  const yqh_token = yqh_crypto.randomBytes(32).toString('hex');
  const yqh_expires = new Date(Date.now() + 7 * 86400000);
  await yqh_db.prepare('INSERT INTO yqh_tokens (yqh_token,yqh_user_id,yqh_expires_at) VALUES (?,?,?)')
    .run(yqh_token, yqh_userId, yqh_expires);
  return yqh_token;
}

async function yqh_getUserByToken(yqh_token) {
  if (!yqh_token) return null;
  return yqh_db.prepare(`SELECT u.* FROM yqh_tokens t JOIN yqh_users u ON u.yqh_id = t.yqh_user_id
    WHERE t.yqh_token = ? AND t.yqh_expires_at > NOW()`).get(yqh_token);
}

function yqh_tokenFromReq(yqh_req) {
  return String(yqh_req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
}

async function yqh_authRequired(yqh_req, yqh_res, yqh_next) {
  try {
    const yqh_token = yqh_tokenFromReq(yqh_req);
    const yqh_user = await yqh_getUserByToken(yqh_token);
    if (!yqh_user) return yqh_fail(yqh_res, 401, '未登录或登录状态已过期', null, 401);
    yqh_req.user = yqh_user;
    yqh_req.token = yqh_token;
    yqh_next();
  } catch (yqh_error) {
    yqh_next(yqh_error);
  }
}

function yqh_adminRequired(yqh_req, yqh_res, yqh_next) {
  if (!yqh_req.user || yqh_req.user.role !== 'admin') return yqh_fail(yqh_res, 403, '无后台管理权限', null, 403);
  yqh_next();
}

module.exports = {
  hashPassword: yqh_hashPassword,
  verifyPassword: yqh_verifyPassword,
  publicUser: yqh_publicUser,
  createToken: yqh_createToken,
  getUserByToken: yqh_getUserByToken,
  tokenFromReq: yqh_tokenFromReq,
  authRequired: yqh_authRequired,
  adminRequired: yqh_adminRequired
};
