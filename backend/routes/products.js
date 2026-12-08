/* ==============================================================================
   京东 APP 仿站 —— 后端模块 backend/routes/products.js
   作者：于清华   学号：24002120419   时间：2026-12-08
   ============================================================================== */

/* 前台商品接口（路径 A：数据来自 SQLite）
 * GET /api/products/list    分页列表，支持 categoryId
 * GET /api/products/detail  按 id 查详情
 * GET /api/products/search  关键词搜索 + 排序 + 分页
 * GET /api/products/hot     推荐商品
 */
const router = require('express').Router();
const { db } = require('../db');
const { ok, fail } = require('../utils/response');

const BASE = `SELECT p.id, p.title, p.price, p.origin_price AS origin, p.sales, p.sales_num AS salesNum,
  p.img, p.tag, p.shop, p.category_id AS categoryId, p.stock, p.status, p.description,
  p.created_at AS createdAt, c.name AS cat
  FROM yu_products p LEFT JOIN yu_categories c ON c.id = p.category_id`;

function pageParams(q) {
  const page = Math.max(1, parseInt(q.page, 10) || 1);
  const size = Math.min(50, Math.max(1, parseInt(q.size, 10) || 10));
  return { page, size, offset: (page - 1) * size };
}

router.get('/list', (req, res) => {
  const { page, size, offset } = pageParams(req.query);
  const where = ['p.status = 1'];
  const args = [];
  if (req.query.categoryId) { where.push('p.category_id = ?'); args.push(Number(req.query.categoryId)); }
  const sqlWhere = ' WHERE ' + where.join(' AND ');
  const total = db.prepare('SELECT COUNT(*) AS n FROM yu_products p' + sqlWhere).get(...args).n;
  const list = db.prepare(BASE + sqlWhere + ' ORDER BY p.id ASC LIMIT ? OFFSET ?').all(...args, size, offset);
  return ok(res, { total, page, size, list });
});

router.get('/detail', (req, res) => {
  const id = Number(req.query.id);
  if (!id) return fail(res, 4201, '缺少商品 id');
  const item = db.prepare(BASE + ' WHERE p.id = ?').get(id);
  if (!item) return fail(res, 4202, '商品不存在');
  const related = db.prepare(BASE + ' WHERE p.category_id = ? AND p.id <> ? ORDER BY p.sales_num DESC LIMIT 4')
    .all(item.categoryId, id);
  return ok(res, { ...item, related });
});

router.get('/search', (req, res) => {
  const kw = String(req.query.kw || '').trim();
  const { page, size, offset } = pageParams(req.query);
  const where = ['p.status = 1'];
  const args = [];
  if (kw) {
    where.push('(p.title LIKE ? OR p.tag LIKE ? OR p.shop LIKE ? OR c.name LIKE ?)');
    const like = '%' + kw + '%';
    args.push(like, like, like, like);
  }
  const sortMap = {
    sales: 'p.sales_num DESC',
    priceAsc: 'p.price ASC',
    priceDesc: 'p.price DESC',
    default: 'p.id ASC'
  };
  const order = sortMap[req.query.sort] || sortMap.default;
  const sqlWhere = ' WHERE ' + where.join(' AND ');
  const total = db.prepare('SELECT COUNT(*) AS n FROM yu_products p LEFT JOIN yu_categories c ON c.id = p.category_id' + sqlWhere).get(...args).n;
  const list = db.prepare(BASE + sqlWhere + ' ORDER BY ' + order + ' LIMIT ? OFFSET ?').all(...args, size, offset);
  return ok(res, { total, page, size, kw, list });
});

router.get('/hot', (req, res) => {
  const limit = Math.min(20, Math.max(1, parseInt(req.query.limit, 10) || 8));
  const list = db.prepare(BASE + ' WHERE p.status = 1 ORDER BY p.sales_num DESC LIMIT ?').all(limit);
  return ok(res, list);
});

module.exports = router;
