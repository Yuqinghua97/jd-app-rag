/* 姓名：于清华 | 学号：24002120419 | 时间：2026-12-09 | 大模型：Kimi-K3.1-Pro */
(() => {
  'use strict';
  const yqh_apiBase = (window.YQH_API_BASE || '') + '/api';
  const yqh_allowed = ['txt', 'md', 'pdf'];

  const yqh_drop = document.getElementById('yqh_kb__drop');
  const yqh_fileInput = document.getElementById('yqh_kb__file');
  const yqh_list = document.getElementById('yqh_kb__list');
  const yqh_docCount = document.getElementById('yqh_kb__doc-count');
  const yqh_chunkCount = document.getElementById('yqh_kb__chunk-count');
  const yqh_progress = document.getElementById('yqh_kb__progress');
  const yqh_progressBar = document.getElementById('yqh_kb__progress-bar');
  const yqh_progressTxt = document.getElementById('yqh_kb__progress-text');

  const yqh_extOf = yqh_name => {
    const yqh_m = /\.([^.]+)$/.exec(yqh_name || '');
    return yqh_m ? yqh_m[1].toLowerCase() : '';
  };
  const yqh_formatSize = yqh_n => {
    if (yqh_n < 1024) return `${yqh_n} B`;
    if (yqh_n < 1024 * 1024) return `${(yqh_n / 1024).toFixed(1)} KB`;
    return `${(yqh_n / 1024 / 1024).toFixed(2)} MB`;
  };

  const yqh_loadStats = async () => {
    try {
      const yqh_r = await fetch(`${yqh_apiBase}/kb/stats`);
      const yqh_res = await yqh_r.json();
      console.log('[KB] stats:', yqh_res);
      if (yqh_res.code === 0) {
        yqh_docCount.textContent = yqh_res.data.documents;
        yqh_chunkCount.textContent = yqh_res.data.chunks;
      }
    } catch (yqh_e) {
      console.error('[KB] stats 失败:', yqh_e);
    }
  };

  const yqh_renderList = (yqh_docs = []) => {
    if (!yqh_docs || !yqh_docs.length) {
      yqh_list.innerHTML = '<div class="yqh_kb__empty">暂无文档，上传后 AI 即可基于知识库问答</div>';
      return;
    }
    yqh_list.innerHTML = yqh_docs.map(yqh_d => {
      const yqh_ext = yqh_extOf(yqh_d.name) || yqh_d.type || 'txt';
      const yqh_icoCls = `yqh_kb__ico--${yqh_allowed.includes(yqh_ext) ? yqh_ext : 'txt'}`;
      return [
        '<div class="yqh_kb__row">',
        `<div class="yqh_kb__ico ${yqh_icoCls}">${yqh_ext.toUpperCase()}</div>`,
        '<div class="yqh_kb__main">',
        `<div class="yqh_kb__name" title="${yqh_d.name}">${yqh_d.name}</div>`,
        `<div class="yqh_kb__meta">${yqh_formatSize(yqh_d.size)} · 切成 ${yqh_d.chunkCount} 个片段 · ${new Date(yqh_d.createdAt).toLocaleString()}</div>`,
        '</div>',
        `<button class="yqh_kb__del" data-id="${yqh_d.id}">删除</button>`,
        '</div>'
      ].join('');
    }).join('');
  };

  const yqh_loadList = async () => {
    try {
      const yqh_r = await fetch(`${yqh_apiBase}/kb/list`);
      const yqh_res = await yqh_r.json();
      console.log('[KB] list:', yqh_res);
      if (yqh_res.code === 0) {
        yqh_renderList(yqh_res.data.documents);
        yqh_loadStats();
      }
    } catch (yqh_e) {
      console.error('[KB] list 失败:', yqh_e);
    }
  };

  const yqh_uploadFile = yqh_file => {
    const yqh_ext = yqh_extOf(yqh_file.name);
    if (!yqh_allowed.includes(yqh_ext)) {
      if (window.yqh_toast) yqh_toast('仅支持 TXT / MD / PDF 格式');
      return;
    }
    if (yqh_file.size > 20 * 1024 * 1024) {
      if (window.yqh_toast) yqh_toast('文件不能超过 20MB');
      return;
    }

    yqh_progress.style.display = 'block';
    yqh_progressBar.style.width = '0%';
    yqh_progressTxt.textContent = `正在上传并解析：${yqh_file.name}`;

    const yqh_fd = new FormData();
    yqh_fd.append('file', yqh_file);
    console.log('[KB] 上传文件:', yqh_file.name, yqh_file.size);

    const yqh_xhr = new XMLHttpRequest();
    yqh_xhr.open('POST', `${yqh_apiBase}/kb/upload`);
    yqh_xhr.upload.onprogress = yqh_e => {
      if (yqh_e.lengthComputable) {
        const yqh_pct = Math.round(yqh_e.loaded / yqh_e.total * 100);
        yqh_progressBar.style.width = `${yqh_pct}%`;
        yqh_progressTxt.textContent = `上传中 ${yqh_pct}% …`;
      }
    };
    yqh_xhr.onload = () => {
      let yqh_res;
      try { yqh_res = JSON.parse(yqh_xhr.responseText); } catch (yqh_e) { yqh_res = { code: -1, msg: '响应解析失败' }; }
      console.log('[KB] 上传响应:', yqh_res);
      yqh_progress.style.display = 'none';
      yqh_progressTxt.textContent = '';
      if (yqh_res.code === 0) {
        if (window.yqh_toast) yqh_toast(`上传成功，已切成 ${yqh_res.data.chunkCount} 个片段`);
        yqh_loadList();
      } else {
        if (window.yqh_toast) yqh_toast(`上传失败：${yqh_res.msg || '未知错误'}`);
      }
    };
    yqh_xhr.onerror = () => {
      yqh_progress.style.display = 'none';
      yqh_progressTxt.textContent = '';
      if (window.yqh_toast) yqh_toast('网络错误，上传失败');
    };
    yqh_xhr.send(yqh_fd);
  };

  /* 点击选择 */
  yqh_drop.addEventListener('click', () => { yqh_fileInput.click(); });
  yqh_fileInput.addEventListener('change', () => {
    if (yqh_fileInput.files && yqh_fileInput.files[0]) yqh_uploadFile(yqh_fileInput.files[0]);
    yqh_fileInput.value = '';
  });

  /* 拖拽上传 */
  ['dragenter', 'dragover'].forEach(yqh_ev => {
    yqh_drop.addEventListener(yqh_ev, yqh_e => { yqh_e.preventDefault(); yqh_drop.classList.add('yqh_is-over'); });
  });
  ['dragleave', 'drop'].forEach(yqh_ev => {
    yqh_drop.addEventListener(yqh_ev, yqh_e => { yqh_e.preventDefault(); yqh_drop.classList.remove('yqh_is-over'); });
  });
  yqh_drop.addEventListener('drop', yqh_e => {
    if (yqh_e.dataTransfer && yqh_e.dataTransfer.files && yqh_e.dataTransfer.files[0]) yqh_uploadFile(yqh_e.dataTransfer.files[0]);
  });

  /* 删除 */
  yqh_list.addEventListener('click', async yqh_e => {
    const yqh_btn = yqh_e.target.closest('.yqh_kb__del');
    if (!yqh_btn) return;
    const yqh_id = yqh_btn.getAttribute('data-id');
    if (!confirm('确认删除该文档？删除后相关知识将不再用于问答。')) return;
    try {
      const yqh_r = await fetch(`${yqh_apiBase}/kb/${yqh_id}`, { method: 'DELETE' });
      const yqh_res = await yqh_r.json();
      console.log('[KB] 删除响应:', yqh_res);
      if (yqh_res.code === 0) {
        if (window.yqh_toast) yqh_toast('删除成功');
        yqh_loadList();
      } else {
        if (window.yqh_toast) yqh_toast('删除失败');
      }
    } catch {
      if (window.yqh_toast) yqh_toast('网络错误');
    }
  });

  yqh_loadList();
})();
