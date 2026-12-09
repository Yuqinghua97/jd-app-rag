/*
 * 姓名：于清华 | 学号：24002120419 | 时间：2026-12-09 | 大模型：Kimi-K3.1-Pro
 * 配置加载：统一从 backend/.env 读取，代码中不出现任何密钥。
 */
const yqh_path = require('path');
require('dotenv').config({ path: yqh_path.join(__dirname, '..', '.env') });

const yqh_config = {
  PORT: parseInt(process.env.PORT || '8419', 10),
  DB_HOST: process.env.DB_HOST || '127.0.0.1',
  DB_USER: process.env.DB_USER || '',
  DB_PASSWORD: process.env.DB_PASSWORD || '',
  DB_NAME: process.env.DB_NAME || 'yqh_jd',
  DB_PORT: parseInt(process.env.DB_PORT || '3306', 10),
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

module.exports = yqh_config;
