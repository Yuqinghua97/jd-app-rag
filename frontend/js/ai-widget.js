/* 姓名：于清华 | 学号：24002120419 | 时间：2026-12-09 | 大模型：Kimi-K3.1-Pro */
(() => {
  'use strict';
  if (window.yqh_aiWidgetLoaded) return;
  window.yqh_aiWidgetLoaded = true;

  const yqh_storagePos = 'yqh_ai_widget_pos';
  const yqh_storageSession = 'yqh_ai_session';
  const yqh_apiBase = (window.YQH_API_BASE || '') + '/api';
  const yqh_ballSize = 56;

  /* ---------- 注入样式 ---------- */
  const yqh_style = document.createElement('style');
  yqh_style.textContent = [
    `.yqh_ai-ball{position:fixed;z-index:9998;width:${yqh_ballSize}px;height:${yqh_ballSize}px;border-radius:50%;`,
    'background:linear-gradient(135deg,#ff5a3c,#e1251b);box-shadow:0 6px 16px rgba(225,37,27,.45);',
    'display:flex;align-items:center;justify-content:center;cursor:grab;touch-action:none;user-select:none;transition:transform .12s}',
    '.yqh_ai-ball:active{cursor:grabbing;transform:scale(.94)}',
    '.yqh_ai-ball svg{width:30px;height:30px;fill:#fff}',
    '.yqh_ai-ball__dot{position:absolute;top:4px;right:4px;width:9px;height:9px;border-radius:50%;background:#ffd000;border:2px solid #fff}',
    '.yqh_ai-panel{position:fixed;z-index:9999;width:min(92vw,340px);height:min(64vh,500px);',
    'background:#fff;border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.22);display:flex;flex-direction:column;',
    'overflow:hidden;transform-origin:bottom right;animation:yqh_aiPop .18s ease-out}',
    '@keyframes yqh_aiPop{from{opacity:0;transform:scale(.9)}to{opacity:1;transform:scale(1)}}',
    '.yqh_ai-panel__hd{display:flex;align-items:center;gap:8px;padding:10px 12px;background:linear-gradient(135deg,#ff5a3c,#e1251b);color:#fff}',
    '.yqh_ai-panel__hd b{font-size:15px;flex:1}',
    '.yqh_ai-panel__hd a,.yqh_ai-panel__hd span{color:#fff;font-size:12px;opacity:.92;cursor:pointer;text-decoration:none}',
    '.yqh_ai-panel__body{flex:1;overflow-y:auto;padding:10px;background:#f6f6f6;display:flex;flex-direction:column;gap:8px}',
    '.yqh_ai-msg{max-width:84%;padding:8px 10px;border-radius:10px;font-size:13px;line-height:1.5;word-break:break-word;white-space:pre-wrap}',
    '.yqh_ai-msg--user{align-self:flex-end;background:#e1251b;color:#fff;border-bottom-right-radius:2px}',
    '.yqh_ai-msg--ai{align-self:flex-start;background:#fff;color:#333;border-bottom-left-radius:2px;box-shadow:0 1px 2px rgba(0,0,0,.06)}',
    '.yqh_ai-cite{margin-top:4px;display:flex;flex-wrap:wrap;gap:4px}',
    '.yqh_ai-cite__tag{font-size:10px;background:#fff1ef;color:#e1251b;border:1px solid #ffd6d1;border-radius:8px;padding:1px 6px}',
    '.yqh_ai-loading{align-self:flex-start;background:#fff;color:#999;padding:8px 12px;border-radius:10px;font-size:12px}',
    '.yqh_ai-loading::after{content:"";display:inline-block;width:5px;height:5px;border-radius:50%;background:#bbb;margin-left:4px;animation:yqh_aiBlink 1s infinite}',
    '@keyframes yqh_aiBlink{0%,100%{opacity:.2}50%{opacity:1}}',
    '.yqh_ai-panel__ft{padding:8px;border-top:1px solid #eee;background:#fff;display:flex;gap:6px;align-items:flex-end}',
    '.yqh_ai-input{flex:1;border:1px solid #e3e3e3;border-radius:10px;padding:7px 9px;font-size:13px;resize:none;max-height:80px;outline:none;font-family:inherit}',
    '.yqh_ai-input:focus{border-color:#e1251b}',
    '.yqh_ai-send{background:#e1251b;color:#fff;border-radius:10px;padding:0 14px;height:34px;font-size:13px;flex-shrink:0}',
    '.yqh_ai-send:disabled{background:#ccc}',
    '.yqh_ai-empty{text-align:center;color:#bbb;font-size:12px;padding:20px 0}'
  ].join('');
  document.head.appendChild(yqh_style);

  /* ---------- DOM ---------- */
  const yqh_ball = document.createElement('div');
  yqh_ball.className = 'yqh_ai-ball';
  yqh_ball.innerHTML = [
    '<span class="yqh_ai-ball__dot"></span>',
    '<svg viewBox="0 0 24 24"><path d="M12 2a2 2 0 0 1 2 2v.5A6 6 0 0 1 19.5 11h.5a1 1 0 0 1 1 1v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a1 1 0 0 1 1-1h.5A6 6 0 0 1 10 4.5V4a2 2 0 0 1 2-2zm-3 10a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm6 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm-4.5 4h3l-.7 1.4a.6.6 0 0 1-1 .1L10.5 16z"/></svg>'
  ].join('');

  const yqh_panel = document.createElement('div');
  yqh_panel.className = 'yqh_ai-panel';
  yqh_panel.style.display = 'none';
  yqh_panel.innerHTML = [
    '<div class="yqh_ai-panel__hd">',
    '<b>京言 AI 客服</b>',
    '<a href="knowledge.html" target="_blank">知识库</a>',
    '<span id="yqh_ai-panel__new">新会话</span>',
    '<span id="yqh_ai-panel__close">✕</span>',
    '</div>',
    '<div class="yqh_ai-panel__body" id="yqh_ai-panel__body"></div>',
    '<div class="yqh_ai-panel__ft">',
    '<textarea class="yqh_ai-input" id="yqh_ai-panel__input" rows="1" placeholder="向 AI 客服提问，基于知识库回答…"></textarea>',
    '<button class="yqh_ai-send" id="yqh_ai-panel__send">发送</button>',
    '</div>'
  ].join('');

  document.body.appendChild(yqh_ball);
  document.body.appendChild(yqh_panel);

  const yqh_body = yqh_panel.querySelector('#yqh_ai-panel__body');
  const yqh_input = yqh_panel.querySelector('#yqh_ai-panel__input');
  const yqh_sendBtn = yqh_panel.querySelector('#yqh_ai-panel__send');

  /* ---------- 工具 ---------- */
  const yqh_esc = yqh_s => String(yqh_s).replace(/[&<>"]/g, yqh_c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[yqh_c]);
  const yqh_getFrame = () => {
    const yqh_p = document.querySelector('.yqh_phone');
    if (yqh_p) {
      const yqh_r = yqh_p.getBoundingClientRect();
      return { left: yqh_r.left, right: yqh_r.right, width: yqh_r.width };
    }
    return { left: 0, right: window.innerWidth, width: window.innerWidth };
  };
  const yqh_clamp = (yqh_n, yqh_min, yqh_max) => Math.max(yqh_min, Math.min(yqh_max, yqh_n));

  const yqh_setPos = (yqh_x, yqh_y) => {
    const yqh_f = yqh_getFrame();
    yqh_x = yqh_clamp(yqh_x, yqh_f.left, yqh_f.right - yqh_ballSize);
    yqh_y = yqh_clamp(yqh_y, 0, window.innerHeight - yqh_ballSize);
    yqh_ball.style.left = `${yqh_x}px`;
    yqh_ball.style.top = `${yqh_y}px`;
    return { x: yqh_x, y: yqh_y };
  };
  const yqh_loadPos = () => {
    const yqh_f = yqh_getFrame();
    const yqh_def = { x: yqh_f.right - yqh_ballSize - 12, y: window.innerHeight - yqh_ballSize - 90 };
    try {
      const yqh_s = JSON.parse(localStorage.getItem(yqh_storagePos) || 'null');
      if (yqh_s && typeof yqh_s.x === 'number') return yqh_setPos(yqh_s.x, yqh_s.y);
    } catch (yqh_e) {}
    return yqh_setPos(yqh_def.x, yqh_def.y);
  };
  const yqh_savePos = yqh_p => { try { localStorage.setItem(yqh_storagePos, JSON.stringify(yqh_p)); } catch (yqh_e) {} };

  let yqh_pos = { x: 0, y: 0 };
  const yqh_initPos = () => { yqh_pos = yqh_loadPos(); };

  /* ---------- 拖动 ---------- */
  let yqh_dragging = false;
  let yqh_moved = false;
  let yqh_sx = 0;
  let yqh_sy = 0;
  let yqh_ox = 0;
  let yqh_oy = 0;
  yqh_ball.addEventListener('pointerdown', yqh_e => {
    yqh_dragging = true; yqh_moved = false;
    yqh_sx = yqh_e.clientX; yqh_sy = yqh_e.clientY; yqh_ox = yqh_pos.x; yqh_oy = yqh_pos.y;
    yqh_ball.setPointerCapture(yqh_e.pointerId);
  });
  yqh_ball.addEventListener('pointermove', yqh_e => {
    if (!yqh_dragging) return;
    const yqh_dx = yqh_e.clientX - yqh_sx;
    const yqh_dy = yqh_e.clientY - yqh_sy;
    if (Math.abs(yqh_dx) > 4 || Math.abs(yqh_dy) > 4) yqh_moved = true;
    yqh_pos = yqh_setPos(yqh_ox + yqh_dx, yqh_oy + yqh_dy);
  });
  const yqh_endDrag = yqh_e => {
    if (!yqh_dragging) return;
    yqh_dragging = false;
    yqh_savePos(yqh_pos);
    if (!yqh_moved) yqh_togglePanel();
  };
  yqh_ball.addEventListener('pointerup', yqh_endDrag);
  yqh_ball.addEventListener('pointercancel', yqh_endDrag);

  /* ---------- 面板位置 ---------- */
  const yqh_placePanel = () => {
    const yqh_f = yqh_getFrame();
    const yqh_pw = Math.min(yqh_f.width - 16, 340);
    yqh_panel.style.width = `${yqh_pw}px`;
    const yqh_ph = Math.min(window.innerHeight * 0.64, 500);
    yqh_panel.style.height = `${yqh_ph}px`;
    const yqh_left = yqh_clamp(yqh_pos.x + yqh_ballSize - yqh_pw, yqh_f.left + 8, yqh_f.right - yqh_pw - 8);
    let yqh_top = yqh_pos.y - yqh_ph - 10;
    if (yqh_top < 8) yqh_top = yqh_pos.y + yqh_ballSize + 10; // 球在顶部时面板放下方
    yqh_panel.style.left = `${yqh_left}px`;
    yqh_panel.style.top = `${yqh_top}px`;
  };
  const yqh_togglePanel = () => {
    if (yqh_panel.style.display === 'none') {
      yqh_panel.style.display = 'flex';
      yqh_placePanel();
      if (!yqh_body.children.length) yqh_loadHistory();
      setTimeout(() => { yqh_input.focus(); }, 50);
    } else {
      yqh_panel.style.display = 'none';
    }
  };
  yqh_panel.querySelector('#yqh_ai-panel__close').addEventListener('click', () => { yqh_panel.style.display = 'none'; });
  window.addEventListener('resize', () => { yqh_pos = yqh_loadPos(); if (yqh_panel.style.display !== 'none') yqh_placePanel(); });

  /* ---------- 会话 ---------- */
  const yqh_getSessionId = () => { try { return localStorage.getItem(yqh_storageSession) || ''; } catch (yqh_e) { return ''; } };
  const yqh_setSessionId = yqh_id => { try { localStorage.setItem(yqh_storageSession, yqh_id); } catch (yqh_e) {} };

  yqh_panel.querySelector('#yqh_ai-panel__new').addEventListener('click', () => {
    yqh_setSessionId('');
    yqh_body.innerHTML = '<div class="yqh_ai-empty">已开启新会话，基于知识库提问吧～</div>';
  });

  const yqh_renderMsg = (yqh_role, yqh_text, yqh_citations = []) => {
    const yqh_div = document.createElement('div');
    yqh_div.className = `yqh_ai-msg yqh_ai-msg--${yqh_role === 'user' ? 'user' : 'ai'}`;
    yqh_div.appendChild(document.createTextNode(yqh_text || '')); // textContent 安全，CSS pre-wrap 渲染换行
    if (yqh_citations && yqh_citations.length) {
      const yqh_c = document.createElement('div');
      yqh_c.className = 'yqh_ai-cite';
      yqh_citations.forEach(yqh_cit => {
        const yqh_t = document.createElement('span');
        yqh_t.className = 'yqh_ai-cite__tag';
        yqh_t.textContent = `来源: ${yqh_cit.docName} (${yqh_cit.score})`;
        yqh_c.appendChild(yqh_t);
      });
      yqh_div.appendChild(yqh_c);
    }
    yqh_body.appendChild(yqh_div);
    yqh_body.scrollTop = yqh_body.scrollHeight;
    return yqh_div;
  };

  const yqh_loadHistory = async () => {
    const yqh_sid = yqh_getSessionId();
    if (!yqh_sid) {
      yqh_body.innerHTML = '<div class="yqh_ai-empty">我是京东 AI 客服，已接入知识库。\n有问题尽管问我～</div>';
      return;
    }
    try {
      const yqh_r = await fetch(`${yqh_apiBase}/sessions/${yqh_sid}/messages`);
      const yqh_res = await yqh_r.json();
      console.log('[AI] 历史消息:', yqh_res);
      if (yqh_res.code === 0 && yqh_res.data && yqh_res.data.length) {
        yqh_body.innerHTML = '';
        yqh_res.data.forEach(yqh_m => { yqh_renderMsg(yqh_m.role, yqh_m.content, yqh_m.citations); });
      } else {
        yqh_body.innerHTML = '<div class="yqh_ai-empty">我是京东 AI 客服，已接入知识库。\n有问题尽管问我～</div>';
      }
    } catch {
      yqh_body.innerHTML = '<div class="yqh_ai-empty">历史加载失败</div>';
    }
  };

  /* ---------- 发送（流式）---------- */
  let yqh_abortCtrl = null;
  let yqh_generating = false;

  const yqh_stopGen = () => {
    if (yqh_abortCtrl) {
      try { yqh_abortCtrl.abort(); } catch (yqh_e) {}
      yqh_abortCtrl = null;
    }
    yqh_generating = false;
    yqh_sendBtn.textContent = '发送';
    yqh_sendBtn.disabled = false;
  };
  const yqh_endGen = () => { // 正常流式结束：只复位 UI，不 abort，避免控制台出现 ERR_ABORTED
    yqh_abortCtrl = null;
    yqh_generating = false;
    yqh_sendBtn.textContent = '发送';
    yqh_sendBtn.disabled = false;
  };

  const yqh_send = async () => {
    const yqh_msg = yqh_input.value.trim();
    if (!yqh_msg || yqh_generating) return;
    if (yqh_body.querySelector('.yqh_ai-empty')) yqh_body.innerHTML = '';
    yqh_renderMsg('user', yqh_msg);
    yqh_input.value = '';
    yqh_generating = true;
    yqh_sendBtn.textContent = '停止';
    yqh_sendBtn.disabled = false;

    let yqh_loading = document.createElement('div');
    yqh_loading.className = 'yqh_ai-loading';
    yqh_loading.textContent = '正在检索知识库并思考';
    yqh_body.appendChild(yqh_loading);
    yqh_body.scrollTop = yqh_body.scrollHeight;

    const yqh_sid = yqh_getSessionId();
    const yqh_payload = { sessionId: yqh_sid || null, message: yqh_msg, stream: true };
    console.log('[AI] 请求 /api/ai/chat:', yqh_payload);

    yqh_abortCtrl = new AbortController();
    try {
      const yqh_resp = await fetch(`${yqh_apiBase}/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(yqh_payload),
        signal: yqh_abortCtrl.signal
      });
      if (!yqh_resp.ok || !yqh_resp.body) throw new Error(`HTTP ${yqh_resp.status}`);
      const yqh_reader = yqh_resp.body.getReader();
      const yqh_decoder = new TextDecoder();
      let yqh_buffer = '';
      let yqh_full = '';
      let yqh_aiBubble = null;
      let yqh_citations = [];
      const yqh_finish = () => {
        if (yqh_loading) { yqh_loading.remove(); yqh_loading = null; }
        if (!yqh_aiBubble) yqh_aiBubble = yqh_renderMsg('ai', yqh_full || '（无回复）');
        if (yqh_citations.length) {
          const yqh_c = document.createElement('div');
          yqh_c.className = 'yqh_ai-cite';
          yqh_citations.forEach(yqh_cit => {
            const yqh_t = document.createElement('span');
            yqh_t.className = 'yqh_ai-cite__tag';
            yqh_t.textContent = `来源: ${yqh_cit.docName} (${yqh_cit.score})`;
            yqh_c.appendChild(yqh_t);
          });
          yqh_aiBubble.appendChild(yqh_c);
        }
        console.log('[AI] 完整回复:', yqh_full, '引用:', yqh_citations);
        yqh_endGen();
      };
      try {
        while (true) {
          const yqh_res = await yqh_reader.read();
          if (yqh_res.done) {
            yqh_finish();
            return;
          }
          yqh_buffer += yqh_decoder.decode(yqh_res.value, { stream: true });
          let yqh_idx;
          while ((yqh_idx = yqh_buffer.indexOf('\n')) >= 0) {
            const yqh_line = yqh_buffer.slice(0, yqh_idx).trim();
            yqh_buffer = yqh_buffer.slice(yqh_idx + 1);
            if (!yqh_line.startsWith('data:')) continue;
            const yqh_p = yqh_line.slice(5).trim();
            if (!yqh_p) continue;
            try {
              const yqh_obj = JSON.parse(yqh_p);
              if (yqh_obj.type === 'delta' && yqh_obj.content) {
                if (yqh_loading) { yqh_loading.remove(); yqh_loading = null; }
                if (!yqh_aiBubble) yqh_aiBubble = yqh_renderMsg('ai', '');
                yqh_full += yqh_obj.content;
                yqh_aiBubble.firstChild.nodeValue = yqh_full; // text node
                yqh_body.scrollTop = yqh_body.scrollHeight;
              } else if (yqh_obj.type === 'done') {
                if (yqh_obj.sessionId) yqh_setSessionId(yqh_obj.sessionId);
                yqh_citations = yqh_obj.citations || [];
              } else if (yqh_obj.type === 'error') {
                throw new Error(yqh_obj.msg || '生成失败');
              }
            } catch (yqh_e) {
              if (yqh_e.message && yqh_e.message.includes('生成失败')) throw yqh_e;
            }
          }
        }
      } catch (yqh_e) {
        if (yqh_loading) { yqh_loading.remove(); yqh_loading = null; }
        yqh_renderMsg('ai', `⚠ 出错了：${yqh_e.message || '请求中断'}`);
        yqh_stopGen();
      }
    } catch (yqh_e) {
      if (yqh_loading) { yqh_loading.remove(); yqh_loading = null; }
      yqh_renderMsg('ai', `⚠ 无法连接后端服务，请确认后端已启动（npm start）。${yqh_e.message || ''}`);
      yqh_stopGen();
    }
  };

  yqh_sendBtn.addEventListener('click', () => { if (yqh_generating) { yqh_stopGen(); } else { yqh_send(); } });
  yqh_input.addEventListener('keydown', yqh_e => {
    if (yqh_e.key === 'Enter' && !yqh_e.shiftKey) { yqh_e.preventDefault(); if (yqh_generating) yqh_stopGen(); else yqh_send(); }
  });

  /* ---------- 启动 ---------- */
  const yqh_init = () => {
    yqh_initPos();
    // 页面加载完成后再校准一次位置（等手机框布局稳定）
    setTimeout(yqh_initPos, 300);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', yqh_init);
  else yqh_init();
})();
