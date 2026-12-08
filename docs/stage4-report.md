# 阶段 4 报告 —— 后台管理系统（登录注册 · 权限鉴权 · 数据交互）

> 作者：于清华　学号：24002120419　时间：2026-12-08
> 项目：京东 APP 仿站（移动端 H5 + Node.js/Express + SQLite），后端端口 8325
> 后台入口：<http://localhost:8325/admin.html>　测试账号：管理员 `admin / admin123`，普通用户 `demo / 123456`

本阶段在阶段 3 前台页面的基础上，完成登录注册接口与校验、token 登录态、后台权限鉴权、三个实体的增删改查以及数据可视化仪表盘。

---

## 一、登录与注册

### 1.1 接口清单

| 方法 | 路径 | 说明 | 鉴权 |
|------|------|------|------|
| POST | `/api/auth/register` | 注册：用户名 + 手机号 + 密码，用户名/手机号唯一 | 否 |
| POST | `/api/auth/login` | 登录：账号（用户名/手机号）+ 密码，返回 token 与用户信息 | 否 |
| GET | `/api/auth/me` | 用 token 获取当前登录用户，用于刷新后恢复登录态 | Bearer |
| POST | `/api/auth/logout` | 退出登录，删除服务端 token | Bearer |

实现位置：[backend/routes/auth.js](../backend/routes/auth.js#L20-L56)。

### 1.2 前端正则校验

登录页与注册页均在提交前做正则校验，不通过时用 Toast 提示并阻止请求：

| 字段 | 正则 / 规则 | 位置 |
|------|-------------|------|
| 登录账号 | `/^([A-Za-z0-9_\u4e00-\u9fa5]{3,20}\|1[3-9]\d{9})$/`（3-20 位中英文/数字/下划线，或 11 位手机号） | [login.html](../frontend/login.html#L122-L130) |
| 登录密码 | 长度 ≥ 6 | 同上 |
| 协议勾选 | 必须勾选《用户服务协议》 | 同上 |
| 注册用户名 | 3-20 位中文/字母/数字/下划线 | [register.html](../frontend/register.html#L108-L111) |
| 注册手机号 | `/^1[3-9]\d{9}$/` | [register.html](../frontend/register.html#L112-L115) |
| 注册密码 | ≥ 6 位且同时包含字母和数字（强度条实时反馈） | [register.html](../frontend/register.html#L116-L135) |
| 确认密码 | 与密码一致 | [register.html](../frontend/register.html#L121-L124) |

### 1.3 token 保存与刷新保持登录

- 登录成功后 `yuSaveAuth(token, user)` 把 token 写入 `localStorage`（键 `yu_token`），见 [login.html](../frontend/login.html#L136-L143)。
- 刷新页面或重新打开时，脚本读取 token 并调用 `/auth/me` 恢复用户信息：登录页显示「已登录：xxx，进入我的」，个人中心 [profile.html](../frontend/profile.html) 自动渲染用户资料。
- 退出登录调用 `/auth/logout` 并清除本地 token。
- 登录页支持 `?redirect=` 参数：鉴权拦截跳转过来后，登录成功会回到原页面（如 `admin.html`）。

### 1.4 密码安全

密码不落明文，使用 Node.js `crypto.scryptSync` + 随机盐哈希：

```js
/* backend/db.js —— 注册/改密时生成盐与哈希 */
const salt = crypto.randomBytes(16).toString('hex');
const hash = crypto.scryptSync(password, salt, 64).toString('hex');

/* backend/utils/auth.js —— 登录时等时比较，防时序攻击 */
const h = crypto.scryptSync(String(password), salt, 64).toString('hex');
return crypto.timingSafeEqual(Buffer.from(h, 'hex'), Buffer.from(hash, 'hex'));
```

即满足「密码需加密存储或加验证码，至少实现一种」中的**密码加密存储**。

### 1.5 页面截图

| 登录页 | 注册页 |
|--------|--------|
| ![登录页](screenshots/stage3-login.png) | ![注册页](screenshots/stage3-register.png) |

---

## 二、后台鉴权与统一拦截

### 2.1 后台页面加载校验

[admin.html](../frontend/admin.html#L226-L245) 打开时立即校验：

1. 本地无 `yu_token` → 直接跳转 `login.html?redirect=admin.html`；
2. 有 token → 调 `/auth/me` 校验有效性；
3. 登录用户角色不是 `admin` → 提示并返回 `profile.html`；
4. `/auth/me` 返回 401 → 清除本地登录态并跳转登录页。

### 2.2 后台接口 token 校验

- 所有 `/api/admin/*` 路由统一挂载 `authRequired` + `adminRequired` 中间件（[backend/routes/admin.js](../backend/routes/admin.js#L18-L19)）。
- 未携带/携带无效 token：HTTP **401** + `{ code: 401, msg: "未登录或登录状态已过期" }`；
- 已登录但非管理员：HTTP **403** + `{ code: 403, msg: "无后台管理权限" }`（[backend/utils/auth.js](../backend/utils/auth.js#L46-L53)）。

### 2.3 前端统一拦截

在公共请求封装 [app.js](../frontend/assets/js/app.js#L128-L139) 中统一处理 401，而不是每个页面各写一遍：

```js
if (r.status === 401 && !/login\.html|register\.html/i.test(location.pathname)) {
  yuClearAuth();                                  // 清除本地 token 与用户信息
  location.href = 'login.html?redirect=' +        // 记录来源页，登录后返回
    encodeURIComponent(location.pathname.split('/').pop() + location.search);
}
```

登录页收到 `redirect` 参数时提示「请先登录后继续访问」，登录成功后跳回来源页。

### 2.4 截图

| 未登录调用管理接口（HTTP 401） | 未登录访问后台 → 跳转登录页 |
|-------------------------------|------------------------------|
| ![401](screenshots/stage4-api-401.png) | ![跳转登录](screenshots/stage4-auth-redirect.png) |

> 接口自动化测试中登录/401/403 用例见 [api-test-report.html](api-test-report.html) 与 [api-test-2-auth.png](screenshots/api-test-2-auth.png)。

---

## 三、实体管理与增删改查

后台覆盖 **3 个实体**（商品、分类、用户），每个实体均实现列表、搜索、分页、新增、编辑、删除（表 4）。

| 实体 | 列表 | 搜索（关键词） | 分页 | 新增 | 编辑 | 删除 |
|------|------|----------------|------|------|------|------|
| 商品 `yu_products` | ✅ | ✅ 名称 / 分类 / 店铺 | ✅ 10 条/页 | ✅ | ✅ | ✅ |
| 分类 `yu_categories` | ✅ | ✅ 名称 / 描述 | ✅ 10 条/页 | ✅ | ✅ | ✅（分类下有商品时拒绝删除） |
| 用户 `yu_users` | ✅ | ✅ 用户名 / 昵称 / 手机号 | ✅ 10 条/页 | ✅ | ✅ | ✅（不能删除当前登录管理员） |

管理字段覆盖前台展示内容：

- 商品：名称、售价、原价、分类、库存、销量展示、状态、标签、图片名、店铺、描述 —— 与前台列表页（标题/价格/销量/标签）、详情页（价格/原价/店铺/库存/图文详情）一一对应；
- 分类：名称、图标、描述、排序 —— 对应前台分类栏与商品分类名；
- 用户：用户名、手机号、昵称、角色、注册时间 —— 对应个人中心用户信息。

接口实现：[backend/routes/admin.js](../backend/routes/admin.js)；前端页面：[admin.html](../frontend/admin.html)。

### 3.1 操作截图

| 商品管理（列表 + 搜索 + 分页） | 新增商品（表单） |
|-------------------------------|------------------|
| ![商品管理](screenshots/stage4-admin-products.png) | ![新增商品](screenshots/stage4-admin-add.png) |

| 新增成功（搜索到新商品） | 编辑商品（弹窗） |
|--------------------------|------------------|
| ![新增成功](screenshots/stage4-admin-add-success.png) | ![编辑商品](screenshots/stage4-admin-edit.png) |

| 修改成功（价格已更新） | 删除成功（结果为空） |
|------------------------|----------------------|
| ![修改成功](screenshots/stage4-admin-edit-success.png) | ![删除成功](screenshots/stage4-admin-delete-success.png) |

| 分类管理 | 用户管理 |
|----------|----------|
| ![分类管理](screenshots/stage4-admin-categories.png) | ![用户管理](screenshots/stage4-admin-users.png) |

> 截图由无头浏览器真实登录、真实调用接口完成，新增的「阶段4测试商品」在验证后已删除，数据库无残留测试数据。

---

## 四、仪表盘与数据可视化

### 4.1 数据全部来自统计接口

`GET /api/admin/overview`（需管理员 token）返回：

```json
{
  "productCount": 27, "categoryCount": 8, "userCount": 2,
  "orderCount": 50, "saleAmount": 4801.8,
  "series": [ { "date": "2026-12-02", "orders": 4, "amount": 356.6 }, "..." ],
  "categoryDist": [ { "id": 1, "name": "手机数码", "value": 1 }, "..." ]
}
```

- 顶部统计卡片：商品总数、分类总数、注册用户、累计销售额；
- 「近 7 日订单量」柱状图：`series` 数据逐日绘制，标题旁标注数据来源 `GET /api/admin/overview`；
- 「分类商品分布」：按 `categoryDist` 计算占比并渲染进度条。

页面无任何写死数字，刷新后随数据库变化。

### 4.2 图表绘制

使用 **Canvas 2D** 绘制柱状图（满足「使用 ECharts 等绘制不少于 1 个图表」中的可视化要求），包含 DPR 高清适配、渐变柱体、坐标轴与数值标注；不引入任何外部图表库/CDN，符合全站静态资源本地化约定。实现见 [admin.html](../frontend/admin.html#L272-L305)。

![仪表盘](screenshots/stage4-admin-dash.png)

---

## 五、验收自查

| 检查项 | 要求 | 完成情况 |
|--------|------|----------|
| 登录注册页 | 用户名、密码、邮箱/手机号正则校验 | ✅ 用户名/密码/手机号/确认密码/协议全部校验 |
| token | 保存并在刷新后保持登录 | ✅ localStorage + `/auth/me` 恢复 |
| 密码安全 | 加密存储或验证码至少一种 | ✅ scrypt 加盐哈希 + 等时比较 |
| 后台页面校验 | 加载时校验 token，未登录跳登录页 | ✅ 无 token 直接跳转，非法 token 清除并跳转 |
| 接口鉴权 | 管理接口校验 token，未登录返回 401 | ✅ `authRequired` + `adminRequired`，真实 401/403 |
| 前端拦截 | 统一处理 401 | ✅ `yuApi` 全局拦截并带 redirect 跳转 |
| 实体管理 | ≥3 实体，列表/搜索/分页/增删改 | ✅ 商品、分类、用户 3 实体全功能 |
| 字段覆盖 | 管理字段覆盖前台展示 | ✅ 商品/分类/用户字段与前台一一对应 |
| 仪表盘 | ≥1 图表，数据来自统计接口 | ✅ Canvas 柱状图 + 分类分布，数据来自 `/api/admin/overview` |
| 截图 | 登录注册、后台页面、鉴权、仪表盘、CRUD | ✅ 本报告第一～四节共 10 张 |
