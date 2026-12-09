/*
 * 姓名：于清华 | 学号：24002120419 | 时间：2026-12-09 | 大模型：Kimi-K3.1-Pro
 * 统一响应格式：{ code, msg, data }，code=0 成功，非 0 失败。
 */
function yqh_ok(yqh_res, yqh_data, yqh_msg) {
  yqh_res.json({ code: 0, msg: yqh_msg || 'ok', data: yqh_data == null ? {} : yqh_data });
}
function yqh_fail(yqh_res, yqh_code, yqh_msg, yqh_data, yqh_httpStatus) {
  yqh_res.status(yqh_httpStatus || 200).json({
    code: yqh_code || 5000,
    msg: yqh_msg || 'error',
    data: yqh_data == null ? null : yqh_data
  });
}
function yqh_asyncRoute(yqh_handler) {
  return (yqh_req, yqh_res, yqh_next) => Promise.resolve(yqh_handler(yqh_req, yqh_res, yqh_next)).catch(yqh_next);
}
module.exports = { ok: yqh_ok, fail: yqh_fail, asyncRoute: yqh_asyncRoute };
