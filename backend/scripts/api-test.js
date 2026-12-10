/* ==============================================================================
   京东 APP 仿站 —— 接口自测脚本 backend/scripts/api-test.js
   作者：于清华   学号：24002120419   时间：2026-12-08
   作用：逐个调用前台 / 认证 / 后台接口，校验统一响应，输出结果 JSON 与 HTML 报告
   用法：先启动后端（npm start），再执行 node scripts/api-test.js
   ============================================================================== */
const fs = require('fs');
const path = require('path');

const BASE = process.env.API_BASE || 'http://localhost:8419';
const results = [];

async function call(method, p, opt) {
  const o = opt || {};
  const headers = {};
  let body;
  if (o.form) {
    body = o.form;
  } else if (o.body) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(o.body);
  }
  if (o.token) headers['Authorization'] = 'Bearer ' + o.token;
  const res = await fetch(BASE + p, {
    method: method,
    headers: headers,
    body: body
  });
  const text = await res.text();
  let responseBody;
  try { responseBody = JSON.parse(text); } catch (e) { responseBody = text; }
  return {
    status: res.status,
    body: responseBody,
    requestBody: o.body || o.requestBody || null,
    token: o.token || '',
    contentType: res.headers.get('content-type') || ''
  };
}

function pick(obj, keys) {
  const o = {};
  keys.forEach(function (k) { o[k] = obj ? obj[k] : undefined; });
  return o;
}

function check(name, method, p, r, expect) {
  const okFlag = !!expect(r);
  results.push({
    name: name,
    method: method,
    path: p,
    requestBody: r.requestBody,
    auth: r.token ? 'Bearer ' + r.token.slice(0, 8) + '…' : '无',
    status: r.status,
    response: r.body,
    pass: okFlag
  });
  console.log((okFlag ? 'PASS ' : 'FAIL ') + method + ' ' + p + '  ->  HTTP ' + r.status);
  return r;
}

(async function main() {
  const stamp = Date.now();
  const tempUser = 'uitest' + String(stamp).slice(-6);
  const tempPhone = '137' + String(stamp).slice(-8);
  const tempAdminUser = 'admtest' + String(stamp).slice(-6);
  const tempAdminPhone = '138' + String(stamp).slice(-8);
  let adminToken = '';
  let tempProductId = null;
  let tempRegisteredUserId = null;
  let tempCategoryId = null;
  let tempAdminUserId = null;
  let tempSessionId = null;
  let tempDocumentId = null;

  async function cleanup(id, p, token) {
    if (!id) return;
    try {
      const r = await call('DELETE', p, { token: token });
      if (!r.body || r.body.code !== 0) console.warn('WARN 清理失败：' + p);
    } catch (e) {
      console.warn('WARN 清理异常：' + p + '，' + e.message);
    }
  }

  try {
    /* ---------- 1. 前台公开接口 ---------- */
    check('健康检查', 'GET', '/api/health',
      await call('GET', '/api/health'),
      function (r) { return r.status === 200 && r.body.code === 0 && r.body.data.database; });

    check('商品列表（分页）', 'GET', '/api/products/list?page=1&size=10',
      await call('GET', '/api/products/list?page=1&size=10'),
      function (r) { return r.body.code === 0 && r.body.data.total > 0 && r.body.data.list.length <= 10; });

    check('商品详情（按 id）', 'GET', '/api/products/detail?id=3',
      await call('GET', '/api/products/detail?id=3'),
      function (r) { return r.body.code === 0 && Number(r.body.data.id) === 3; });

    check('商品搜索（关键词 + 分页）', 'GET', '/api/products/search?kw=纸&page=1&size=5',
      await call('GET', '/api/products/search?kw=' + encodeURIComponent('纸') + '&page=1&size=5'),
      function (r) { return r.body.code === 0 && Array.isArray(r.body.data.list); });

    check('推荐商品', 'GET', '/api/products/hot?limit=4',
      await call('GET', '/api/products/hot?limit=4'),
      function (r) { return r.body.code === 0 && r.body.data.length > 0; });

    check('分类列表', 'GET', '/api/categories/list',
      await call('GET', '/api/categories/list'),
      function (r) { return r.body.code === 0 && r.body.data.length > 0; });

    /* ---------- 2. 认证与鉴权 ---------- */
    const login = check('管理员登录', 'POST', '/api/auth/login',
      await call('POST', '/api/auth/login', { body: { account: 'admin', password: 'admin123' } }),
      function (r) { return r.body.code === 0 && !!r.body.data.token; });
    adminToken = login.body.data && login.body.data.token;

    check('当前登录用户', 'GET', '/api/auth/me',
      await call('GET', '/api/auth/me', { token: adminToken }),
      function (r) { return r.body.code === 0 && r.body.data.role === 'admin'; });

    check('未登录访问后台（应 401）', 'GET', '/api/admin/overview',
      await call('GET', '/api/admin/overview'),
      function (r) { return r.status === 401 && r.body.code === 401; });

    check('仪表盘统计', 'GET', '/api/admin/overview',
      await call('GET', '/api/admin/overview', { token: adminToken }),
      function (r) { return r.body.code === 0 && Array.isArray(r.body.data.series); });

    check('后台商品列表（搜索 + 分页）', 'GET', '/api/admin/products?page=1&size=10&kw=纸',
      await call('GET', '/api/admin/products?page=1&size=10&kw=' + encodeURIComponent('纸'), { token: adminToken }),
      function (r) { return r.body.code === 0 && r.body.data.size === 10; });

    /* ---------- 3. 后台商品增删改 ---------- */
    const createdProduct = check('新增商品', 'POST', '/api/admin/products',
      await call('POST', '/api/admin/products', {
        token: adminToken,
        body: { title: '接口测试临时商品', price: 9.9, origin: 19.9, categoryId: 1, stock: 10, description: '用于接口自动化测试' }
      }),
      function (r) { return r.body.code === 0 && r.body.data.id > 0; });
    tempProductId = createdProduct.body.data && createdProduct.body.data.id;

    check('修改商品 PUT /:id', 'PUT', '/api/admin/products/' + (tempProductId || 0),
      await call('PUT', '/api/admin/products/' + (tempProductId || 0), {
        token: adminToken,
        body: { title: '接口测试临时商品（已修改）', price: 19.9, origin: 29.9, categoryId: 1, stock: 20 }
      }),
      function (r) { return r.body.code === 0 && r.body.msg === '修改成功'; });

    const deletedProduct = check('删除商品 DELETE /:id', 'DELETE', '/api/admin/products/' + (tempProductId || 0),
      await call('DELETE', '/api/admin/products/' + (tempProductId || 0), { token: adminToken }),
      function (r) { return r.body.code === 0 && r.body.msg === '删除成功'; });
    if (deletedProduct.body.code === 0) tempProductId = null;

    /* ---------- 4. 注册与普通用户权限 ---------- */
    const reg = check('用户注册', 'POST', '/api/auth/register',
      await call('POST', '/api/auth/register', {
        body: { username: tempUser, phone: tempPhone, password: 'test123456', nickname: '接口测试用户' }
      }),
      function (r) { return r.body.code === 0 && !!r.body.data.token; });
    const userToken = reg.body.data && reg.body.data.token;
    tempRegisteredUserId = reg.body.data && reg.body.data.user && reg.body.data.user.id;

    check('普通用户访问后台（应 403）', 'GET', '/api/admin/overview',
      await call('GET', '/api/admin/overview', { token: userToken }),
      function (r) { return r.status === 403 && r.body.code === 403; });

    const deletedRegisteredUser = check('删除注册测试用户', 'DELETE', '/api/admin/users/' + (tempRegisteredUserId || 0),
      await call('DELETE', '/api/admin/users/' + (tempRegisteredUserId || 0), { token: adminToken }),
      function (r) { return r.body.code === 0; });
    if (deletedRegisteredUser.body.code === 0) tempRegisteredUserId = null;

    /* ---------- 5. 后台分类完整 CRUD ---------- */
    check('后台分类列表（搜索 + 分页）', 'GET', '/api/admin/categories?page=1&size=10&kw=手机',
      await call('GET', '/api/admin/categories?page=1&size=10&kw=' + encodeURIComponent('手机'), { token: adminToken }),
      function (r) { return r.body.code === 0 && r.body.data.size === 10 && Array.isArray(r.body.data.list); });

    const createdCategory = check('新增分类', 'POST', '/api/admin/categories',
      await call('POST', '/api/admin/categories', {
        token: adminToken,
        body: { name: '接口测试临时分类' + stamp, icon: 'cube', desc: '用于分类 CRUD 自动化测试', sort: 99 }
      }),
      function (r) { return r.body.code === 0 && r.body.data.id > 0; });
    tempCategoryId = createdCategory.body.data && createdCategory.body.data.id;

    check('修改分类 PUT /:id', 'PUT', '/api/admin/categories/' + (tempCategoryId || 0),
      await call('PUT', '/api/admin/categories/' + (tempCategoryId || 0), {
        token: adminToken,
        body: { name: '接口测试临时分类（已修改）', icon: 'book', desc: '分类修改测试', sort: 100 }
      }),
      function (r) { return r.body.code === 0 && r.body.msg === '修改成功'; });

    const deletedCategory = check('删除分类 DELETE /:id', 'DELETE', '/api/admin/categories/' + (tempCategoryId || 0),
      await call('DELETE', '/api/admin/categories/' + (tempCategoryId || 0), { token: adminToken }),
      function (r) { return r.body.code === 0 && r.body.msg === '删除成功'; });
    if (deletedCategory.body.code === 0) tempCategoryId = null;

    /* ---------- 6. 后台用户完整 CRUD ---------- */
    check('后台用户列表（搜索 + 分页）', 'GET', '/api/admin/users?page=1&size=10&kw=admin',
      await call('GET', '/api/admin/users?page=1&size=10&kw=admin', { token: adminToken }),
      function (r) { return r.body.code === 0 && r.body.data.size === 10 && Array.isArray(r.body.data.list); });

    const createdAdminUser = check('后台新增用户', 'POST', '/api/admin/users',
      await call('POST', '/api/admin/users', {
        token: adminToken,
        body: { username: tempAdminUser, phone: tempAdminPhone, password: 'test123456', nickname: '后台接口测试用户', role: 'user' }
      }),
      function (r) { return r.body.code === 0 && r.body.data.id > 0; });
    tempAdminUserId = createdAdminUser.body.data && createdAdminUser.body.data.id;

    check('后台修改用户 PUT /:id', 'PUT', '/api/admin/users/' + (tempAdminUserId || 0),
      await call('PUT', '/api/admin/users/' + (tempAdminUserId || 0), {
        token: adminToken,
        body: { nickname: '后台接口测试用户（已修改）', phone: tempAdminPhone, password: 'test654321', role: 'user' }
      }),
      function (r) { return r.body.code === 0 && r.body.msg === '修改成功'; });

    const deletedAdminUser = check('后台删除用户 DELETE /:id', 'DELETE', '/api/admin/users/' + (tempAdminUserId || 0),
      await call('DELETE', '/api/admin/users/' + (tempAdminUserId || 0), { token: adminToken }),
      function (r) { return r.body.code === 0 && r.body.msg === '删除成功'; });
    if (deletedAdminUser.body.code === 0) tempAdminUserId = null;

    /* ---------- 7. 会话管理与 AI 非流式对话 ---------- */
    const createdSession = check('创建会话', 'POST', '/api/sessions',
      await call('POST', '/api/sessions', { body: { title: '接口自动化测试会话' } }),
      function (r) { return r.body.code === 0 && !!r.body.data.id; });
    tempSessionId = createdSession.body.data && createdSession.body.data.id;

    check('会话列表', 'GET', '/api/sessions',
      await call('GET', '/api/sessions'),
      function (r) {
        return r.body.code === 0 && Array.isArray(r.body.data) &&
          r.body.data.some(function (x) { return x.id === tempSessionId; });
      });

    check('AI 对话（非流式 + RAG 引用）', 'POST', '/api/ai/chat',
      await call('POST', '/api/ai/chat', {
        body: { sessionId: tempSessionId, message: '退货政策是什么', stream: false }
      }),
      function (r) {
        return r.body.code === 0 && r.body.data.sessionId === tempSessionId &&
          typeof r.body.data.content === 'string' && r.body.data.content.trim().length > 0 &&
          Array.isArray(r.body.data.citations);
      });

    check('会话历史消息', 'GET', '/api/sessions/' + (tempSessionId || 'missing') + '/messages',
      await call('GET', '/api/sessions/' + (tempSessionId || 'missing') + '/messages'),
      function (r) {
        return r.body.code === 0 && Array.isArray(r.body.data) && r.body.data.length >= 2 &&
          r.body.data.some(function (x) { return x.role === 'user'; }) &&
          r.body.data.some(function (x) { return x.role === 'assistant' && x.content; });
      });

    const deletedSession = check('删除会话 DELETE /:id', 'DELETE', '/api/sessions/' + (tempSessionId || 'missing'),
      await call('DELETE', '/api/sessions/' + (tempSessionId || 'missing')),
      function (r) { return r.body.code === 0 && r.body.msg === '删除成功'; });
    if (deletedSession.body.code === 0) tempSessionId = null;

    /* ---------- 8. 知识库上传、查询、统计与删除 ---------- */
    const kbFileName = 'api-test-' + stamp + '.txt';
    const kbContent = '接口自动化测试知识库。京东自营商品支持七天无理由退货，具体以商品页面说明为准。';
    const form = new FormData();
    form.append('file', new Blob([kbContent], { type: 'text/plain' }), kbFileName);
    const uploadedDocument = check('上传知识库 TXT 文件', 'POST', '/api/kb/upload',
      await call('POST', '/api/kb/upload', {
        form: form,
        requestBody: { file: kbFileName, content: kbContent }
      }),
      function (r) { return r.body.code === 0 && !!r.body.data.id && r.body.data.chunkCount > 0; });
    tempDocumentId = uploadedDocument.body.data && uploadedDocument.body.data.id;

    check('知识库文档列表', 'GET', '/api/kb/list',
      await call('GET', '/api/kb/list'),
      function (r) {
        return r.body.code === 0 && Array.isArray(r.body.data.documents) &&
          r.body.data.documents.some(function (x) { return x.id === tempDocumentId; });
      });

    check('知识库统计', 'GET', '/api/kb/stats',
      await call('GET', '/api/kb/stats'),
      function (r) {
        return r.body.code === 0 && Number.isInteger(r.body.data.documents) &&
          Number.isInteger(r.body.data.chunks) && r.body.data.documents > 0;
      });

    const deletedDocument = check('删除知识库文档 DELETE /:id', 'DELETE', '/api/kb/' + (tempDocumentId || 'missing'),
      await call('DELETE', '/api/kb/' + (tempDocumentId || 'missing')),
      function (r) { return r.body.code === 0 && r.body.msg === '删除成功'; });
    if (deletedDocument.body.code === 0) tempDocumentId = null;
  } finally {
    /* 失败时也尽量清理，避免临时数据影响下一次自测。 */
    await cleanup(tempDocumentId, '/api/kb/' + tempDocumentId);
    await cleanup(tempSessionId, '/api/sessions/' + tempSessionId);
    await cleanup(tempProductId, '/api/admin/products/' + tempProductId, adminToken);
    await cleanup(tempCategoryId, '/api/admin/categories/' + tempCategoryId, adminToken);
    await cleanup(tempAdminUserId, '/api/admin/users/' + tempAdminUserId, adminToken);
    await cleanup(tempRegisteredUserId, '/api/admin/users/' + tempRegisteredUserId, adminToken);
  }

  /* ---------- 9. 输出结果 ---------- */
  const passed = results.filter(function (x) { return x.pass; }).length;
  const summary = {
    title: '京东 APP 仿站 全接口自动化测试报告',
    author: '于清华', studentId: '24002120419',
    time: new Date().toLocaleString('zh-CN', { hour12: false }),
    base: BASE, total: results.length, passed: passed, failed: results.length - passed,
    cases: results
  };
  const jsonPath = path.join(__dirname, 'api-test-result.json');
  fs.writeFileSync(jsonPath, JSON.stringify(summary, null, 2), 'utf8');

  const docsDir = path.join(__dirname, '..', '..', 'docs');
  fs.mkdirSync(docsDir, { recursive: true });
  const parts = [
    ['api-test-report.html', summary.cases, '全部用例'],
    ['api-test-report-1.html', summary.cases.slice(0, 6), '前台公开接口'],
    ['api-test-report-2.html', summary.cases.slice(6, 12), '认证鉴权与后台查询'],
    ['api-test-report-3.html', summary.cases.slice(12), '后台 CRUD、AI、知识库与会话']
  ];
  parts.forEach(function (p) {
    fs.writeFileSync(path.join(docsDir, p[0]), renderHtml(summary, p[1], p[2]), 'utf8');
  });

  console.log('\n接口测试完成：' + passed + '/' + results.length + ' 通过');
  console.log('结果 JSON：' + jsonPath);
  console.log('HTML 报告：' + path.join(docsDir, 'api-test-report.html') + '（另含 3 个分节页，便于截图）');
  if (passed !== results.length) process.exitCode = 1;
})().catch(function (err) {
  console.error('接口测试执行失败：' + err.message);
  process.exit(1);
});

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function pretty(v) {
  if (v == null) return '（无）';
  if (typeof v === 'string') return v;
  return JSON.stringify(v, null, 2);
}

function renderHtml(s, cases, label) {
  const passCount = cases.filter(function (x) { return x.pass; }).length;
  const cards = cases.map(function (c, i) {
    const body = c.requestBody ? JSON.stringify(c.requestBody, null, 2) : '（无请求体）';
    return '' +
      '<section class="case ' + (c.pass ? 'pass' : 'fail') + '">' +
        '<header><span class="no">#' + String(i + 1).padStart(2, '0') + '</span>' +
        '<span class="name">' + esc(c.name) + '</span>' +
        '<span class="method m-' + c.method + '">' + c.method + '</span>' +
        '<span class="status">HTTP ' + c.status + '</span></header>' +
        '<div class="path">' + esc(c.path) + '</div>' +
        '<div class="grid">' +
          '<div><h4>请求</h4><div class="meta">Authorization: ' + esc(c.auth) + '</div>' +
          '<pre>' + esc(body) + '</pre></div>' +
          '<div><h4>响应</h4><div class="meta">Content-Type: application/json</div>' +
          '<pre>' + esc(pretty(c.response)) + '</pre></div>' +
        '</div>' +
      '</section>';
  }).join('\n');

  return '<!DOCTYPE html>\n<html lang="zh-CN">\n<head>\n<meta charset="UTF-8">\n' +
    '<title>接口测试报告 · 于清华 24002120419</title>\n' +
    '<style>\n' +
    'body{margin:0;background:#f4f5f7;color:#1f2329;font:14px/1.6 -apple-system,"Microsoft YaHei",sans-serif}\n' +
    '.wrap{max-width:1180px;margin:0 auto;padding:28px 24px 60px}\n' +
    'h1{font-size:22px;margin:0 0 6px}\n' +
    '.sub{color:#646a73;font-size:13px;margin-bottom:18px}\n' +
    '.stats{display:flex;gap:14px;margin-bottom:22px}\n' +
    '.stat{flex:1;background:#fff;border:1px solid #e5e6eb;border-radius:10px;padding:14px 16px}\n' +
    '.stat b{display:block;font-size:24px;line-height:1.2}\n' +
    '.stat span{color:#646a73;font-size:12px}\n' +
    '.stat.ok b{color:#1a9c5b}.stat.bad b{color:#d54941}\n' +
    '.case{background:#fff;border:1px solid #e5e6eb;border-radius:12px;padding:16px 18px;margin-bottom:14px;break-inside:avoid}\n' +
    '.case header{display:flex;align-items:center;gap:10px;flex-wrap:wrap}\n' +
    '.case .no{color:#9aa0a6;font-weight:700}\n' +
    '.case .name{font-weight:700;font-size:15px}\n' +
    '.method{font-size:11px;font-weight:700;color:#fff;border-radius:4px;padding:2px 7px}\n' +
    '.m-GET{background:#2f7cf6}.m-POST{background:#1a9c5b}.m-PUT{background:#e08a00}.m-DELETE{background:#d54941}\n' +
    '.status{margin-left:auto;font-size:12px;color:#646a73}\n' +
    '.case.pass .status{color:#1a9c5b;font-weight:700}.case.fail .status{color:#d54941;font-weight:700}\n' +
    '.path{margin:8px 0 12px;color:#5b6472;font-family:Consolas,monospace;font-size:12.5px;background:#f7f8fa;border-radius:6px;padding:6px 10px}\n' +
    '.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}\n' +
    '@media(max-width:820px){.grid{grid-template-columns:1fr}}\n' +
    '.grid h4{margin:0 0 4px;font-size:12px;color:#646a73;font-weight:700}\n' +
    '.meta{font-size:11px;color:#9aa0a6;margin-bottom:4px;word-break:break-all}\n' +
    'pre{margin:0;background:#0f172a;color:#dbe6ff;border-radius:8px;padding:10px 12px;font:12px/1.55 Consolas,monospace;white-space:pre-wrap;word-break:break-all}\n' +
    '</style>\n</head>\n<body>\n<div class="wrap">\n' +
    '<h1>京东 APP 仿站 · 阶段 2 接口测试报告（' + esc(label) + '）</h1>\n' +
    '<div class="sub">作者：' + s.author + '　学号：' + s.studentId + '　测试时间：' + s.time + '　服务地址：' + s.base + '</div>\n' +
    '<div class="stats">' +
      '<div class="stat"><b>' + cases.length + '</b><span>本页用例</span></div>' +
      '<div class="stat ok"><b>' + passCount + '</b><span>通过</span></div>' +
      '<div class="stat bad"><b>' + (cases.length - passCount) + '</b><span>失败</span></div>' +
      '<div class="stat"><b>' + s.total + '</b><span>全部用例</span></div>' +
    '</div>\n' + cards + '\n</div>\n</body>\n</html>';
}
