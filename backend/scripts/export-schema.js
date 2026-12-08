/* ==============================================================================
   京东 APP 仿站 —— 后端脚本 backend/scripts/export-schema.js
   作者：于清华   学号：24002120419   时间：2026-12-08
   作用：从 backend/data/jd.sqlite 导出全部 yu_ 表的建表 SQL 到 backend/schema.sql
   用法：cd backend && node scripts/export-schema.js
   ============================================================================== */
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const dbPath = path.join(__dirname, '..', 'data', 'jd.sqlite');
const outPath = path.join(__dirname, '..', 'schema.sql');

if (!fs.existsSync(dbPath)) {
  console.error('数据库不存在，请先 npm start 启动一次以自动建库：' + dbPath);
  process.exit(1);
}

const db = new DatabaseSync(dbPath);
const rows = db.prepare(
  "SELECT type, name, sql FROM sqlite_master " +
  "WHERE sql IS NOT NULL AND name LIKE 'yu_%' " +
  "ORDER BY CASE type WHEN 'table' THEN 1 WHEN 'index' THEN 2 ELSE 3 END, name"
).all();
db.close();

const header = [
  '-- =============================================================================',
  '-- 京东 APP 仿站 数据库建表脚本（路径 A：SQLite 真实数据库）',
  '-- 作者：于清华   学号：24002120419   时间：2026-12-08',
  '-- 说明：由 backend/scripts/export-schema.js 从 backend/data/jd.sqlite 自动导出，',
  '--       表名统一 yu_ 前缀，可直接执行以重建全部表结构与索引。',
  '-- =============================================================================',
  '',
  'PRAGMA journal_mode = WAL;',
  'PRAGMA foreign_keys = ON;',
  ''
].join('\n');

const body = rows.map(function (r) {
  return '-- ' + (r.type === 'table' ? '表' : '索引') + '：' + r.name + '\n' + r.sql + ';';
}).join('\n\n');

fs.writeFileSync(outPath, header + '\n' + body + '\n', 'utf8');
console.log('已导出 ' + rows.length + ' 条建表/索引语句到 ' + outPath);
