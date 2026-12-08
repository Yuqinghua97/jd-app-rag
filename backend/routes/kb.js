/* ==============================================================================
   京东 APP 仿站 —— 后端模块 backend/routes/kb.js
   作者：于清华   学号：24002120419   时间：2026-12-08
   ============================================================================== */

/* 知识库路由：文件上传 / 列表 / 统计 / 删除（RAG 必做：知识库文件上传模块） */
const router = require('express').Router();
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const config = require('../config');
const rag = require('../services/rag');
const store = require('../store/fileStore');
const { ok, fail } = require('../utils/response');

const ALLOWED = ['.txt', '.md', '.pdf'];

/* busboy 默认按 latin1 解析文件名，中文会乱码，这里还原为 UTF-8（ASCII 文件名不受影响） */
function fixName(name) {
  try { return Buffer.from(name, 'latin1').toString('utf-8'); } catch (e) { return name; }
}

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, path.join(__dirname, '..', 'uploads')),
    filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
  }),
  limits: { fileSize: config.UPLOAD_MAX_MB * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED.includes(ext)) cb(null, true);
    else cb(new Error('仅支持 TXT / MD / PDF 格式文件'));
  }
});

router.post('/upload', (req, res) => {
  upload.single('file')(req, res, async (err) => {
    if (err) { console.error('[KB/UPLOAD] 错误:', err.message); return fail(res, 4002, err.message); }
    if (!req.file) return fail(res, 4002, '未收到文件');
    req.file.originalname = fixName(req.file.originalname); // 还原中文文件名
    console.log('[KB/UPLOAD] 收到文件:', req.file.originalname, '大小:', req.file.size);
    try {
      const result = await rag.ingest(req.file);
      try { fs.unlinkSync(req.file.path); } catch (e) { /* 忽略 */ }
      console.log('[KB/UPLOAD] 解析完成，切块数:', result.chunks);
      return ok(res, result.document, '上传并解析成功');
    } catch (e) {
      console.error('[KB/UPLOAD] 解析失败:', e.message);
      try { fs.unlinkSync(req.file.path); } catch (_) { /* 忽略 */ }
      return fail(res, 5002, '文件解析失败：' + e.message);
    }
  });
});

router.get('/list', (req, res) => {
  const docs = store.listDocuments();
  return ok(res, { documents: docs, total: docs.length });
});

router.get('/stats', (req, res) => {
  return ok(res, { documents: store.listDocuments().length, chunks: store.listChunks().length });
});

router.delete('/:id', (req, res) => {
  const doc = store.getDocument(req.params.id);
  if (!doc) return fail(res, 4041, '文档不存在');
  store.deleteDocument(req.params.id);
  console.log('[KB] 删除文档:', doc.name);
  return ok(res, null, '删除成功');
});

module.exports = router;
