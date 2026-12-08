/* ==========================================================================
   知识库管理页脚本：上传（带进度）/ 列表 / 删除
   作者：于清华   学号：24002120419   时间：2026-12-08
   ========================================================================== */
(function () {
  'use strict';
  var API = '/api';
  var ALLOWED = ['txt', 'md', 'pdf'];

  var drop = document.getElementById('yuKbDrop');
  var fileInput = document.getElementById('yuKbFile');
  var list = document.getElementById('yuKbList');
  var docCount = document.getElementById('yuKbDocCount');
  var chunkCount = document.getElementById('yuKbChunkCount');
  var progress = document.getElementById('yuKbProgress');
  var progressBar = document.getElementById('yuKbProgressBar');
  var progressTxt = document.getElementById('yuKbProgressTxt');

  function extOf(name) {
    var m = /\.([^.]+)$/.exec(name || '');
    return m ? m[1].toLowerCase() : '';
  }
  function formatSize(n) {
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1024 / 1024).toFixed(2) + ' MB';
  }

  function loadStats() {
    fetch(API + '/kb/stats').then(function (r) { return r.json(); }).then(function (res) {
      console.log('[KB] stats:', res);
      if (res.code === 0) {
        docCount.textContent = res.data.documents;
        chunkCount.textContent = res.data.chunks;
      }
    }).catch(function (e) { console.error('[KB] stats 失败:', e); });
  }

  function renderList(docs) {
    if (!docs || !docs.length) {
      list.innerHTML = '<div class="yu-kb__empty">暂无文档，上传后 AI 即可基于知识库问答</div>';
      return;
    }
    list.innerHTML = docs.map(function (d) {
      var ext = extOf(d.name) || d.type || 'txt';
      var icoCls = 'yu-kb__ico--' + (ALLOWED.indexOf(ext) >= 0 ? ext : 'txt');
      return '<div class="yu-kb__row">' +
        '<div class="yu-kb__ico ' + icoCls + '">' + ext.toUpperCase() + '</div>' +
        '<div class="yu-kb__main">' +
          '<div class="yu-kb__name" title="' + d.name + '">' + d.name + '</div>' +
          '<div class="yu-kb__meta">' + formatSize(d.size) + ' · 切成 ' + d.chunkCount + ' 个片段 · ' + new Date(d.createdAt).toLocaleString() + '</div>' +
        '</div>' +
        '<button class="yu-kb__del" data-id="' + d.id + '">删除</button>' +
      '</div>';
    }).join('');
  }

  function loadList() {
    fetch(API + '/kb/list').then(function (r) { return r.json(); }).then(function (res) {
      console.log('[KB] list:', res);
      if (res.code === 0) {
        renderList(res.data.documents);
        loadStats();
      }
    }).catch(function (e) { console.error('[KB] list 失败:', e); });
  }

  function uploadFile(file) {
    var ext = extOf(file.name);
    if (ALLOWED.indexOf(ext) < 0) {
      if (window.yuToast) yuToast('仅支持 TXT / MD / PDF 格式');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      if (window.yuToast) yuToast('文件不能超过 20MB');
      return;
    }

    progress.style.display = 'block';
    progressBar.style.width = '0%';
    progressTxt.textContent = '正在上传并解析：' + file.name;

    var fd = new FormData();
    fd.append('file', file);
    console.log('[KB] 上传文件:', file.name, file.size);

    var xhr = new XMLHttpRequest();
    xhr.open('POST', API + '/kb/upload');
    xhr.upload.onprogress = function (e) {
      if (e.lengthComputable) {
        var pct = Math.round(e.loaded / e.total * 100);
        progressBar.style.width = pct + '%';
        progressTxt.textContent = '上传中 ' + pct + '% …';
      }
    };
    xhr.onload = function () {
      var res;
      try { res = JSON.parse(xhr.responseText); } catch (e) { res = { code: -1, msg: '响应解析失败' }; }
      console.log('[KB] 上传响应:', res);
      progress.style.display = 'none';
      progressTxt.textContent = '';
      if (res.code === 0) {
        if (window.yuToast) yuToast('上传成功，已切成 ' + res.data.chunkCount + ' 个片段');
        loadList();
      } else {
        if (window.yuToast) yuToast('上传失败：' + (res.msg || '未知错误'));
      }
    };
    xhr.onerror = function () {
      progress.style.display = 'none';
      progressTxt.textContent = '';
      if (window.yuToast) yuToast('网络错误，上传失败');
    };
    xhr.send(fd);
  }

  /* 点击选择 */
  drop.addEventListener('click', function () { fileInput.click(); });
  fileInput.addEventListener('change', function () {
    if (fileInput.files && fileInput.files[0]) uploadFile(fileInput.files[0]);
    fileInput.value = '';
  });

  /* 拖拽上传 */
  ['dragenter', 'dragover'].forEach(function (ev) {
    drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('is-over'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('is-over'); });
  });
  drop.addEventListener('drop', function (e) {
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) uploadFile(e.dataTransfer.files[0]);
  });

  /* 删除 */
  list.addEventListener('click', function (e) {
    var btn = e.target.closest('.yu-kb__del');
    if (!btn) return;
    var id = btn.getAttribute('data-id');
    if (!confirm('确认删除该文档？删除后相关知识将不再用于问答。')) return;
    fetch(API + '/kb/' + id, { method: 'DELETE' }).then(function (r) { return r.json(); }).then(function (res) {
      console.log('[KB] 删除响应:', res);
      if (res.code === 0) { if (window.yuToast) yuToast('删除成功'); loadList(); }
      else { if (window.yuToast) yuToast('删除失败'); }
    }).catch(function () { if (window.yuToast) yuToast('网络错误'); });
  });

  loadList();
})();
