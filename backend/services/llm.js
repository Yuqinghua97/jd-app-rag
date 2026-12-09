/*
 * 姓名：于清华 | 学号：24002120419 | 时间：2026-12-09 | 大模型：Kimi-K3.1-Pro
 * LLM 服务：统一调用对话和向量接口，密钥仅从环境配置读取。
 */
const yqh_config = require('../config');

async function yqh_chat(yqh_messages, yqh_options) {
  const yqh_opts = yqh_options || {};
  const yqh_response = await fetch(yqh_config.LLM_BASE_URL + '/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + yqh_config.LLM_API_KEY
    },
    body: JSON.stringify({
      model: yqh_config.LLM_MODEL,
      messages: yqh_messages,
      stream: !!yqh_opts.stream,
      temperature: 0.6
    }),
    signal: yqh_opts.signal
  });
  if (!yqh_response.ok) {
    const yqh_text = await yqh_response.text().catch(() => '');
    throw new Error('LLM HTTP ' + yqh_response.status + ': ' + yqh_text.slice(0, 300));
  }
  return yqh_response;
}

async function yqh_embeddings(yqh_inputs) {
  const yqh_response = await fetch(yqh_config.LLM_BASE_URL + '/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + yqh_config.LLM_API_KEY
    },
    body: JSON.stringify({ model: yqh_config.EMBED_MODEL, input: yqh_inputs })
  });
  if (!yqh_response.ok) {
    const yqh_text = await yqh_response.text().catch(() => '');
    throw new Error('EMBED HTTP ' + yqh_response.status + ': ' + yqh_text.slice(0, 300));
  }
  const yqh_data = await yqh_response.json();
  return yqh_data.data.map(yqh_item => yqh_item.embedding);
}

module.exports = { chat: yqh_chat, embeddings: yqh_embeddings };
