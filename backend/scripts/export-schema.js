/*
 * 姓名：于清华 | 学号：24002120419 | 时间：2026-12-09 | 大模型：Kimi-K3.1-Pro
 * 从当前 MySQL 运行库导出完整表结构与测试数据。
 * 输出：根目录 24002120419-于清华.sql、24002120419-于清华-database.md
 * 用法：cd backend && node scripts/export-schema.js
 */
const yqh_fs = require('fs');
const yqh_path = require('path');
const yqh_mysql = require('mysql2/promise');
const yqh_config = require('../config');

const yqh_author = '于清华';
const yqh_studentId = '24002120419';
const yqh_exportDate = '2026-12-09';
const yqh_model = 'Kimi-K3.1-Pro';
const yqh_sqlFileName = yqh_studentId + '-' + yqh_author + '.sql';
const yqh_docFileName = yqh_studentId + '-' + yqh_author + '-database.md';
const yqh_tables = [
  { name: 'yqh_users', title: '用户与管理员', description: '保存账号、手机号、scrypt 密码哈希、盐和角色。' },
  { name: 'yqh_tokens', title: '登录令牌', description: '保存 Bearer Token 哈希、所属用户和过期时间；仅导出已过期的演示令牌。' },
  { name: 'yqh_categories', title: '商品分类', description: '为商品提供分类、图标与排序信息。' },
  { name: 'yqh_products', title: '商品', description: '保存商品标题、价格、销量、库存、上下架状态及分类外键。' },
  { name: 'yqh_orders', title: '订单', description: '关联用户与商品，为后台销售统计和近 7 日图表提供真实数据。' },
  { name: 'yqh_sessions', title: 'AI 会话', description: '保存多轮会话标题及创建、更新时间。' },
  { name: 'yqh_messages', title: 'AI 消息', description: '保存用户和助手消息、RAG 引用 JSON，并通过外键关联会话。' },
  { name: 'yqh_kb_documents', title: '知识库文档', description: '保存上传文档元数据、切分数量与处理状态。' },
  { name: 'yqh_kb_chunks', title: '知识库向量块', description: '保存文本块及 bge-m3 的 1024 维向量 JSON，供余弦相似度检索。' }
];

function yqh_sqlValue(yqh_pool, yqh_value) {
  if (yqh_value === null || yqh_value === undefined) return 'NULL';
  if (typeof yqh_value === 'number') return Number.isFinite(yqh_value) ? String(yqh_value) : 'NULL';
  if (Buffer.isBuffer(yqh_value)) return yqh_pool.escape(yqh_value.toString('utf8'));
  if (typeof yqh_value === 'object') return yqh_pool.escape(JSON.stringify(yqh_value));
  return yqh_pool.escape(String(yqh_value));
}

async function yqh_readDatabase(yqh_pool) {
  const yqh_entries = [];
  for (const yqh_meta of yqh_tables) {
    const [yqh_ddlRows] = await yqh_pool.query('SHOW CREATE TABLE `' + yqh_meta.name + '`');
    const yqh_filter = yqh_meta.name === 'yqh_tokens' ? ' WHERE yqh_expires_at <= NOW()' : '';
    const [yqh_rows] = await yqh_pool.query('SELECT * FROM `' + yqh_meta.name + '`' + yqh_filter);
    yqh_entries.push({
      ...yqh_meta,
      ddl: yqh_ddlRows[0]['Create Table'].replace('CREATE TABLE', 'CREATE TABLE IF NOT EXISTS'),
      rows: yqh_rows
    });
  }
  return yqh_entries;
}

function yqh_buildInsertSql(yqh_pool, yqh_entry) {
  const yqh_parts = ['-- 表数据：' + yqh_entry.name + '（' + yqh_entry.rows.length + ' 行）'];
  if (!yqh_entry.rows.length) return yqh_parts.join('\n') + '\n';
  const yqh_columns = Object.keys(yqh_entry.rows[0]);
  for (let yqh_index = 0; yqh_index < yqh_entry.rows.length; yqh_index += 20) {
    const yqh_batch = yqh_entry.rows.slice(yqh_index, yqh_index + 20);
    const yqh_values = yqh_batch.map(yqh_row =>
      '(' + yqh_columns.map(yqh_column => yqh_sqlValue(yqh_pool, yqh_row[yqh_column])).join(', ') + ')'
    );
    yqh_parts.push(
      'INSERT INTO `' + yqh_entry.name + '` (`' + yqh_columns.join('`, `') + '`) VALUES\n' +
      yqh_values.join(',\n') + ';'
    );
  }
  return yqh_parts.join('\n') + '\n';
}

function yqh_buildSql(yqh_pool, yqh_entries) {
  const yqh_parts = [
    '-- =============================================================================',
    '-- 姓名：' + yqh_author + ' | 学号：' + yqh_studentId + ' | 时间：' + yqh_exportDate + ' | 大模型：' + yqh_model,
    '-- 数据库：MySQL 8.0+ | 字符集：utf8mb4 | 存储引擎：InnoDB',
    '-- 内容：9 张 yqh_ 表的完整 DDL、索引、外键及可执行业务测试数据。',
    '-- 安全：不包含 backend/.env、数据库连接密码或有效登录令牌。',
    '-- 重建：mysql -u root -p < ' + yqh_sqlFileName,
    '-- 注意：请在新的空数据库环境中执行；同名数据表已存在时可能产生主键冲突。',
    '-- =============================================================================',
    '',
    'CREATE DATABASE IF NOT EXISTS `' + yqh_config.DB_NAME + '` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;',
    'USE `' + yqh_config.DB_NAME + '`;',
    'SET NAMES utf8mb4;',
    'SET FOREIGN_KEY_CHECKS = 0;',
    ''
  ];
  for (const yqh_entry of yqh_entries) {
    yqh_parts.push('-- ----------------------------------------------------------------------------', '-- 表结构：' + yqh_entry.name + '（' + yqh_entry.title + '）', yqh_entry.ddl + ';', '');
  }
  for (const yqh_entry of yqh_entries) {
    yqh_parts.push('-- ----------------------------------------------------------------------------', yqh_buildInsertSql(yqh_pool, yqh_entry));
  }
  yqh_parts.push('SET FOREIGN_KEY_CHECKS = 1;', '-- 导出结束。');
  return yqh_parts.join('\n') + '\n';
}

function yqh_buildMarkdown(yqh_entries) {
  const yqh_counts = yqh_entries.map(yqh_entry =>
    '| `' + yqh_entry.name + '` | ' + yqh_entry.title + ' | ' + yqh_entry.rows.length + ' | ' + yqh_entry.description + ' |'
  ).join('\n');
  const yqh_ddl = yqh_entries.map(yqh_entry =>
    '-- ' + yqh_entry.title + '：' + yqh_entry.description + '\n' + yqh_entry.ddl + ';'
  ).join('\n\n');
  const yqh_verify = yqh_entries.map(yqh_entry =>
    'SELECT \'' + yqh_entry.name + '\' AS table_name, COUNT(*) AS row_count FROM `' + yqh_entry.name + '`'
  ).join('\nUNION ALL\n') + ';';
  const yqh_chunkEntry = yqh_entries.find(yqh_entry => yqh_entry.name === 'yqh_kb_chunks');
  const yqh_vectorRows = yqh_chunkEntry.rows.filter(yqh_row => yqh_row.yqh_embedding !== null && yqh_row.yqh_embedding !== undefined);
  for (const yqh_row of yqh_vectorRows) {
    const yqh_vector = JSON.parse(yqh_row.yqh_embedding);
    if (!Array.isArray(yqh_vector) || yqh_vector.length !== 1024) {
      throw new Error('知识库向量必须为 1024 维数组：' + yqh_row.yqh_id);
    }
  }

  return `# ${yqh_studentId}-${yqh_author}-database

> 姓名：${yqh_author} | 学号：${yqh_studentId} | 更新时间：${yqh_exportDate} | 大模型：${yqh_model}
> 数据库：**MySQL 8.0+** | 当前数据库名：\`${yqh_config.DB_NAME}\` | 字符集：utf8mb4 | 存储引擎：InnoDB

## 1. 文档与完整导出文件

本文档记录当前运行库的真实表结构、表关系、数据规模和重建方法。完整建表语句及全部可执行 INSERT 数据保存在根目录 **${yqh_sqlFileName}**，两者由同一脚本从当前 MySQL 数据库直接生成，不再使用旧版 SQLite 或 \`yu_\` 表结构。

- 导出脚本：\`backend/scripts/export-schema.js\`
- 完整 SQL：\`${yqh_sqlFileName}\`
- 数据库文档：\`${yqh_docFileName}\`
- 重新导出：\`cd backend && node scripts/export-schema.js\`
- 连接凭据只从 \`backend/.env\` 读取，不会写入 SQL 或本文档。

## 2. 表清单与真实测试数据

| 表名 | 业务含义 | 导出行数 | 说明 |
|------|----------|---------:|------|
${yqh_counts}

所有 9 张表均包含至少 8 条有业务意义的测试数据。当前 \`yqh_kb_chunks\` 共 ${yqh_chunkEntry.rows.length} 条文本块，其中 ${yqh_vectorRows.length} 条包含已验证的完整 1024 维向量，其余 ${yqh_chunkEntry.rows.length - yqh_vectorRows.length} 条为仅含文本块的测试数据。登录令牌表仅导出已过期的演示令牌，避免把当前有效登录状态写入提交文件；用户表只保存密码哈希和盐，不保存明文密码。

## 3. 表关系

\`\`\`mermaid
erDiagram
  yqh_users ||--o{ yqh_tokens : "user_id"
  yqh_users ||--o{ yqh_orders : "user_id"
  yqh_categories ||--o{ yqh_products : "category_id"
  yqh_products ||--o{ yqh_orders : "product_id"
  yqh_sessions ||--o{ yqh_messages : "session_id"
  yqh_kb_documents ||--o{ yqh_kb_chunks : "doc_id"
\`\`\`

## 4. 完整建表 SQL（按执行顺序）

以下 DDL 与完整 SQL 导出文件中的顺序一致：先建立被引用表，再建立外键依赖表。字段名、索引、默认值及外键均来自 MySQL \`SHOW CREATE TABLE\` 的实际结果。

\`\`\`sql
${yqh_ddl}
\`\`\`

## 5. 测试数据与密码安全

完整 INSERT 语句见 \`${yqh_sqlFileName}\` 中每张表的“表数据”部分，包含：

- 管理员与普通用户、分类、商品和近 7 日订单统计；
- 多轮 AI 会话、用户与助手消息、RAG 引用来源；
- 知识库文档和 ${yqh_chunkEntry.rows.length} 条文本块，其中 ${yqh_vectorRows.length} 条附完整 1024 维向量 JSON；
- 已过期的演示登录令牌。

用户密码通过 Node.js \`crypto.scryptSync\` 加盐哈希后保存。SQL 中的 \`yqh_password_hash\` 和 \`yqh_salt\` 是测试账号可运行的数据，不是数据库连接凭据。

## 6. 在新机器重建数据库

### 方式一：MySQL 命令行

在 SQL 文件所在目录执行：

\`\`\`bash
mysql -u root -p < ${yqh_sqlFileName}
\`\`\`

### 方式二：MySQL Workbench

打开 \`${yqh_sqlFileName}\`，使用具有建库权限的账号执行全部语句。文件已按顺序包含 \`CREATE DATABASE\`、\`USE\`、全部 DDL 和 INSERT，无需再执行旧版 SQLite 命令。

### 重建后验证

\`\`\`sql
USE \`${yqh_config.DB_NAME}\`;

${yqh_verify}
\`\`\`

各表行数应与第 2 节一致，且每张表不少于 8 行。后端 \`backend/.env\` 的 \`DB_HOST\`、\`DB_NAME\`、\`DB_USER\`、\`DB_PASSWORD\` 需按新机器环境配置；密码只在本机环境文件中填写。
`;
}

async function yqh_export() {
  const yqh_pool = yqh_mysql.createPool({
    host: yqh_config.DB_HOST,
    port: yqh_config.DB_PORT,
    user: yqh_config.DB_USER,
    password: yqh_config.DB_PASSWORD,
    database: yqh_config.DB_NAME,
    allowPublicKeyRetrieval: true,
    decimalNumbers: true,
    dateStrings: true
  });
  try {
    const yqh_entries = await yqh_readDatabase(yqh_pool);
    const yqh_smallTables = yqh_entries.filter(yqh_entry => yqh_entry.rows.length < 8);
    if (yqh_smallTables.length) {
      throw new Error('以下表的测试数据不足 8 行：' + yqh_smallTables.map(yqh_entry => yqh_entry.name).join(', '));
    }
    const yqh_root = yqh_path.join(__dirname, '..', '..');
    const yqh_sqlPath = yqh_path.join(yqh_root, yqh_sqlFileName);
    const yqh_docPath = yqh_path.join(yqh_root, yqh_docFileName);
    yqh_fs.writeFileSync(yqh_sqlPath, yqh_buildSql(yqh_pool, yqh_entries), 'utf8');
    yqh_fs.writeFileSync(yqh_docPath, yqh_buildMarkdown(yqh_entries), 'utf8');
    console.log('已更新根目录 SQL：' + yqh_sqlFileName);
    console.log('已更新数据库文档：' + yqh_docFileName);
    console.log('导出表与行数：' + yqh_entries.map(yqh_entry => yqh_entry.name + '=' + yqh_entry.rows.length).join(', '));
  } finally {
    await yqh_pool.end();
  }
}

yqh_export().catch(yqh_error => {
  console.error('[EXPORT] 导出失败：', yqh_error.message);
  process.exit(1);
});
