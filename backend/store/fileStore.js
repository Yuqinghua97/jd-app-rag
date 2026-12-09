/*
 * 姓名：于清华 | 学号：24002120419 | 时间：2026-12-09 | 大模型：Kimi-K3.1-Pro
 * MySQL 存储层：会话、消息、知识库文档和向量块。
 */
const yqh_crypto = require('crypto');
const { db: yqh_db } = require('../db');

function yqh_now() { return new Date(); }
function yqh_uid() { return yqh_crypto.randomUUID(); }

async function yqh_listSessions() {
  return yqh_db.prepare(`SELECT yqh_id AS id, yqh_title AS title, yqh_created_at AS createdAt,
    yqh_updated_at AS updatedAt FROM yqh_sessions ORDER BY yqh_updated_at DESC`).all();
}
async function yqh_getSession(yqh_id) {
  return yqh_db.prepare(`SELECT yqh_id AS id, yqh_title AS title, yqh_created_at AS createdAt,
    yqh_updated_at AS updatedAt FROM yqh_sessions WHERE yqh_id = ?`).get(yqh_id);
}
async function yqh_createSession({ id: yqh_id, title: yqh_title }) {
  const yqh_time = yqh_now();
  const yqh_sessionId = yqh_id || yqh_uid();
  await yqh_db.prepare('INSERT INTO yqh_sessions (yqh_id,yqh_title,yqh_created_at,yqh_updated_at) VALUES (?,?,?,?)')
    .run(yqh_sessionId, (yqh_title || '新会话').slice(0, 30), yqh_time, yqh_time);
  return yqh_getSession(yqh_sessionId);
}
async function yqh_touchSession(yqh_id) {
  await yqh_db.prepare('UPDATE yqh_sessions SET yqh_updated_at = ? WHERE yqh_id = ?').run(yqh_now(), yqh_id);
}
async function yqh_deleteSession(yqh_id) {
  await yqh_db.prepare('DELETE FROM yqh_sessions WHERE yqh_id = ?').run(yqh_id);
}

async function yqh_listMessages(yqh_sessionId) {
  const yqh_rows = await yqh_db.prepare(`SELECT yqh_id AS id, yqh_session_id AS sessionId, yqh_role AS role,
    yqh_content AS content, yqh_citations AS citations, yqh_created_at AS createdAt
    FROM yqh_messages WHERE yqh_session_id = ? ORDER BY yqh_created_at ASC`).all(yqh_sessionId);
  return yqh_rows.map(yqh_row => ({ ...yqh_row, citations: yqh_row.citations ? JSON.parse(yqh_row.citations) : null }));
}
async function yqh_addMessage({ sessionId: yqh_sessionId, role: yqh_role, content: yqh_content, citations: yqh_citations }) {
  const yqh_message = {
    id: yqh_uid(), sessionId: yqh_sessionId, role: yqh_role, content: yqh_content,
    citations: yqh_citations || null, createdAt: yqh_now()
  };
  await yqh_db.prepare(`INSERT INTO yqh_messages
    (yqh_id,yqh_session_id,yqh_role,yqh_content,yqh_citations,yqh_created_at) VALUES (?,?,?,?,?,?)`)
    .run(yqh_message.id, yqh_message.sessionId, yqh_message.role, yqh_message.content,
      yqh_message.citations ? JSON.stringify(yqh_message.citations) : null, yqh_message.createdAt);
  return yqh_message;
}

async function yqh_listDocuments() {
  return yqh_db.prepare(`SELECT yqh_id AS id, yqh_name AS name, yqh_type AS type, yqh_size AS size,
    yqh_chunk_count AS chunkCount, yqh_status AS status, yqh_created_at AS createdAt
    FROM yqh_kb_documents ORDER BY yqh_created_at DESC`).all();
}
async function yqh_getDocument(yqh_id) {
  return yqh_db.prepare(`SELECT yqh_id AS id, yqh_name AS name, yqh_type AS type, yqh_size AS size,
    yqh_chunk_count AS chunkCount, yqh_status AS status, yqh_created_at AS createdAt
    FROM yqh_kb_documents WHERE yqh_id = ?`).get(yqh_id);
}
async function yqh_addDocument(yqh_doc) {
  await yqh_db.prepare(`INSERT INTO yqh_kb_documents
    (yqh_id,yqh_name,yqh_type,yqh_size,yqh_chunk_count,yqh_status,yqh_created_at) VALUES (?,?,?,?,?,?,?)`)
    .run(yqh_doc.id, yqh_doc.name, yqh_doc.type, yqh_doc.size || 0, yqh_doc.chunkCount || 0,
      yqh_doc.status || 'ready', yqh_doc.createdAt ? new Date(yqh_doc.createdAt) : yqh_now());
  return yqh_getDocument(yqh_doc.id);
}
async function yqh_deleteDocument(yqh_id) {
  await yqh_db.prepare('DELETE FROM yqh_kb_documents WHERE yqh_id = ?').run(yqh_id);
}

async function yqh_listChunks() {
  const yqh_rows = await yqh_db.prepare(`SELECT yqh_id AS id, yqh_doc_id AS docId, yqh_doc_name AS docName,
    yqh_chunk_index AS \`index\`, yqh_content AS text, yqh_embedding AS embedding
    FROM yqh_kb_chunks ORDER BY yqh_doc_id, yqh_chunk_index`).all();
  return yqh_rows.map(yqh_row => ({ ...yqh_row, embedding: yqh_row.embedding ? JSON.parse(yqh_row.embedding) : [] }));
}
async function yqh_addChunks(yqh_chunks) {
  for (const yqh_chunk of yqh_chunks) {
    await yqh_db.prepare(`INSERT INTO yqh_kb_chunks
      (yqh_id,yqh_doc_id,yqh_doc_name,yqh_chunk_index,yqh_content,yqh_embedding) VALUES (?,?,?,?,?,?)`)
      .run(yqh_chunk.id, yqh_chunk.docId, yqh_chunk.docName, yqh_chunk.index, yqh_chunk.text, JSON.stringify(yqh_chunk.embedding));
  }
}

module.exports = {
  listSessions: yqh_listSessions,
  getSession: yqh_getSession,
  createSession: yqh_createSession,
  touchSession: yqh_touchSession,
  deleteSession: yqh_deleteSession,
  listMessages: yqh_listMessages,
  addMessage: yqh_addMessage,
  listDocuments: yqh_listDocuments,
  getDocument: yqh_getDocument,
  addDocument: yqh_addDocument,
  deleteDocument: yqh_deleteDocument,
  listChunks: yqh_listChunks,
  addChunks: yqh_addChunks
};
