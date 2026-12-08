/* ==========================================================================
   京东 APP 仿站 —— 公共脚本
   作者：于清华   学号：24002120419   时间：2026-12-08
   包含：接口请求封装(yuApi)、登录态管理、Toast、底部导航、懒加载、
        数字滚动、轮播、返回顶部、Tab 切换等公共交互效果
   ========================================================================== */
(function (global) {
  'use strict';

  /* ---------- 0. 统一页脚（保证每页结构完整：页头 / 主体 / 页脚） ---------- */
  function renderFooter() {
    if (document.querySelector('.yu-footer')) return;
    var phone = document.querySelector('.yu-phone');
    if (!phone || phone.classList.contains('yu-explore')) return; /* 逛为全屏视频流，不插入页脚 */
    /* 分类页为固定高度+内部滚动，页脚需插入右侧滚动容器内 */
    var host = phone.querySelector('.yu-cat__main') || phone;
    var ft = document.createElement('footer');
    ft.className = 'yu-footer';
    ft.innerHTML =
      '<p class="yu-footer__links">' +
        '<a href="index.html">首页</a>' +
        '<a href="list.html">分类</a>' +
        '<a href="search.html">搜索</a>' +
        '<a href="knowledge.html">知识库</a>' +
        '<a href="login.html">登录</a>' +
        '<a href="register.html">注册</a>' +
      '</p>' +
      '<p>© 2026 京东 APP 仿站 · 高级网页设计 I 课程作品</p>' +
      '<p>于清华　24002120419</p>';
    host.appendChild(ft);
  }

  /* ---------- 1. 本地 Mock 数据（fetch 失败时的兜底，保证 file:// 下可用） ---------- */
  var YU_FALLBACK = {
    products: [
      { id: 1, title: '桔子姑娘大包抽纸5层加厚 母婴适用纸巾', price: 3.29, origin: 6.58, sales: '8万+', img: 'tissue', tag: '买贵双倍赔' },
      { id: 2, title: '心相印 茶语丝享抽纸 3层压花 130抽', price: 5.98, origin: 7.98, sales: '20万+', img: 'tissue-green', tag: '满29减5' },
      { id: 3, title: '卡诗黑钻精油 修护受损发质 30ml', price: 119.9, origin: 199, sales: '2万+', img: 'kerastase', tag: '国家补贴' },
      { id: 4, title: '南孚电池 7号 2粒装 聚能环5代', price: 9.9, origin: 12.9, sales: '50万+', img: 'battery', tag: '秒杀' },
      { id: 5, title: '绿谷纸巾 三层厚实 学生宿舍必备', price: 14.9, origin: 21.9, sales: '3万+', img: 'tissue-green', tag: '1元特价' },
      { id: 6, title: '罗森 关东煮 章鱼烧 35g', price: 3.9, origin: 5.9, sales: '1万+', img: 'food', tag: '满15减5' }
    ],
    categories: [
      { id: 1, name: '手机数码', icon: 'phone', desc: '手机 数码 摄影 影音' },
      { id: 2, name: '家用电器', icon: 'appliance', desc: '电视 空调 洗衣机 冰箱' },
      { id: 3, name: '美妆护肤', icon: 'beauty', desc: '面部护肤 彩妆 香水' },
      { id: 4, name: '食品生鲜', icon: 'food', desc: '零食 饮料 生鲜 粮油' },
      { id: 5, name: '母婴玩具', icon: 'baby', desc: '奶粉 纸尿裤 玩具' },
      { id: 6, name: '家居日用', icon: 'home', desc: '纸巾 收纳 清洁 家纺' },
      { id: 7, name: '服饰鞋包', icon: 'clothes', desc: '女装 男装 鞋靴 箱包' },
      { id: 8, name: '医药健康', icon: 'health', desc: '药品 保健 医疗器械' }
    ],
    messages: [
      { id: 1, type: '精选', title: '采销甄选', desc: '低至五折，限时福利，快去看看吧~', time: '刚刚', action: '去看看' },
      { id: 2, type: '好物推荐', title: '你好', desc: '为你精选了好物，点击查看', time: '14:08', action: '查看' },
      { id: 3, type: '物流', title: '您的订单已发货', desc: '顺丰快递 SF1234567890', time: '昨天', action: '查物流' },
      { id: 4, type: '优惠', title: '4条新消息', desc: '学生会员领17元外卖餐补', time: '12-01', action: '领取' }
    ],
    cart: [
      { id: 1, shop: '罗森（1166高尔基路万岁街店）', title: '【罗森】关东煮 章鱼烧 35g/个', spec: '清汤', price: 3.9, origin: 5.9, qty: 1, img: 'food', promo: '满15减5' },
      { id: 2, shop: '罗森（1166高尔基路万岁街店）', title: '【套装】【熬点套餐】北极翅,调味萝卜,魔芋', spec: '1套/套', price: 12.1, origin: 17.1, qty: 1, img: 'food', promo: '已享满15减5' }
    ],
    seckill: [
      { id: 101, title: '【日本NO.1】湿疹膏 30g', img: 'medicine', tags: ['7天价保','7天无理由退货','上门换新'], price: 9.9, discount: '1.27折', origin: 78, progress: 36, sales: '回头客2千', shop: '榛原制药个人护理京东', exclusive: true, self: true },
      { id: 102, title: '欧莱雅 面膜 体验装2片', img: 'mask', tags: ['7天价保','7天无理由退货','闪电退款'], price: 8.9, discount: '4.48折', origin: 19.9, progress: 74, sales: '回头客10万+', shop: '欧莱雅京东自营官方旗舰店', exclusive: true, self: true },
      { id: 103, title: '维达 迷你抽纸 超韧手帕纸', img: 'tissue-vinda', tags: ['包邮','买贵双倍赔','7天价保'], price: 1.98, discount: '90天最低价', origin: 3.9, progress: 37, sales: '已售5万+', shop: '维达京东自营旗舰店', exclusive: false, self: true },
      { id: 104, title: '清风 抽纸 4层320张*4包', img: 'tissue-qingfeng', tags: ['包邮','买贵双倍赔','7天价保'], price: 9.9, discount: '5.9折', origin: 16.9, progress: 52, sales: '已售8万+', shop: '清风京东自营旗舰店', exclusive: false, self: true }
    ]
  };

  global.YU_FALLBACK = YU_FALLBACK;

  /* ---------- 2. fetch 封装：优先请求本地 JSON，失败回退 Blob ---------- */
  function yuFetch(name) {
    function fromBlob() {
      var payload = YU_FALLBACK[name] || [];
      var blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      return fetch(url).then(function (r) { return r.json(); })
        .finally(function () { URL.revokeObjectURL(url); });
    }
    // file:// 协议下浏览器禁止 fetch 本地 JSON（CORS），直接走内置 Mock 接口，避免控制台报错
    if (location.protocol === 'file:') return fromBlob();
    var localPath = 'data/' + name + '.json';
    return fetch(localPath, { cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .catch(fromBlob);
  }
  global.yuFetch = yuFetch;

  /* ---------- 3. Toast 轻提示 ---------- */
  var toastTimer = null;
  function yuToast(msg, duration) {
    var el = document.querySelector('.yu-toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'yu-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, duration || 1800);
  }
  global.yuToast = yuToast;

  /* ---------- 3.5 后端接口封装 / 登录态 ---------- */
  function yuApi(path, options) {
    options = options || {};
    var headers = Object.assign({}, options.headers || {});
    var token = localStorage.getItem('yu_token');
    if (token) headers.Authorization = 'Bearer ' + token;
    var body = options.body;
    if (body && typeof body === 'object' && !(body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(body);
    }
    return fetch('/api' + path, {
      method: options.method || 'GET',
      headers: headers,
      body: body
    }).then(function (r) {
      return r.json().catch(function () { return { code: r.status, msg: '响应解析失败' }; })
        .then(function (data) {
          console.log('[API]', options.method || 'GET', path, data);
          if (!r.ok || data.code !== 0) {
            var err = new Error(data.msg || data.message || ('HTTP ' + r.status));
            err.code = data.code;
            err.status = r.status;
            /* 统一鉴权拦截：401 清除登录态并跳转登录页（登录/注册页自身除外） */
            if (r.status === 401 && !/login\.html|register\.html/i.test(location.pathname)) {
              yuClearAuth();
              location.href = 'login.html?redirect=' + encodeURIComponent(location.pathname.split('/').pop() + location.search);
            }
            throw err;
          }
          return data;
        });
    });
  }
  global.yuApi = yuApi;

  function yuSaveAuth(token, user) {
    localStorage.setItem('yu_token', token);
    localStorage.setItem('yu_user', JSON.stringify(user || {}));
  }
  function yuGetUser() {
    try { return JSON.parse(localStorage.getItem('yu_user') || 'null'); } catch (e) { return null; }
  }
  function yuClearAuth() {
    localStorage.removeItem('yu_token');
    localStorage.removeItem('yu_user');
  }
  function yuLogout() {
    return yuApi('/auth/logout', { method: 'POST' }).catch(function () {}).then(function () {
      yuClearAuth();
      location.href = 'login.html';
    });
  }
  function yuRequireLogin() {
    if (localStorage.getItem('yu_token')) return true;
    location.href = 'login.html?redirect=' + encodeURIComponent(location.pathname.split('/').pop() + location.search);
    return false;
  }
  global.yuSaveAuth = yuSaveAuth;
  global.yuGetUser = yuGetUser;
  global.yuClearAuth = yuClearAuth;
  global.yuLogout = yuLogout;
  global.yuRequireLogin = yuRequireLogin;

  /* ---------- 4. 底部导航激活态 ---------- */
  function initTabbar(active) {
    var items = document.querySelectorAll('.yu-tabbar__item');
    var map = {
      home: 'index.html', explore: 'explore.html', message: 'message.html',
      cart: 'cart.html', mine: 'profile.html'
    };
    items.forEach(function (item) {
      var name = item.getAttribute('data-tab');
      item.classList.toggle('is-active', name === active);
      item.addEventListener('click', function () {
        // 先切到点红的选中态（被点变红，其余恢复描边），再跳转到对应页面
        items.forEach(function (el) { el.classList.remove('is-active'); });
        item.classList.add('is-active');
        var target = map[name];
        if (target && name !== active) {
          setTimeout(function () { location.href = target; }, 120);
        }
      });
    });
  }
  global.initTabbar = initTabbar;

  /* ---------- 5. 图片懒加载（IntersectionObserver） ---------- */
  function initLazyload() {
    if (!('IntersectionObserver' in global)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          var img = e.target;
          var src = img.getAttribute('data-src');
          if (src) { img.src = src; img.removeAttribute('data-src'); }
          io.unobserve(img);
        }
      });
    }, { rootMargin: '120px' });
    document.querySelectorAll('img[data-src]').forEach(function (img) { io.observe(img); });
  }
  global.initLazyload = initLazyload;

  /* ---------- 6. 数字滚动动画 ---------- */
  function countUp(el, target, duration) {
    if (!el) return;
    var start = 0, t0 = null;
    duration = duration || 900;
    function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min((ts - t0) / duration, 1);
      var ease = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(start + (target - start) * ease);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  global.countUp = countUp;

  /* ---------- 7. 轮播图 ---------- */
  function initCarousel(root, interval) {
    if (!root) return null;
    var slides = root.querySelectorAll('.yu-carousel__slide');
    var dots = root.querySelectorAll('.yu-carousel__dot');
    var idx = 0, timer = null;
    function go(i) {
      idx = (i + slides.length) % slides.length;
      slides.forEach(function (s, n) { s.style.opacity = n === idx ? 1 : 0; });
      dots.forEach(function (d, n) { d.classList.toggle('is-on', n === idx); });
    }
    function play() { timer = setInterval(function () { go(idx + 1); }, interval || 3500); }
    function stop() { clearInterval(timer); }
    dots.forEach(function (d, n) { d.addEventListener('click', function () { go(n); }); });
    var startX = 0;
    root.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; stop(); }, { passive: true });
    root.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1));
      play();
    }, { passive: true });
    go(0); play();
    return { go: go, stop: stop };
  }
  global.initCarousel = initCarousel;

  /* ---------- 8. 返回顶部 ---------- */
  function initBacktop(scrollRoot, threshold) {
    var btn = document.querySelector('.yu-backtop');
    if (!btn) return;
    threshold = threshold || 300;
    scrollRoot.addEventListener('scroll', function () {
      btn.classList.toggle('is-show', scrollRoot.scrollTop > threshold);
    }, { passive: true });
    btn.addEventListener('click', function () {
      scrollRoot.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
  global.initBacktop = initBacktop;

  /* ---------- 9. Tab 切换通用 ---------- */
  function initTabs(tabSelector, panelSelector, activeClass) {
    var tabs = document.querySelectorAll(tabSelector);
    var panels = document.querySelectorAll(panelSelector);
    if (!tabs.length) return;
    activeClass = activeClass || 'is-active';
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () {
        tabs.forEach(function (t) { t.classList.remove(activeClass); });
        panels.forEach(function (p) { p.style.display = 'none'; });
        tab.classList.add(activeClass);
        if (panels[i]) panels[i].style.display = '';
      });
    });
  }
  global.initTabs = initTabs;

  /* ---------- 10. DOM 就绪统一初始化 ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    initLazyload();
    renderFooter();
    var toast = document.createElement('div');
    toast.className = 'yu-toast';
    document.body.appendChild(toast);

    /* 悬浮可拖动 AI 客服挂件（RAG 问答）：仅在指定页面注入 */
    var YU_AI_PAGES = ['index.html', 'detail.html', 'list.html', 'search.html', 'profile.html', 'cart.html', 'explore.html', 'message.html'];
    var cur = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    if (YU_AI_PAGES.indexOf(cur) >= 0) {
      var s = document.createElement('script');
      s.src = 'assets/js/ai-widget.js';
      document.body.appendChild(s);
    }
  });

})(window);
