/* ==============================================================================
   京东 APP 仿站 —— 后端模块 backend/routes/categories.js
   作者：于清华   学号：24002120419   时间：2026-12-08
   ============================================================================== */

/* 分类接口：GET /api/categories/list */
const router = require('express').Router();
const { db } = require('../db');
const { ok } = require('../utils/response');

router.get('/list', (req, res) => {
  const list = db.prepare(`SELECT c.id, c.name, c.icon, c.description AS "desc", c.sort,
    (SELECT COUNT(*) FROM yu_products p WHERE p.category_id = c.id AND p.status = 1) AS count
    FROM yu_categories c ORDER BY c.sort ASC, c.id ASC`).all();
  return ok(res, list);
});

module.exports = router;
