/*
 * 姓名：于清华 | 学号：24002120419 | 时间：2026-12-09 | 大模型：Kimi-K3.1-Pro
 * AI 对话接口：RAG 检索、多轮上下文、流式及非流式响应。
 */
const yqh_router = require('express').Router();
const yqh_crypto = require('crypto');
const yqh_llm = require('../services/llm');
const yqh_rag = require('../services/rag');
const yqh_context = require('../services/context');
const yqh_store = require('../store/fileStore');
const { ok: yqh_ok, fail: yqh_fail, asyncRoute: yqh_asyncRoute } = require('../utils/response');

function yqh_citationsFrom(yqh_retrieved) {
  return yqh_retrieved.map(yqh_item => ({
    docName: yqh_item.chunk.docName,
    score: Number(yqh_item.score.toFixed(3)),
    snippet: yqh_item.chunk.text.slice(0, 120)
  }));
}

async function yqh_ensureSession(yqh_sessionId, yqh_firstUserMessage) {
  if (yqh_sessionId) {
    const yqh_session = await yqh_store.getSession(yqh_sessionId);
    if (yqh_session) return yqh_sessionId;
  }
  const yqh_id = yqh_crypto.randomUUID();
  await yqh_store.createSession({ id: yqh_id, title: (yqh_firstUserMessage || '新会话').slice(0, 18) });
  return yqh_id;
}

yqh_router.post('/chat', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const yqh_body = yqh_req.body || {};
  const { sessionId: yqh_sessionId, message: yqh_message, stream: yqh_stream } = yqh_body;
  console.log('[AI/CHAT] 请求体:', JSON.stringify({ sessionId: yqh_sessionId, stream: yqh_stream, message: yqh_message }));
  if (!yqh_message || !String(yqh_message).trim()) return yqh_fail(yqh_res, 4001, '消息不能为空');
  const yqh_msg = String(yqh_message).slice(0, 2000);
  const yqh_sid = await yqh_ensureSession(yqh_sessionId, yqh_msg);
  await yqh_store.addMessage({ sessionId: yqh_sid, role: 'user', content: yqh_msg });

  let yqh_retrieved = [];
  try {
    yqh_retrieved = await yqh_rag.retrieve(yqh_msg);
  } catch (yqh_error) {
    console.error('[AI/CHAT] RAG 检索失败:', yqh_error.message);
  }
  console.log('[AI/CHAT] 命中片段数:', yqh_retrieved.length,
    yqh_retrieved.map(yqh_item => yqh_item.chunk.docName + '(' + yqh_item.score.toFixed(3) + ')').join(', '));

  const yqh_messages = await yqh_context.buildMessages({ sessionId: yqh_sid, userMessage: yqh_msg, retrieved: yqh_retrieved });
  console.log('[AI/CHAT] 发送给模型的 messages 数:', yqh_messages.length,
    '| system 预览:', yqh_messages[0].content.slice(0, 60).replace(/\n/g, ' '));

  if (yqh_stream) {
    yqh_res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no'
    });
    const yqh_controller = new AbortController();
    yqh_req.on('close', () => { try { yqh_controller.abort(); } catch (yqh_error) { /* 请求已关闭 */ } });
    try {
      const yqh_response = await yqh_llm.chat(yqh_messages, { stream: true, signal: yqh_controller.signal });
      const yqh_reader = yqh_response.body.getReader();
      const yqh_decoder = new TextDecoder();
      let yqh_buffer = '';
      let yqh_full = '';
      while (true) {
        const { value: yqh_value, done: yqh_done } = await yqh_reader.read();
        if (yqh_done) break;
        yqh_buffer += yqh_decoder.decode(yqh_value, { stream: true });
        let yqh_index;
        while ((yqh_index = yqh_buffer.indexOf('\n')) >= 0) {
          const yqh_line = yqh_buffer.slice(0, yqh_index).trim();
          yqh_buffer = yqh_buffer.slice(yqh_index + 1);
          if (!yqh_line.startsWith('data:')) continue;
          const yqh_payload = yqh_line.slice(5).trim();
          if (yqh_payload === '[DONE]') continue;
          try {
            const yqh_json = JSON.parse(yqh_payload);
            const yqh_delta = yqh_json.choices && yqh_json.choices[0] && yqh_json.choices[0].delta && yqh_json.choices[0].delta.content;
            if (yqh_delta) {
              yqh_full += yqh_delta;
              yqh_res.write('data: ' + JSON.stringify({ type: 'delta', content: yqh_delta }) + '\n\n');
            }
          } catch (yqh_error) { /* 忽略非 JSON 行 */ }
        }
      }
      await yqh_store.addMessage({ sessionId: yqh_sid, role: 'assistant', content: yqh_full, citations: yqh_citationsFrom(yqh_retrieved) });
      await yqh_store.touchSession(yqh_sid);
      console.log('[AI/CHAT] 模型返回(流式, 前200字):', yqh_full.slice(0, 200));
      yqh_res.write('data: ' + JSON.stringify({ type: 'done', sessionId: yqh_sid, citations: yqh_citationsFrom(yqh_retrieved) }) + '\n\n');
      yqh_res.end();
    } catch (yqh_error) {
      console.error('[AI/CHAT] 流式调用失败:', yqh_error.message);
      yqh_res.write('data: ' + JSON.stringify({ type: 'error', msg: yqh_error.message }) + '\n\n');
      yqh_res.end();
    }
    return;
  }

  try {
    const yqh_response = await yqh_llm.chat(yqh_messages, { stream: false });
    const yqh_data = await yqh_response.json();
    const yqh_content = (yqh_data.choices && yqh_data.choices[0] && yqh_data.choices[0].message && yqh_data.choices[0].message.content) || '';
    console.log('[AI/CHAT] 模型返回(前200字):', yqh_content.slice(0, 200));
    await yqh_store.addMessage({ sessionId: yqh_sid, role: 'assistant', content: yqh_content, citations: yqh_citationsFrom(yqh_retrieved) });
    await yqh_store.touchSession(yqh_sid);
    return yqh_ok(yqh_res, { sessionId: yqh_sid, content: yqh_content, citations: yqh_citationsFrom(yqh_retrieved) });
  } catch (yqh_error) {
    console.error('[AI/CHAT] 调用失败:', yqh_error.message);
    return yqh_fail(yqh_res, 5001, '大模型调用失败：' + yqh_error.message);
  }
}));

module.exports = yqh_router;
