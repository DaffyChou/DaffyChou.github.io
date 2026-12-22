/* 跟著一艘船學海運｜互動自學教材
   這支程式只負責「互動」：目錄、切換課、小測驗、名詞說明、進度記錄、小工具、結業測驗、列印。
   課文內容全部寫在 index.html，要改文字請直接改那個檔，不用動這裡。 */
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
  var SVGNS = 'http://www.w3.org/2000/svg';
  var sv = function (tag, attrs, text) {
    var e = document.createElementNS(SVGNS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  };
  var fmt = function (n, d) { return Number(n).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); };

  document.documentElement.classList.add('js');
  var NOPRINT = document.documentElement.hasAttribute('data-noprint');      // 組版時加了 --no-print：這一份不提供列印版
  var PRINT = !NOPRINT && /[?&]print=1/.test(location.search);

  /* ───────── 進度記錄（存在瀏覽器本機，不會傳出去） ───────── */
  /* 教材可以組成不同的版本，組版時寫在 <html data-edition>；要顯示在標題上的版本名稱寫在 data-edition-label。
     各版本的課號可能不同，所以進度分開存，在同一台電腦上打開也不會互相蓋到。 */
  var EDITION = document.documentElement.getAttribute('data-edition') || '';
  var EDLABEL = document.documentElement.getAttribute('data-edition-label') || '';
  var EDTAG = EDLABEL ? '（' + EDLABEL + '）' : '';
  var KEY = EDITION && EDITION !== 'full' ? 'slab_maritime_course_' + EDITION + '_v1' : 'slab_maritime_course_v1';
  var state = { done: {}, quiz: {}, myth: {}, seen: {}, last: null, exam: null, rev: 0 };
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && typeof saved === 'object') Object.keys(state).forEach(function (k) { if (saved[k] != null) state[k] = saved[k]; });
  } catch (e) { /* 無法讀取就從頭開始 */ }
  /* 課號順延時，把舊的進度照新課號搬過去，作答紀錄才不會對到別課。每次插課加一段，REV 加 1。
     第 3 版：第 2 站從四課變成七課（2-1 常見的船、2-2 LNG 船、2-3 散裝貨輪剖面、2-4 貨櫃輪剖面、2-5 貨櫃座位號碼、2-6 船有多大、2-7 機艙）。
     第 4 版：第 3 站插入 3-2 貨櫃輪的 loop，原本的 3-2、3-3、3-4 順延成 3-3、3-4、3-5。
     第 5 版：4-2 的第二題換了題目，舊的作答清掉。
     第 6 版：第 4 站插入 4-4 AIS 的訊息類型和航行狀態，原本的 4-4 順延成 4-5。
     第 7 版：第 2 站插入 2-7 船的樓層，原本的 2-7 機艙順延成 2-8。
     第 8 版：第 5 站插入 5-4 天氣怎麼看，原本的 5-4 到 5-7 順延成 5-5 到 5-8。第 5 站的課號各版本都一樣，所以這一段各版本都要做。
     data-edition 不是 full 的版本是從第 7 版才開始有的，進度存在另一個位置，第 7 版以前的搬移對它沒有作用。
     以後再插課要加搬移時注意：各版本的課號可能不同，搬移要照版本分開寫。 */
  var REV = 8;
  if ((state.rev || 0) < REV) {
    var hadData = Object.keys(state.done).length || Object.keys(state.quiz).length || Object.keys(state.myth).length;
    var mvLesson = function (from, to) {                                 // 整課搬：已讀、小測驗、常見誤解、上次讀到哪
      ['done', 'quiz', 'myth'].forEach(function (bag) {
        Object.keys(state[bag]).forEach(function (k) {
          if (k === from || k.indexOf(from + '-') === 0) { state[bag][to + k.slice(from.length)] = state[bag][k]; delete state[bag][k]; }
        });
      });
      if (state.last === from) state.last = to;
    };
    var mvKey = function (bag, from, to) { if (state[bag][from] != null) { if (to) state[bag][to] = state[bag][from]; delete state[bag][from]; } };
    var rev0 = state.rev || 0;
    if (rev0 < 2) {
      // 最早的版本：2-1 船型、2-2 散裝貨輪剖面、2-3 船有多大、2-4 機艙。從後面的課開始搬，才不會互相蓋到。
      mvLesson('L2-4', 'L2-7'); mvLesson('L2-3', 'L2-6'); mvLesson('L2-2', 'L2-3');
    } else if (rev0 === 2) {
      // 第 2 版（只用了很短的時間）：2-1 船型加 LNG、2-2 散裝貨輪剖面、2-3 貨櫃輪加座位號碼、2-4 船有多大、2-5 機艙。
      var read1 = state.done['L2-1'], read3 = state.done['L2-3'];
      mvLesson('L2-5', 'L2-7'); mvLesson('L2-4', 'L2-6');
      mvKey('quiz', 'L2-3-q2', 'L2-5-q1'); mvKey('quiz', 'L2-3-q1', 'L2-4-q1'); mvKey('myth', 'L2-3-m1', 'L2-4-m1'); mvKey('done', 'L2-3', null);
      if (state.last === 'L2-3') state.last = 'L2-4';
      mvLesson('L2-2', 'L2-3');
      mvKey('quiz', 'L2-1-q3', 'L2-2-q1'); mvKey('myth', 'L2-1-m1', null);
      if (read3) { state.done['L2-4'] = 1; state.done['L2-5'] = 1; }
      if (read1) state.done['L2-2'] = 1;
    }
    if (rev0 < 4) {
      mvLesson('L3-4', 'L3-5'); mvLesson('L3-3', 'L3-4'); mvLesson('L3-2', 'L3-3');
    }
    if (rev0 < 5) mvKey('quiz', 'L4-2-q2', null);
    if (rev0 < 6) mvLesson('L4-4', 'L4-5');
    if (rev0 < 7) mvLesson('L2-7', 'L2-8');
    if (rev0 < 8) { mvLesson('L5-7', 'L5-8'); mvLesson('L5-6', 'L5-7'); mvLesson('L5-5', 'L5-6'); mvLesson('L5-4', 'L5-5'); }
    state.rev = REV;
    if (hadData && !PRINT) { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 忽略 */ } }
  }
  var save = function () { if (PRINT) return; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 忽略 */ } };

  /* ───────── 課程結構：從 HTML 讀出來 ───────── */
  var stations = $$('section.station').map(function (s) {
    return {
      el: s, no: s.getAttribute('data-no'), name: s.getAttribute('data-name'), goal: s.getAttribute('data-goal') || '',
      lessons: $$('article.lesson', s).map(function (a) {
        return { el: a, id: a.id, no: a.id.replace(/^L/, ''), title: $('h2', a).textContent.trim(), mins: a.getAttribute('data-mins') || '' };
      })
    };
  });
  var lessons = [];
  stations.forEach(function (st) { st.lessons.forEach(function (l) { l.st = st; lessons.push(l); }); });
  var byId = {};
  lessons.forEach(function (l, i) { l.idx = i; byId[l.id] = l; });
  var views = { home: '課程地圖', exam: '結業測驗', glossary: '詞彙表', cheat: '速查卡', about: '關於這份教材' };

  /* 每課開頭補上「第幾站／課號／閱讀時間」，課末補上上一課、下一課 */
  lessons.forEach(function (l) {
    var head = $('header', l.el);
    if (head && !$('.kicker', head)) {
      var k = el('p', { 'class': 'kicker' },
        '<span class="no">' + l.no + '</span><span>第 ' + l.st.no + ' 站　' + l.st.name + '</span>' +
        (l.mins ? '<span class="mins">約 ' + l.mins + ' 分鐘</span>' : ''));
      head.insertBefore(k, head.firstChild);
    }
    if (l === l.st.lessons[0] && l.st.goal) {
      var b = el('div', { 'class': 'st-banner' }, '<b>第 ' + l.st.no + ' 站　' + l.st.name + '</b>　' + l.st.goal);
      l.el.insertBefore(b, l.el.firstChild);
    }
    var prev = lessons[l.idx - 1], next = lessons[l.idx + 1];
    var pager = el('nav', { 'class': 'pager', 'aria-label': '換課' });
    pager.innerHTML =
      (prev ? '<a class="btn" href="#' + prev.id + '">上一課</a>' : '<a class="btn" href="#home">回課程地圖</a>') +
      '<span class="doneflag" hidden>這一課已完成</span>' +
      '<button type="button" class="btn markdone">標記為讀完</button>' +
      (next ? '<a class="btn pri" href="#' + next.id + '">下一課：' + next.title + '</a>' : '<a class="btn pri" href="#exam">前往結業測驗</a>');
    l.el.appendChild(pager);
    $('.markdone', pager).addEventListener('click', function () { setDone(l.id, true); });
  });

  /* ───────── 左側目錄與頂端航線 ───────── */
  var toc = $('#toc');
  function buildToc() {
    var h = '';
    stations.forEach(function (st) {
      h += '<div class="st"><div class="st-h"><span class="no">' + st.no + '</span><span class="nm">' + st.name + '</span></div><ol>';
      st.lessons.forEach(function (l) {
        h += '<li data-l="' + l.id + '"><a href="#' + l.id + '"><span class="n">' + l.no + '</span>' + l.title + '</a></li>';
      });
      h += '</ol></div>';
    });
    h += '<div class="extra"><a href="#home">課程地圖</a><a href="#exam">結業測驗</a><a href="#glossary">詞彙表</a><a href="#cheat">速查卡</a><a href="#about">關於這份教材</a></div>';
    toc.innerHTML = h;
  }
  function stationStatus(st) {
    var d = st.lessons.filter(function (l) { return state.done[l.id]; }).length;
    return d === 0 ? '' : (d === st.lessons.length ? 'full' : 'part');
  }
  function buildTrack() {
    var host = $('#bar .trk');
    if (!host) return;
    var n = stations.length, w = 480, pad = 14, step = (w - pad * 2) / n;
    var svg = sv('svg', { viewBox: '0 0 ' + w + ' 32', role: 'img', 'aria-label': '各站進度' });
    svg.appendChild(sv('path', { 'class': 'line', d: 'M' + pad + ' 16 H' + (w - pad) }));
    stations.forEach(function (st, i) {
      var g = sv('g', { 'class': 'wp', 'data-st': st.no, tabindex: '0', role: 'link' });
      g.appendChild(sv('title', null, '第 ' + st.no + ' 站　' + st.name));
      g.appendChild(sv('circle', { cx: pad + step * i, cy: 16, r: 9 }));
      g.appendChild(sv('text', { x: pad + step * i, y: 19.5 }, st.no));
      var go = function () {
        var target = st.lessons.filter(function (l) { return !state.done[l.id]; })[0] || st.lessons[0];
        location.hash = '#' + target.id;
      };
      g.addEventListener('click', go);
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      svg.appendChild(g);
    });
    var fx = w - pad;
    var flag = sv('g', { 'class': 'wp exam', tabindex: '0', role: 'link' });
    flag.appendChild(sv('title', null, '結業測驗'));
    flag.appendChild(sv('circle', { cx: fx, cy: 16, r: 9 }));
    flag.appendChild(sv('text', { x: fx, y: 19.5 }, '測'));
    flag.addEventListener('click', function () { location.hash = '#exam'; });
    flag.addEventListener('keydown', function (e) { if (e.key === 'Enter') location.hash = '#exam'; });
    svg.appendChild(flag);
    host.innerHTML = '';
    host.appendChild(svg);
  }
  function refreshProgress() {
    $$('#toc li[data-l]').forEach(function (li) { li.classList.toggle('done', !!state.done[li.getAttribute('data-l')]); });
    stations.forEach(function (st) {
      var cls = stationStatus(st);
      $$('.wp[data-st="' + st.no + '"]').forEach(function (g) {
        g.classList.remove('part', 'full');
        if (cls) g.classList.add(cls);
      });
    });
    $$('.wp.exam').forEach(function (g) { g.classList.toggle('full', !!(state.exam && state.exam.best >= 16)); });
    lessons.forEach(function (l) {
      var done = !!state.done[l.id];
      var f = $('.doneflag', l.el), b = $('.markdone', l.el);
      if (f) f.hidden = !done;
      if (b) b.hidden = done;
    });
    var total = lessons.length, d = lessons.filter(function (l) { return state.done[l.id]; }).length;
    var p = $('#home .prog');
    if (p) {
      var qs = Object.keys(state.quiz).filter(function (k) { return !/^X/.test(k); });
      var ok = qs.filter(function (k) { return state.quiz[k].ok; }).length;
      p.textContent = '已完成 ' + d + ' / ' + total + ' 課' + (qs.length ? '　小測驗答對 ' + ok + ' / ' + qs.length + ' 題' : '') +
        (state.exam && state.exam.best != null ? '　結業測驗最高 ' + state.exam.best + ' / 20' : '');
    }
    var c = $('#home .continue');
    if (c) {
      var target = (state.last && byId[state.last]) ? byId[state.last] : null;
      var firstUndone = lessons.filter(function (l) { return !state.done[l.id]; })[0];
      if (d === 0 && !target) { c.textContent = '從第一課開始'; c.setAttribute('href', '#' + lessons[0].id); }
      else if (d === total) { c.textContent = '前往結業測驗'; c.setAttribute('href', '#exam'); }
      else { var t = (target && !state.done[target.id]) ? target : (firstUndone || lessons[0]); c.textContent = '接著讀　' + t.no + ' ' + t.title; c.setAttribute('href', '#' + t.id); }
    }
  }
  function setDone(id, v) {
    if (v) state.done[id] = 1; else delete state.done[id];
    save(); refreshProgress();
  }
  function checkAutoDone(lesson) {
    var qs = $$('.quiz', lesson.el);
    if (qs.length && qs.every(function (q) { return q.classList.contains('answered'); })) setDone(lesson.id, true);
  }

  /* ───────── 切換畫面 ───────── */
  var current = null;
  function show(id, keepScroll) {
    if (PRINT) return;
    if (!byId[id] && !views[id]) id = 'home';
    $$('#stage > section.view.on, #stage article.lesson.on').forEach(function (n) { n.classList.remove('on'); });
    var node = document.getElementById(id);
    node.classList.add('on');
    current = id;
    $$('#toc a').forEach(function (a) {
      if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    $$('.wp').forEach(function (g) { g.classList.remove('now'); });
    if (byId[id]) {
      state.last = id; save();
      $$('.wp[data-st="' + byId[id].st.no + '"]').forEach(function (g) { g.classList.add('now'); });
      document.title = byId[id].no + ' ' + byId[id].title + '｜跟著一艘船學海運' + EDTAG;
      var cur = $('#toc a[aria-current="page"]');
      if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' });
    } else {
      document.title = views[id] + '｜跟著一艘船學海運' + EDTAG;
    }
    document.body.classList.remove('toc-open');
    if (!keepScroll) window.scrollTo(0, 0);
    hidePop();
    refreshProgress();
  }
  function route() {
    var h = decodeURIComponent(location.hash.replace(/^#/, ''));
    var id = h.split('/')[0];
    if (!id) id = 'home';
    if (!byId[id] && !views[id]) {
      var inner = h ? document.getElementById(h) : null;
      var host = inner && inner.closest ? inner.closest('article.lesson, section.view') : null;
      if (host) { show(host.id, true); inner.scrollIntoView(); return; }
      id = 'home';
    }
    show(id);
  }

  /* ───────── 小測驗 ───────── */
  function setupQuiz(q, idx, scope) {
    if (q.__ready) return;
    q.__ready = true;
    if (!q.id) q.id = (scope || 'Q') + '-q' + (idx + 1);
    var title = el('h4', null, '<span>小測驗</span><button type="button" class="redo">重做這題</button>');
    q.insertBefore(title, q.firstChild);
    var list = $('ol.opts', q);
    $$('li', list).forEach(function (li, i) {
      var b = el('button', { type: 'button', 'class': 'opt' });
      while (li.firstChild) b.appendChild(li.firstChild);
      var s = el('span');
      while (b.firstChild) s.appendChild(b.firstChild);
      b.appendChild(s);
      li.appendChild(b);
      b.addEventListener('click', function () { answer(q, i, true); });
    });
    $('.redo', q).addEventListener('click', function () {
      delete state.quiz[q.id]; save();
      q.classList.remove('answered');
      $$('.opt', q).forEach(function (b) { b.classList.remove('right', 'wrong', 'mine'); b.removeAttribute('aria-disabled'); });
      refreshProgress();
    });
    if (state.quiz[q.id] && !q.hasAttribute('data-exam')) answer(q, state.quiz[q.id].c, false);
  }
  function answer(q, i, fresh) {
    if (q.classList.contains('answered')) return;
    var items = $$('ol.opts > li', q);
    if (!items[i]) return;
    var okIdx = items.findIndex(function (li) { return li.hasAttribute('data-ok'); });
    var ok = i === okIdx;
    q.classList.add('answered');
    $$('.opt', q).forEach(function (b, k) {
      b.setAttribute('aria-disabled', 'true');
      if (k === okIdx) b.classList.add('right');
      if (k === i) { b.classList.add('mine'); if (!ok) b.classList.add('wrong'); }
    });
    if (fresh) {
      state.quiz[q.id] = { c: i, ok: ok }; save();
      var host = q.closest('article.lesson');
      if (host && byId[host.id]) checkAutoDone(byId[host.id]);
      refreshProgress();
      q.dispatchEvent(new CustomEvent('answered', { detail: { ok: ok, choice: i }, bubbles: true }));
    }
  }

  /* ───────── 常見誤解 ───────── */
  function setupMyth(m, idx, scope) {
    if (!m.id) m.id = scope + '-m' + (idx + 1);
    m.insertBefore(el('h4', null, '常見誤解'), m.firstChild);
    var truth = $('.truth', m);
    var verdict = truth.getAttribute('data-verdict') || '不對';
    var vote = el('div', { 'class': 'vote' }, '<span>你覺得這句話對嗎？</span><button type="button" class="btn sm" data-v="對">對</button><button type="button" class="btn sm" data-v="不對">不對</button>');
    m.insertBefore(vote, truth);
    var open = function (v) {
      m.classList.add('open');
      var lead = $('.v', truth);
      if (!lead) { lead = el('span', { 'class': 'v' }); truth.insertBefore(lead, truth.firstChild); }
      lead.textContent = (v ? (v === verdict ? '你判斷對了：' : '再想一下：') : '') + '這句話' + verdict + '。';
      vote.hidden = true;
    };
    $$('button', vote).forEach(function (b) {
      b.addEventListener('click', function () { state.myth[m.id] = b.getAttribute('data-v'); save(); open(b.getAttribute('data-v')); });
    });
    if (state.myth[m.id]) open(state.myth[m.id]);
    if (PRINT) open('');
  }

  /* ───────── 名詞說明 ───────── */
  var gloss = {}, glossKeys = [];
  function buildGlossary() {
    $$('dl.gloss .gi').forEach(function (gi) {
      var dt = $('dt', gi), dd = $('dd', gi);
      var keys = (gi.getAttribute('data-k') || '').split('|').filter(Boolean);
      var item = { title: dt.getAttribute('data-t') || dt.firstChild.textContent.trim(), en: ($('.en', dt) || {}).textContent || '', def: dd.textContent.trim(), cat: gi.getAttribute('data-cat') || '' };
      gi.__item = item;
      if (item.cat && !$('.cat', dt)) dt.appendChild(el('span', { 'class': 'cat' }, item.cat));
      keys.forEach(function (k) { gloss[k] = item; glossKeys.push(k); });
    });
    glossKeys.sort(function (a, b) { return b.length - a.length; });
  }
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&'); }
  function linkTerms() {
    if (!glossKeys.length) return;
    var re = new RegExp('(' + glossKeys.map(function (k) {
      return /^[A-Za-z0-9.&\/ -]+$/.test(k) ? '(?<![A-Za-z0-9])' + esc(k) + '(?![A-Za-z0-9])' : esc(k);
    }).join('|') + ')');
    lessons.forEach(function (l) {
      var used = {};
      var walker = document.createTreeWalker(l.el, NodeFilter.SHOW_TEXT, {
        acceptNode: function (n) {
          var p = n.parentNode;
          if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          while (p && p !== l.el) {
            var tag = p.nodeName.toLowerCase();
            if (/^(h2|h3|h4|h5|a|button|code|svg|figcaption|output|label|select|option|th|script)$/.test(tag)) return NodeFilter.FILTER_REJECT;
            if (p.classList && (p.classList.contains('quiz') || p.classList.contains('kicker') || p.classList.contains('pager') || p.classList.contains('nog') || p.classList.contains('tool') || p.classList.contains('st-banner') || p.classList.contains('hot'))) return NodeFilter.FILTER_REJECT;
            p = p.parentNode;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      var nodes = [], n;
      while ((n = walker.nextNode())) nodes.push(n);
      nodes.forEach(function (node) {
        var guard = 0;
        while (node && guard++ < 6) {
          var m = re.exec(node.nodeValue);
          if (!m) break;
          var key = m[1], item = gloss[key];
          var after = node.splitText(m.index);
          var rest = after.splitText(key.length);
          if (used[item.title]) { node = rest; continue; }
          used[item.title] = 1;
          var b = el('button', { type: 'button', 'class': 'g', 'data-g': key });
          b.textContent = key;
          after.parentNode.replaceChild(b, after);
          node = rest;
        }
      });
    });
  }
  var pop = null;
  function hidePop() { if (pop) { pop.remove(); pop = null; } }
  function showPop(btn) {
    hidePop();
    var item = gloss[btn.getAttribute('data-g')];
    if (!item) return;
    pop = el('div', { id: 'pop', role: 'dialog', 'aria-label': '名詞說明' });
    pop.innerHTML = '<h5>' + item.title + (item.en ? '<span class="en">' + item.en + '</span>' : '') + '</h5><p>' + item.def + '</p><a href="#glossary">打開詞彙表</a>';
    document.body.appendChild(pop);
    var r = btn.getBoundingClientRect();
    var left = Math.min(Math.max(8, r.left + window.scrollX), window.scrollX + document.documentElement.clientWidth - pop.offsetWidth - 8);
    var top = r.bottom + window.scrollY + 6;
    if (r.bottom + pop.offsetHeight + 12 > window.innerHeight && r.top > pop.offsetHeight + 12) top = r.top + window.scrollY - pop.offsetHeight - 6;
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }
  document.addEventListener('click', function (e) {
    var g = e.target.closest ? e.target.closest('.g') : null;
    if (g) { e.preventDefault(); if (pop && pop.__for === g) { hidePop(); } else { showPop(g); pop.__for = g; } return; }
    if (pop && !(e.target.closest && e.target.closest('#pop'))) hidePop();
    var img = e.target.closest ? e.target.closest('figure img, .photo-row img') : null;
    if (img && !e.target.closest('#box')) openBox(img);
  });
  function setupGlossaryPage() {
    var host = $('#glossary');
    if (!host) return;
    var input = $('input', host), cats = $('.cats', host), items = $$('.gi', host);
    var all = [];
    items.forEach(function (gi) { var c = gi.getAttribute('data-cat'); if (c && all.indexOf(c) < 0) all.push(c); });
    var active = '';
    cats.innerHTML = '<button type="button" class="on" data-c="">全部</button>' + all.map(function (c) { return '<button type="button" data-c="' + c + '">' + c + '</button>'; }).join('');
    var apply = function () {
      var kw = (input.value || '').trim().toLowerCase(), shown = 0;
      items.forEach(function (gi) {
        var hit = (!active || gi.getAttribute('data-cat') === active) && (!kw || gi.textContent.toLowerCase().indexOf(kw) >= 0 || (gi.getAttribute('data-k') || '').toLowerCase().indexOf(kw) >= 0);
        gi.hidden = !hit; if (hit) shown++;
      });
      $('.count', host).textContent = '共 ' + shown + ' 個詞';
    };
    input.addEventListener('input', apply);
    cats.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      active = b.getAttribute('data-c');
      $$('button', cats).forEach(function (x) { x.classList.toggle('on', x === b); });
      apply();
    });
    apply();
  }

  /* ───────── 圖片放大 ───────── */
  function openBox(img) {
    var fig = img.closest('figure'), cap = fig ? $('figcaption', fig) : null;
    var box = el('div', { id: 'box', role: 'dialog', 'aria-label': '放大圖片', tabindex: '-1' });
    box.appendChild(el('img', { src: img.getAttribute('src'), alt: img.getAttribute('alt') || '' }));
    box.appendChild(el('p', null, (cap ? cap.textContent : (img.getAttribute('alt') || '')) + '　（點任一處或按 Esc 關閉）'));
    box.addEventListener('click', function () { box.remove(); });
    document.body.appendChild(box);
    box.focus();
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { hidePop(); var b = $('#box'); if (b) b.remove(); document.body.classList.remove('toc-open'); return; }
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.altKey || e.ctrlKey || e.metaKey) return;
    if (!byId[current]) return;
    if (e.key === 'ArrowRight') { var nx = lessons[byId[current].idx + 1]; location.hash = '#' + (nx ? nx.id : 'exam'); }
    if (e.key === 'ArrowLeft') { var pv = lessons[byId[current].idx - 1]; location.hash = '#' + (pv ? pv.id : 'home'); }
  });

  /* ───────── 可點的剖面圖 ───────── */
  function setupHot(host) {
    var panel = $('.panel', host), chips = $('.chips', host), legend = $('.legend', host);
    var data = {};
    $$('.parts > div', host).forEach(function (d) {
      data[d.getAttribute('data-id')] = { n: d.getAttribute('data-n'), zh: d.getAttribute('data-zh'), en: d.getAttribute('data-en') || '', html: d.innerHTML };
    });
    var ids = Object.keys(data), seen = {};
    var select = function (id) {
      var it = data[id]; if (!it) return;
      seen[id] = 1;
      panel.innerHTML = '<h4>' + it.n + '　' + it.zh + '<span class="en">' + it.en + '</span></h4><p>' + it.html + '</p>';
      $$('.hs', host).forEach(function (g) { g.classList.toggle('on', g.getAttribute('data-id') === id); });
      $$('button', chips).forEach(function (b) {
        var bid = b.getAttribute('data-id');
        b.classList.toggle('on', bid === id);
        b.classList.toggle('seen', !!seen[bid]);
      });
      var left = ids.filter(function (k) { return !seen[k]; }).length;
      var c = $('.left', host); if (c) c.textContent = left ? '還有 ' + left + ' 個部位沒看' : '全部看過了';
    };
    chips.innerHTML = ids.map(function (id) { return '<button type="button" data-id="' + id + '"><span class="n">' + data[id].n + '</span>' + data[id].zh + '</button>'; }).join('');
    legend.innerHTML = ids.map(function (id) { return '<p><b>' + data[id].n + ' ' + data[id].zh + '</b>' + data[id].html + '</p>'; }).join('');
    chips.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) select(b.getAttribute('data-id')); });
    $$('.hs', host).forEach(function (g) {
      g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button');
      g.setAttribute('aria-label', data[g.getAttribute('data-id')] ? data[g.getAttribute('data-id')].zh : '');
      g.addEventListener('click', function () { select(g.getAttribute('data-id')); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(g.getAttribute('data-id')); } });
    });
    panel.innerHTML = '<h4>點圖上的編號，或下面的名稱</h4><p>每個部位都有一句白話說明。<span class="left"></span></p>';
  }

  /* ───────── 小工具 ───────── */
  var widgets = {};
  function bindRange(root, name, cb) {
    var i = $('input[name="' + name + '"]', root);
    i.addEventListener('input', cb);
    return function () { return parseFloat(i.value); };
  }
  function setOut(root, name, text) { var o = $('[data-o="' + name + '"]', root); if (o) o.textContent = text; }

  /* 航速 → 一天跑多遠、還要幾天 */
  widgets.nmday = function (root) {
    var upd = function () {
      var v = sp(), d = di();
      setOut(root, 'v', fmt(v, 1) + ' 節'); setOut(root, 'd', fmt(d) + ' 海浬');
      setOut(root, 'kmh', fmt(v * 1.852, 1)); setOut(root, 'day', fmt(v * 24));
      var hrs = d / v;
      setOut(root, 'days', fmt(hrs / 24, 1)); setOut(root, 'hrs', fmt(hrs));
    };
    var sp = bindRange(root, 'v', upd), di = bindRange(root, 'd', upd);
    upd();
  };

  /* 存油還能撐幾天 */
  widgets.rob = function (root) {
    var upd = function () {
      var R = r(), S = s(), D = d();
      setOut(root, 'r', fmt(R) + ' 噸'); setOut(root, 's', fmt(S) + ' 噸'); setOut(root, 'dd', fmt(D) + ' 噸／天');
      var usable = Math.max(R - S, 0), days = usable / D, naive = R / D;
      setOut(root, 'usable', fmt(usable)); setOut(root, 'days', fmt(days, 1)); setOut(root, 'naive', fmt(naive, 1));
      var st = $('.state', root);
      st.className = 'state ' + (days > 5 ? 's-ok' : (days > 3 ? 's-warn' : 's-bad'));
      st.textContent = days > 5 ? '正常' : (days > 3 ? '預警' : '警戒');
      var H = 150, top = 30, max = 1500;
      var yR = top + H - Math.min(R, max) / max * H, yS = top + H - Math.min(S, max) / max * H;
      var use = $('.use', root), keep = $('.keep', root), line = $('.sline', root), lab = $('.slab', root), rl = $('.rlab', root);
      var keepTop = Math.max(yS, yR);
      keep.setAttribute('y', keepTop); keep.setAttribute('height', top + H - keepTop);
      use.setAttribute('y', yR); use.setAttribute('height', Math.max(yS - yR, 0));
      line.setAttribute('y1', yS); line.setAttribute('y2', yS); lab.setAttribute('y', yS + 4);
      rl.setAttribute('y', Math.max(yR - 6, 22));
      rl.textContent = '存油 ' + fmt(R) + ' 噸';
    };
    var r = bindRange(root, 'r', upd), s = bindRange(root, 's', upd), d = bindRange(root, 'dd', upd);
    upd();
  };

  /* 航速與油耗 */
  widgets.speed = function (root) {
    var V0 = 12.5, F0 = 27, DIST = 4300;
    var daily = function (v) { return F0 * Math.pow(v / V0, 3); };
    var X = function (v) { return 60 + (v - 9) / 6 * 300; }, Y = function (f) { return 190 - f / 50 * 160; };
    var path = '';
    for (var v = 9; v <= 15.001; v += 0.25) path += (path ? 'L' : 'M') + X(v).toFixed(1) + ' ' + Y(daily(v)).toFixed(1);
    $('.curve', root).setAttribute('d', path);
    var upd = function () {
      var v = sp(), f = daily(v), days = DIST / (v * 24), total = f * days;
      var days0 = DIST / (V0 * 24), total0 = F0 * days0;
      setOut(root, 'v', fmt(v, 1) + ' 節');
      setOut(root, 'f', fmt(f, 1)); setOut(root, 'kg', fmt(f * 1000 / (v * 24)));
      setOut(root, 'days', fmt(days, 1)); setOut(root, 'total', fmt(total));
      var pct = function (a, b) { var p = (a / b - 1) * 100; return (p > 0 ? '多 ' : '少 ') + fmt(Math.abs(p)) + '%'; };
      setOut(root, 'cmp', Math.abs(v - V0) < 0.01 ? '這是比較基準（12.5 節）。' :
        '和 12.5 節相比：每天耗油' + pct(f, F0) + '，整趟耗油' + pct(total, total0) + '，航行天數' + pct(days, days0) + '。');
      var dot = $('.dot', root); dot.setAttribute('cx', X(v)); dot.setAttribute('cy', Y(f));
      var gl = $('.guide', root); gl.setAttribute('d', 'M' + X(v) + ' 190 V' + Y(f) + ' H60');
      var dl = $('.dlab', root), near = X(v) < 170;
      dl.setAttribute('x', near ? X(v) + 4 : X(v) - 12); dl.setAttribute('y', Y(f) - 14);
      dl.setAttribute('text-anchor', near ? 'start' : 'end');
      dl.textContent = fmt(f, 1) + ' 噸／天';
    };
    var sp = bindRange(root, 'v', upd);
    upd();
  };

  /* CII：同一艘船，不同年度的評級 */
  widgets.cii = function (root) {
    var Z = { 2023: 5, 2024: 7, 2025: 9, 2026: 11, 2027: 13.625, 2028: 16.25, 2029: 18.875, 2030: 21.5 };
    var BASE = 4.17, ATT = 4.06, B = [0.86, 0.94, 1.06, 1.18];
    var yrs = $('.yrs', root), year = 2026;
    yrs.innerHTML = Object.keys(Z).map(function (y) { return '<button type="button" data-y="' + y + '">' + y + '</button>'; }).join('');
    var X = function (ratio) { return 40 + (Math.min(Math.max(ratio, 0.76), 1.28) - 0.76) / 0.52 * 520; };
    var upd = function () {
      var req = BASE * (1 - Z[year] / 100), ratio = ATT / req;
      var grade = ratio <= B[0] ? 'A' : ratio <= B[1] ? 'B' : ratio <= B[2] ? 'C' : ratio <= B[3] ? 'D' : 'E';
      setOut(root, 'z', Z[year] + '%'); setOut(root, 'req', fmt(req, 2)); setOut(root, 'ratio', fmt(ratio, 3)); setOut(root, 'grade', grade);
      $$('button', yrs).forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-y') === year); });
      var mk = $('.mk', root); mk.setAttribute('transform', 'translate(' + X(ratio).toFixed(1) + ' 0)');
      $('.mkt', root).textContent = year + ' 年：' + fmt(ratio, 3);
      $$('.band rect', root).forEach(function (r) { r.setAttribute('opacity', r.getAttribute('data-g') === grade ? '1' : '0.38'); });
    };
    yrs.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { year = +b.getAttribute('data-y'); upd(); } });
    upd();
  };

  /* 滯期費試算 */
  widgets.laytime = function (root) {
    var ALLOW = 48, RATE = 12000;
    var upd = function () {
      var h = hr(), diff = h - ALLOW;
      setOut(root, 'h', fmt(h) + ' 小時');
      var x0 = 40, w = 480, sc = w / 96;
      $('.used', root).setAttribute('width', h * sc);
      var over = $('.over', root);
      over.setAttribute('x', x0 + ALLOW * sc); over.setAttribute('width', Math.max(diff, 0) * sc);
      if (diff > 0) { setOut(root, 'kind', '超過 ' + fmt(diff) + ' 小時，租船人付給船東「滯期費」'); setOut(root, 'amt', fmt(diff / 24 * RATE)); }
      else if (diff < 0) { setOut(root, 'kind', '提早 ' + fmt(-diff) + ' 小時，船東付給租船人「速遣費」（費率通常是滯期費的一半）'); setOut(root, 'amt', fmt(-diff / 24 * RATE / 2)); }
      else { setOut(root, 'kind', '剛好用完，雙方都不用付'); setOut(root, 'amt', '0'); }
    };
    var hr = bindRange(root, 'h', upd);
    upd();
  };

  /* 測試案例練習 */
  widgets.cases = function (root) {
    var LABELS = { ok: '正常', warn: '預警', bad: '警戒', stop: '停止計算' };
    var rows = $$('tbody tr', root), doneCount = 0;
    rows.forEach(function (tr) {
      var cell = $('.act', tr), ans = tr.getAttribute('data-a');
      var pick = el('div', { 'class': 'pick' });
      Object.keys(LABELS).forEach(function (k) { pick.appendChild(el('button', { type: 'button', 'data-k': k }, LABELS[k])); });
      cell.insertBefore(pick, cell.firstChild);
      var fb = $('.fb', tr);
      pick.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        var first = !tr.classList.contains('ok') && !tr.classList.contains('bad');
        $$('button', pick).forEach(function (x) { x.classList.toggle('sel', x === b); });
        var ok = b.getAttribute('data-k') === ans;
        tr.classList.toggle('ok', ok); tr.classList.toggle('bad', !ok);
        fb.innerHTML = '<b>' + (ok ? '答對了。' : '應該是「' + LABELS[ans] + '」。') + '</b>' + tr.getAttribute('data-why');
        if (first) doneCount++;
        var sum = $('.sum', root);
        var right = rows.filter(function (r) { return r.classList.contains('ok'); }).length;
        if (sum) sum.textContent = '已作答 ' + doneCount + ' / ' + rows.length + ' 題，目前答對 ' + right + ' 題。';
        if (doneCount === rows.length) { var host = root.closest('article.lesson'); if (host && byId[host.id]) setDone(host.id, true); }
      });
      if (PRINT) fb.innerHTML = '<b>預期結果：' + LABELS[ans] + '。</b>' + tr.getAttribute('data-why');
    });
  };

  /* ───────── 結業測驗 ───────── */
  function setupExam() {
    var host = $('#exam'); if (!host) return;
    var pool = $$('.pool .quiz', host);
    var runner = $('.runner', host), result = $('.result', host), intro = $('.intro', host), review = $('.review', host);
    var N = 20, PASS = 16, picked = [], pos = 0, answers = [];
    var info = $('.best', host);
    var showBest = function () {
      info.textContent = state.exam && state.exam.best != null ? '你目前的最高紀錄：' + state.exam.best + ' / ' + N + '（' + (state.exam.best >= PASS ? '已通過' : '尚未通過') + '）' : '';
    };
    var shuffle = function (a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
    var pick = function () {
      var groups = {};
      pool.forEach(function (q) { var s = q.getAttribute('data-st'); (groups[s] = groups[s] || []).push(q); });
      var out = [], rest = [];
      Object.keys(groups).forEach(function (s) { var g = shuffle(groups[s].slice()); out = out.concat(g.slice(0, 2)); rest = rest.concat(g.slice(2)); });
      out = out.concat(shuffle(rest).slice(0, Math.max(N - out.length, 0)));
      return shuffle(out).slice(0, N);
    };
    var render = function () {
      var src = picked[pos];
      var q = src.cloneNode(true);
      q.removeAttribute('id'); q.id = 'X-run'; q.__ready = false; q.setAttribute('data-exam', '1');
      $$('h4', q).forEach(function (h) { h.remove(); });
      var holder = $('.slot', runner); holder.innerHTML = ''; holder.appendChild(q);
      setupQuiz(q, 0, 'X');
      $('h4 span', q).textContent = '第 ' + (pos + 1) + ' 題／共 ' + picked.length + ' 題';
      $('.redo', q).remove();
      var ex = $('.explain', q); if (ex) ex.remove();
      var next = $('.next', runner); next.disabled = true;
      next.textContent = pos === picked.length - 1 ? '交卷看結果' : '下一題';
      $('.meter i', host).style.width = (pos / picked.length * 100) + '%';
      q.addEventListener('answered', function (e) { answers[pos] = e.detail; next.disabled = false; next.focus(); });
    };
    var finish = function () {
      var score = answers.filter(function (a) { return a && a.ok; }).length;
      state.exam = { best: Math.max(score, state.exam && state.exam.best != null ? state.exam.best : 0), last: score, at: new Date().toISOString().slice(0, 10) };
      delete state.quiz['X-run'];
      save();
      runner.hidden = true; result.hidden = false;
      $('.meter i', host).style.width = '100%';
      $('.score', result).innerHTML = score + '<small>/ ' + picked.length + ' 題</small>';
      var v = $('.verdict', result);
      v.className = 'verdict ' + (score >= PASS ? 'pass' : 'fail');
      v.textContent = score >= PASS ? '通過。你已經具備和客戶、同事討論海運需求的基本語言。' : '還差一點。答對 ' + PASS + ' 題以上算通過，先看下面答錯的題目，再回去讀對應的課。';
      var by = {};
      picked.forEach(function (q, i) { var s = q.getAttribute('data-st'); by[s] = by[s] || { n: 0, ok: 0 }; by[s].n++; if (answers[i] && answers[i].ok) by[s].ok++; });
      var bars = $('.bars', result); bars.innerHTML = '';
      stations.forEach(function (st) {
        var b = by[st.no]; if (!b) return;
        bars.appendChild(el('div', { 'class': 'row' }, '<span>第 ' + st.no + ' 站　' + st.name + '</span><span class="trk"><i style="width:' + (b.ok / b.n * 100) + '%"></i></span><span class="v">' + b.ok + ' / ' + b.n + '</span>'));
      });
      review.innerHTML = '';
      var wrong = 0;
      picked.forEach(function (src, i) {
        if (answers[i] && answers[i].ok) return;
        wrong++;
        var q = src.cloneNode(true); q.removeAttribute('id'); q.id = 'X-rev-' + i; q.__ready = false; q.setAttribute('data-exam', '1');
        $$('h4', q).forEach(function (h) { h.remove(); });
        review.appendChild(q);
        setupQuiz(q, 0, 'X');
        $('h4 span', q).textContent = '第 ' + (i + 1) + ' 題';
        $('.redo', q).remove();
        answer(q, answers[i] ? answers[i].choice : -1, false);
        if (!answers[i]) q.classList.add('answered');
        var ref = src.getAttribute('data-ref');
        if (ref && byId[ref]) q.appendChild(el('p', { 'class': 'ref' }, '想複習：<a href="#' + ref + '">' + byId[ref].no + ' ' + byId[ref].title + '</a>'));
      });
      $('.revh', result).hidden = wrong === 0;
      showBest(); refreshProgress();
      window.scrollTo(0, 0);
    };
    $('.start', host).addEventListener('click', function () {
      picked = pick(); pos = 0; answers = [];
      intro.hidden = true; result.hidden = true; runner.hidden = false;
      render(); window.scrollTo(0, 0);
    });
    $('.next', runner).addEventListener('click', function () { if (pos < picked.length - 1) { pos++; render(); } else finish(); });
    $('.again', result).addEventListener('click', function () { result.hidden = true; intro.hidden = false; window.scrollTo(0, 0); });
    $('.count', intro).textContent = pool.length;
    showBest();
  }

  /* ───────── 列印版：全部展開，解答集中在最後 ───────── */
  function preparePrint() {
    document.documentElement.classList.add('print');
    $$('details').forEach(function (d) { d.open = true; });
    var host = el('section', { 'class': 'view', id: 'answers' });
    var h = '<h2>小測驗解答</h2><p>先自己作答，再回來對答案。每題後面的說明比答案本身更重要。</p>';
    lessons.forEach(function (l) {
      var qs = $$('.quiz', l.el);
      if (!qs.length) return;
      h += '<h3>' + l.no + '　' + l.title + '</h3>';
      qs.forEach(function (q, i) {
        var items = $$('ol.opts > li', q), okIdx = items.findIndex(function (li) { return li.hasAttribute('data-ok'); });
        var ex = $('.explain', q);
        h += '<p class="quiz-a"><b>第 ' + (i + 1) + ' 題　' + String.fromCharCode(65 + okIdx) + '．' + items[okIdx].textContent.trim() + '</b><br>' + (ex ? ex.textContent.trim() : '') + '</p>';
      });
    });
    var pool = $$('#exam .pool .quiz');
    if (pool.length) {
      h += '<h3>結業測驗題庫</h3>';
      pool.forEach(function (q, i) {
        var items = $$('ol.opts > li', q), okIdx = items.findIndex(function (li) { return li.hasAttribute('data-ok'); });
        var ex = $('.explain', q);
        h += '<p class="quiz-a"><b>第 ' + (i + 1) + ' 題　' + String.fromCharCode(65 + okIdx) + '．' + items[okIdx].textContent.trim() + '</b><br>' + (ex ? ex.textContent.trim() : '') + '</p>';
      });
    }
    host.innerHTML = h;
    $('#stage').appendChild(host);
    $$('#exam .pool .quiz').forEach(function (q, i) { var t = $('h4 span', q); if (t) t.textContent = '第 ' + (i + 1) + ' 題'; });
  }

  /* ───────── 啟動 ───────── */
  buildGlossary();
  buildToc();
  buildTrack();
  lessons.forEach(function (l) {
    $$('.quiz', l.el).forEach(function (q, i) { setupQuiz(q, i, l.id); });
    $$('.myth', l.el).forEach(function (m, i) { setupMyth(m, i, l.id); });
  });
  /* 題庫平常保持原樣，抽題時才複製出來；只有列印版需要先整理成可讀的樣子 */
  if (PRINT) $$('#exam .pool .quiz').forEach(function (q, i) { q.setAttribute('data-exam', '1'); setupQuiz(q, i, 'XP'); });
  $$('.hot').forEach(setupHot);
  $$('[data-widget]').forEach(function (w) { var f = widgets[w.getAttribute('data-widget')]; if (f) { try { f(w); } catch (e) { console.error('widget', w.getAttribute('data-widget'), e); } } });
  linkTerms();
  setupGlossaryPage();
  setupExam();

  /* 首頁海圖上的各站 */
  $$('#home .chart .wp').forEach(function (g) {
    var no = g.getAttribute('data-st');
    var go = function () {
      if (no === 'exam') { location.hash = '#exam'; return; }
      var st = stations.filter(function (s) { return s.no === no; })[0]; if (!st) return;
      var t = st.lessons.filter(function (l) { return !state.done[l.id]; })[0] || st.lessons[0];
      location.hash = '#' + t.id;
    };
    g.setAttribute('tabindex', '0'); g.setAttribute('role', 'link');
    g.addEventListener('click', go);
    g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });

  var menu = $('#bar .menu');
  if (menu) menu.addEventListener('click', function () { document.body.classList.toggle('toc-open'); });
  var pr = $('#bar .doprint');
  if (pr) pr.addEventListener('click', function () {
    var u = location.href.split('#')[0].split('?')[0] + '?print=1';
    window.open(u, '_blank');
  });
  var rs = $('.resetbox button');
  if (rs) rs.addEventListener('click', function () {
    if (rs.getAttribute('data-arm') !== '1') { rs.setAttribute('data-arm', '1'); rs.textContent = '確定要清除？再按一次就清掉所有進度與作答'; return; }
    try { localStorage.removeItem(KEY); } catch (e) { /* 忽略 */ }
    location.hash = '#home'; location.reload();
  });

  if (PRINT) {
    preparePrint();
    refreshProgress();
    if (!/[?&]auto=0/.test(location.search)) setTimeout(function () { window.print(); }, 600);
  } else {
    window.addEventListener('hashchange', route);
    route();
  }
  window.__course = { lessons: lessons.length, stations: stations.length, terms: glossKeys.length, edition: EDITION, key: KEY };
})();
