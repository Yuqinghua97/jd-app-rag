/* 姓名：于清华 | 学号：24002120419 | 时间：2026-12-09 | 大模型：Kimi-K3.1-Pro */
(function (yqh_global) {
  'use strict';

  /* ---------- 0. 统一页脚（保证每页结构完整：页头 / 主体 / 页脚） ---------- */
  function yqh_renderFooter() {
    if (document.querySelector('.yqh_footer')) return;
    var yqh_phone = document.querySelector('.yqh_phone');
    if (!yqh_phone || yqh_phone.classList.contains('yqh_explore')) return; /* 逛为全屏视频流，不插入页脚 */
    /* 分类页为固定高度+内部滚动，页脚需插入右侧滚动容器内 */
    var yqh_host = yqh_phone.querySelector('.yqh_cat__main') || yqh_phone;
    var yqh_ft = document.createElement('footer');
    yqh_ft.className = 'yqh_footer';
    yqh_ft.innerHTML =
      '<p class="yqh_footer__links">' +
        '<a href="index.html">首页</a>' +
        '<a href="list.html">分类</a>' +
        '<a href="search.html">搜索</a>' +
        '<a href="knowledge.html">知识库</a>' +
        '<a href="login.html">登录</a>' +
        '<a href="register.html">注册</a>' +
      '</p>' +
      '<p>© 2026 京东 APP 仿站 · 高级网页设计 I 课程作品</p>' +
      '<p>于清华　24002120419</p>';
    yqh_host.appendChild(yqh_ft);
  }

  /* ---------- 1. 本地 Mock 数据（fetch 失败时的兜底，保证 file:// 下可用） ---------- */
  var yqh_fallback = {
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

  yqh_global.yqh_fallback = yqh_fallback;

  /* ---------- 2. fetch 封装：优先请求本地 JSON，失败回退 Blob ---------- */
  function yqh_fetch(yqh_name) {
    function yqh_fromBlob() {
      var yqh_payload = yqh_fallback[yqh_name] || [];
      var yqh_blob = new Blob([JSON.stringify(yqh_payload)], { type: 'application/json' });
      var yqh_url = URL.createObjectURL(yqh_blob);
      return fetch(yqh_url).then(function (yqh_r) { return yqh_r.json(); })
        .finally(function () { URL.revokeObjectURL(yqh_url); });
    }
    // file:// 协议下浏览器禁止 fetch 本地 JSON（CORS），直接走内置 Mock 接口，避免控制台报错
    if (location.protocol === 'file:') return yqh_fromBlob();
    var yqh_localPath = 'data/' + yqh_name + '.json';
    return fetch(yqh_localPath, { cache: 'no-store' })
      .then(function (yqh_r) {
        if (!yqh_r.ok) throw new Error('HTTP ' + yqh_r.status);
        return yqh_r.json();
      })
      .catch(yqh_fromBlob);
  }
  yqh_global.yqh_fetch = yqh_fetch;

  /* ---------- 3. Toast 轻提示 ---------- */
  var yqh_toastTimer = null;
  function yqh_toast(yqh_msg, yqh_duration) {
    var yqh_el = document.querySelector('.yqh_toast');
    if (!yqh_el) {
      yqh_el = document.createElement('div');
      yqh_el.className = 'yqh_toast';
      document.body.appendChild(yqh_el);
    }
    yqh_el.textContent = yqh_msg;
    yqh_el.classList.add('yqh_is-show');
    clearTimeout(yqh_toastTimer);
    yqh_toastTimer = setTimeout(function () { yqh_el.classList.remove('yqh_is-show'); }, yqh_duration || 1800);
  }
  yqh_global.yqh_toast = yqh_toast;

  /* ---------- 3.5 后端接口封装 / 登录态 ---------- */
  function yqh_api(yqh_path, yqh_options) {
    yqh_options = yqh_options || {};
    var yqh_headers = Object.assign({}, yqh_options.headers || {});
    var yqh_token = localStorage.getItem('yu_token');
    if (yqh_token) yqh_headers.Authorization = 'Bearer ' + yqh_token;
    var yqh_body = yqh_options.body;
    if (yqh_body && typeof yqh_body === 'object' && !(yqh_body instanceof FormData)) {
      yqh_headers['Content-Type'] = 'application/json';
      yqh_body = JSON.stringify(yqh_body);
    }
    return fetch('/api' + yqh_path, {
      method: yqh_options.method || 'GET',
      headers: yqh_headers,
      body: yqh_body
    }).then(function (yqh_r) {
      return yqh_r.json().catch(function () { return { code: yqh_r.status, msg: '响应解析失败' }; })
        .then(function (yqh_data) {
          console.log('[API]', yqh_options.method || 'GET', yqh_path, yqh_data);
          if (!yqh_r.ok || yqh_data.code !== 0) {
            var yqh_err = new Error(yqh_data.msg || yqh_data.message || ('HTTP ' + yqh_r.status));
            yqh_err.code = yqh_data.code;
            yqh_err.status = yqh_r.status;
            /* 统一鉴权拦截：401 清除登录态并跳转登录页（登录/注册页自身除外） */
            if (yqh_r.status === 401 && !/login\.html|register\.html/i.test(location.pathname)) {
              yqh_clearAuth();
              location.href = 'login.html?redirect=' + encodeURIComponent(location.pathname.split('/').pop() + location.search);
            }
            throw yqh_err;
          }
          return yqh_data;
        });
    });
  }
  yqh_global.yqh_api = yqh_api;

  function yqh_saveAuth(yqh_token, yqh_user) {
    localStorage.setItem('yu_token', yqh_token);
    localStorage.setItem('yu_user', JSON.stringify(yqh_user || {}));
  }
  function yqh_getUser() {
    try { return JSON.parse(localStorage.getItem('yu_user') || 'null'); } catch (yqh_e) { return null; }
  }
  function yqh_clearAuth() {
    localStorage.removeItem('yu_token');
    localStorage.removeItem('yu_user');
  }
  function yqh_logout() {
    return yqh_api('/auth/logout', { method: 'POST' }).catch(function () {}).then(function () {
      yqh_clearAuth();
      location.href = 'login.html';
    });
  }
  function yqh_requireLogin() {
    if (localStorage.getItem('yu_token')) return true;
    location.href = 'login.html?redirect=' + encodeURIComponent(location.pathname.split('/').pop() + location.search);
    return false;
  }
  yqh_global.yqh_saveAuth = yqh_saveAuth;
  yqh_global.yqh_getUser = yqh_getUser;
  yqh_global.yqh_clearAuth = yqh_clearAuth;
  yqh_global.yqh_logout = yqh_logout;
  yqh_global.yqh_requireLogin = yqh_requireLogin;

  /* ---------- 4. 底部导航激活态 ---------- */
  function yqh_initTabbar(yqh_active) {
    var yqh_items = document.querySelectorAll('.yqh_tabbar__item');
    var yqh_map = {
      home: 'index.html', explore: 'explore.html', message: 'message.html',
      cart: 'cart.html', mine: 'profile.html'
    };
    yqh_items.forEach(function (yqh_item) {
      var yqh_name = yqh_item.getAttribute('data-tab');
      yqh_item.classList.toggle('yqh_is-active', yqh_name === yqh_active);
      yqh_item.addEventListener('click', function () {
        // 先切到点红的选中态（被点变红，其余恢复描边），再跳转到对应页面
        yqh_items.forEach(function (yqh_el) { yqh_el.classList.remove('yqh_is-active'); });
        yqh_item.classList.add('yqh_is-active');
        var yqh_target = yqh_map[yqh_name];
        if (yqh_target && yqh_name !== yqh_active) {
          setTimeout(function () { location.href = yqh_target; }, 120);
        }
      });
    });
  }
  yqh_global.yqh_initTabbar = yqh_initTabbar;

  /* ---------- 5. 图片懒加载（IntersectionObserver） ---------- */
  function yqh_initLazyload() {
    if (!('IntersectionObserver' in yqh_global)) return;
    var yqh_io = new IntersectionObserver(function (yqh_entries) {
      yqh_entries.forEach(function (yqh_e) {
        if (yqh_e.isIntersecting) {
          var yqh_img = yqh_e.target;
          var yqh_src = yqh_img.getAttribute('data-src');
          if (yqh_src) { yqh_img.src = yqh_src; yqh_img.removeAttribute('data-src'); }
          yqh_io.unobserve(yqh_img);
        }
      });
    }, { rootMargin: '120px' });
    document.querySelectorAll('img[data-src]').forEach(function (yqh_img) { yqh_io.observe(yqh_img); });
  }
  yqh_global.yqh_initLazyload = yqh_initLazyload;

  /* ---------- 6. 数字滚动动画 ---------- */
  function yqh_countUp(yqh_el, yqh_target, yqh_duration) {
    if (!yqh_el) return;
    var yqh_start = 0, yqh_t0 = null;
    yqh_duration = yqh_duration || 900;
    function yqh_step(yqh_ts) {
      if (!yqh_t0) yqh_t0 = yqh_ts;
      var yqh_p = Math.min((yqh_ts - yqh_t0) / yqh_duration, 1);
      var yqh_ease = 1 - Math.pow(1 - yqh_p, 3);
      yqh_el.textContent = Math.round(yqh_start + (yqh_target - yqh_start) * yqh_ease);
      if (yqh_p < 1) requestAnimationFrame(yqh_step);
    }
    requestAnimationFrame(yqh_step);
  }
  yqh_global.yqh_countUp = yqh_countUp;

  /* ---------- 7. 轮播图 ---------- */
  function yqh_initCarousel(yqh_root, yqh_interval) {
    if (!yqh_root) return null;
    var yqh_slides = yqh_root.querySelectorAll('.yqh_carousel__slide');
    var yqh_dots = yqh_root.querySelectorAll('.yqh_carousel__dot');
    var yqh_idx = 0, yqh_timer = null;
    function yqh_go(yqh_i) {
      yqh_idx = (yqh_i + yqh_slides.length) % yqh_slides.length;
      yqh_slides.forEach(function (yqh_s, yqh_n) { yqh_s.style.opacity = yqh_n === yqh_idx ? 1 : 0; });
      yqh_dots.forEach(function (yqh_d, yqh_n) { yqh_d.classList.toggle('yqh_is-on', yqh_n === yqh_idx); });
    }
    function yqh_play() { yqh_timer = setInterval(function () { yqh_go(yqh_idx + 1); }, yqh_interval || 3500); }
    function yqh_stop() { clearInterval(yqh_timer); }
    yqh_dots.forEach(function (yqh_d, yqh_n) { yqh_d.addEventListener('click', function () { yqh_go(yqh_n); }); });
    var yqh_startX = 0;
    yqh_root.addEventListener('touchstart', function (yqh_e) { yqh_startX = yqh_e.touches[0].clientX; yqh_stop(); }, { passive: true });
    yqh_root.addEventListener('touchend', function (yqh_e) {
      var yqh_dx = yqh_e.changedTouches[0].clientX - yqh_startX;
      if (Math.abs(yqh_dx) > 40) yqh_go(yqh_idx + (yqh_dx < 0 ? 1 : -1));
      yqh_play();
    }, { passive: true });
    yqh_go(0); yqh_play();
    return { go: yqh_go, stop: yqh_stop };
  }
  yqh_global.yqh_initCarousel = yqh_initCarousel;

  /* ---------- 8. 返回顶部 ---------- */
  function yqh_initBacktop(yqh_scrollRoot, yqh_threshold) {
    var yqh_btn = document.querySelector('.yqh_backtop');
    if (!yqh_btn) return;
    yqh_threshold = yqh_threshold || 300;
    yqh_scrollRoot.addEventListener('scroll', function () {
      yqh_btn.classList.toggle('yqh_is-show', yqh_scrollRoot.scrollTop > yqh_threshold);
    }, { passive: true });
    yqh_btn.addEventListener('click', function () {
      yqh_scrollRoot.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
  yqh_global.yqh_initBacktop = yqh_initBacktop;

  /* ---------- 9. Tab 切换通用 ---------- */
  function yqh_initTabs(yqh_tabSelector, yqh_panelSelector, yqh_activeClass) {
    var yqh_tabs = document.querySelectorAll(yqh_tabSelector);
    var yqh_panels = document.querySelectorAll(yqh_panelSelector);
    if (!yqh_tabs.length) return;
    yqh_activeClass = yqh_activeClass || 'yqh_is-active';
    yqh_tabs.forEach(function (yqh_tab, yqh_i) {
      yqh_tab.addEventListener('click', function () {
        yqh_tabs.forEach(function (yqh_t) { yqh_t.classList.remove(yqh_activeClass); });
        yqh_panels.forEach(function (yqh_p) { yqh_p.style.display = 'none'; });
        yqh_tab.classList.add(yqh_activeClass);
        if (yqh_panels[yqh_i]) yqh_panels[yqh_i].style.display = '';
      });
    });
  }
  yqh_global.yqh_initTabs = yqh_initTabs;

  /* ---------- 10. DOM 就绪统一初始化 ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    yqh_initLazyload();
    yqh_renderFooter();
    var yqh_toast = document.createElement('div');
    yqh_toast.className = 'yqh_toast';
    document.body.appendChild(yqh_toast);

    /* 悬浮可拖动 AI 客服挂件（RAG 问答）：仅在指定页面注入 */
    var yqh_aiPages = ['index.html', 'detail.html', 'list.html', 'search.html', 'profile.html', 'cart.html', 'explore.html', 'message.html'];
    var yqh_cur = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    if (yqh_aiPages.indexOf(yqh_cur) >= 0) {
      var yqh_s = document.createElement('script');
      yqh_s.src = 'js/ai-widget.js';
      document.body.appendChild(yqh_s);
    }
  });

})(window);
