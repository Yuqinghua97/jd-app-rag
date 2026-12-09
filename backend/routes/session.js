/*
 * 姓名：于清华 | 学号：24002120419 | 时间：2026-12-09 | 大模型：Kimi-K3.1-Pro
 * 会话路由：会话列表、创建、历史消息和删除。
 */
const yqh_router = require('express').Router();
const yqh_crypto = require('crypto');
const yqh_store = require('../store/fileStore');
const { ok: yqh_ok, fail: yqh_fail, asyncRoute: yqh_asyncRoute } = require('../utils/response');

yqh_router.get('/', yqh_asyncRoute(async (yqh_req, yqh_res) => yqh_ok(yqh_res, await yqh_store.listSessions())));

yqh_router.post('/', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const yqh_session = await yqh_store.createSession({
    id: yqh_crypto.randomUUID(),
    title: (yqh_req.body && yqh_req.body.title) || '新会话'
  });
  return yqh_ok(yqh_res, yqh_session);
}));

yqh_router.get('/:id/messages', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const yqh_session = await yqh_store.getSession(yqh_req.params.id);
  if (!yqh_session) return yqh_fail(yqh_res, 4041, '会话不存在');
  return yqh_ok(yqh_res, await yqh_store.listMessages(yqh_req.params.id));
}));

yqh_router.delete('/:id', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  await yqh_store.deleteSession(yqh_req.params.id);
  return yqh_ok(yqh_res, null, '删除成功');
}));

module.exports = yqh_router;
