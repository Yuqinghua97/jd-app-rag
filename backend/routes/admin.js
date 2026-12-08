/* ==============================================================================
   京东 APP 仿站 —— 后端模块 backend/routes/admin.js
   作者：于清华   学号：24002120419   时间：2026-12-08
   ============================================================================== */

/* 后台管理接口（全部需要登录 + 管理员角色）
 * 实体：商品 yu_products / 分类 yu_categories / 用户 yu_users
 * 每个实体均支持 列表、搜索、分页、新增、编辑、删除
 * GET /api/admin/overview 仪表盘统计（真实数据）
 */
const router = require('express').Router();
const { db, hashPassword } = require('../db');
const { ok, fail } = require('../utils/response');
const { authRequired, adminRequired, publicUser } = require('../utils/auth');

router.use(authRequired, adminRequired);

/* ---------------- 仪表盘 ---------------- */
router.get('/overview', (req, res) => {
  const one = sql => db.prepare(sql).get();
  const productCount = one('SELECT COUNT(*) AS n FROM yu_products').n;
  const categoryCount = one('SELECT COUNT(*) AS n FROM yu_categories').n;
  const userCount = one('SELECT COUNT(*) AS n FROM yu_users').n;
  const orderCount = one('SELECT COUNT(*) AS n FROM yu_orders').n;
  const saleAmount = one('SELECT IFNULL(SUM(amount),0) AS n FROM yu_orders').n;

  const days = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000);
    days.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'));
  }
  const grouped = db.prepare(`SELECT substr(created_at,1,10) AS d, COUNT(*) AS orders, IFNULL(SUM(amount),0) AS amount
    FROM yu_orders GROUP BY substr(created_at,1,10)`).all();
  const series = days.map(d => {
    const hit = grouped.find(x => x.d === d);
    return { date: d, orders: hit ? hit.orders : 0, amount: hit ? Number(hit.amount.toFixed(2)) : 0 };
  });

  const categoryDist = db.prepare(`SELECT c.id, c.name, COUNT(p.id) AS value
    FROM yu_categories c LEFT JOIN yu_products p ON p.category_id = c.id
    GROUP BY c.id ORDER BY c.sort`).all();

  return ok(res, {
    productCount, categoryCount, userCount, orderCount,
    saleAmount: Number(Number(saleAmount).toFixed(2)),
    series, categoryDist
  });
});

/* ---------------- 商品管理 ---------------- */
router.get('/products', (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const size = Math.min(50, Math.max(10, parseInt(req.query.size, 10) || 10));
  const kw = String(req.query.kw || '').trim();
  const where = [];
  const args = [];
  if (kw) { where.push('(p.title LIKE ? OR p.tag LIKE ? OR p.shop LIKE ? OR c.name LIKE ?)'); const like = '%' + kw + '%'; args.push(like, like, like, like); }
  const sqlWhere = where.length ? ' WHERE ' + where.join(' AND ') : '';
  const total = db.prepare('SELECT COUNT(*) AS n FROM yu_products p LEFT JOIN yu_categories c ON c.id = p.category_id' + sqlWhere).get(...args).n;
  const list = db.prepare(`SELECT p.id, p.title, p.price, p.origin_price AS origin, p.sales, p.img, p.tag, p.shop,
    p.category_id AS categoryId, p.stock, p.status, p.description, c.name AS cat
    FROM yu_products p LEFT JOIN yu_categories c ON c.id = p.category_id` + sqlWhere + ' ORDER BY p.id ASC LIMIT ? OFFSET ?')
    .all(...args, size, (page - 1) * size);
  return ok(res, { total, page, size, list });
});

router.post('/products', (req, res) => {
  const b = req.body || {};
  if (!b.title) return fail(res, 4301, '商品名称不能为空');
  if (!(Number(b.price) > 0)) return fail(res, 4302, '商品价格必须大于 0');
  const info = db.prepare(`INSERT INTO yu_products (title, price, origin_price, sales, sales_num, img, tag, shop, category_id, stock, status, description)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    b.title, Number(b.price), Number(b.origin) || Number(b.price), b.sales || '0', b.salesNum || 0,
    b.img || 'holder', b.tag || '自营', b.shop || '京东自营', Number(b.categoryId) || null,
    Number(b.stock) || 999, b.status == null ? 1 : Number(b.status), b.description || b.title);
  return ok(res, { id: info.lastInsertRowid }, '新增成功');
});

router.put('/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const old = db.prepare('SELECT * FROM yu_products WHERE id = ?').get(id);
  if (!old) return fail(res, 4303, '商品不存在');
  const b = req.body || {};
  if (!b.title) return fail(res, 4301, '商品名称不能为空');
  if (!(Number(b.price) > 0)) return fail(res, 4302, '商品价格必须大于 0');
  db.prepare(`UPDATE yu_products SET title=?, price=?, origin_price=?, sales=?, img=?, tag=?, shop=?, category_id=?, stock=?, status=?, description=? WHERE id=?`)
    .run(b.title, Number(b.price), Number(b.origin) || Number(b.price), b.sales || old.sales, b.img || old.img,
      b.tag || old.tag, b.shop || old.shop, Number(b.categoryId) || old.category_id,
      Number(b.stock) || old.stock, b.status == null ? old.status : Number(b.status),
      b.description || old.description, id);
  return ok(res, null, '修改成功');
});

router.delete('/products/:id', (req, res) => {
  const info = db.prepare('DELETE FROM yu_products WHERE id = ?').run(Number(req.params.id));
  if (!info.changes) return fail(res, 4303, '商品不存在');
  return ok(res, null, '删除成功');
});

/* ---------------- 分类管理 ---------------- */
router.get('/categories', (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const size = Math.min(50, Math.max(10, parseInt(req.query.size, 10) || 10));
  const kw = String(req.query.kw || '').trim();
  const where = [];
  const args = [];
  if (kw) { where.push('(c.name LIKE ? OR c.description LIKE ?)'); args.push('%' + kw + '%', '%' + kw + '%'); }
  const sqlWhere = where.length ? ' WHERE ' + where.join(' AND ') : '';
  const total = db.prepare('SELECT COUNT(*) AS n FROM yu_categories c' + sqlWhere).get(...args).n;
  const list = db.prepare(`SELECT c.id, c.name, c.icon, c.description AS "desc", c.sort,
    (SELECT COUNT(*) FROM yu_products p WHERE p.category_id = c.id) AS productCount
    FROM yu_categories c` + sqlWhere + ' ORDER BY c.sort ASC, c.id ASC LIMIT ? OFFSET ?')
    .all(...args, size, (page - 1) * size);
  return ok(res, { total, page, size, list });
});

router.post('/categories', (req, res) => {
  const b = req.body || {};
  if (!b.name) return fail(res, 4311, '分类名称不能为空');
  const info = db.prepare('INSERT INTO yu_categories (name, icon, description, sort) VALUES (?,?,?,?)')
    .run(b.name, b.icon || 'cube', b.desc || b.description || '', Number(b.sort) || 0);
  return ok(res, { id: info.lastInsertRowid }, '新增成功');
});

router.put('/categories/:id', (req, res) => {
  const id = Number(req.params.id);
  const old = db.prepare('SELECT * FROM yu_categories WHERE id = ?').get(id);
  if (!old) return fail(res, 4312, '分类不存在');
  const b = req.body || {};
  if (!b.name) return fail(res, 4311, '分类名称不能为空');
  db.prepare('UPDATE yu_categories SET name=?, icon=?, description=?, sort=? WHERE id=?')
    .run(b.name, b.icon || old.icon, b.desc || b.description || old.description, Number(b.sort) || old.sort, id);
  return ok(res, null, '修改成功');
});

router.delete('/categories/:id', (req, res) => {
  const id = Number(req.params.id);
  const n = db.prepare('SELECT COUNT(*) AS n FROM yu_products WHERE category_id = ?').get(id).n;
  if (n > 0) return fail(res, 4313, '该分类下仍有 ' + n + ' 件商品，不能删除');
  const info = db.prepare('DELETE FROM yu_categories WHERE id = ?').run(id);
  if (!info.changes) return fail(res, 4312, '分类不存在');
  return ok(res, null, '删除成功');
});

/* ---------------- 用户管理 ---------------- */
router.get('/users', (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const size = Math.min(50, Math.max(10, parseInt(req.query.size, 10) || 10));
  const kw = String(req.query.kw || '').trim();
  const where = [];
  const args = [];
  if (kw) { where.push('(username LIKE ? OR phone LIKE ? OR nickname LIKE ?)'); const like = '%' + kw + '%'; args.push(like, like, like); }
  const sqlWhere = where.length ? ' WHERE ' + where.join(' AND ') : '';
  const total = db.prepare('SELECT COUNT(*) AS n FROM yu_users' + sqlWhere).get(...args).n;
  const rows = db.prepare(`SELECT id, username, phone, nickname, role, created_at AS createdAt
    FROM yu_users` + sqlWhere + ' ORDER BY id ASC LIMIT ? OFFSET ?').all(...args, size, (page - 1) * size);
  return ok(res, { total, page, size, list: rows.map(publicUser) });
});

router.post('/users', (req, res) => {
  const b = req.body || {};
  if (!b.username || !b.phone) return fail(res, 4321, '用户名和手机号不能为空');
  if (String(b.password || '').length < 6) return fail(res, 4322, '密码至少 6 位');
  const dup = db.prepare('SELECT id FROM yu_users WHERE username = ? OR phone = ?').get(b.username, b.phone);
  if (dup) return fail(res, 4323, '用户名或手机号已存在');
  const pwd = hashPassword(b.password);
  const info = db.prepare('INSERT INTO yu_users (username, phone, password_hash, salt, nickname, role) VALUES (?,?,?,?,?,?)')
    .run(b.username, b.phone, pwd.hash, pwd.salt, b.nickname || b.username, b.role === 'admin' ? 'admin' : 'user');
  return ok(res, { id: info.lastInsertRowid }, '新增成功');
});

router.put('/users/:id', (req, res) => {
  const id = Number(req.params.id);
  const old = db.prepare('SELECT * FROM yu_users WHERE id = ?').get(id);
  if (!old) return fail(res, 4324, '用户不存在');
  const b = req.body || {};
  db.prepare('UPDATE yu_users SET nickname=?, phone=?, role=? WHERE id=?')
    .run(b.nickname || old.nickname, b.phone || old.phone, b.role === 'admin' ? 'admin' : (b.role || old.role), id);
  if (b.password) {
    const pwd = hashPassword(b.password);
    db.prepare('UPDATE yu_users SET password_hash=?, salt=? WHERE id=?').run(pwd.hash, pwd.salt, id);
  }
  return ok(res, null, '修改成功');
});

router.delete('/users/:id', (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) return fail(res, 4325, '不能删除当前登录的管理员账号');
  const info = db.prepare('DELETE FROM yu_users WHERE id = ?').run(id);
  if (!info.changes) return fail(res, 4324, '用户不存在');
  db.prepare('DELETE FROM yu_tokens WHERE user_id = ?').run(id);
  return ok(res, null, '删除成功');
});

module.exports = router;
