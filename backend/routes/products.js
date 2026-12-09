/*
 * 姓名：于清华 | 学号：24002120419 | 时间：2026-12-09 | 大模型：Kimi-K3.1-Pro
 * 前台商品接口：分页、详情、搜索、排序和热门推荐。
 */
const yqh_router = require('express').Router();
const { db: yqh_db } = require('../db');
const { ok: yqh_ok, fail: yqh_fail, asyncRoute: yqh_asyncRoute } = require('../utils/response');

const yqh_baseSql = `SELECT p.yqh_id AS id, p.yqh_title AS title, p.yqh_price AS price,
  p.yqh_origin_price AS origin, p.yqh_sales AS sales, p.yqh_sales_num AS salesNum,
  p.yqh_img AS img, p.yqh_tag AS tag, p.yqh_shop AS shop, p.yqh_category_id AS categoryId,
  p.yqh_stock AS stock, p.yqh_status AS status, p.yqh_description AS description,
  p.yqh_created_at AS createdAt, c.yqh_name AS cat
  FROM yqh_products p LEFT JOIN yqh_categories c ON c.yqh_id = p.yqh_category_id`;

function yqh_pageParams(yqh_query) {
  const yqh_page = Math.max(1, parseInt(yqh_query.page, 10) || 1);
  const yqh_size = Math.min(50, Math.max(1, parseInt(yqh_query.size, 10) || 10));
  return { page: yqh_page, size: yqh_size, offset: (yqh_page - 1) * yqh_size };
}

yqh_router.get('/list', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const { page: yqh_page, size: yqh_size, offset: yqh_offset } = yqh_pageParams(yqh_req.query);
  const yqh_where = ['p.yqh_status = 1'];
  const yqh_args = [];
  if (yqh_req.query.categoryId) {
    yqh_where.push('p.yqh_category_id = ?');
    yqh_args.push(Number(yqh_req.query.categoryId));
  }
  const yqh_sqlWhere = ' WHERE ' + yqh_where.join(' AND ');
  const yqh_totalRow = await yqh_db.prepare('SELECT COUNT(*) AS n FROM yqh_products p' + yqh_sqlWhere).get(...yqh_args);
  const yqh_list = await yqh_db.prepare(yqh_baseSql + yqh_sqlWhere + ' ORDER BY p.yqh_id ASC LIMIT ? OFFSET ?').all(...yqh_args, yqh_size, yqh_offset);
  return yqh_ok(yqh_res, { total: yqh_totalRow.n, page: yqh_page, size: yqh_size, list: yqh_list });
}));

yqh_router.get('/detail', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const yqh_id = Number(yqh_req.query.id);
  if (!yqh_id) return yqh_fail(yqh_res, 4201, '缺少商品 id');
  const yqh_item = await yqh_db.prepare(yqh_baseSql + ' WHERE p.yqh_id = ?').get(yqh_id);
  if (!yqh_item) return yqh_fail(yqh_res, 4202, '商品不存在');
  const yqh_related = await yqh_db.prepare(yqh_baseSql + ' WHERE p.yqh_category_id = ? AND p.yqh_id <> ? ORDER BY p.yqh_sales_num DESC LIMIT 4').all(yqh_item.categoryId, yqh_id);
  return yqh_ok(yqh_res, { ...yqh_item, related: yqh_related });
}));

yqh_router.get('/search', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const yqh_kw = String(yqh_req.query.kw || '').trim();
  const { page: yqh_page, size: yqh_size, offset: yqh_offset } = yqh_pageParams(yqh_req.query);
  const yqh_where = ['p.yqh_status = 1'];
  const yqh_args = [];
  if (yqh_kw) {
    yqh_where.push('(p.yqh_title LIKE ? OR p.yqh_tag LIKE ? OR p.yqh_shop LIKE ? OR c.yqh_name LIKE ?)');
    const yqh_like = '%' + yqh_kw + '%';
    yqh_args.push(yqh_like, yqh_like, yqh_like, yqh_like);
  }
  const yqh_sortMap = {
    sales: 'p.yqh_sales_num DESC',
    priceAsc: 'p.yqh_price ASC',
    priceDesc: 'p.yqh_price DESC',
    default: 'p.yqh_id ASC'
  };
  const yqh_order = yqh_sortMap[yqh_req.query.sort] || yqh_sortMap.default;
  const yqh_sqlWhere = ' WHERE ' + yqh_where.join(' AND ');
  const yqh_countSql = 'SELECT COUNT(*) AS n FROM yqh_products p LEFT JOIN yqh_categories c ON c.yqh_id = p.yqh_category_id' + yqh_sqlWhere;
  const yqh_totalRow = await yqh_db.prepare(yqh_countSql).get(...yqh_args);
  const yqh_list = await yqh_db.prepare(yqh_baseSql + yqh_sqlWhere + ' ORDER BY ' + yqh_order + ' LIMIT ? OFFSET ?').all(...yqh_args, yqh_size, yqh_offset);
  return yqh_ok(yqh_res, { total: yqh_totalRow.n, page: yqh_page, size: yqh_size, kw: yqh_kw, list: yqh_list });
}));

yqh_router.get('/hot', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const yqh_limit = Math.min(20, Math.max(1, parseInt(yqh_req.query.limit, 10) || 8));
  const yqh_list = await yqh_db.prepare(yqh_baseSql + ' WHERE p.yqh_status = 1 ORDER BY p.yqh_sales_num DESC LIMIT ?').all(yqh_limit);
  return yqh_ok(yqh_res, yqh_list);
}));

module.exports = yqh_router;
