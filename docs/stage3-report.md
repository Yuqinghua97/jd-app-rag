# 阶段 3 报告 —— 前台页面开发

> 作者：于清华　学号：24002120419　时间：2026-12-08
> 课程：《高级网页设计 I》　项目：京东 APP 仿站（移动端 H5 + Node.js/Express + SQLite）
> 运行地址：<http://localhost:8325/index.html>　代码目录：`frontend/`（页面）、`backend/`（接口）

本阶段在阶段 1（选型与页面规划）、阶段 2（数据库与接口设计）的基础上，完成六个必选前台页面的结构搭建、静态资源本地化、列表/详情数据驱动以及交互与动画实现。

---

## 一、项目目录结构

### 1.1 目录映射

项目采用**前后端分离**结构：`frontend/` 只放表现层资源，`backend/` 只放接口与数据层；静态资源按 `css / js / images / fonts / data` 分类存放，文件名全部使用英文小写。

| 任务书目录 | 本项目实际位置 | 说明 |
|-----------|----------------|------|
| `project/` | 仓库根目录 | 前后端同仓分离部署 |
| `index.html` 等 6 个页面 | `frontend/` | `index / list / detail / login / register / profile`，全部英文小写 |
| `css/` | `frontend/assets/css/` | **全站唯一公共样式** `yuqinghua.css`（姓名全拼命名） |
| `js/` | `frontend/assets/js/` | `app.js`（公共交互）、`ai-widget.js`（AI 挂件）、`knowledge.js`（知识库） |
| `images/` | `frontend/assets/images/` | 39 个本地图片（SVG 插画 + PNG 图标），无任何外链 |
| `fonts/` | `frontend/assets/fonts/` | 本地系统字体栈（PingFang SC / 微软雅黑 / Helvetica / Arial），不引入网络字体 |
| `data/` | `frontend/data/` | 本地 JSON 静态数据（接口失败时兜底） |
| `backend/` | `backend/` | Express 服务（端口 8325）+ SQLite 真实数据库 |

### 1.2 目录树（节选）

```
京东APP仿站_点红版/
├── frontend/                       # 表现层（express.static 托管）
│   ├── index.html                  # 首页
│   ├── list.html                   # 列表/分类页（Flex + Grid）
│   ├── detail.html                 # 详情页（URL 传参 id）
│   ├── login.html                  # 登录页
│   ├── register.html               # 注册页
│   ├── profile.html                # 个人中心
│   ├── search.html / cart.html / explore.html / message.html
│   ├── seckill.html / tejia.html / knowledge.html / admin.html
│   ├── assets/
│   │   ├── css/yuqinghua.css       # 全站唯一公共样式
│   │   ├── js/app.js               # 公共交互（页脚、轮播、Tab、返回顶部、懒加载…）
│   │   ├── js/ai-widget.js         # 悬浮 AI 客服挂件
│   │   ├── js/knowledge.js         # 知识库上传/列表/删除
│   │   ├── images/                 # 39 个本地图标与插画
│   │   └── fonts/                  # 字体目录（系统本地字体栈，无网络字体）
│   └── data/                       # 本地 JSON 数据
├── backend/                        # 中间层 + 数据层
│   ├── server.js                   # 入口：静态托管 + /api 路由
│   ├── routes/  services/  store/  utils/  db/  scripts/
│   └── data/jd.sqlite              # SQLite 数据库（运行时生成，已在 .gitignore）
├── docs/                           # 阶段报告、原型稿与截图
├── 24002120419-于清华-interface.md  24002120419-于清华-database.md  24002120419-于清华.sql   # 根目录交付文档
├── agents.md  README.md  24002120419-于清华-prompt.md
└── package.json
```

---

## 二、页面结构规范

### 2.1 六页统一规范

六个必选页面均满足：**页头 / 主体 / 页脚** 三部分完整；`<head>` 中设置移动端 `viewport`；引用**同一个外部 CSS** `assets/css/yuqinghua.css`；每个文件头部注释姓名、学号、时间；文件名全部英文。

| 页面 | 页头 | 主体 | 页脚 |
|------|------|------|------|
| `index.html` | 状态栏 + 顶部导航 + 搜索框 | 活动轮播、金刚区、营销宫格、秒杀、为你推荐信息流 | 公共页脚（脚本注入） |
| `list.html` | 搜索栏 | 左侧分类栏 + 右侧商品网格（Grid）+ 分页条 | 注入到右侧滚动容器 `.yu-cat__main` |
| `detail.html` | 返回 / 分享 | 主图轮播、价格、规格、店铺、评价、图文详情、相关推荐 | 公共页脚 |
| `login.html` | 关闭 / 注册入口 | 账号密码表单、协议勾选、登录按钮、测试账号说明 | 公共页脚 |
| `register.html` | 返回 | 用户名 / 手机号 / 密码 / 确认密码、密码强度条、协议 | 公共页脚 |
| `profile.html` | 用户信息头部 | 资产、订单入口、功能宫格、推荐卡片 | 公共页脚 |

- `viewport`：`<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">`（六页一致）。
- 统一样式：六页均只引用 `assets/css/yuqinghua.css` 一个外部样式表，页面私有样式写在页内 `<style>`，不重复定义公共样式。
- 文件头注释：每页第 2 行均为 `学号：24002120419　姓名：于清华　时间：2026-12-08`；`<title>` 均含姓名与学号。
- 页脚统一：由 [app.js](../frontend/assets/js/app.js#L11-L31) 的 `renderFooter()` 动态注入，含首页 / 分类 / 搜索 / 知识库 / 登录 / 注册链接与版权、姓名学号，保证 14 个页面结构一致。

---

## 三、页面还原路径与原型稿

### 3.1 所选路径：高精度还原参考网站（京东 APP 移动端）

本项目选择**「高精度还原参考网站」**路径：以京东 APP 手机端为参考，使用 414px 手机画布、京东红 `#e1251b` 主色、胶囊底栏、双列商品流等真实视觉与信息层级，1:1 还原首页与商品详情页；登录、注册、个人中心按**原创原型**设计（沿用同一套视觉规范）。全部页面为纯 HTML/CSS 手写实现，不使用截图充当页面，所有文字均由 HTML 文本 + CSS 排版渲染。

还原要点：

| 参考网站元素 | 本项目实现 | 位置 |
|--------------|-----------|------|
| 顶部搜索栏 + 扫码 | 输入框 + 扫码图标 + 搜索按钮 | `index.html` 页头 |
| 百亿补贴 / 秒杀 / 金刚区 | 圆形图标 + 角标 + Grid 宫格 | `index.html` `.yu-king` / `.yu-grid` |
| 商品双列瀑布流 | CSS Grid 两列 + 圆角卡片 + 加购按钮 | `index.html` `.yu-feed__list` |
| 胶囊底部导航（点谁谁红） | 固定底栏 + 选中态图片切换 | `assets/js/app.js` `initTabbar()` |
| 商品详情底部操作栏 | 客服 / 收藏 / 购物车 / 加购 / 立即购买 | `detail.html` `.yu-detail__bar` |
| 京东吉祥物 | 本地 SVG `joy.svg` | `login.html` |

### 3.2 原型稿

首页信息层级原型（自绘线框图）：[prototype-index.html](prototype-index.html)

![首页原型稿](screenshots/stage3-prototype.png)

> 图 3-1　首页原型稿：页头 → 搜索 → 轮播 → 金刚区 → 营销宫格 → 秒杀 → 推荐流 → 页脚 → 底部导航。正式页面在此结构上做高精度视觉还原。

---

## 四、列表页与详情页

### 4.1 列表页 `list.html`（Flex + Grid，适配移动端）

- 整体左右分栏用 **Flex**：`.yu-cat__body{display:flex}`，左侧 88px 分类栏 + 右侧自适应主区，适配 414px 手机宽度。
- 商品区用 **Grid**：`grid-template-columns:repeat(3,1fr)`，3 列九宫格；每页 9 条。
- 数据与分页：`GET /api/categories/list` 加载分类，`GET /api/products/list?categoryId=&page=&size=9` 加载商品；分页条显示「第 x / y 页 · 共 n 件」，上一页 / 下一页按钮由 `total` 计算禁用态；支持 `list.html?cat=6` 直接定位分类。

关键代码（[list.html](../frontend/list.html#L87-L130)）：

```js
/* 左侧分类：接口渲染，支持 ?cat= 预设分类 */
yuApi('/categories/list').then(function(res){
  cats = res.data || [];
  side.innerHTML = cats.map(function(c,i){
    return '<div class="yu-cat__side-item' + (c.id === presetCat ? ' is-on' : '') + '" data-i="'+i+'">'+c.name+'</div>';
  }).join('');
  if(cats.length) loadProducts(cur, 1);
});

/* 右侧商品 + 分页：GET /api/products/list?categoryId=&page=&size=9 */
yuApi('/products/list?categoryId=' + cat.id + '&page=' + page + '&size=' + size)
  .then(function(res){
    total = res.data.total || 0;
    grid.innerHTML = (res.data.list || []).map(function(p){
      return '<a class="yu-cat__grid-item" href="detail.html?id='+p.id+'">' +
        '<img src="assets/images/'+p.img+'.svg" alt="'+p.title+'">' + p.title.slice(0,8) + '</a>';
    }).join('');
    renderPager();
  });
```

### 4.2 详情页 `detail.html`（URL 传参 id 加载数据）

- 通过 `location.search` 读取 `id`：`detail.html?id=3`，再用 `GET /api/products/detail?id=` 拉取数据渲染，非法/缺失 id 时回退为 1。
- 详情内容**明显多于列表项**：列表项只有图片 + 8 字标题；详情页包含主图轮播、自营标签、价格/原价、已售、配送地址、服务承诺、规格选择、店铺信息、商品评价、图文详情（多图 + 描述文字）与相关推荐。
- 页面结构完整：页头返回/分享、主体详情、底部操作栏（客服 / 收藏 / 购物车 / 加购 / 立即购买）与公共页脚。

关键代码（[detail.html](../frontend/detail.html#L151-L180)）：

```js
var params = new URLSearchParams(location.search);
var id = +(params.get('id') || 1);          // URL 传参：detail.html?id=3

yuApi('/products/detail?id=' + id).then(function(res){
  var product = res.data;
  document.getElementById('yuHeroImg').src = 'assets/images/' + product.img + '.svg';
  document.getElementById('yuTitle').innerHTML = '<em>自营</em>' + product.title;
  document.getElementById('yuPrice').innerHTML = '<small>¥</small>' + product.price +
    '<del>¥' + product.origin + '</del>';
  /* 追加详情描述与相关推荐，详情内容多于列表项 */
  box.insertBefore(descNode, box.querySelector('h3').nextSibling);
});
```

---

## 五、静态资源与自定义图标

- **图片全部本地**：`frontend/assets/images/` 共 39 个文件（商品插画 SVG、tabbar 图标 PNG、banner/video 背景 SVG），页面中无任何 `http://` / `https://` 外链；已用脚本核查全站外链引用为 **0**。
- **图标全部本地**：不引入 iconfont CDN、不引用任何在线图标库。
- **字体**：使用系统本地字体栈 `-apple-system, "PingFang SC", "Microsoft YaHei", Helvetica, Arial`，无网络字体请求（`assets/fonts/` 为预留目录）。
- **禁止截图当页面图**：页面中的文字（标题、价格、角标、按钮）全部由 HTML 文本 + CSS 实现，图片只用于商品插画与图标。

**自定义图标（不少于 3 处）实现方式：**

| 序号 | 图标位置 | 实现方式 | 文件 |
|------|----------|----------|------|
| 1 | 底部导航 5 组图标（选中点红） | 本地 PNG 双态图标（10 个文件） | `assets/images/tab_*.png` |
| 2 | 首页金刚区 / 营销宫格图标 | 本地 SVG 插画 + 内联 SVG 图标 | `index.html` `.yu-king` |
| 3 | 详情页底栏：客服 / 收藏 / 购物车 | 内联 SVG 路径图标 | `detail.html` L139-L143 |
| 4 | 搜索页排序 / 筛选图标 | 内联 SVG | `search.html` L48-L51 |
| 5 | 登录页密码显示 / 第三方登录图标 | 内联 SVG | `login.html` L67、L92-L94 |
| 6 | 页脚 / 返回顶部 / AI 小球 | 内联 SVG + CSS 绘制 | `app.js`、`ai-widget.js` |

---

## 六、表 3　交互与动画清单

### 6.1 JavaScript 交互效果（8 个，≥6）

| 序号 | 效果 | 用途 | 触发方式 | 关键代码位置 |
|------|------|------|----------|--------------|
| 1 | 详情页轮播图 | 商品主图每 3.2 秒自动切换，圆点同步高亮 | 页面加载后定时器自动触发 | `detail.html` L182-L190 |
| 2 | 列表页分类切换 + 商品加载 | 点击左侧分类，按 `categoryId` 重新请求商品并回到第 1 页 | 点击分类项 | `list.html` L132-L140 |
| 3 | 列表 / 搜索分页 | 上一页 / 下一页，页码与总条数由接口 `total` 计算 | 点击分页按钮 | `list.html` L118-L130、`search.html` L111-L124 |
| 4 | 关键词搜索 + 排序 | 输入关键词搜索，支持综合 / 销量 / 价格升降序 | 点击搜索按钮、回车、点击排序 Tab | `search.html` L97-L108、L143-L165 |
| 5 | 详情页 URL 传参渲染 | 读取 `?id=` 调接口渲染价格、标题、图片、描述与相关推荐 | 页面加载 | `detail.html` L151-L180 |
| 6 | 登录 / 注册表单校验与登录态本地存储 | 校验账号、手机号、密码、协议，成功后把 token 存 `localStorage` | 表单提交、失焦 | `login.html` L120-L159、`register.html` L108-L172 |
| 7 | 滚动监听 + 返回顶部 | 滚动超过阈值显示返回顶部按钮，点击平滑回顶 | 页面滚动 / 点击按钮 | `app.js` L252-L263、`index.html` L498 |
| 8 | 图片懒加载 | `IntersectionObserver` 监听图片进入视口再赋 `src` | 滚动到可视区域 | `app.js` L193-L207 |
| 9 | 秒杀倒计时 | 每秒递减，刷新场次剩余时间 | 定时器每秒触发 | `seckill.html` L203-L212 |
| 10 | 悬浮 AI 客服挂件 | 可拖动小球，展开 RAG 问答面板 | 点击 / 拖动小球 | `assets/js/ai-widget.js` |

关键代码摘录：

```js
/* 效果 1：轮播图（detail.html） */
setInterval(function(){
  n = (n + 1) % imgs.length;
  heroImg.src = 'assets/images/' + imgs[n] + '.svg';
  dots.forEach(function(d, i){ d.classList.toggle('is-on', i === n); });
}, 3200);

/* 效果 4：搜索 + 排序（search.html） */
yuApi('/products/search?kw=' + encodeURIComponent(k) + '&page=' + page +
      '&size=' + size + '&sort=' + sort).then(function(res){ /* 渲染列表与分页 */ });

/* 效果 6：登录态持久化（login.html） */
yuApi('/auth/login', { method: 'POST', body: { account: account.value.trim(), password: password.value.trim() } })
  .then(function(res){
    yuSaveAuth(res.data.token, res.data.user);   // localStorage 保存 token
    location.href = res.data.user.role === 'admin' ? 'admin.html' : 'profile.html';
  });

/* 效果 7：滚动监听返回顶部（app.js） */
scrollRoot.addEventListener('scroll', function(){
  btn.classList.toggle('is-show', scrollRoot.scrollTop > threshold);
}, { passive: true });
btn.addEventListener('click', function(){ scrollRoot.scrollTo({ top: 0, behavior: 'smooth' }); });

/* 效果 8：懒加载（app.js） */
var io = new IntersectionObserver(function(entries){
  entries.forEach(function(e){
    if (e.isIntersecting) {
      e.target.src = e.target.getAttribute('data-src');
      io.unobserve(e.target);
    }
  });
}, { rootMargin: '120px' });
```

### 6.2 CSS / Canvas 动画（6 处，≥3）

| 序号 | 动画 | 用途 | 触发方式 | 关键代码位置 |
|------|------|------|----------|--------------|
| 1 | `@keyframes yu-fade-up` | 元素淡入上移；「逛」页上滑提示箭头循环浮动 | 动画持续播放 / 类名添加 | `assets/css/yuqinghua.css` L184、`explore.html` L73 |
| 2 | `@keyframes yu-pulse` | 点赞时图标放大回弹；强调元素呼吸 | 点击点赞按钮 | `yuqinghua.css` L185、`explore.html` L50 |
| 3 | `@keyframes yuAiPop` | AI 客服面板弹出时缩放淡入 | 点击悬浮小球展开 | `assets/js/ai-widget.js` L28-L29 |
| 4 | `@keyframes yuAiBlink` | AI 回答「输入中」圆点闪烁 | 等待模型响应时 | `assets/js/ai-widget.js` L40-L41 |
| 5 | 进度条宽度过渡 | 秒杀「已抢 x%」进度条按数据平滑增长 | 商品渲染完成后设置 `width` | `seckill.html` L77、L198-L200 |
| 6 | Canvas 2D 图表 | 后台仪表盘近 7 日订单柱状图（Canvas 真实绘制，含 DPR 适配） | 打开后台仪表盘、切换时间 | `admin.html` L272-L305 |

关键代码摘录：

```css
/* 动画 1、2：公共关键帧（yuqinghua.css） */
@keyframes yu-fade-up{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
@keyframes yu-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}
.yu-anim-up{animation:yu-fade-up .45s ease both}
.yu-anim-pulse{animation:yu-pulse 1.6s ease-in-out infinite}
```

```js
/* 动画 5：秒杀进度条平滑增长（seckill.html） */
setTimeout(function(){
  document.querySelectorAll('.yu-seckill__bar i').forEach(function(b){
    b.style.width = b.getAttribute('data-p') + '%';   /* CSS transition: width .9s ease */
  });
}, 200);

/* 动画 6：Canvas 柱状图（admin.html） */
var canvas = document.getElementById('yuChart');
var ctx = canvas.getContext('2d');
ctx.fillRect(cx - barW / 2, y, barW, bh);   /* 按接口 series 数据逐日绘制 */
```

---

## 七、页面截图

| 页面 | 截图 |
|------|------|
| 首页 `index.html` | ![首页](screenshots/stage3-home.png) |
| 列表页 `list.html`（家居日用，共 16 件 / 2 页） | ![列表页](screenshots/stage3-list.png) |
| 详情页 `detail.html?id=3` | ![详情页](screenshots/stage3-detail.png) |
| 登录页 `login.html` | ![登录页](screenshots/stage3-login.png) |
| 注册页 `register.html` | ![注册页](screenshots/stage3-register.png) |
| 个人中心 `profile.html` | ![个人中心](screenshots/stage3-profile.png) |

> 截图使用 Edge 无头浏览器在 500×H 视口（414px 手机画布居中）真实渲染，数据来自本地 Express + SQLite 接口，非静态拼图。

---

## 八、验收自查

| 检查项 | 要求 | 完成情况 |
|--------|------|----------|
| 目录结构 | 前后端分离、资源分类、英文命名 | ✅ `frontend/` + `backend/`，`assets/{css,js,images,fonts}` |
| 页面文件 | index / list / detail / login / register / profile | ✅ 六页齐全（原 category/mine 已改为 list/profile） |
| 页头 / 主体 / 页脚 | 六页均完整 | ✅ 页脚由公共脚本统一注入 |
| viewport | 每页 `<head>` 设置 | ✅ 六页一致 |
| 统一外部 CSS | 姓名全拼命名、全站唯一 | ✅ `yuqinghua.css` |
| 文件头注释 | 姓名、学号、时间 | ✅ 六页均含 |
| 还原路径 | 至少 1 页高精度还原或原创原型 | ✅ 首页/详情高精度还原京东 APP；附原型稿与截图 |
| 列表页布局 | Flex 或 Grid 适配所选端 | ✅ Flex 分栏 + Grid 三列 |
| 详情页传参 | URL 传 id 加载数据，内容多于列表 | ✅ `detail.html?id=`，含图文详情与相关推荐 |
| 静态资源 | 图片/图标/字体本地 | ✅ 39 个本地图片，0 个外链，系统本地字体 |
| 自定义图标 | ≥ 3 处 | ✅ PNG 双态底栏 + 内联 SVG + 本地 SVG 插画（6 类） |
| JS 效果 | ≥ 6 个，记录用途/触发/代码 | ✅ 10 个（见 6.1） |
| 动画 | ≥ 3 处 | ✅ 6 处（见 6.2） |
