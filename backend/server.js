/* 京东仿站 RAG 后端入口：Express 中间层
 * - 静态托管前端（项目根目录，即 backend 的上一级）
 * - /api/* 统一前缀，密钥不出前端，解决跨域
 * - 端口 8325，作者 于清华 24002120419
 */
const path = require('path');
const express = require('express');
const cors = require('cors');
const config = require('./config');

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

/* 请求日志（留证） */
app.use((req, res, next) => {
  if (!req.url.startsWith('/api')) return next();
  console.log('[' + new Date().toLocaleTimeString() + ']', req.method, req.url);
  next();
});

/* 静态托管前端（frontend/ 目录） */
app.use(express.static(path.join(__dirname, '..', 'frontend'), { extensions: ['html'] }));

/* 业务路由 */
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/kb', require('./routes/kb'));
app.use('/api/sessions', require('./routes/session'));

/* 健康检查 */
app.get('/api/health', (req, res) => {
  res.json({ code: 0, msg: 'ok', message: 'ok', data: { uptime: Math.round(process.uptime()), model: config.LLM_MODEL, embed: config.EMBED_MODEL, database: 'SQLite (backend/data/jd.sqlite)' } });
});

/* /api 404 */
app.use('/api', (req, res) => {
  res.status(404).json({ code: 4040, msg: '接口不存在', data: null });
});

/* 统一错误处理 */
app.use((err, req, res, next) => {
  console.error('[SERVER ERROR]', err && err.message);
  res.status(500).json({ code: 5000, msg: '服务器错误：' + (err && err.message), data: null });
});

app.listen(config.PORT, () => {
  console.log('==================================================');
  console.log('  京东仿站 RAG 知识库问答后端已启动');
  console.log('  前端首页: http://localhost:' + config.PORT + '/index.html');
  console.log('  接口前缀: http://localhost:' + config.PORT + '/api');
  console.log('  对话模型: ' + config.LLM_MODEL);
  console.log('  向量模型: ' + config.EMBED_MODEL);
  console.log('  作者: 于清华  学号: 24002120419');
  console.log('==================================================');
});
