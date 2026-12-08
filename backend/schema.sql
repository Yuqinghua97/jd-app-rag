-- =============================================================================
-- 京东 APP 仿站 数据库建表脚本（路径 A：SQLite 真实数据库）
-- 作者：于清华   学号：24002120419   时间：2026-12-08
-- 说明：由 backend/scripts/export-schema.js 从 backend/data/jd.sqlite 自动导出，
--       表名统一 yu_ 前缀，可直接执行以重建全部表结构与索引。
-- =============================================================================

PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

-- 表：yu_categories
CREATE TABLE yu_categories (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL,
  icon        TEXT,
  description TEXT,
  sort        INTEGER NOT NULL DEFAULT 0
);

-- 表：yu_kb_chunks
CREATE TABLE yu_kb_chunks (
  id          TEXT PRIMARY KEY,
  doc_id      TEXT NOT NULL,
  doc_name    TEXT,
  chunk_index INTEGER NOT NULL DEFAULT 0,
  content     TEXT NOT NULL,
  embedding   TEXT
);

-- 表：yu_kb_documents
CREATE TABLE yu_kb_documents (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  type        TEXT,
  size        INTEGER DEFAULT 0,
  chunk_count INTEGER DEFAULT 0,
  status      TEXT DEFAULT 'ready',
  created_at  TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

-- 表：yu_messages
CREATE TABLE yu_messages (
  id         TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  role       TEXT NOT NULL,
  content    TEXT,
  citations  TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

-- 表：yu_orders
CREATE TABLE yu_orders (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no   TEXT    NOT NULL UNIQUE,
  user_id    INTEGER,
  product_id INTEGER,
  qty        INTEGER NOT NULL DEFAULT 1,
  amount     REAL    NOT NULL,
  status     TEXT    NOT NULL DEFAULT '已完成',
  created_at TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);

-- 表：yu_products
CREATE TABLE yu_products (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  title        TEXT    NOT NULL,
  price        REAL    NOT NULL,
  origin_price REAL,
  sales        TEXT,
  sales_num    INTEGER NOT NULL DEFAULT 0,
  img          TEXT,
  tag          TEXT,
  shop         TEXT,
  category_id  INTEGER,
  stock        INTEGER NOT NULL DEFAULT 999,
  status       INTEGER NOT NULL DEFAULT 1,
  description  TEXT,
  created_at   TEXT    NOT NULL DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (category_id) REFERENCES yu_categories(id)
);

-- 表：yu_sessions
CREATE TABLE yu_sessions (
  id         TEXT PRIMARY KEY,
  title      TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

-- 表：yu_tokens
CREATE TABLE yu_tokens (
  token      TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

-- 表：yu_users
CREATE TABLE yu_users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT    NOT NULL UNIQUE,
  phone         TEXT    UNIQUE,
  password_hash TEXT    NOT NULL,
  salt          TEXT    NOT NULL,
  nickname      TEXT,
  role          TEXT    NOT NULL DEFAULT 'user',
  created_at    TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);
