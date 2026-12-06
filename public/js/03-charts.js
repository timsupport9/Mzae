/* 03-charts.js — Zero-Dependency Responsive SVG Chart Primitives */
(function (global) {
  'use strict';

  function renderBarChartSVG(items, opts) {
    opts = opts || {};
    if (!items || !items.length) return '<p style="color:var(--text-muted);font-size:13px;">No chart data yet.</p>';
    var max = Math.max.apply(null, items.map(function (i) { return Number(i.value || 0); }).concat([1]));
    var w = opts.width || 460;
    var h = opts.height || 170;
    var barW = Math.max(18, Math.floor((w - 30) / items.length) - 10);
    var bars = items.map(function (it, idx) {
      var val = Number(it.value || 0);
      var bh = Math.round((val / max) * (h - 46));
      var x = 16 + idx * (barW + 10);
      var y = h - 26 - bh;
      return '<g>' +
        '<rect x="' + x + '" y="' + y + '" width="' + barW + '" height="' + bh + '" rx="4" fill="var(--primary)" opacity="0.88" />' +
        '<text x="' + (x + barW / 2) + '" y="' + (h - 8) + '" text-anchor="middle" font-size="10" fill="var(--text-muted)">' + String(it.label || '').slice(0, 7) + '</text>' +
        '<text x="' + (x + barW / 2) + '" y="' + (y - 4) + '" text-anchor="middle" font-size="10" fill="var(--text)">' + val + '</text>' +
        '</g>';
    }).join('');
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:auto;">' + bars + '</svg>';
  }

  function renderLineChartSVG(points, opts) {
    opts = opts || {};
    if (!points || !points.length) return '<p style="color:var(--text-muted);font-size:13px;">No trend data yet.</p>';
    var w = opts.width || 460;
    var h = opts.height || 170;
    var max = Math.max.apply(null, points.map(function (p) { return Number(p.value || 0); }).concat([1]));
    var step = points.length > 1 ? (w - 40) / (points.length - 1) : 0;
    var coords = points.map(function (p, i) {
      var x = 20 + i * step;
      var y = (h - 28) - ((Number(p.value || 0) / max) * (h - 48));
      return x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
    var dots = points.map(function (p, i) {
      var x = 20 + i * step;
      var y = (h - 28) - ((Number(p.value || 0) / max) * (h - 48));
      return '<circle cx="' + x + '" cy="' + y + '" r="3.5" fill="var(--accent)" />' +
        '<text x="' + x + '" y="' + (h - 8) + '" text-anchor="middle" font-size="10" fill="var(--text-muted)">' + String(p.label || '').slice(0, 6) + '</text>';
    }).join('');
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:auto;">' +
      '<polyline fill="none" stroke="var(--primary)" stroke-width="2.5" points="' + coords + '" />' +
      dots + '</svg>';
  }

  global.EHCharts = {
    bar: renderBarChartSVG,
    line: renderLineChartSVG
  };
})(window);
