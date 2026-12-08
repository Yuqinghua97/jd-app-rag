/* ==============================================================================
   京东 APP 仿站 —— 后端模块 backend/utils/response.js
   作者：于清华   学号：24002120419   时间：2026-12-08
   ============================================================================== */

/* 统一响应格式：{ code, msg, message, data }，code=0 成功，非 0 失败 */
function ok(res, data, msg) {
  const m = msg || 'ok';
  res.json({ code: 0, msg: m, message: m, data: data == null ? {} : data });
}
function fail(res, code, msg, data, httpStatus) {
  const c = code || 5000;
  const m = msg || 'error';
  res.status(httpStatus || 200).json({ code: c, msg: m, message: m, data: data == null ? null : data });
}
module.exports = { ok, fail };
