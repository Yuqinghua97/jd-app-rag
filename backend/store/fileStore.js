/* ==============================================================================
   京东 APP 仿站 —— 后端模块 backend/store/fileStore.js
   作者：于清华   学号：24002120419   时间：2026-12-08
   ============================================================================== */

/* 存储层（路径 A：SQLite 真实数据库）
 * 会话 / 消息 / 知识库文档 / 向量块 全部持久化到 backend/data/jd.sqlite
 * 表结构见根目录 24002120419-于清华-database.md
 */
const crypto = require('crypto');
const { db } = require('../db');

function now() { return new Date().toISOString(); }
function uid() { return crypto.randomUUID(); }

/* ---------- 会话 sessions ---------- */
function listSessions() {
  return db.prepare('SELECT id, title, created_at AS createdAt, updated_at AS updatedAt FROM yu_sessions ORDER BY updated_at DESC').all();
}
function getSession(id) {
  return db.prepare('SELECT id, title, created_at AS createdAt, updated_at AS updatedAt FROM yu_sessions WHERE id = ?').get(id);
}
function createSession({ id, title }) {
  const t = now();
  const sid = id || uid();
  db.prepare('INSERT INTO yu_sessions (id, title, created_at, updated_at) VALUES (?,?,?,?)')
    .run(sid, (title || '新会话').slice(0, 30), t, t);
  return getSession(sid);
}
function touchSession(id) {
  db.prepare('UPDATE yu_sessions SET updated_at = ? WHERE id = ?').run(now(), id);
}
function deleteSession(id) {
  db.prepare('DELETE FROM yu_messages WHERE session_id = ?').run(id);
  db.prepare('DELETE FROM yu_sessions WHERE id = ?').run(id);
}

/* ---------- 消息 messages ---------- */
function listMessages(sessionId) {
  const rows = db.prepare(`SELECT id, session_id AS sessionId, role, content, citations, created_at AS createdAt
    FROM yu_messages WHERE session_id = ? ORDER BY created_at ASC`).all(sessionId);
  return rows.map(r => ({ ...r, citations: r.citations ? JSON.parse(r.citations) : null }));
}
function addMessage({ sessionId, role, content, citations }) {
  const m = {
    id: uid(), sessionId, role, content,
    citations: citations || null, createdAt: now()
  };
  db.prepare('INSERT INTO yu_messages (id, session_id, role, content, citations, created_at) VALUES (?,?,?,?,?,?)')
    .run(m.id, m.sessionId, m.role, m.content, m.citations ? JSON.stringify(m.citations) : null, m.createdAt);
  return m;
}

/* ---------- 知识库文档 documents ---------- */
function listDocuments() {
  return db.prepare(`SELECT id, name, type, size, chunk_count AS chunkCount, status, created_at AS createdAt
    FROM yu_kb_documents ORDER BY created_at DESC`).all();
}
function getDocument(id) {
  return db.prepare(`SELECT id, name, type, size, chunk_count AS chunkCount, status, created_at AS createdAt
    FROM yu_kb_documents WHERE id = ?`).get(id);
}
function addDocument(doc) {
  db.prepare('INSERT INTO yu_kb_documents (id, name, type, size, chunk_count, status, created_at) VALUES (?,?,?,?,?,?,?)')
    .run(doc.id, doc.name, doc.type, doc.size || 0, doc.chunkCount || 0, doc.status || 'ready', doc.createdAt || now());
  return getDocument(doc.id);
}
function deleteDocument(id) {
  db.prepare('DELETE FROM yu_kb_chunks WHERE doc_id = ?').run(id);
  db.prepare('DELETE FROM yu_kb_documents WHERE id = ?').run(id);
}

/* ---------- 向量块 chunks ---------- */
function listChunks() {
  return db.prepare(`SELECT id, doc_id AS docId, doc_name AS docName, chunk_index AS "index", content AS text, embedding
    FROM yu_kb_chunks ORDER BY doc_id, chunk_index`).all()
    .map(r => ({ ...r, embedding: r.embedding ? JSON.parse(r.embedding) : [] }));
}
function addChunks(arr) {
  const ins = db.prepare('INSERT INTO yu_kb_chunks (id, doc_id, doc_name, chunk_index, content, embedding) VALUES (?,?,?,?,?,?)');
  arr.forEach(c => ins.run(c.id, c.docId, c.docName, c.index, c.text, JSON.stringify(c.embedding)));
}

module.exports = {
  listSessions, getSession, createSession, touchSession, deleteSession,
  listMessages, addMessage,
  listDocuments, getDocument, addDocument, deleteDocument,
  listChunks, addChunks
};
