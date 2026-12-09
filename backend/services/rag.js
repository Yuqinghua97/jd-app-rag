/*
 * 姓名：于清华 | 学号：24002120419 | 时间：2026-12-09 | 大模型：Kimi-K3.1-Pro
 * RAG 服务：文档解析、文本切块、向量入库及 Top-K 检索。
 */
const yqh_fs = require('fs');
const yqh_path = require('path');
const yqh_crypto = require('crypto');
const yqh_pdf = require('pdf-parse');
const yqh_llm = require('./llm');
const yqh_store = require('../store/fileStore');
const yqh_config = require('../config');

async function yqh_extractText(yqh_filePath, yqh_originalName) {
  const yqh_ext = yqh_path.extname(yqh_originalName).toLowerCase();
  const yqh_buffer = yqh_fs.readFileSync(yqh_filePath);
  if (yqh_ext === '.pdf') {
    const yqh_data = await yqh_pdf(yqh_buffer);
    return yqh_data.text || '';
  }
  return yqh_buffer.toString('utf8');
}

function yqh_splitChunks(yqh_text) {
  const yqh_size = yqh_config.RAG_CHUNK_SIZE;
  const yqh_overlap = yqh_config.RAG_CHUNK_OVERLAP;
  const yqh_normalized = (yqh_text || '').replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!yqh_normalized) return [];
  const yqh_chunks = [];
  let yqh_start = 0;
  while (yqh_start < yqh_normalized.length) {
    let yqh_end = Math.min(yqh_start + yqh_size, yqh_normalized.length);
    if (yqh_end < yqh_normalized.length) {
      const yqh_newline = yqh_normalized.lastIndexOf('\n', yqh_end);
      if (yqh_newline > yqh_start + yqh_size * 0.5) yqh_end = yqh_newline + 1;
    }
    const yqh_piece = yqh_normalized.slice(yqh_start, yqh_end).trim();
    if (yqh_piece.length > 20) yqh_chunks.push(yqh_piece);
    yqh_start = yqh_end - yqh_overlap;
    if (yqh_start < yqh_end - yqh_overlap + 1) yqh_start = yqh_end;
  }
  return yqh_chunks;
}

function yqh_cosine(yqh_left, yqh_right) {
  let yqh_dot = 0;
  let yqh_leftNorm = 0;
  let yqh_rightNorm = 0;
  for (let yqh_index = 0; yqh_index < yqh_left.length; yqh_index++) {
    yqh_dot += yqh_left[yqh_index] * yqh_right[yqh_index];
    yqh_leftNorm += yqh_left[yqh_index] * yqh_left[yqh_index];
    yqh_rightNorm += yqh_right[yqh_index] * yqh_right[yqh_index];
  }
  return yqh_dot / (Math.sqrt(yqh_leftNorm) * Math.sqrt(yqh_rightNorm) + 1e-9);
}

async function yqh_ingest(yqh_file) {
  const yqh_text = await yqh_extractText(yqh_file.path, yqh_file.originalname);
  const yqh_raw = yqh_splitChunks(yqh_text);
  if (!yqh_raw.length) throw new Error('文件内容为空或无法解析出有效文本');
  const yqh_embeddings = [];
  for (let yqh_index = 0; yqh_index < yqh_raw.length; yqh_index += 32) {
    const yqh_vectors = await yqh_llm.embeddings(yqh_raw.slice(yqh_index, yqh_index + 32));
    yqh_embeddings.push(...yqh_vectors);
  }
  const yqh_docId = yqh_crypto.randomUUID();
  const yqh_document = {
    id: yqh_docId,
    name: yqh_file.originalname,
    type: yqh_path.extname(yqh_file.originalname).toLowerCase().replace('.', ''),
    size: yqh_file.size,
    chunkCount: yqh_raw.length,
    status: 'ready',
    createdAt: yqh_nowString()
  };
  await yqh_store.addDocument(yqh_document);
  const yqh_chunks = yqh_raw.map((yqh_content, yqh_index) => ({
    id: yqh_crypto.randomUUID(),
    docId: yqh_docId,
    docName: yqh_file.originalname,
    index: yqh_index,
    text: yqh_content,
    embedding: yqh_embeddings[yqh_index]
  }));
  await yqh_store.addChunks(yqh_chunks);
  return { document: yqh_document, chunks: yqh_chunks.length };
}

function yqh_nowString() { return new Date().toISOString(); }

async function yqh_retrieve(yqh_query, yqh_topK) {
  const yqh_limit = yqh_topK || yqh_config.RAG_TOP_K;
  const yqh_all = (await yqh_store.listChunks()).filter(yqh_chunk => Array.isArray(yqh_chunk.embedding) && yqh_chunk.embedding.length > 0);
  if (!yqh_all.length) return [];
  const yqh_vectors = await yqh_llm.embeddings([yqh_query]);
  const yqh_queryVector = yqh_vectors[0];
  const yqh_scored = yqh_all
    .filter(yqh_chunk => yqh_chunk.embedding.length === yqh_queryVector.length)
    .map(yqh_chunk => ({ chunk: yqh_chunk, score: yqh_cosine(yqh_queryVector, yqh_chunk.embedding) }));
  yqh_scored.sort((yqh_left, yqh_right) => yqh_right.score - yqh_left.score);
  return yqh_scored.slice(0, yqh_limit);
}

module.exports = { ingest: yqh_ingest, retrieve: yqh_retrieve, splitChunks: yqh_splitChunks };
