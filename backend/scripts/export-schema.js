/* ==============================================================================
   京东 APP 仿站 —— 后端脚本 backend/scripts/export-schema.js
   作者：于清华   学号：24002120419   时间：2026-12-09
   作用：从 backend/data/jd.sqlite 导出全部 yu_ 表的建表 SQL 与测试数据到根目录 24002120419-于清华.sql
   用法：cd backend && node scripts/export-schema.js
   ============================================================================== */
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const dbPath = path.join(__dirname, '..', 'data', 'jd.sqlite');
const outPath = path.join(__dirname, '..', '..', '24002120419-于清华.sql');

if (!fs.existsSync(dbPath)) {
  console.error('数据库不存在，请先 npm start 启动一次以自动建库：' + dbPath);
  process.exit(1);
}

const db = new DatabaseSync(dbPath);

/* 导出顺序：按外键依赖排列，便于直接重建；yu_tokens 为运行时登录态，不导出 */
const DATA_TABLES = [
  'yu_users', 'yu_categories', 'yu_products', 'yu_orders',
  'yu_sessions', 'yu_messages', 'yu_kb_documents', 'yu_kb_chunks'
];

const ddlRows = db.prepare(
  "SELECT type, name, sql FROM sqlite_master " +
  "WHERE sql IS NOT NULL AND name LIKE 'yu_%' " +
  "ORDER BY CASE type WHEN 'table' THEN 1 WHEN 'index' THEN 2 ELSE 3 END, name"
).all();

function sqlValue(v) {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'NULL';
  if (v instanceof Uint8Array) return "X'" + Buffer.from(v).toString('hex') + "'";
  return "'" + String(v).replace(/'/g, "''") + "'";
}

function dataSql(table) {
  let columns;
  try {
    columns = db.prepare('PRAGMA table_info(' + table + ')').all().map(c => c.name);
  } catch (e) {
    return '';
  }
  if (!columns.length) return '';
  const rows = db.prepare('SELECT * FROM ' + table).all();
  if (!rows.length) return '-- 表数据：' + table + '（0 行，跳过）\n';

  let out = '-- 表数据：' + table + '（' + rows.length + ' 行）\n';
  const BATCH = 20;
  for (let i = 0; i < rows.length; i += BATCH) {
    const part = rows.slice(i, i + BATCH);
    out += 'INSERT INTO ' + table + ' (' + columns.join(', ') + ') VALUES\n' +
      part.map(r => '(' + columns.map(c => sqlValue(r[c])).join(', ') + ')').join(',\n') + ';\n';
  }
  return out;
}

const header = [
  '-- =============================================================================',
  '-- 京东 APP 仿站 数据库导出文件（路径 A：SQLite 真实数据库）',
  '-- 作者：于清华   学号：24002120419   时间：2026-12-09',
  '-- 说明：由 backend/scripts/export-schema.js 从 backend/data/jd.sqlite 自动导出，',
  '--       包含 9 张 yu_ 表的建表语句与测试数据，可直接执行重建数据库。',
  '-- 重建：sqlite3 backend/data/jd.sqlite < 24002120419-于清华.sql',
  '--       （或 node:sqlite 打开新库后执行本文件全部语句）',
  '-- 测试账号：管理员 admin / admin123；普通用户 demo / 123456',
  '-- 注意：yu_tokens 仅导出 1 条演示用静态 token，真实登录令牌不导出。',
  '-- =============================================================================',
  '',
  'PRAGMA journal_mode = WAL;',
  'PRAGMA foreign_keys = OFF;',
  ''
].join('\n');

const ddl = ddlRows.map(function (r) {
  return '-- ' + (r.type === 'table' ? '表结构' : '索引') + '：' + r.name + '\n' + r.sql + ';';
}).join('\n\n');

const data = DATA_TABLES.map(dataSql).filter(Boolean).join('\n');

/* yu_tokens 只导出 1 条演示用静态 token，避免把真实登录态写进提交文件 */
const admin = db.prepare("SELECT id FROM yu_users WHERE username = 'admin'").get();
const tokenSql = admin
  ? '\n-- 表数据：yu_tokens（1 行，演示用静态 token，非真实会话）\n' +
    'INSERT INTO yu_tokens (token, user_id, created_at) VALUES\n' +
    "('demo-token-24002120419', " + admin.id + ", '2026-12-09T02:00:00.000Z');\n"
  : '';

const footer = '\nPRAGMA foreign_keys = ON;\n';

fs.writeFileSync(outPath, header + '\n' + ddl + '\n\n' + data + tokenSql + footer, 'utf8');
db.close();
console.log('已导出 ' + ddlRows.length + ' 条建表/索引语句与 ' + DATA_TABLES.length + ' 张表数据到 ' + outPath);
