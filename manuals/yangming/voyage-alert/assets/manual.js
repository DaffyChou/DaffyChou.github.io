/* 陽明海運 航線監控｜互動版操作手冊
   做的事：依頁面上的「站」與「課」排出左側目錄、一次顯示一課、記住哪幾課已讀、依身分只列出用得到的站。
   進度與身分只存在這台電腦的瀏覽器（localStorage），不會上傳。 */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var el = function (tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (html != null) e.innerHTML = html;
    return e;
  };
  var TITLE = '航線監控操作手冊';
  var KEY = 'ym_voyage_alert_manual_v1';

  document.documentElement.classList.add('js');

  /* ───────── 進度與身分 ───────── */
  var state = { done: {}, last: '', role: null };       // role：null＝還沒選、''＝全部都看、其他＝身分名稱
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && typeof saved === 'object') Object.keys(state).forEach(function (k) { if (saved[k] != null) state[k] = saved[k]; });
  } catch (e) { /* 讀不到就從頭開始 */ }
  var save = function () { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 忽略 */ } };

  /* ───────── 讀出站與課 ───────── */
  var stations = $$('section.station').map(function (s) {
    return {
      el: s, no: s.getAttribute('data-no'), name: s.getAttribute('data-name'),
      roles: (s.getAttribute('data-roles') || '').split(',').filter(Boolean),
      lessons: $$('article.lesson', s).map(function (a, i) {
        return { el: a, id: a.id, title: $('h2', a).textContent, no: s.getAttribute('data-no') + '-' + (i + 1) };
      })
    };
  });
  var lessons = [], byId = {}, views = {};
  stations.forEach(function (st) { st.lessons.forEach(function (l) { l.st = st; lessons.push(l); }); });
  lessons.forEach(function (l) { byId[l.id] = l; });
  $$('#stage > section.view').forEach(function (v) { views[v.id] = ($('h2', v) || {}).textContent || TITLE; });

  var shown = function (st) { return !state.role || !st.roles.length || st.roles.indexOf(state.role) >= 0; };
  var visibleLessons = function () { return lessons.filter(function (l) { return shown(l.st); }); };

  /* 每一課最下面：上一課、標成已讀、下一課（只在目前身分看得到的課之間換） */
  lessons.forEach(function (l) {
    var pager = el('div', { 'class': 'pager' });
    l.prev = el('a', { href: '#home' }); l.next = el('a', { href: '#home' });
    var btn = el('button', { type: 'button', 'class': 'markdone' }, '標成已讀');
    btn.addEventListener('click', function () { setDone(l.id, !state.done[l.id]); });
    pager.appendChild(l.prev); pager.appendChild(el('span', { 'class': 'sp' }));
    pager.appendChild(btn); pager.appendChild(el('span', { 'class': 'sp' })); pager.appendChild(l.next);
    l.el.appendChild(pager);
    l.btn = btn;
  });
  function refreshPagers() {
    var vis = visibleLessons();
    lessons.forEach(function (l) {
      var i = vis.indexOf(l), p = i > 0 ? vis[i - 1] : null, n = i >= 0 && i < vis.length - 1 ? vis[i + 1] : null;
      l.prev.hidden = !p; if (p) { l.prev.href = '#' + p.id; l.prev.textContent = '← ' + p.title; }
      l.next.href = n ? '#' + n.id : '#home'; l.next.textContent = n ? n.title + ' →' : '回首頁';
    });
  }

  /* ───────── 左側目錄 ───────── */
  function buildToc() {
    var toc = $('#toc');
    toc.innerHTML = '';
    stations.filter(shown).forEach(function (st) {
      var box = el('div', { 'class': 'st' });
      box.appendChild(el('div', { 'class': 'st-h' }, '<span class="no">' + st.no + '</span><span class="nm">' + st.name + '</span>'));
      var ol = el('ol');
      st.lessons.forEach(function (l) {
        var li = el('li', { 'data-l': l.id });
        li.appendChild(el('a', { href: '#' + l.id }, '<span class="n">' + l.no + '</span>' + l.title + (l.el.querySelector('.walk') ? '<span class="pl" title="有畫面教學">▶</span>' : '')));
        ol.appendChild(li);
      });
      box.appendChild(ol);
      toc.appendChild(box);
    });
  }

  function refreshProgress() {
    $$('#toc li[data-l]').forEach(function (li) { li.classList.toggle('done', !!state.done[li.getAttribute('data-l')]); });
    lessons.forEach(function (l) {
      var d = !!state.done[l.id];
      l.btn.classList.toggle('is-done', d);
      l.btn.textContent = d ? '✓ 已讀（再按一次取消）' : '標成已讀';
    });
    var vis = visibleLessons(), d = vis.filter(function (l) { return state.done[l.id]; }).length;
    var txt = $('#bar .prog .txt'), bar = $('#bar .prog .meter i');
    if (txt) txt.textContent = '已讀 ' + d + ' / ' + vis.length + ' 課';
    if (bar) bar.style.width = (vis.length ? d / vis.length * 100 : 0) + '%';
  }
  function setDone(id, v) {
    if (v) state.done[id] = 1; else delete state.done[id];
    save(); refreshProgress();
  }

  /* ───────── 選身分 ───────── */
  function refreshRole() {
    $$('#rolepick button[data-role]').forEach(function (b) {
      b.classList.toggle('on', state.role !== null && b.getAttribute('data-role') === state.role);
    });
    var rb = $('#bar .rolebtn');
    if (rb) rb.textContent = '身分：' + (state.role === null ? '還沒選' : (state.role || '全部都看'));
    buildToc(); refreshPagers(); refreshProgress();
    var cur = decodeURIComponent(location.hash.replace(/^#/, ''));
    $$('#toc a').forEach(function (a) { if (a.getAttribute('href') === '#' + cur) a.setAttribute('aria-current', 'page'); });
  }
  $$('#rolepick button[data-role]').forEach(function (b) {
    b.addEventListener('click', function () { state.role = b.getAttribute('data-role'); save(); refreshRole(); });
  });
  var rb0 = $('#bar .rolebtn');
  if (rb0) rb0.addEventListener('click', function () {
    location.hash = '#home';
    var rp = $('#rolepick'); if (rp && rp.scrollIntoView) rp.scrollIntoView({ block: 'center' });
  });

  /* ───────── 切換畫面 ───────── */
  function show(id) {
    if (!byId[id] && !views[id]) id = 'home';
    $$('#stage > section.view.on, #stage article.lesson.on').forEach(function (n) { n.classList.remove('on'); });
    document.getElementById(id).classList.add('on');
    $$('#toc a').forEach(function (a) {
      if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (byId[id]) {
      state.last = id; save();
      document.title = byId[id].title + '｜' + TITLE;
      var cur = $('#toc a[aria-current="page"]');
      if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' });
    } else {
      document.title = TITLE;
    }
    document.body.classList.remove('toc-open');
    window.scrollTo(0, 0);
    document.dispatchEvent(new CustomEvent('manual:show', { detail: { id: id } }));
  }
  function route() { show(decodeURIComponent(location.hash.replace(/^#/, '')) || 'home'); }

  refreshRole();
  window.addEventListener('hashchange', route);
  var menu = $('#bar .menu');
  if (menu) menu.addEventListener('click', function () { document.body.classList.toggle('toc-open'); });
  var cont = $('#continue');
  if (cont && state.last && byId[state.last]) {
    cont.hidden = false;
    cont.href = '#' + state.last;
    cont.textContent = '接著上次看到的：' + byId[state.last].title;
  }
  route();

  window.Manual = { $: $, $$: $$, el: el, setDone: setDone, byId: byId };
})();

/* ───────── 模擬點選教學 ─────────
   課文裡的寫法：
     <div class="walk"><ol class="steps">
       <li data-img="assets/img/a.jpg" data-hot="x y w h">這一步的說明</li>     x y w h 是要按的範圍，單位是圖片寬高的百分比
       <li data-img="assets/img/c.jpg" data-mark="x y w h" data-fin>做完後會看到什麼</li>     最後一步；data-mark 用虛線框出要看的地方（可省略）
     </ol></div>
   整課只有一種操作：點畫面上閃動的黃框。要輸入的步驟也是點那個欄位，下一張圖就是輸入後的樣子。
   截圖的高度會依視窗大小縮放，讓說明和整張畫面在一個視窗裡看得完。 */
(function () {
  'use strict';
  var M = window.Manual; if (!M) return;
  var $ = M.$, $$ = M.$$, el = M.el;

  var box = function (node, spec) {
    var p = spec.trim().split(/[\s,]+/).map(Number);
    // 座標是按鈕本身的範圍；框線往外多留一點，才不會壓到按鈕上的字
    // 再把框收在畫面裡面一點：元件貼著畫面邊緣時，框線才不會被切掉
    var x0 = Math.max(0.35, p[0] - 0.2), y0 = Math.max(0.6, p[1] - 0.4);
    var x1 = Math.min(99.65, p[0] + p[2] + 0.2), y1 = Math.min(99.4, p[1] + p[3] + 0.4);
    node.style.left = x0 + '%'; node.style.top = y0 + '%';
    node.style.width = (x1 - x0) + '%'; node.style.height = (y1 - y0) + '%';
  };

  $$('.walk').forEach(function (walk) {
    var lesson = walk.closest('article.lesson');
    if (lesson) lesson.classList.add('has-walk');
    var steps = $$('ol.steps > li', walk).map(function (li) {
      return {
        img: li.getAttribute('data-img'), hot: li.getAttribute('data-hot'), mark: li.getAttribute('data-mark'),
        fin: li.hasAttribute('data-fin'), html: li.innerHTML
      };
    });
    if (!steps.length) return;
    steps.forEach(function (s) { if (s.img) { var im = new Image(); im.src = s.img; } });   // 先把圖讀進來，換步時不會閃
    var total = steps.filter(function (s) { return !s.fin; }).length;

    var ui = el('div', { 'class': 'walk-ui' });
    var head = el('div', { 'class': 'walk-head' }, '<span class="cnt"></span><div class="say" aria-live="polite"></div><span class="ctl"></span>');
    var bPrev = el('button', { type: 'button' }, '← 上一步');
    var bRedo = el('button', { type: 'button' }, '重來');
    var bZoom = el('button', { type: 'button', 'class': 'zoomtg' }, '看全圖');
    bZoom.hidden = true;
    $('.ctl', head).appendChild(bZoom); $('.ctl', head).appendChild(bPrev); $('.ctl', head).appendChild(bRedo);
    var frame = el('div', { 'class': 'walk-frame' });
    var img = el('img', { alt: '系統畫面' });
    var miss = el('div', { 'class': 'miss', role: 'status' }, '請點閃動的黃框');
    var zoom = el('div', { 'class': 'walk-zoom' });      // 截圖和黃框放在同一層，畫面窄時整層一起放大
    zoom.appendChild(img); frame.appendChild(zoom); frame.appendChild(miss);
    var zoomOn = true;
    ui.appendChild(head); ui.appendChild(frame);
    ui.appendChild(el('p', { 'class': 'walk-keys' }, '也可以用鍵盤：<kbd>→</kbd> 或 <kbd>Enter</kbd> 下一步，<kbd>←</kbd> 上一步，<kbd>Home</kbd> 重來'));
    walk.appendChild(ui);

    function fit() {                                        // 截圖放到最大，但整張要留在視窗裡：寬不超過右欄，高不超過視窗剩下的高度
      if (!ui.offsetParent || !img.naturalWidth) return;
      var fr = frame.getBoundingClientRect(), ur = ui.getBoundingClientRect();
      var top = fr.top + window.pageYOffset;
      // 一課有好幾段教學時，後面幾段在頁面下方：高度改成「捲到那一段時，說明列加整張圖剛好一個視窗」
      var own = window.innerHeight - 56 - (fr.top - ur.top) - 52;   // 下面還有一行鍵盤提示
      var maxH = Math.max(260, top < window.innerHeight * 0.6 ? Math.min(own, window.innerHeight - top - 50) : own);
      var maxW = walk.clientWidth - 3;
      var k = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
      var dispW = Math.floor(img.naturalWidth * k), dispH = dispW * img.naturalHeight / img.naturalWidth;
      img.style.width = dispW + 'px';
      // 平板直放這類窄畫面：整張截圖縮得太小、字看不清楚，就自動放大到要點的地方（右上角可以切回看全圖）
      var ratio = dispW / (img.naturalWidth / 1.5);              // 目前顯示的大小是原畫面的幾成
      var small = ratio < 0.45, s = steps[i], spec = s && (s.hot || s.mark);
      var z = 1, tx = 0, ty = 0;
      bZoom.hidden = !small;
      bZoom.textContent = zoomOn ? '看全圖' : '放大';
      if (small && zoomOn && spec) {
        var p = spec.trim().split(/[\s,]+/).map(Number);
        var bw = p[2] / 100 * dispW, bh = p[3] / 100 * dispH;
        z = Math.max(1, Math.min(0.85 / ratio, 2.6, dispW / (bw * 1.25), dispH / (bh * 1.25)));
        var cx = (p[0] + p[2] / 2) / 100 * dispW, cy = (p[1] + p[3] / 2) / 100 * dispH;
        tx = Math.min(0, Math.max(dispW - dispW * z, dispW / 2 - cx * z));
        var fh = Math.min(dispH * z, Math.max(dispH, maxH));   // 直放時下面還有空位：畫面區加高，多露出一些周圍的內容
        ty = Math.min(0, Math.max(fh - dispH * z, fh / 2 - cy * z));
        frame.style.height = Math.round(fh) + 'px';
      } else {
        frame.style.height = '';
      }
      zoom.style.transform = z === 1 ? '' : 'translate(' + tx + 'px,' + ty + 'px) scale(' + z + ')';
    }
    img.addEventListener('load', fit);

    var i = 0, missTimer = null;
    function render() {
      var s = steps[i];
      $$('.hot, .mark', frame).forEach(function (n) { n.remove(); });
      miss.classList.remove('on');
      img.src = s.img;
      head.classList.toggle('is-fin', s.fin);
      $('.cnt', head).textContent = s.fin ? '✓ 完成' : '第 ' + (i + 1) + ' 步／共 ' + total + ' 步';
      $('.say', head).innerHTML = s.html;
      bPrev.disabled = i === 0;
      if (s.hot) {
        var hot = el('button', { type: 'button', 'class': 'hot', 'aria-label': '點這裡' });
        box(hot, s.hot);
        hot.addEventListener('click', function (e) { e.stopPropagation(); go(i + 1); });
        zoom.appendChild(hot);
      } else if (s.mark) {
        var mk = el('div', { 'class': 'mark' });
        box(mk, s.mark);
        zoom.appendChild(mk);
      }
      if (s.fin && lesson) M.setDone(lesson.id, true);
      fit();
    }
    function go(n) { i = Math.max(0, Math.min(steps.length - 1, n)); render(); }

    frame.addEventListener('click', function () {           // 點到別的地方：不前進，提示並晃一下黃框
      var hot = $('.hot', frame);
      if (!hot) return;
      miss.classList.add('on');
      hot.classList.remove('shake'); void hot.offsetWidth; hot.classList.add('shake');
      clearTimeout(missTimer);
      missTimer = setTimeout(function () { miss.classList.remove('on'); }, 1600);
    });
    bPrev.addEventListener('click', function () { go(i - 1); });
    bRedo.addEventListener('click', function () { go(0); });
    bZoom.addEventListener('click', function () { zoomOn = !zoomOn; fit(); });
    // 鍵盤：→ 或 Enter 下一步，← 上一步，Home 重來（正在打字或焦點在別的按鈕上時不攔）
    document.addEventListener('keydown', function (e) {
      if (!lesson || !lesson.classList.contains('on') || !ui.offsetParent) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var t = e.target, tag = t && t.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
      var inWalk = t && ui.contains(t), onHot = t && t.classList && t.classList.contains('hot');
      if (e.key === 'ArrowRight') { if (!steps[i].fin) { go(i + 1); e.preventDefault(); } }
      else if (e.key === 'ArrowLeft') { if (i > 0) { go(i - 1); e.preventDefault(); } }
      else if (e.key === 'Home') { go(0); e.preventDefault(); }
      else if (e.key === 'Enter' || e.key === ' ') {
        if (onHot) return;                                  // 焦點在黃框上：瀏覽器本來就會觸發點擊
        if ((tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY') ) return;   // 焦點在其他按鈕或連結上：照原本的行為
        if (!steps[i].fin) { go(i + 1); e.preventDefault(); }
      }
    });
    window.addEventListener('resize', fit);
    document.addEventListener('manual:show', function (e) { if (lesson && e.detail.id === lesson.id) go(0); });
    render();
    if (window.requestAnimationFrame) requestAnimationFrame(fit);
  });
})();
