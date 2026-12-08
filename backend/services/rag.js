/* ==============================================================================
   京东 APP 仿站 —— 后端模块 backend/services/rag.js
   作者：于清华   学号：24002120419   时间：2026-12-08
   ============================================================================== */

/* RAG 服务：文件解析 -> 切分 -> 向量化 -> 入库；检索 Top-K 余弦相似片段 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const pdf = require('pdf-parse');
const llm = require('./llm');
const store = require('../store/fileStore');
const config = require('../config');

/* 提取纯文本：PDF 用 pdf-parse，TXT/MD 直接读 UTF-8 */
async function extractText(filePath, originalName) {
  const ext = path.extname(originalName).toLowerCase();
  const buf = fs.readFileSync(filePath);
  if (ext === '.pdf') {
    const data = await pdf(buf);
    return data.text || '';
  }
  return buf.toString('utf-8');
}

/* 按字符数切分，尽量在换行处断开，带重叠 */
function splitChunks(text) {
  const size = config.RAG_CHUNK_SIZE;
  const overlap = config.RAG_CHUNK_OVERLAP;
  text = (text || '').replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!text) return [];
  const chunks = [];
  let i = 0;
  while (i < text.length) {
    let end = Math.min(i + size, text.length);
    if (end < text.length) {
      const nl = text.lastIndexOf('\n', end);
      if (nl > i + size * 0.5) end = nl + 1;
    }
    const piece = text.slice(i, end).trim();
    if (piece.length > 20) chunks.push(piece);
    i = end - overlap;
    if (i < end - overlap + 1) i = end; // 防止死循环
  }
  return chunks;
}

function cosine(a, b) {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) + 1e-9);
}

/* 上传并解析一个文件，返回文档元信息 */
async function ingest(file) {
  const text = await extractText(file.path, file.originalname);
  const raw = splitChunks(text);
  if (raw.length === 0) throw new Error('文件内容为空或无法解析出有效文本');

  // 分批向量化（每批 32 条，避免请求体过大）
  const embeddings = [];
  for (let i = 0; i < raw.length; i += 32) {
    const batch = raw.slice(i, i + 32);
    const vecs = await llm.embeddings(batch);
    embeddings.push(...vecs);
  }

  const docId = crypto.randomUUID();
  const now = new Date().toISOString();
  const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
  const doc = {
    id: docId, name: file.originalname, type: ext, size: file.size,
    chunkCount: raw.length, status: 'ready', createdAt: now
  };
  store.addDocument(doc);

  const chunkObjs = raw.map((t, idx) => ({
    id: crypto.randomUUID(), docId, docName: file.originalname,
    index: idx, text: t, embedding: embeddings[idx]
  }));
  store.addChunks(chunkObjs);
  return { document: doc, chunks: chunkObjs.length };
}

/* 检索：把问题向量化后与所有片段做余弦相似度，取 Top-K */
async function retrieve(query, topK) {
  const k = topK || config.RAG_TOP_K;
  const all = store.listChunks();
  if (all.length === 0) return [];
  const vecs = await llm.embeddings([query]);
  const qvec = vecs[0];
  const scored = all.map(c => ({ chunk: c, score: cosine(qvec, c.embedding) }));
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, k);
}

module.exports = { ingest, retrieve, splitChunks };
