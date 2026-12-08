/* ==============================================================================
   京东 APP 仿站 —— 后端模块 backend/services/llm.js
   作者：于清华   学号：24002120419   时间：2026-12-08
   ============================================================================== */

/* LLM 服务：统一调用硅基流动 chat / embeddings 接口，密钥仅在此处读取 */
const config = require('../config');

async function chat(messages, opts) {
  opts = opts || {};
  const res = await fetch(config.LLM_BASE_URL + '/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + config.LLM_API_KEY
    },
    body: JSON.stringify({
      model: config.LLM_MODEL,
      messages,
      stream: !!opts.stream,
      temperature: 0.6
    }),
    signal: opts.signal
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error('LLM HTTP ' + res.status + ': ' + txt.slice(0, 300));
  }
  return res;
}

async function embeddings(inputs) {
  const res = await fetch(config.LLM_BASE_URL + '/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + config.LLM_API_KEY
    },
    body: JSON.stringify({ model: config.EMBED_MODEL, input: inputs })
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error('EMBED HTTP ' + res.status + ': ' + txt.slice(0, 300));
  }
  const data = await res.json();
  return data.data.map(d => d.embedding);
}

module.exports = { chat, embeddings };
