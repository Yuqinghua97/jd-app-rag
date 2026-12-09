/*
 * 姓名：于清华 | 学号：24002120419 | 时间：2026-12-09 | 大模型：Kimi-K3.1-Pro
 * 分类接口：返回分类及有效商品数量。
 */
const yqh_router = require('express').Router();
const { db: yqh_db } = require('../db');
const { ok: yqh_ok, asyncRoute: yqh_asyncRoute } = require('../utils/response');

yqh_router.get('/list', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const yqh_list = await yqh_db.prepare(`SELECT c.yqh_id AS id, c.yqh_name AS name, c.yqh_icon AS icon,
    c.yqh_description AS \`desc\`, c.yqh_sort AS sort,
    (SELECT COUNT(*) FROM yqh_products p WHERE p.yqh_category_id = c.yqh_id AND p.yqh_status = 1) AS count
    FROM yqh_categories c ORDER BY c.yqh_sort ASC, c.yqh_id ASC`).all();
  return yqh_ok(yqh_res, yqh_list);
}));

module.exports = yqh_router;
