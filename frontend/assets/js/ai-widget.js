/* ==========================================================================
   京东 APP 仿站 —— 悬浮可拖动 AI 客服挂件（RAG 问答）
   作者：于清华   学号：24002120419   时间：2026-12-08
   功能：圆形悬浮球（可拖动，位置记忆）+ 聊天面板（流式输出 / 引用来源 / 多轮会话）
   用法：在需要出现的页面末尾引入 <script src="assets/js/ai-widget.js"></script>
   ========================================================================== */
(function () {
  'use strict';
  if (window.YU_AI_WIDGET_LOADED) return;
  window.YU_AI_WIDGET_LOADED = true;

  var STORAGE_POS = 'yu_ai_widget_pos';
  var STORAGE_SESSION = 'yu_ai_session';
  var API = '/api';
  var BALL = 56;

  /* ---------- 注入样式 ---------- */
  var style = document.createElement('style');
  style.textContent = [
    '.yu-ai-ball{position:fixed;z-index:9998;width:' + BALL + 'px;height:' + BALL + 'px;border-radius:50%;',
    'background:linear-gradient(135deg,#ff5a3c,#e1251b);box-shadow:0 6px 16px rgba(225,37,27,.45);',
    'display:flex;align-items:center;justify-content:center;cursor:grab;touch-action:none;user-select:none;transition:transform .12s}',
    '.yu-ai-ball:active{cursor:grabbing;transform:scale(.94)}',
    '.yu-ai-ball svg{width:30px;height:30px;fill:#fff}',
    '.yu-ai-ball__dot{position:absolute;top:4px;right:4px;width:9px;height:9px;border-radius:50%;background:#ffd000;border:2px solid #fff}',
    '.yu-ai-panel{position:fixed;z-index:9999;width:min(92vw,340px);height:min(64vh,500px);',
    'background:#fff;border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.22);display:flex;flex-direction:column;',
    'overflow:hidden;transform-origin:bottom right;animation:yuAiPop .18s ease-out}',
    '@keyframes yuAiPop{from{opacity:0;transform:scale(.9)}to{opacity:1;transform:scale(1)}}',
    '.yu-ai-panel__hd{display:flex;align-items:center;gap:8px;padding:10px 12px;background:linear-gradient(135deg,#ff5a3c,#e1251b);color:#fff}',
    '.yu-ai-panel__hd b{font-size:15px;flex:1}',
    '.yu-ai-panel__hd a,.yu-ai-panel__hd span{color:#fff;font-size:12px;opacity:.92;cursor:pointer;text-decoration:none}',
    '.yu-ai-panel__body{flex:1;overflow-y:auto;padding:10px;background:#f6f6f6;display:flex;flex-direction:column;gap:8px}',
    '.yu-ai-msg{max-width:84%;padding:8px 10px;border-radius:10px;font-size:13px;line-height:1.5;word-break:break-word;white-space:pre-wrap}',
    '.yu-ai-msg--user{align-self:flex-end;background:#e1251b;color:#fff;border-bottom-right-radius:2px}',
    '.yu-ai-msg--ai{align-self:flex-start;background:#fff;color:#333;border-bottom-left-radius:2px;box-shadow:0 1px 2px rgba(0,0,0,.06)}',
    '.yu-ai-cite{margin-top:4px;display:flex;flex-wrap:wrap;gap:4px}',
    '.yu-ai-cite__tag{font-size:10px;background:#fff1ef;color:#e1251b;border:1px solid #ffd6d1;border-radius:8px;padding:1px 6px}',
    '.yu-ai-loading{align-self:flex-start;background:#fff;color:#999;padding:8px 12px;border-radius:10px;font-size:12px}',
    '.yu-ai-loading::after{content:"";display:inline-block;width:5px;height:5px;border-radius:50%;background:#bbb;margin-left:4px;animation:yuAiBlink 1s infinite}',
    '@keyframes yuAiBlink{0%,100%{opacity:.2}50%{opacity:1}}',
    '.yu-ai-panel__ft{padding:8px;border-top:1px solid #eee;background:#fff;display:flex;gap:6px;align-items:flex-end}',
    '.yu-ai-input{flex:1;border:1px solid #e3e3e3;border-radius:10px;padding:7px 9px;font-size:13px;resize:none;max-height:80px;outline:none;font-family:inherit}',
    '.yu-ai-input:focus{border-color:#e1251b}',
    '.yu-ai-send{background:#e1251b;color:#fff;border-radius:10px;padding:0 14px;height:34px;font-size:13px;flex-shrink:0}',
    '.yu-ai-send:disabled{background:#ccc}',
    '.yu-ai-empty{text-align:center;color:#bbb;font-size:12px;padding:20px 0}'
  ].join('');
  document.head.appendChild(style);

  /* ---------- DOM ---------- */
  var ball = document.createElement('div');
  ball.className = 'yu-ai-ball';
  ball.innerHTML = '<span class="yu-ai-ball__dot"></span>' +
    '<svg viewBox="0 0 24 24"><path d="M12 2a2 2 0 0 1 2 2v.5A6 6 0 0 1 19.5 11h.5a1 1 0 0 1 1 1v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a1 1 0 0 1 1-1h.5A6 6 0 0 1 10 4.5V4a2 2 0 0 1 2-2zm-3 10a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm6 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm-4.5 4h3l-.7 1.4a.6.6 0 0 1-1 .1L10.5 16z"/></svg>';

  var panel = document.createElement('div');
  panel.className = 'yu-ai-panel';
  panel.style.display = 'none';
  panel.innerHTML =
    '<div class="yu-ai-panel__hd">' +
      '<b>京言 AI 客服</b>' +
      '<a href="knowledge.html" target="_blank">知识库</a>' +
      '<span id="yuAiNew">新会话</span>' +
      '<span id="yuAiClose">✕</span>' +
    '</div>' +
    '<div class="yu-ai-panel__body" id="yuAiBody"></div>' +
    '<div class="yu-ai-panel__ft">' +
      '<textarea class="yu-ai-input" id="yuAiInput" rows="1" placeholder="向 AI 客服提问，基于知识库回答…"></textarea>' +
      '<button class="yu-ai-send" id="yuAiSend">发送</button>' +
    '</div>';

  document.body.appendChild(ball);
  document.body.appendChild(panel);

  var body = panel.querySelector('#yuAiBody');
  var input = panel.querySelector('#yuAiInput');
  var sendBtn = panel.querySelector('#yuAiSend');

  /* ---------- 工具 ---------- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function getFrame() {
    var p = document.querySelector('.yu-phone');
    if (p) { var r = p.getBoundingClientRect(); return { left: r.left, right: r.right, width: r.width }; }
    return { left: 0, right: window.innerWidth, width: window.innerWidth };
  }
  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }

  function setPos(x, y) {
    var f = getFrame();
    x = clamp(x, f.left, f.right - BALL);
    y = clamp(y, 0, window.innerHeight - BALL);
    ball.style.left = x + 'px';
    ball.style.top = y + 'px';
    return { x: x, y: y };
  }
  function loadPos() {
    var f = getFrame();
    var def = { x: f.right - BALL - 12, y: window.innerHeight - BALL - 90 };
    try {
      var s = JSON.parse(localStorage.getItem(STORAGE_POS) || 'null');
      if (s && typeof s.x === 'number') return setPos(s.x, s.y);
    } catch (e) {}
    return setPos(def.x, def.y);
  }
  function savePos(p) { try { localStorage.setItem(STORAGE_POS, JSON.stringify(p)); } catch (e) {} }

  var pos = { x: 0, y: 0 };
  function initPos() { pos = loadPos(); }

  /* ---------- 拖动 ---------- */
  var dragging = false, moved = false, sx = 0, sy = 0, ox = 0, oy = 0;
  ball.addEventListener('pointerdown', function (e) {
    dragging = true; moved = false;
    sx = e.clientX; sy = e.clientY; ox = pos.x; oy = pos.y;
    ball.setPointerCapture(e.pointerId);
  });
  ball.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
    pos = setPos(ox + dx, oy + dy);
  });
  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    savePos(pos);
    if (!moved) togglePanel();
  }
  ball.addEventListener('pointerup', endDrag);
  ball.addEventListener('pointercancel', endDrag);

  /* ---------- 面板位置 ---------- */
  function placePanel() {
    var f = getFrame();
    var pw = Math.min(f.width - 16, 340);
    panel.style.width = pw + 'px';
    var ph = Math.min(window.innerHeight * 0.64, 500);
    panel.style.height = ph + 'px';
    var left = clamp(pos.x + BALL - pw, f.left + 8, f.right - pw - 8);
    var top = pos.y - ph - 10;
    if (top < 8) top = pos.y + BALL + 10; // 球在顶部时面板放下方
    panel.style.left = left + 'px';
    panel.style.top = top + 'px';
  }
  function togglePanel() {
    if (panel.style.display === 'none') {
      panel.style.display = 'flex';
      placePanel();
      if (!body.children.length) loadHistory();
      setTimeout(function () { input.focus(); }, 50);
    } else {
      panel.style.display = 'none';
    }
  }
  panel.querySelector('#yuAiClose').addEventListener('click', function () { panel.style.display = 'none'; });
  window.addEventListener('resize', function () { pos = loadPos(); if (panel.style.display !== 'none') placePanel(); });

  /* ---------- 会话 ---------- */
  function getSessionId() { try { return localStorage.getItem(STORAGE_SESSION) || ''; } catch (e) { return ''; } }
  function setSessionId(id) { try { localStorage.setItem(STORAGE_SESSION, id); } catch (e) {} }

  panel.querySelector('#yuAiNew').addEventListener('click', function () {
    setSessionId('');
    body.innerHTML = '<div class="yu-ai-empty">已开启新会话，基于知识库提问吧～</div>';
  });

  function renderMsg(role, text, citations) {
    var div = document.createElement('div');
    div.className = 'yu-ai-msg yu-ai-msg--' + (role === 'user' ? 'user' : 'ai');
    div.appendChild(document.createTextNode(text || '')); // textContent 安全，CSS pre-wrap 渲染换行
    if (citations && citations.length) {
      var c = document.createElement('div');
      c.className = 'yu-ai-cite';
      citations.forEach(function (cit) {
        var t = document.createElement('span');
        t.className = 'yu-ai-cite__tag';
        t.textContent = '来源: ' + cit.docName + ' (' + cit.score + ')';
        c.appendChild(t);
      });
      div.appendChild(c);
    }
    body.appendChild(div);
    body.scrollTop = body.scrollHeight;
    return div;
  }

  function loadHistory() {
    var sid = getSessionId();
    if (!sid) { body.innerHTML = '<div class="yu-ai-empty">我是京东 AI 客服，已接入知识库。\n有问题尽管问我～</div>'; return; }
    fetch(API + '/sessions/' + sid + '/messages').then(function (r) { return r.json(); }).then(function (res) {
      console.log('[AI] 历史消息:', res);
      if (res.code === 0 && res.data && res.data.length) {
        body.innerHTML = '';
        res.data.forEach(function (m) { renderMsg(m.role, m.content, m.citations); });
      } else {
        body.innerHTML = '<div class="yu-ai-empty">我是京东 AI 客服，已接入知识库。\n有问题尽管问我～</div>';
      }
    }).catch(function () { body.innerHTML = '<div class="yu-ai-empty">历史加载失败</div>'; });
  }

  /* ---------- 发送（流式）---------- */
  var abortCtrl = null, generating = false;

  function stopGen() {
    if (abortCtrl) { try { abortCtrl.abort(); } catch (e) {} abortCtrl = null; }
    generating = false;
    sendBtn.textContent = '发送';
    sendBtn.disabled = false;
  }
  function endGen() { // 正常流式结束：只复位 UI，不 abort，避免控制台出现 ERR_ABORTED
    abortCtrl = null;
    generating = false;
    sendBtn.textContent = '发送';
    sendBtn.disabled = false;
  }

  function send() {
    var msg = input.value.trim();
    if (!msg || generating) return;
    if (body.querySelector('.yu-ai-empty')) body.innerHTML = '';
    renderMsg('user', msg);
    input.value = '';
    generating = true;
    sendBtn.textContent = '停止';
    sendBtn.disabled = false;

    var loading = document.createElement('div');
    loading.className = 'yu-ai-loading';
    loading.textContent = '正在检索知识库并思考';
    body.appendChild(loading);
    body.scrollTop = body.scrollHeight;

    var sid = getSessionId();
    var payload = { sessionId: sid || null, message: msg, stream: true };
    console.log('[AI] 请求 /api/ai/chat:', payload);

    abortCtrl = new AbortController();
    fetch(API + '/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: abortCtrl.signal
    }).then(function (resp) {
      if (!resp.ok || !resp.body) throw new Error('HTTP ' + resp.status);
      var reader = resp.body.getReader();
      var decoder = new TextDecoder();
      var buffer = '', full = '', aiBubble = null, citations = [];
      function pump() {
        return reader.read().then(function (res) {
          if (res.done) { finish(); return; }
          buffer += decoder.decode(res.value, { stream: true });
          var idx;
          while ((idx = buffer.indexOf('\n')) >= 0) {
            var line = buffer.slice(0, idx).trim();
            buffer = buffer.slice(idx + 1);
            if (!line.startsWith('data:')) continue;
            var p = line.slice(5).trim();
            if (!p) continue;
            try {
              var obj = JSON.parse(p);
              if (obj.type === 'delta' && obj.content) {
                if (loading) { loading.remove(); loading = null; }
                if (!aiBubble) aiBubble = renderMsg('ai', '');
                full += obj.content;
                aiBubble.firstChild.nodeValue = full; // text node
                body.scrollTop = body.scrollHeight;
              } else if (obj.type === 'done') {
                if (obj.sessionId) setSessionId(obj.sessionId);
                citations = obj.citations || [];
              } else if (obj.type === 'error') {
                throw new Error(obj.msg || '生成失败');
              }
            } catch (e) { if (e.message && e.message.indexOf('生成失败') >= 0) throw e; }
          }
          return pump();
        });
      }
      function finish() {
        if (loading) { loading.remove(); loading = null; }
        if (!aiBubble) aiBubble = renderMsg('ai', full || '（无回复）');
        if (citations.length) {
          var c = document.createElement('div');
          c.className = 'yu-ai-cite';
          citations.forEach(function (cit) {
            var t = document.createElement('span');
            t.className = 'yu-ai-cite__tag';
            t.textContent = '来源: ' + cit.docName + ' (' + cit.score + ')';
            c.appendChild(t);
          });
          aiBubble.appendChild(c);
        }
        console.log('[AI] 完整回复:', full, '引用:', citations);
        endGen();
      }
      return pump().catch(function (e) {
        if (loading) { loading.remove(); loading = null; }
        renderMsg('ai', '⚠ 出错了：' + (e.message || '请求中断'));
        stopGen();
      });
    }).catch(function (e) {
      if (loading) { loading.remove(); loading = null; }
      renderMsg('ai', '⚠ 无法连接后端服务，请确认后端已启动（npm start）。' + (e.message || ''));
      stopGen();
    });
  }

  sendBtn.addEventListener('click', function () { if (generating) { stopGen(); } else { send(); } });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (generating) stopGen(); else send(); }
  });

  /* ---------- 启动 ---------- */
  function init() {
    initPos();
    // 页面加载完成后再校准一次位置（等手机框布局稳定）
    setTimeout(initPos, 300);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
