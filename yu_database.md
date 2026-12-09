# 数据库设计 — 京东APP仿站（路径 A：真实数据库）

> 作者：于清华　学号：24002120419　时间：2026-12-08
> 运行数据库：**SQLite 3**（Node.js 内置 `node:sqlite`，零额外安装）
> 数据库文件：`backend/data/jd.sqlite`（首次启动 `backend/db/index.js` 自动建表并写入测试数据）
> 表名规则：全部以姓的拼音 **yu_** 开头；字段使用下划线命名
> 兼容说明：下方 SQLite DDL 与 MySQL 8.0 语法基本一致（仅自增/时间默认值写法不同），可平移为 MySQL。

---

## 1. 表结构总览

| 表名 | 作用 | 主要字段 |
|------|------|----------|
| yu_users | 用户与管理员 | username、phone、password_hash、salt、role |
| yu_tokens | 登录 token（登录状态保持） | token、user_id |
| yu_categories | 商品分类 | name、icon、sort |
| yu_products | 商品 | title、price、origin_price、category_id、stock、status、description |
| yu_orders | 订单（仪表盘统计） | order_no、product_id、qty、amount、created_at |
| yu_sessions | AI 会话 | id、title、created_at、updated_at |
| yu_messages | AI 消息与引用 | session_id、role、content、citations |
| yu_kb_documents | 知识库文档 | name、type、size、chunk_count、status |
| yu_kb_chunks | 知识库片段与向量 | doc_id、chunk_index、content、embedding(JSON 1024 维) |

### 1.1 实体关系（ER）

```mermaid
erDiagram
    yu_categories ||--o{ yu_products : "分类包含商品"
    yu_users ||--o{ yu_tokens : "用户持有登录令牌"
    yu_users ||--o{ yu_orders : "用户下单"
    yu_products ||--o{ yu_orders : "商品被下单"
    yu_sessions ||--o{ yu_messages : "会话包含消息"
    yu_kb_documents ||--o{ yu_kb_chunks : "文档切分为片段"
```

| 关系 | 主表.主键 | 从表.外键 | 说明 |
|------|-----------|-----------|------|
| 分类 → 商品 | yu_categories.id | yu_products.category_id | 一个分类对应多件商品，删除分类前需先清空商品 |
| 用户 → 令牌 | yu_users.id | yu_tokens.user_id | 一个用户可多次登录，退出时删除对应 token |
| 用户 → 订单 | yu_users.id | yu_orders.user_id | 订单归属用户，用于仪表盘统计 |
| 商品 → 订单 | yu_products.id | yu_orders.product_id | 订单记录商品、数量与金额 |
| 会话 → 消息 | yu_sessions.id | yu_messages.session_id | 一次 AI 会话包含多条用户/助手消息 |
| 文档 → 片段 | yu_kb_documents.id | yu_kb_chunks.doc_id | 一个知识库文档切分为多个向量片段 |

---

## 2. 建表 SQL（SQLite，可直接重建）

```sql
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS yu_users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT    NOT NULL UNIQUE,
  phone         TEXT    UNIQUE,
  password_hash TEXT    NOT NULL,            -- scrypt 哈希（64 字节 hex）
  salt          TEXT    NOT NULL,            -- 每个用户独立随机盐
  nickname      TEXT,
  role          TEXT    NOT NULL DEFAULT 'user',  -- user / admin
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
  status       INTEGER NOT NULL DEFAULT 1,   -- 1 在售 / 0 下架
  description  TEXT,
  created_at   TEXT NOT NULL DEFAULT (datetime('now','localtime')),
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
  role       TEXT NOT NULL,                  -- user / assistant
  content    TEXT,
  citations  TEXT,                           -- JSON: [{docName,score,snippet}]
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
  embedding   TEXT                           -- JSON 数组，bge-m3 1024 维
);

CREATE INDEX IF NOT EXISTS yu_idx_messages_session ON yu_messages(session_id);
CREATE INDEX IF NOT EXISTS yu_idx_chunks_doc ON yu_kb_chunks(doc_id);
CREATE INDEX IF NOT EXISTS yu_idx_products_cat ON yu_products(category_id);
```

> MySQL 8.0 版本差异：`INTEGER PRIMARY KEY AUTOINCREMENT` 改为 `INT AUTO_INCREMENT PRIMARY KEY`；`TEXT` 日期改为 `DATETIME`；`embedding TEXT` 可改为 `JSON`；表选项追加 `ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`。

---

## 3. 测试数据（每表 ≥3 条，可重复执行）

```sql
-- 用户（密码为演示明文，实际库中只存 scrypt 哈希与盐）
INSERT INTO yu_users (username, phone, password_hash, salt, nickname, role) VALUES
('admin', '13800000000', '<scrypt-hash-admin123>', '<salt-1>', '于清华', 'admin'),
('demo',  '13900000000', '<scrypt-hash-123456>',   '<salt-2>', '京东用户', 'user'),
('tester','13711112222', '<scrypt-hash-123456>',   '<salt-3>', '测试用户', 'user');

-- 分类
INSERT INTO yu_categories (id, name, icon, description, sort) VALUES
(1, '手机数码', 'cube',       '手机、平板、耳机与智能数码', 1),
(2, '家用电器', 'stand',      '电视、冰箱、洗衣机与小家电', 2),
(3, '美妆护肤', 'kerastase',  '护肤、彩妆与个护清洁',       3),
(4, '食品生鲜', 'food',       '休闲零食、粮油与生鲜',       4);

-- 商品
INSERT INTO yu_products (title, price, origin_price, sales, sales_num, img, tag, shop, category_id, stock, status, description) VALUES
('桔子姑娘大包抽纸5层加厚 母婴适用纸巾', 3.29, 6.58, '8万+', 80000, 'tissue', '买贵双倍赔', '京东自营', 4, 999, 1, '5 层加厚，母婴可用，整箱更划算。'),
('海尔 10 公斤滚筒洗衣机 家用全自动', 1899, 2399, '2万+', 20000, 'stand', '国家补贴', '海尔京东自营旗舰店', 2, 300, 1, '10 公斤大容量，一级能效，除菌洗。'),
('卡诗黑钻精油 修护受损发质 30ml', 119.9, 160, '1万+', 10000, 'kerastase', '京东国际', '卡诗官方旗舰店', 3, 200, 1, '法国原装进口，深层修护受损发质。'),
('心相印抽纸 3层100抽 24包整箱', 39.9, 59.9, '20万+', 200000, 'tissue-green', '囤货价', '心相印京东自营旗舰店', 4, 800, 1, '原生木浆，柔韧亲肤，家庭囤货装。');

-- 订单（仪表盘近 7 日图表数据）
INSERT INTO yu_orders (order_no, user_id, product_id, qty, amount, status, created_at) VALUES
('JD202612060001', 1, 1, 2, 6.58,  '已完成', '2026-12-06 09:12:00'),
('JD202612070001', 2, 2, 1, 1899,  '已完成', '2026-12-07 10:20:00'),
('JD202612080001', 1, 3, 1, 119.9, '已完成', '2026-12-08 14:05:00'),
('JD202612080002', 2, 4, 3, 119.7, '已完成', '2026-12-08 16:42:00');

-- AI 会话
INSERT INTO yu_sessions (id, title, created_at, updated_at) VALUES
('sess-001', '包邮政策咨询', '2026-12-06 10:00:00', '2026-12-06 10:01:00'),
('sess-002', '退换货咨询',   '2026-12-07 11:00:00', '2026-12-07 11:02:00'),
('sess-003', '发票问题',     '2026-12-08 15:00:00', '2026-12-08 15:01:00');

-- AI 消息
INSERT INTO yu_messages (id, session_id, role, content, citations, created_at) VALUES
('msg-001', 'sess-001', 'user',      '京东自营满多少元包邮？', NULL, '2026-12-06 10:00:10'),
('msg-002', 'sess-001', 'assistant', '京东自营商品满 99 元包邮，偏远地区除外。[来源: 京东售后服务政策.txt]', '[{"docName":"京东售后服务政策.txt","score":0.688}]', '2026-12-06 10:00:20'),
('msg-003', 'sess-002', 'user',      '7 天无理由退货怎么申请？', NULL, '2026-12-07 11:00:10');

-- 知识库文档
INSERT INTO yu_kb_documents (id, name, type, size, chunk_count, status, created_at) VALUES
('doc-001', '京东售后服务政策.txt', 'txt', 1960, 2, 'ready', '2026-12-06 07:36:00'),
('doc-002', '京东配送规则.md',       'md',  820,  1, 'ready', '2026-12-07 09:00:00'),
('doc-003', '发票开具说明.txt',       'txt', 640,  1, 'ready', '2026-12-08 09:30:00');

-- 知识库片段（embedding 实际为 1024 维浮点数组，此处省略展示）
INSERT INTO yu_kb_chunks (id, doc_id, doc_name, chunk_index, content, embedding) VALUES
('chunk-001', 'doc-001', '京东售后服务政策.txt', 0, '京东自营商品满 99 元包邮，未满 99 元收取基础运费 6 元。', '[0.0123,0.0456,...]'),
('chunk-002', 'doc-001', '京东售后服务政策.txt', 1, '支持 7 天无理由退货，商品需保持完好。', '[0.0234,0.0567,...]'),
('chunk-003', 'doc-002', '京东配送规则.md',      0, '大部分地区次日达，偏远地区 3-5 天送达。', '[0.0345,0.0678,...]');
```

---

## 4. 实际运行与验证

```bash
cd backend
npm start          # 首次启动自动建库、建表、写入种子数据
```

验证 SQL：

```sql
SELECT COUNT(*) FROM yu_products;      -- 27
SELECT COUNT(*) FROM yu_categories;    -- 8
SELECT COUNT(*) FROM yu_users;         -- 2
SELECT COUNT(*) FROM yu_orders;        -- 50
SELECT name, chunk_count FROM yu_kb_documents;  -- 1 篇 / 2 个片段
```

数据库文件位置：`backend/data/jd.sqlite`（WAL 模式会生成 `jd.sqlite-wal`、`jd.sqlite-shm`）。
密码安全：`yu_users` 仅保存 `scrypt(password, salt)` 的十六进制哈希与随机盐，不保存明文。

---

## 5. 数据库导出文件（可重建 + 测试数据）

根目录 `schema.sql` 由脚本从运行库自动导出，确保文档与真实数据库完全一致：

| 项目 | 说明 |
|------|------|
| 导出脚本 | `backend/scripts/export-schema.js` |
| 导出文件 | 根目录 `schema.sql`：9 张 `yu_` 表的完整 `CREATE TABLE` + 索引 + 8 张业务表的 `INSERT` 测试数据（`yu_tokens` 为运行时登录态，不导出） |
| 重新导出 | `cd backend && node scripts/export-schema.js` |
| 重建数据库 | `sqlite3 backend/data/jd.sqlite < schema.sql`（或新建空库后执行该文件全部语句） |

导出数据包含：用户 2 条（admin / demo）、分类 8 条、商品 27 条、订单 50 条、AI 会话 8 条、消息 20 条、知识库文档 1 篇与片段 2 条。重建后各表行数与源库一致，登录账号密码哈希随数据一并恢复，可直接用于课程检查、答辩演示与迁移 MySQL（按第 2 节末尾的差异说明改写自增与时间类型）。
