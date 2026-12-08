/* ==============================================================================
   京东 APP 仿站 —— 后端模块 backend/routes/ai.js
   作者：于清华   学号：24002120419   时间：2026-12-08
   ============================================================================== */

/* AI 对话路由：POST /api/ai/chat（支持流式 SSE + RAG 检索增强） */
const router = require('express').Router();
const crypto = require('crypto');
const llm = require('../services/llm');
const rag = require('../services/rag');
const context = require('../services/context');
const store = require('../store/fileStore');
const { ok, fail } = require('../utils/response');

function citationsFrom(retrieved) {
  return retrieved.map(r => ({
    docName: r.chunk.docName,
    score: Number(r.score.toFixed(3)),
    snippet: r.chunk.text.slice(0, 120)
  }));
}

function ensureSession(sessionId, firstUserMessage) {
  if (sessionId) {
    const s = store.getSession(sessionId);
    if (s) return sessionId;
  }
  const id = crypto.randomUUID();
  store.createSession({ id, title: (firstUserMessage || '新会话').slice(0, 18) });
  return id;
}

router.post('/chat', async (req, res) => {
  const body = req.body || {};
  const { sessionId, message, stream } = body;
  console.log('[AI/CHAT] 请求体:', JSON.stringify({ sessionId, stream, message }));

  if (!message || !String(message).trim()) return fail(res, 4001, '消息不能为空');
  const msg = String(message).slice(0, 2000);
  const sid = ensureSession(sessionId, msg);
  store.addMessage({ sessionId: sid, role: 'user', content: msg });

  // 1) RAG 检索
  let retrieved = [];
  try {
    retrieved = await rag.retrieve(msg);
  } catch (e) {
    console.error('[AI/CHAT] RAG 检索失败:', e.message);
  }
  console.log('[AI/CHAT] 命中片段数:', retrieved.length,
    retrieved.map(r => r.chunk.docName + '(' + r.score.toFixed(3) + ')').join(', '));

  // 2) 拼装 messages
  const messages = context.buildMessages({ sessionId: sid, userMessage: msg, retrieved });
  console.log('[AI/CHAT] 发送给模型的 messages 数:', messages.length,
    '| system 预览:', messages[0].content.slice(0, 60).replace(/\n/g, ' '));

  // 3) 流式输出
  if (stream) {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no'
    });
    const ac = new AbortController();
    req.on('close', () => { try { ac.abort(); } catch (e) {} });

    try {
      const resp = await llm.chat(messages, { stream: true, signal: ac.signal });
      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '', full = '';
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let idx;
        while ((idx = buffer.indexOf('\n')) >= 0) {
          const line = buffer.slice(0, idx).trim();
          buffer = buffer.slice(idx + 1);
          if (!line.startsWith('data:')) continue;
          const payload = line.slice(5).trim();
          if (payload === '[DONE]') continue;
          try {
            const json = JSON.parse(payload);
            const delta = json.choices && json.choices[0] && json.choices[0].delta && json.choices[0].delta.content;
            if (delta) {
              full += delta;
              res.write('data: ' + JSON.stringify({ type: 'delta', content: delta }) + '\n\n');
            }
          } catch (e) { /* 忽略非 JSON 行 */ }
        }
      }
      store.addMessage({ sessionId: sid, role: 'assistant', content: full, citations: citationsFrom(retrieved) });
      store.touchSession(sid);
      console.log('[AI/CHAT] 模型返回(流式, 前200字):', full.slice(0, 200));
      res.write('data: ' + JSON.stringify({ type: 'done', sessionId: sid, citations: citationsFrom(retrieved) }) + '\n\n');
      res.end();
    } catch (e) {
      console.error('[AI/CHAT] 流式调用失败:', e.message);
      res.write('data: ' + JSON.stringify({ type: 'error', msg: e.message }) + '\n\n');
      res.end();
    }
    return;
  }

  // 4) 非流式
  try {
    const resp = await llm.chat(messages, { stream: false });
    const data = await resp.json();
    const content = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
    console.log('[AI/CHAT] 模型返回(前200字):', content.slice(0, 200));
    store.addMessage({ sessionId: sid, role: 'assistant', content, citations: citationsFrom(retrieved) });
    store.touchSession(sid);
    return ok(res, { sessionId: sid, content, citations: citationsFrom(retrieved) });
  } catch (e) {
    console.error('[AI/CHAT] 调用失败:', e.message);
    return fail(res, 5001, '大模型调用失败：' + e.message);
  }
});

module.exports = router;
