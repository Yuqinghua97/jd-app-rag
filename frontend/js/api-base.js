/*
 * 学号：24002120419　姓名：于清华　时间：2026-12-11
 * API 基地址：本地由 Express 同源托管时使用相对路径；
 * 部署到 GitHub Pages 等纯静态环境时，指向正在运行的后端公网地址。
 * 后端隧道地址变化时，可访问 .../index.html?api=https://新地址 一次，浏览器会记住。
 */
(function () {
  const yqh_params = new URLSearchParams(location.search);
  const yqh_param = yqh_params.get('api');
  if (yqh_param) {
    localStorage.setItem('yqh_api_base', yqh_param.replace(/\/+$/, ''));
  }
  const yqh_host = location.hostname;
  const yqh_staticHost = /(^|\.)github\.io$/i.test(yqh_host) || /(^|\.)traesite\.cn$/i.test(yqh_host);
  const yqh_saved = localStorage.getItem('yqh_api_base') || '';
  const yqh_fallback = 'https://flashing-fate-aware-alerts.trycloudflare.com';
  window.YQH_API_BASE = yqh_staticHost ? (yqh_saved || yqh_fallback) : '';
})();
