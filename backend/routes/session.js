/* ==============================================================================
   京东 APP 仿站 —— 后端模块 backend/routes/session.js
   作者：于清华   学号：24002120419   时间：2026-12-08
   ============================================================================== */

/* 会话路由：会话列表 / 创建 / 历史消息 / 删除 */
const router = require('express').Router();
const crypto = require('crypto');
const store = require('../store/fileStore');
const { ok, fail } = require('../utils/response');

router.get('/', (req, res) => ok(res, store.listSessions()));

router.post('/', (req, res) => {
  const id = crypto.randomUUID();
  const s = store.createSession({ id, title: (req.body && req.body.title) || '新会话' });
  return ok(res, s);
});

router.get('/:id/messages', (req, res) => {
  const s = store.getSession(req.params.id);
  if (!s) return fail(res, 4041, '会话不存在');
  return ok(res, store.listMessages(req.params.id));
});

router.delete('/:id', (req, res) => {
  store.deleteSession(req.params.id);
  return ok(res, null, '删除成功');
});

module.exports = router;
