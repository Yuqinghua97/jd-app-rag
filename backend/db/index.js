/* ==============================================================================
   京东 APP 仿站 —— 后端模块 backend/db/index.js
   作者：于清华   学号：24002120419   时间：2026-12-08
   ============================================================================== */

/* 数据库层：路径 A（真实后端 + 真实数据库）
 * 使用 Node.js 内置 SQLite（node:sqlite），数据库文件 backend/data/jd.sqlite
 * 表名统一以姓的拼音 yu_ 开头，字段与 24002120419-于清华-database.md 一致
 * 首次启动自动建表、写入测试数据，并把旧的 JSON 数据迁移进库
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'jd.sqlite');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new DatabaseSync(DB_FILE);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

/* ---------- 建表 ---------- */
db.exec(`
CREATE TABLE IF NOT EXISTS yu_users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT    NOT NULL UNIQUE,
  phone         TEXT    UNIQUE,
  password_hash TEXT    NOT NULL,
  salt          TEXT    NOT NULL,
  nickname      TEXT,
  role          TEXT    NOT NULL DEFAULT 'user',
  created_at    TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS yu_tokens (
  token      TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS yu_categories (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL,
  icon        TEXT,
  description TEXT,
  sort        INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS yu_products (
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

CREATE TABLE IF NOT EXISTS yu_orders (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no   TEXT    NOT NULL UNIQUE,
  user_id    INTEGER,
  product_id INTEGER,
  qty        INTEGER NOT NULL DEFAULT 1,
  amount     REAL    NOT NULL,
  status     TEXT    NOT NULL DEFAULT '已完成',
  created_at TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS yu_sessions (
  id         TEXT PRIMARY KEY,
  title      TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS yu_messages (
  id         TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  role       TEXT NOT NULL,
  content    TEXT,
  citations  TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS yu_kb_documents (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  type        TEXT,
  size        INTEGER DEFAULT 0,
  chunk_count INTEGER DEFAULT 0,
  status      TEXT DEFAULT 'ready',
  created_at  TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS yu_kb_chunks (
  id          TEXT PRIMARY KEY,
  doc_id      TEXT NOT NULL,
  doc_name    TEXT,
  chunk_index INTEGER NOT NULL DEFAULT 0,
  content     TEXT NOT NULL,
  embedding   TEXT
);
`);

/* ---------- 密码加密 ---------- */
function hashPassword(password, salt) {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), s, 64).toString('hex');
  return { salt: s, hash };
}

/* ---------- 测试数据 ---------- */
function readJson(p) {
  try { return JSON.parse(fs.readFileSync(p, 'utf-8')); } catch (e) { return null; }
}

const EXTRA_PRODUCTS = [
  { title: '小米 移动电源 10000mAh 22.5W 快充', price: 89, origin: 129, sales: '6万+', img: 'cube', tag: '国家补贴', shop: '小米京东自营旗舰店', cat: '手机数码' },
  { title: '美的 电热水壶 1.7L 304不锈钢 家用', price: 79, origin: 109, sales: '4万+', img: 'stand', tag: '满99减10', shop: '美的京东自营旗舰店', cat: '家用电器' },
  { title: '乐事 薯片 原味 70g 休闲零食', price: 6.5, origin: 8.9, sales: '30万+', img: 'food', tag: '秒送', shop: '乐事官方旗舰店', cat: '食品生鲜' },
  { title: '帮宝适 纸尿裤 L码 20片 超薄透气', price: 59, origin: 89, sales: '8万+', img: 'tissue-vinda', tag: '母婴专享', shop: '帮宝适京东自营旗舰店', cat: '母婴玩具' },
  { title: '云南白药 牙膏 150g 清新口气', price: 24.9, origin: 32.9, sales: '12万+', img: 'cleanser', tag: '买二送一', shop: '云南白药京东自营旗舰店', cat: '医药健康' },
  { title: '阿迪达斯 男子运动T恤 透气速干', price: 129, origin: 199, sales: '1万+', img: 'tk-clothes', tag: '服饰新品', shop: '阿迪达斯官方旗舰店', cat: '服饰鞋包' },
  { title: '雀巢 咖啡 1+2 原味 30条 盒装', price: 39.9, origin: 49.9, sales: '9万+', img: 'tk-milk', tag: '囤货价', shop: '雀巢京东自营旗舰店', cat: '食品生鲜' }
];

function seed() {
  const userCount = db.prepare('SELECT COUNT(*) AS n FROM yu_users').get().n;
  if (userCount === 0) {
    const admin = hashPassword('admin123');
    db.prepare('INSERT INTO yu_users (username, phone, password_hash, salt, nickname, role) VALUES (?,?,?,?,?,?)')
      .run('admin', '13800000000', admin.hash, admin.salt, '于清华', 'admin');
    const demo = hashPassword('123456');
    db.prepare('INSERT INTO yu_users (username, phone, password_hash, salt, nickname, role) VALUES (?,?,?,?,?,?)')
      .run('demo', '13900000000', demo.hash, demo.salt, '京东用户', 'user');
  }

  const catCount = db.prepare('SELECT COUNT(*) AS n FROM yu_categories').get().n;
  if (catCount === 0) {
    const json = readJson(path.join(__dirname, '..', '..', 'frontend', 'data', 'categories.json'));
    const rows = (json && json.data) || [];
    const ins = db.prepare('INSERT INTO yu_categories (id, name, icon, description, sort) VALUES (?,?,?,?,?)');
    rows.forEach((c, i) => ins.run(c.id, c.name, c.icon || '', c.desc || c.description || '', i + 1));
  }

  const prodCount = db.prepare('SELECT COUNT(*) AS n FROM yu_products').get().n;
  if (prodCount === 0) {
    const cats = db.prepare('SELECT id, name FROM yu_categories').all();
    const catId = name => {
      const hit = cats.find(c => c.name === name);
      return hit ? hit.id : (cats[0] ? cats[0].id : null);
    };
    const ins = db.prepare(`INSERT INTO yu_products
      (title, price, origin_price, sales, sales_num, img, tag, shop, category_id, stock, status, description)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`);
    const desc = (p) => `${p.title}。京东自营正品保障，支持 7 天无理由退货、闪电退款与上门换新；全国大部分地区次日达，满 99 元包邮。规格参数、包装清单与售后说明详见商品详情，如有疑问可在页面右下角唤起智能客服咨询。`;
    const parseSales = (s) => {
      const n = parseFloat(String(s || '0'));
      return Math.round((isNaN(n) ? 0 : n) * (String(s).indexOf('万') >= 0 ? 10000 : 1));
    };

    const json = readJson(path.join(__dirname, '..', '..', 'frontend', 'data', 'products.json'));
    const rows = (json && json.data) || [];
    rows.forEach(p => ins.run(p.title, p.price, p.origin, p.sales, parseSales(p.sales), p.img, p.tag, p.shop, catId(p.cat), 999, 1, desc(p)));
    EXTRA_PRODUCTS.forEach(p => ins.run(p.title, p.price, p.origin, p.sales, parseSales(p.sales), p.img, p.tag, p.shop, catId(p.cat), 999, 1, desc(p)));
  }

  const orderCount = db.prepare('SELECT COUNT(*) AS n FROM yu_orders').get().n;
  if (orderCount === 0) {
    const products = db.prepare('SELECT id, price FROM yu_products').all();
    const ins = db.prepare('INSERT INTO yu_orders (order_no, user_id, product_id, qty, amount, status, created_at) VALUES (?,?,?,?,?,?,?)');
    const today = new Date();
    for (let d = 6; d >= 0; d--) {
      const day = new Date(today.getTime() - d * 86400000);
      const ymd = day.getFullYear() + '-' + String(day.getMonth() + 1).padStart(2, '0') + '-' + String(day.getDate()).padStart(2, '0');
      const count = [4, 7, 5, 9, 6, 11, 8][6 - d];
      for (let i = 0; i < count; i++) {
        const p = products[(d * 3 + i) % products.length];
        const qty = (i % 3) + 1;
        ins.run('JD' + ymd.replace(/-/g, '') + String(i + 1).padStart(4, '0'),
          (i % 2) + 1, p.id, qty, Number((p.price * qty).toFixed(2)), '已完成',
          ymd + ' ' + String(9 + (i % 12)).padStart(2, '0') + ':' + String((i * 7) % 60).padStart(2, '0') + ':00');
      }
    }
  }
}

/* ---------- 旧 JSON 数据迁移（会话/消息/知识库） ---------- */
function migrateLegacyJson() {
  const meta = readJson(path.join(DATA_DIR, 'meta.json'));
  const chunks = readJson(path.join(DATA_DIR, 'chunks.json'));
  if (!meta && !chunks) return;

  if (meta && db.prepare('SELECT COUNT(*) AS n FROM yu_sessions').get().n === 0) {
    const insS = db.prepare('INSERT OR IGNORE INTO yu_sessions (id, title, created_at, updated_at) VALUES (?,?,?,?)');
    (meta.sessions || []).forEach(s => insS.run(s.id, s.title, s.createdAt, s.updatedAt));
    const insM = db.prepare('INSERT OR IGNORE INTO yu_messages (id, session_id, role, content, citations, created_at) VALUES (?,?,?,?,?,?)');
    (meta.messages || []).forEach(m => insM.run(m.id, m.sessionId, m.role, m.content,
      m.citations ? JSON.stringify(m.citations) : null, m.createdAt));
    const insD = db.prepare('INSERT OR IGNORE INTO yu_kb_documents (id, name, type, size, chunk_count, status, created_at) VALUES (?,?,?,?,?,?,?)');
    (meta.documents || []).forEach(d => insD.run(d.id, d.name, d.type, d.size, d.chunkCount, d.status, d.createdAt));
  }
  if (Array.isArray(chunks) && db.prepare('SELECT COUNT(*) AS n FROM yu_kb_chunks').get().n === 0) {
    const insC = db.prepare('INSERT OR IGNORE INTO yu_kb_chunks (id, doc_id, doc_name, chunk_index, content, embedding) VALUES (?,?,?,?,?,?)');
    chunks.forEach(c => insC.run(c.id, c.docId, c.docName, c.index, c.text, JSON.stringify(c.embedding)));
  }
}

seed();
migrateLegacyJson();

module.exports = { db, hashPassword, DB_FILE };
