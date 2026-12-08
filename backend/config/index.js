/* ==============================================================================
   京东 APP 仿站 —— 后端模块 backend/config/index.js
   作者：于清华   学号：24002120419   时间：2026-12-08
   ============================================================================== */

/* 配置加载：统一从 backend/.env 读取，代码中不出现任何密钥 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const cfg = {
  PORT: parseInt(process.env.PORT || '8325', 10),
  LLM_API_KEY: process.env.LLM_API_KEY || '',
  LLM_BASE_URL: (process.env.LLM_BASE_URL || 'https://api.siliconflow.cn/v1').replace(/\/$/, ''),
  LLM_MODEL: process.env.LLM_MODEL || 'deepseek-ai/DeepSeek-V4-Flash',
  EMBED_MODEL: process.env.EMBED_MODEL || 'BAAI/bge-m3',
  RAG_TOP_K: parseInt(process.env.RAG_TOP_K || '4', 10),
  RAG_CHUNK_SIZE: parseInt(process.env.RAG_CHUNK_SIZE || '500', 10),
  RAG_CHUNK_OVERLAP: parseInt(process.env.RAG_CHUNK_OVERLAP || '80', 10),
  CTX_KEEP_LAST: parseInt(process.env.CTX_KEEP_LAST || '10', 10),
  CTX_MAX_CHARS: parseInt(process.env.CTX_MAX_CHARS || '6000', 10),
  UPLOAD_MAX_MB: parseInt(process.env.UPLOAD_MAX_MB || '20', 10)
};

module.exports = cfg;
