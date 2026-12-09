/*
 * 姓名：于清华 | 学号：24002120419 | 时间：2026-12-09 | 大模型：Kimi-K3.1-Pro
 * 后台接口：仪表盘及商品、分类、用户的分页查询和增删改。
 */
const yqh_router = require('express').Router();
const { db: yqh_db, hashPassword: yqh_hashPassword } = require('../db');
const { ok: yqh_ok, fail: yqh_fail, asyncRoute: yqh_asyncRoute } = require('../utils/response');
const {
  authRequired: yqh_authRequired,
  adminRequired: yqh_adminRequired,
  publicUser: yqh_publicUser
} = require('../utils/auth');

yqh_router.use(yqh_authRequired, yqh_adminRequired);

yqh_router.get('/overview', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const yqh_one = async yqh_sql => (await yqh_db.prepare(yqh_sql).get()).n;
  const [yqh_productCount, yqh_categoryCount, yqh_userCount, yqh_orderCount, yqh_saleAmount] = await Promise.all([
    yqh_one('SELECT COUNT(*) AS n FROM yqh_products'),
    yqh_one('SELECT COUNT(*) AS n FROM yqh_categories'),
    yqh_one('SELECT COUNT(*) AS n FROM yqh_users'),
    yqh_one('SELECT COUNT(*) AS n FROM yqh_orders'),
    yqh_one('SELECT IFNULL(SUM(yqh_amount),0) AS n FROM yqh_orders')
  ]);
  const yqh_days = [];
  const yqh_today = new Date();
  for (let yqh_index = 6; yqh_index >= 0; yqh_index--) {
    const yqh_day = new Date(yqh_today.getTime() - yqh_index * 86400000);
    yqh_days.push(yqh_day.getFullYear() + '-' + String(yqh_day.getMonth() + 1).padStart(2, '0') + '-' + String(yqh_day.getDate()).padStart(2, '0'));
  }
  const yqh_grouped = await yqh_db.prepare(`SELECT DATE_FORMAT(yqh_created_at,'%Y-%m-%d') AS d,
    COUNT(*) AS orders, IFNULL(SUM(yqh_amount),0) AS amount FROM yqh_orders
    GROUP BY DATE_FORMAT(yqh_created_at,'%Y-%m-%d')`).all();
  const yqh_series = yqh_days.map(yqh_date => {
    const yqh_hit = yqh_grouped.find(yqh_row => yqh_row.d === yqh_date);
    return { date: yqh_date, orders: yqh_hit ? yqh_hit.orders : 0, amount: yqh_hit ? Number(Number(yqh_hit.amount).toFixed(2)) : 0 };
  });
  const yqh_categoryDist = await yqh_db.prepare(`SELECT c.yqh_id AS id, c.yqh_name AS name, COUNT(p.yqh_id) AS value
    FROM yqh_categories c LEFT JOIN yqh_products p ON p.yqh_category_id = c.yqh_id
    GROUP BY c.yqh_id, c.yqh_name, c.yqh_sort ORDER BY c.yqh_sort`).all();
  return yqh_ok(yqh_res, {
    productCount: yqh_productCount,
    categoryCount: yqh_categoryCount,
    userCount: yqh_userCount,
    orderCount: yqh_orderCount,
    saleAmount: Number(Number(yqh_saleAmount).toFixed(2)),
    series: yqh_series,
    categoryDist: yqh_categoryDist
  });
}));

yqh_router.get('/products', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const yqh_page = Math.max(1, parseInt(yqh_req.query.page, 10) || 1);
  const yqh_size = Math.min(50, Math.max(10, parseInt(yqh_req.query.size, 10) || 10));
  const yqh_kw = String(yqh_req.query.kw || '').trim();
  const yqh_where = [];
  const yqh_args = [];
  if (yqh_kw) {
    yqh_where.push('(p.yqh_title LIKE ? OR p.yqh_tag LIKE ? OR p.yqh_shop LIKE ? OR c.yqh_name LIKE ?)');
    const yqh_like = '%' + yqh_kw + '%';
    yqh_args.push(yqh_like, yqh_like, yqh_like, yqh_like);
  }
  const yqh_sqlWhere = yqh_where.length ? ' WHERE ' + yqh_where.join(' AND ') : '';
  const yqh_totalRow = await yqh_db.prepare(`SELECT COUNT(*) AS n FROM yqh_products p
    LEFT JOIN yqh_categories c ON c.yqh_id = p.yqh_category_id` + yqh_sqlWhere).get(...yqh_args);
  const yqh_list = await yqh_db.prepare(`SELECT p.yqh_id AS id, p.yqh_title AS title, p.yqh_price AS price,
    p.yqh_origin_price AS origin, p.yqh_sales AS sales, p.yqh_img AS img, p.yqh_tag AS tag, p.yqh_shop AS shop,
    p.yqh_category_id AS categoryId, p.yqh_stock AS stock, p.yqh_status AS status,
    p.yqh_description AS description, c.yqh_name AS cat
    FROM yqh_products p LEFT JOIN yqh_categories c ON c.yqh_id = p.yqh_category_id` + yqh_sqlWhere +
    ' ORDER BY p.yqh_id ASC LIMIT ? OFFSET ?').all(...yqh_args, yqh_size, (yqh_page - 1) * yqh_size);
  return yqh_ok(yqh_res, { total: yqh_totalRow.n, page: yqh_page, size: yqh_size, list: yqh_list });
}));

yqh_router.post('/products', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const yqh_body = yqh_req.body || {};
  if (!yqh_body.title) return yqh_fail(yqh_res, 4301, '商品名称不能为空');
  if (!(Number(yqh_body.price) > 0)) return yqh_fail(yqh_res, 4302, '商品价格必须大于 0');
  const yqh_info = await yqh_db.prepare(`INSERT INTO yqh_products
    (yqh_title,yqh_price,yqh_origin_price,yqh_sales,yqh_sales_num,yqh_img,yqh_tag,yqh_shop,yqh_category_id,yqh_stock,yqh_status,yqh_description)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(yqh_body.title, Number(yqh_body.price),
    Number(yqh_body.origin) || Number(yqh_body.price), yqh_body.sales || '0', yqh_body.salesNum || 0,
    yqh_body.img || 'holder', yqh_body.tag || '自营', yqh_body.shop || '京东自营',
    Number(yqh_body.categoryId) || null, Number(yqh_body.stock) || 999,
    yqh_body.status == null ? 1 : Number(yqh_body.status), yqh_body.description || yqh_body.title);
  return yqh_ok(yqh_res, { id: yqh_info.lastInsertRowid }, '新增成功');
}));

yqh_router.put('/products/:id', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const yqh_id = Number(yqh_req.params.id);
  const yqh_old = await yqh_db.prepare('SELECT * FROM yqh_products WHERE yqh_id = ?').get(yqh_id);
  if (!yqh_old) return yqh_fail(yqh_res, 4303, '商品不存在');
  const yqh_body = yqh_req.body || {};
  if (!yqh_body.title) return yqh_fail(yqh_res, 4301, '商品名称不能为空');
  if (!(Number(yqh_body.price) > 0)) return yqh_fail(yqh_res, 4302, '商品价格必须大于 0');
  await yqh_db.prepare(`UPDATE yqh_products SET yqh_title=?,yqh_price=?,yqh_origin_price=?,yqh_sales=?,
    yqh_img=?,yqh_tag=?,yqh_shop=?,yqh_category_id=?,yqh_stock=?,yqh_status=?,yqh_description=? WHERE yqh_id=?`)
    .run(yqh_body.title, Number(yqh_body.price), Number(yqh_body.origin) || Number(yqh_body.price),
      yqh_body.sales || yqh_old.sales, yqh_body.img || yqh_old.img, yqh_body.tag || yqh_old.tag,
      yqh_body.shop || yqh_old.shop, Number(yqh_body.categoryId) || yqh_old.category_id,
      Number(yqh_body.stock) || yqh_old.stock, yqh_body.status == null ? yqh_old.status : Number(yqh_body.status),
      yqh_body.description || yqh_old.description, yqh_id);
  return yqh_ok(yqh_res, null, '修改成功');
}));

yqh_router.delete('/products/:id', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const yqh_info = await yqh_db.prepare('DELETE FROM yqh_products WHERE yqh_id = ?').run(Number(yqh_req.params.id));
  if (!yqh_info.changes) return yqh_fail(yqh_res, 4303, '商品不存在');
  return yqh_ok(yqh_res, null, '删除成功');
}));

yqh_router.get('/categories', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const yqh_page = Math.max(1, parseInt(yqh_req.query.page, 10) || 1);
  const yqh_size = Math.min(50, Math.max(10, parseInt(yqh_req.query.size, 10) || 10));
  const yqh_kw = String(yqh_req.query.kw || '').trim();
  const yqh_where = [];
  const yqh_args = [];
  if (yqh_kw) {
    yqh_where.push('(c.yqh_name LIKE ? OR c.yqh_description LIKE ?)');
    yqh_args.push('%' + yqh_kw + '%', '%' + yqh_kw + '%');
  }
  const yqh_sqlWhere = yqh_where.length ? ' WHERE ' + yqh_where.join(' AND ') : '';
  const yqh_totalRow = await yqh_db.prepare('SELECT COUNT(*) AS n FROM yqh_categories c' + yqh_sqlWhere).get(...yqh_args);
  const yqh_list = await yqh_db.prepare(`SELECT c.yqh_id AS id, c.yqh_name AS name, c.yqh_icon AS icon,
    c.yqh_description AS \`desc\`, c.yqh_sort AS sort,
    (SELECT COUNT(*) FROM yqh_products p WHERE p.yqh_category_id = c.yqh_id) AS productCount
    FROM yqh_categories c` + yqh_sqlWhere + ' ORDER BY c.yqh_sort ASC, c.yqh_id ASC LIMIT ? OFFSET ?')
    .all(...yqh_args, yqh_size, (yqh_page - 1) * yqh_size);
  return yqh_ok(yqh_res, { total: yqh_totalRow.n, page: yqh_page, size: yqh_size, list: yqh_list });
}));

yqh_router.post('/categories', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const yqh_body = yqh_req.body || {};
  if (!yqh_body.name) return yqh_fail(yqh_res, 4311, '分类名称不能为空');
  const yqh_info = await yqh_db.prepare('INSERT INTO yqh_categories (yqh_name,yqh_icon,yqh_description,yqh_sort) VALUES (?,?,?,?)')
    .run(yqh_body.name, yqh_body.icon || 'cube', yqh_body.desc || yqh_body.description || '', Number(yqh_body.sort) || 0);
  return yqh_ok(yqh_res, { id: yqh_info.lastInsertRowid }, '新增成功');
}));

yqh_router.put('/categories/:id', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const yqh_id = Number(yqh_req.params.id);
  const yqh_old = await yqh_db.prepare('SELECT * FROM yqh_categories WHERE yqh_id = ?').get(yqh_id);
  if (!yqh_old) return yqh_fail(yqh_res, 4312, '分类不存在');
  const yqh_body = yqh_req.body || {};
  if (!yqh_body.name) return yqh_fail(yqh_res, 4311, '分类名称不能为空');
  await yqh_db.prepare('UPDATE yqh_categories SET yqh_name=?,yqh_icon=?,yqh_description=?,yqh_sort=? WHERE yqh_id=?')
    .run(yqh_body.name, yqh_body.icon || yqh_old.icon, yqh_body.desc || yqh_body.description || yqh_old.description,
      Number(yqh_body.sort) || yqh_old.sort, yqh_id);
  return yqh_ok(yqh_res, null, '修改成功');
}));

yqh_router.delete('/categories/:id', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const yqh_id = Number(yqh_req.params.id);
  const yqh_row = await yqh_db.prepare('SELECT COUNT(*) AS n FROM yqh_products WHERE yqh_category_id = ?').get(yqh_id);
  if (yqh_row.n > 0) return yqh_fail(yqh_res, 4313, '该分类下仍有 ' + yqh_row.n + ' 件商品，不能删除');
  const yqh_info = await yqh_db.prepare('DELETE FROM yqh_categories WHERE yqh_id = ?').run(yqh_id);
  if (!yqh_info.changes) return yqh_fail(yqh_res, 4312, '分类不存在');
  return yqh_ok(yqh_res, null, '删除成功');
}));

yqh_router.get('/users', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const yqh_page = Math.max(1, parseInt(yqh_req.query.page, 10) || 1);
  const yqh_size = Math.min(50, Math.max(10, parseInt(yqh_req.query.size, 10) || 10));
  const yqh_kw = String(yqh_req.query.kw || '').trim();
  const yqh_where = [];
  const yqh_args = [];
  if (yqh_kw) {
    yqh_where.push('(yqh_username LIKE ? OR yqh_phone LIKE ? OR yqh_nickname LIKE ?)');
    const yqh_like = '%' + yqh_kw + '%';
    yqh_args.push(yqh_like, yqh_like, yqh_like);
  }
  const yqh_sqlWhere = yqh_where.length ? ' WHERE ' + yqh_where.join(' AND ') : '';
  const yqh_totalRow = await yqh_db.prepare('SELECT COUNT(*) AS n FROM yqh_users' + yqh_sqlWhere).get(...yqh_args);
  const yqh_rows = await yqh_db.prepare(`SELECT yqh_id AS id, yqh_username AS username, yqh_phone AS phone,
    yqh_nickname AS nickname, yqh_role AS role, yqh_created_at AS createdAt FROM yqh_users` + yqh_sqlWhere +
    ' ORDER BY yqh_id ASC LIMIT ? OFFSET ?').all(...yqh_args, yqh_size, (yqh_page - 1) * yqh_size);
  return yqh_ok(yqh_res, { total: yqh_totalRow.n, page: yqh_page, size: yqh_size, list: yqh_rows.map(yqh_publicUser) });
}));

yqh_router.post('/users', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const yqh_body = yqh_req.body || {};
  if (!yqh_body.username || !yqh_body.phone) return yqh_fail(yqh_res, 4321, '用户名和手机号不能为空');
  if (String(yqh_body.password || '').length < 6) return yqh_fail(yqh_res, 4322, '密码至少 6 位');
  const yqh_duplicate = await yqh_db.prepare('SELECT yqh_id FROM yqh_users WHERE yqh_username = ? OR yqh_phone = ?').get(yqh_body.username, yqh_body.phone);
  if (yqh_duplicate) return yqh_fail(yqh_res, 4323, '用户名或手机号已存在');
  const yqh_pwd = yqh_hashPassword(yqh_body.password);
  const yqh_info = await yqh_db.prepare(`INSERT INTO yqh_users
    (yqh_username,yqh_phone,yqh_password_hash,yqh_salt,yqh_nickname,yqh_role) VALUES (?,?,?,?,?,?)`)
    .run(yqh_body.username, yqh_body.phone, yqh_pwd.hash, yqh_pwd.salt, yqh_body.nickname || yqh_body.username,
      yqh_body.role === 'admin' ? 'admin' : 'user');
  return yqh_ok(yqh_res, { id: yqh_info.lastInsertRowid }, '新增成功');
}));

yqh_router.put('/users/:id', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const yqh_id = Number(yqh_req.params.id);
  const yqh_old = await yqh_db.prepare('SELECT * FROM yqh_users WHERE yqh_id = ?').get(yqh_id);
  if (!yqh_old) return yqh_fail(yqh_res, 4324, '用户不存在');
  const yqh_body = yqh_req.body || {};
  await yqh_db.prepare('UPDATE yqh_users SET yqh_nickname=?,yqh_phone=?,yqh_role=? WHERE yqh_id=?')
    .run(yqh_body.nickname || yqh_old.nickname, yqh_body.phone || yqh_old.phone,
      yqh_body.role === 'admin' ? 'admin' : (yqh_body.role || yqh_old.role), yqh_id);
  if (yqh_body.password) {
    const yqh_pwd = yqh_hashPassword(yqh_body.password);
    await yqh_db.prepare('UPDATE yqh_users SET yqh_password_hash=?,yqh_salt=? WHERE yqh_id=?').run(yqh_pwd.hash, yqh_pwd.salt, yqh_id);
  }
  return yqh_ok(yqh_res, null, '修改成功');
}));

yqh_router.delete('/users/:id', yqh_asyncRoute(async (yqh_req, yqh_res) => {
  const yqh_id = Number(yqh_req.params.id);
  if (yqh_id === yqh_req.user.id) return yqh_fail(yqh_res, 4325, '不能删除当前登录的管理员账号');
  const yqh_info = await yqh_db.prepare('DELETE FROM yqh_users WHERE yqh_id = ?').run(yqh_id);
  if (!yqh_info.changes) return yqh_fail(yqh_res, 4324, '用户不存在');
  return yqh_ok(yqh_res, null, '删除成功');
}));

module.exports = yqh_router;
