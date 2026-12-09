/*
 * 姓名：于清华 | 学号：24002120419 | 时间：2026-12-09 | 大模型：Kimi-K3.1-Pro
 * 知识库路由：文件上传、列表、统计和删除。
 */
const yqh_router = require('express').Router();
const yqh_path = require('path');
const yqh_fs = require('fs');
const yqh_multer = require('multer');
const yqh_config = require('../config');
const yqh_rag = require('../services/rag');
const yqh_store = require('../store/fileStore');
const { ok: yqh_ok, fail: yqh_fail, asyncRoute: yqh_asyncRoute } = require('../utils/response');

const yqh_allowed = ['.txt', '.md', '.pdf'];

function yqh_fixName(yqh_name) {
  try { return Buffer.from(yqh_name, 'latin1').toString('utf8'); } catch (yqh_error) { return yqh_name; }
}

const yqh_upload = yqh_multer({
  storage: yqh_multer.diskStorage({
    destination: (yqh_req, yqh_file, yqh_callback) => yqh_callback(null, yqh_path.join(__dirname, '..', 'uploads')),
    filename: (yqh_req, yqh_file, yqh_callback) => yqh_callback(null, Date.now() + '-' + yqh_file.originalname)
  }),
  limits: { fileSize: yqh_config.UPLOAD_MAX_MB * 1024 * 1024 },
  fileFilter: (yqh_req, yqh_file, yqh_callback) => {
    const yqh_ext = yqh_path.extname(yqh_file.originalname).toLowerCase();
    if (yqh_allowed.includes(yqh_ext)) yqh_callback(null, true);
    else yqh_callback(new Error('仅支持 TXT / MD / PDF 格式文件'));
  }
});

yqh_router.post('/upload', (yqh_req, yqh_res) => {
  yqh_upload.single('file')(yqh_req, yqh_res, async yqh_error => {
    if (yqh_error) {
      console.error('[KB/UPLOAD] 错误:', yqh_error.message);
      return yqh_fail(yqh_res, 4002, yqh_error.message);
    }
    if (!yqh_req.file) return yqh_fail(yqh_res, 4002, '未收到文件');
    yqh_req.file.originalname = yqh_fixName(yqh_req.file.originalname);
    console.log('[KB/UPLOAD] 收到文件:', yqh_req.file.originalname, '大小:', yqh_req.file.size);
    try {
      const yqh_result = await yqh_rag.ingest(yqh_req.file);
      try { yqh_fs.unlinkSync(yqh_req.file.path); } catch (yqh_unlinkError) { /* 已上传文件清理失败不影响结果 */ }
      console.log('[KB/UPLOAD] 解析完成，切块数:', yqh_result.chunks);
      return yqh_ok(yqh_res, yqh_result.document, '上传并解析成功');
    } catch (yqh_parseError) {
      console.error('[KB/UPLOAD] 解析失败:', yqh_parseError.message);
      try { yqh_fs.unlinkSync(yqh_req.file.path); } catch (yqh_unlinkError) { /* 忽略清理错误 */ }
      return yqh_fail(yqh_res, 5002, '文件解析失败：' + yqh_parseError.message);
    }
  });
});

yqh_router.get('/list', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const yqh_documents = await yqh_store.listDocuments();
  return yqh_ok(yqh_res, { documents: yqh_documents, total: yqh_documents.length });
}));

yqh_router.get('/stats', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const [yqh_documents, yqh_chunks] = await Promise.all([yqh_store.listDocuments(), yqh_store.listChunks()]);
  return yqh_ok(yqh_res, { documents: yqh_documents.length, chunks: yqh_chunks.length });
}));

yqh_router.delete('/:id', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const yqh_document = await yqh_store.getDocument(yqh_req.params.id);
  if (!yqh_document) return yqh_fail(yqh_res, 4041, '文档不存在');
  await yqh_store.deleteDocument(yqh_req.params.id);
  console.log('[KB] 删除文档:', yqh_document.name);
  return yqh_ok(yqh_res, null, '删除成功');
}));

module.exports = yqh_router;
