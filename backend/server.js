/*
 * 姓名：于清华 | 学号：24002120419 | 时间：2026-12-09 | 大模型：Kimi-K3.1-Pro
 * 服务入口：MySQL 就绪后启动 Express，静态托管 frontend 并开放 /api。
 */
const yqh_path = require('path');
const yqh_express = require('express');
const yqh_cors = require('cors');
const yqh_config = require('./config');
const { ready: yqh_databaseReady } = require('./db');
const { ok: yqh_ok } = require('./utils/response');

const yqh_app = yqh_express();
yqh_app.use(yqh_cors());
yqh_app.use(yqh_express.json({ limit: '2mb' }));

yqh_app.use((yqh_req, yqh_res, yqh_next) => {
  if (!yqh_req.url.startsWith('/api')) return yqh_next();
  console.log('[' + new Date().toLocaleTimeString() + ']', yqh_req.method, yqh_req.url);
  yqh_next();
});

yqh_app.use(yqh_express.static(yqh_path.join(__dirname, '..', 'frontend'), { extensions: ['html'] }));
yqh_app.use('/api/auth', require('./routes/auth'));
yqh_app.use('/api/products', require('./routes/products'));
yqh_app.use('/api/categories', require('./routes/categories'));
yqh_app.use('/api/admin', require('./routes/admin'));
yqh_app.use('/api/ai', require('./routes/ai'));
yqh_app.use('/api/kb', require('./routes/kb'));
yqh_app.use('/api/sessions', require('./routes/session'));

yqh_app.get('/api/health', (yqh_req, yqh_res) => yqh_ok(yqh_res, {
  uptime: Math.round(process.uptime()),
  model: yqh_config.LLM_MODEL,
  embed: yqh_config.EMBED_MODEL,
  database: 'MySQL (' + yqh_config.DB_NAME + ')'
}));

yqh_app.use('/api', (yqh_req, yqh_res) => {
  yqh_res.status(404).json({ code: 4040, msg: '接口不存在', data: null });
});

yqh_app.use((yqh_error, yqh_req, yqh_res, yqh_next) => {
  console.error('[SERVER ERROR]', yqh_error && yqh_error.message);
  yqh_res.status(500).json({ code: 5000, msg: '服务器错误：' + (yqh_error && yqh_error.message), data: null });
});

async function yqh_start() {
  await yqh_databaseReady;
  yqh_app.listen(yqh_config.PORT, () => {
    console.log('==================================================');
    console.log('  京东仿站 RAG 知识库问答后端已启动');
    console.log('  前端首页: http://localhost:' + yqh_config.PORT + '/index.html');
    console.log('  接口前缀: http://localhost:' + yqh_config.PORT + '/api');
    console.log('  数据库: MySQL / ' + yqh_config.DB_NAME);
    console.log('  对话模型: ' + yqh_config.LLM_MODEL);
    console.log('  向量模型: ' + yqh_config.EMBED_MODEL);
    console.log('  作者: 于清华  学号: 24002120419');
    console.log('==================================================');
  });
}

yqh_start().catch(yqh_error => {
  console.error('[STARTUP] MySQL 初始化失败：', yqh_error.message);
  process.exit(1);
});
