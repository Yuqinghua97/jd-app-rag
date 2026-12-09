# 接口清单 — 京东仿站 RAG 知识库问答后端

> 作者：于清华　学号：24002120419
> 统一前缀：`/api`　统一响应：`{ "code": 0, "message": "ok", "data": {} }`（`msg` 与 `message` 同值，兼容两种读法；code=0 成功，非 0 失败）
> 后端端口：8325　数据库：SQLite（`backend/data/jd.sqlite`，路径 A 真实数据库）
> 需要登录的接口请携带请求头：`Authorization: Bearer <token>`，未登录返回 HTTP 401，非管理员返回 HTTP 403
> 接口测试：`node backend/scripts/api-test.js`，结果见 `docs/api-test-report.html` 与 `docs/screenshots/`；可直接导入 `backend/postman_collection.json` 在 Postman / Apifox 复测

**未登录响应示例（HTTP 401）**
```json
{ "code": 401, "message": "未登录或登录状态已过期", "msg": "未登录或登录状态已过期", "data": null }
```

**无权限响应示例（HTTP 403）**
```json
{ "code": 403, "message": "无后台管理权限", "msg": "无后台管理权限", "data": null }
```

---

## 1. 健康检查

`GET /api/health`

**响应示例**
```json
{ "code": 0, "msg": "ok", "data": { "uptime": 265, "model": "deepseek-ai/DeepSeek-V4-Flash", "embed": "BAAI/bge-m3" } }
```

---

## 2. AI 对话（RAG 检索增强，支持流式）

`POST /api/ai/chat`

**请求体**
| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| sessionId | string | 否 | 会话 ID，不传则自动创建新会话 |
| message | string | 是 | 用户提问（≤2000 字） |
| stream | boolean | 否 | true=流式 SSE，false=一次性返回 |

```json
{ "sessionId": null, "message": "京东自营满多少包邮？", "stream": true }
```

### 2.1 非流式响应（stream=false）
```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "sessionId": "1c2c40a1-0a70-4ea9-a794-41a00824e8e5",
    "content": "京东自营商品满99元包邮（部分偏远地区除外）。[来源: 京东售后服务政策.txt]",
    "citations": [
      { "docName": "京东售后服务政策.txt", "score": 0.688, "snippet": "京东自营商品满 99 元包邮…" },
      { "docName": "京东售后服务政策.txt", "score": 0.622, "snippet": "…" }
    ]
  }
}
```

### 2.2 流式响应（stream=true）
响应头 `Content-Type: text/event-stream; charset=utf-8`，逐行推送：

```
data: {"type":"delta","content":"京东自营"}

data: {"type":"delta","content":"商品满99元包邮"}

data: {"type":"done","sessionId":"...","citations":[{"docName":"京东售后服务政策.txt","score":0.688}]}

```

| 事件 type | 说明 |
|-----------|------|
| delta | 增量文本，前端追加渲染 |
| done | 流结束，携带 sessionId 与引用来源 citations |
| error | 出错，msg 为错误信息 |

**失败响应**
```json
{ "code": 5001, "msg": "大模型调用失败：...", "data": null }
```

---

## 3. 知识库 — 文件上传（RAG 必做）

`POST /api/kb/upload`　`multipart/form-data`，字段名 `file`

支持格式：`.txt` / `.md` / `.pdf`，单文件 ≤ 20MB。后端解析文本 → 切分 → 向量化（bge-m3）→ 入库。

**响应示例**
```json
{
  "code": 0,
  "msg": "上传并解析成功",
  "data": {
    "id": "bb616e60-...",
    "name": "京东售后服务政策.txt",
    "type": "txt",
    "size": 1960,
    "chunkCount": 2,
    "status": "ready",
    "createdAt": "2026-12-06T07:36:13.910Z"
  }
}
```

**失败**
```json
{ "code": 4002, "msg": "仅支持 TXT / MD / PDF 格式文件", "data": null }
```

---

## 4. 知识库 — 文档列表

`GET /api/kb/list`

```json
{ "code": 0, "msg": "ok", "data": { "documents": [ { "id":"...", "name":"京东售后服务政策.txt", "type":"txt", "size":1960, "chunkCount":2, "status":"ready", "createdAt":"..." } ], "total": 1 } }
```

---

## 5. 知识库 — 统计

`GET /api/kb/stats`

```json
{ "code": 0, "msg": "ok", "data": { "documents": 1, "chunks": 2 } }
```

---

## 6. 知识库 — 删除文档

`DELETE /api/kb/:id`　删除文档及其全部向量片段。

```json
{ "code": 0, "msg": "删除成功", "data": {} }
```

---

## 7. 会话管理

### 7.1 会话列表　`GET /api/sessions`
### 7.2 创建会话　`POST /api/sessions`　请求体 `{ "title": "新会话" }`
### 7.3 历史消息　`GET /api/sessions/:id/messages`
```json
{ "code": 0, "msg": "ok", "data": [ { "id":"...", "role":"user", "content":"...", "citations":null, "createdAt":"..." } ] }
```
### 7.4 删除会话　`DELETE /api/sessions/:id`

---

## 8. 认证（注册 / 登录 / 登录态）

### 8.1 注册　`POST /api/auth/register`
| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| username | string | 是 | 3-20 位字母、数字、下划线或中文 |
| phone | string | 是 | 11 位手机号，唯一 |
| password | string | 是 | 6-20 位，后端 scrypt 加盐哈希存储 |
| nickname | string | 否 | 昵称，默认同用户名 |

```json
{ "code": 0, "msg": "注册成功", "message": "注册成功", "data": { "token": "64位token", "user": { "id": 3, "username": "tester", "role": "user" } } }
```

### 8.2 登录　`POST /api/auth/login`
请求体 `{ "account": "admin", "password": "admin123" }`，account 支持用户名或手机号。

### 8.3 当前用户　`GET /api/auth/me`（需登录）
### 8.4 退出登录　`POST /api/auth/logout`（需登录，删除 token）

---

## 9. 前台商品接口（数据来自 SQLite）

### 9.1 商品列表　`GET /api/products/list?page=1&size=10&categoryId=1`
```json
{ "code": 0, "data": { "total": 15, "page": 1, "size": 10, "list": [ { "id":1, "title":"...", "price":3.29, "origin":6.58, "sales":"8万+", "cat":"食品生鲜", "img":"tissue" } ] } }
```

### 9.2 商品详情　`GET /api/products/detail?id=3`
返回商品全部字段 + `related`（同分类推荐 4 条）。

### 9.3 商品搜索　`GET /api/products/search?kw=纸&page=1&size=20&sort=default`
`sort` 可选：`default` / `sales` / `priceAsc` / `priceDesc`。

### 9.4 推荐商品　`GET /api/products/hot?limit=8`

---

## 10. 分类接口

`GET /api/categories/list`　返回分类及每个分类下的商品数量 `count`。

---

## 11. 后台管理接口（需登录 + 管理员角色，否则 401/403）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/admin/overview` | 仪表盘：商品/分类/用户/订单数、销售额、近 7 日订单序列、分类分布 |
| GET | `/api/admin/products?page=&size=&kw=` | 商品分页 + 搜索 |
| POST | `/api/admin/products` | 新增商品 |
| PUT | `/api/admin/products/:id` | 编辑商品 |
| DELETE | `/api/admin/products/:id` | 删除商品 |
| GET | `/api/admin/categories?page=&size=&kw=` | 分类分页 + 搜索 |
| POST/PUT/DELETE | `/api/admin/categories[/:id]` | 分类增删改（分类下有商品时禁止删除） |
| GET | `/api/admin/users?page=&size=&kw=` | 用户分页 + 搜索 |
| POST/PUT/DELETE | `/api/admin/users[/:id]` | 用户增删改（不能删除当前登录账号） |

分页响应统一：`{ "total": 27, "page": 1, "size": 10, "list": [] }`；`size` 支持 10 / 20 / 50（默认 10）。

**请求头**

```
Authorization: Bearer <登录返回的 token>
Content-Type: application/json
```

**分页 / 搜索参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | number | 否 | 页码，默认 1 |
| size | number | 否 | 每页条数，10/20/50，默认 10 |
| kw | string | 否 | 关键词，匹配名称/分类/店铺等 |

**仪表盘响应示例**

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "productCount": 27,
    "categoryCount": 8,
    "userCount": 2,
    "orderCount": 50,
    "saleAmount": 4801.8,
    "series": [{ "date": "2026-12-09", "orders": 0, "amount": 0 }],
    "categoryDist": [{ "id": 1, "name": "手机数码", "value": 3 }]
  }
}
```

**新增 / 编辑商品请求体**

```json
{
  "title": "测试商品",
  "price": 99.9,
  "origin": 129.9,
  "sales": "1000+",
  "img": "holder",
  "tag": "自营",
  "shop": "京东自营",
  "categoryId": 1,
  "stock": 100,
  "status": 1,
  "description": "商品描述"
}
```

**成功响应示例**

```json
{ "code": 0, "message": "新增成功", "data": { "id": 28 } }
```

删除分类时若分类下仍有商品，返回 `{ "code": 4313, "message": "该分类下仍有 N 件商品，不能删除" }`。

---

## 错误码约定

| code | 含义 |
|------|------|
| 0 | 成功 |
| 4001 | 消息为空 |
| 4002 | 上传文件格式/大小不合法 |
| 401 | 未登录或登录过期（HTTP 401） |
| 403 | 无管理员权限（HTTP 403） |
| 4101-4104 | 注册参数/用户名手机号重复 |
| 4110-4111 | 登录参数/账号密码错误 |
| 4201-4202 | 商品参数/商品不存在 |
| 4301-4325 | 后台商品/分类/用户操作错误 |
| 4040 | 接口不存在 |
| 4041 | 资源不存在 |
| 5000 | 服务器内部错误 |
| 5001 | 大模型调用失败 |
| 5002 | 文件解析失败 |
