(() => {
  'use strict';
  const chapters = {
    1: {name: '池尻の坂道と筑前煮', count: 8, path: 'assets/comic/'},
    2: {name: '浅草寺の人形焼きと入社式', count: 10, path: 'assets/comic2/'},
    3: {name: '玉ねぎ山とはじめての大ピンチ', count: 12, path: 'assets/comic3/'},
    4: {name: 'モナカアイスとふーぴょん起動', count: 12, path: 'assets/comic4/'}
  };
  const parsePage = (hash = location.hash) => {
    const match = /^#manga\/(\d+)(?:\/([1-9]\d*))?$/.exec(hash);
    if (!match || !chapters[match[1]]) return null;
    const page = Number(match[2] || 1);
    return page <= chapters[match[1]].count ? {id: Number(match[1]), page} : null;
  };
  let chapter = 0, N = 0, pages = [];
  const levels = [1, 1.25, 1.5, 2, 2.5, 3, 4];
  let current = 1, zoom = 0, vertical = false;
  let opener = null, pointer = null, pending = 0;
  const icon = path => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + path + '"/></svg>';
  const dialog = document.createElement('dialog');
  dialog.className = 'gm-reader';
  dialog.setAttribute('aria-labelledby', 'gm-reader-title');
  dialog.innerHTML = `
    <div class="gm-reader__head">
      <div class="gm-reader__title" id="gm-reader-title">
        <span class="gm-reader__chapter"></span>
        <span class="gm-reader__name"></span>
      </div>
      <button type="button" class="gm-reader__mode" aria-pressed="false" title="縦読みとページ読みを切り替える">
        ${icon('M5 3h14v7H5zM5 14h14v7H5z')}<span>縦読み</span>
      </button>
      <span class="gm-reader__rule" aria-hidden="true"></span>
      <button type="button" class="gm-reader__close" aria-label="閉じる" title="閉じる（Esc）" autofocus>
        ${icon('M5 5l14 14M19 5 5 19')}<span>閉じる</span>
      </button>
    </div>
    <div class="gm-reader__stage" tabindex="0" role="region" aria-label="漫画の本文。左側をタップ、右にスワイプ、または左矢印キーで次へ">
      <div class="gm-reader__rail"></div>
    </div>
    <div class="gm-reader__foot">
      <div class="gm-reader__meter" aria-hidden="true"></div>
      <button type="button" class="gm-reader__turn gm-reader__next" title="次のページ（←）">
        ${icon('M20 12H4m7-7-7 7 7 7')}次へ
      </button>
      <a class="gm-reader__source gm-reader__sequel" data-read href="#manga/2" aria-label="漫画第2話「浅草寺の人形焼きと入社式」へ" hidden>
        ${icon('M20 12H4m7-7-7 7 7 7')}<span>漫画<br class="gm-reader__break">第2話へ</span>
      </a>
      <a class="gm-reader__source gm-reader__novel" href="https://ncode.syosetu.com/n4266lj/3/" target="_blank" rel="noopener noreferrer" aria-label="続きは原作小説の第3話へ" hidden>
        <span>続きは<br class="gm-reader__break">小説第3話へ</span>${icon('M13 4h7v7m0-7L9 15m1-9H4v14h14v-6')}
      </a>
      <span class="gm-reader__count" aria-live="polite" aria-atomic="true"></span>
      <span class="gm-reader__rule" aria-hidden="true"></span>
      <div class="gm-reader__zoom" role="group" aria-label="表示倍率">
        <button type="button" class="gm-reader__out" aria-label="縮小" title="縮小（−）">${icon('M5 12h14')}</button>
        <button type="button" class="gm-reader__percent" title="100%に戻す"></button>
        <button type="button" class="gm-reader__in" aria-label="拡大" title="拡大（＋）">${icon('M5 12h14M12 5v14')}</button>
      </div>
      <span class="gm-reader__rule" aria-hidden="true"></span>
      <button type="button" class="gm-reader__turn gm-reader__prev" title="前のページ（→）">
        戻る${icon('M4 12h16m-7-7 7 7-7 7')}
      </button>
    </div>`;
  const part = name => dialog.querySelector('.gm-reader__' + name);
  const stage = part('stage'), rail = part('rail'), mode = part('mode');
  const next = part('next'), prev = part('prev'), sequel = part('sequel'), novel = part('novel');
  const inc = part('in'), dec = part('out'), reset = part('percent');
  function makePage(_, i) {
    const box = document.createElement('div');
    box.className = 'gm-reader__page';
    const img = new Image(1024, 1536);
    img.className = 'gm-reader__image';
    img.decoding = 'async';
    img.draggable = false;
    img.alt = chapters[chapter].name + '　' + (i + 1) + 'ページ';
    const wait = document.createElement('div');
    wait.className = 'gm-reader__wait';
    const url = chapters[chapter].path + String(i + 1).padStart(2, '0') + '.webp?v=' + (chapter === 1 ? 'gm270101ep1b' : chapter === 2 ? 'gm270101ep2b' : chapter === 3 ? 'gm270101ep3b' : chapter === 4 ? ([4, 5, 6, 7, 10, 11].includes(i + 1) ? 'gm270101ep4palm' : 'gm270101ep4b') : 'gm270101a');
    function load() {
      wait.textContent = '読み込み中…';
      wait.hidden = false;
      img.hidden = false;
      img.src = url;
    }
    img.onload = () => { wait.hidden = true; };
    img.onerror = () => {
      img.hidden = true;
      const retry = document.createElement('button');
      retry.className = 'gm-reader__retry';
      retry.type = 'button';
      retry.textContent = '画像を再読み込み';
      retry.onclick = load;
      wait.replaceChildren(retry);
    };
    box.append(img, wait);
    rail.append(box);
    return {box, img, load};
  }
  document.body.append(dialog);

  function refresh() {
    const focus = document.activeElement;
    const last = current === N;
    next.hidden = last;
    sequel.hidden = !last || !chapters[chapter + 1];
    novel.hidden = !last || !!chapters[chapter + 1];
    prev.disabled = current === 1 && !chapters[chapter - 1];
    prev.title = current === 1 && !prev.disabled ? '前の話の最終ページ（→）' : '前のページ（→）';
    if ((last && focus === next) || (focus === sequel && sequel.hidden) ||
        (focus === novel && novel.hidden) || (prev.disabled && focus === prev)) {
      stage.focus({preventScroll: true});
    }
    part('count').textContent = current + ' / ' + N;
    part('meter').style.width = (current / N * 100) + '%';
    const hash = '#manga/' + chapter + (current === 1 ? '' : '/' + current);
    if (location.hash !== hash) history.replaceState(history.state, '', hash);
    // Only the visible page and its two neighbours are requested on entry.
    for (const n of [current, current + 1, current - 1]) {
      if (n < 1 || n > N) continue;
      const p = pages[n - 1];
      p.img.fetchPriority = n === current ? 'high' : 'low';
      if (!p.img.hasAttribute('src')) p.load();
    }
  }

  function layout(keepCenter = false) {
    if (!dialog.open) return;
    const page = pages[current - 1].box;
    const centerX = (stage.scrollLeft + stage.clientWidth / 2 - rail.offsetLeft) / (rail.offsetWidth || 1);
    const centerY = (stage.scrollTop + stage.clientHeight / 2 - page.offsetTop) / (page.offsetHeight || 1);
    stage.classList.toggle('gm-reader--vertical', vertical);
    stage.classList.toggle('gm-reader--zoomed', zoom > 0);
    pages.forEach(({box}, i) => { box.hidden = !vertical && i + 1 !== current; });
    const base = Math.min(stage.clientWidth, vertical ? 900 : stage.clientHeight * 2 / 3);
    rail.style.setProperty('--gm-page-width', Math.floor(base * levels[zoom]) + 'px');
    stage.scrollLeft = keepCenter ? centerX * rail.offsetWidth + rail.offsetLeft - stage.clientWidth / 2
                                  : (stage.scrollWidth - stage.clientWidth) / 2;
    stage.scrollTop = page.offsetTop + (keepCenter ? centerY * page.offsetHeight - stage.clientHeight / 2
                                                : Math.min(0, (page.offsetHeight - stage.clientHeight) / 2));
    mode.setAttribute('aria-pressed', String(vertical));
    mode.querySelector('span').textContent = vertical ? 'ページ読み' : '縦読み';
    dec.disabled = reset.disabled = zoom === 0;
    inc.disabled = zoom === levels.length - 1;
    reset.textContent = Math.round(levels[zoom] * 100) + '%';
    reset.setAttribute('aria-label', '現在の倍率 ' + reset.textContent + '。100%に戻す');
  }

  function turn(page) {
    if (page === N + 1 && chapters[chapter + 1]) return show(chapter + 1, 1);
    if (page === 0 && chapters[chapter - 1]) return show(chapter - 1, chapters[chapter - 1].count);
    if (page < 1 || page > N || page === current) return;
    current = page;
    layout();
    refresh();
  }
  function magnify(level) {
    if (level < 0 || level >= levels.length || level === zoom) return;
    zoom = level;
    layout(true);
  }
  function show(id, page, anchor) {
    if (dialog.open && id === chapter) { turn(page); return; }
    if (id !== chapter) {
      pointer = null;
      cancelAnimationFrame(pending);
      pending = 0;
      chapter = id;
      N = chapters[id].count;
      part('chapter').textContent = '第' + id + '話';
      part('name').textContent = chapters[id].name;
      const following = id + 1;
      const label = '第' + following + '話';
      if (chapters[following]) {
        sequel.href = '#manga/' + following;
        sequel.setAttribute('aria-label', '漫画' + label + '「' + chapters[following].name + '」へ');
        sequel.querySelector('span').lastChild.textContent = label + 'へ';
      } else {
        novel.href = 'https://ncode.syosetu.com/n4266lj/' + following + '/';
        novel.setAttribute('aria-label', '続きは原作小説の' + label + 'へ');
        novel.querySelector('span').lastChild.textContent = '小説' + label + 'へ';
      }
      rail.replaceChildren();
      pages = Array.from({length: N}, makePage);
    }
    current = page;
    zoom = 0;
    if (!dialog.open) {
      opener = anchor || document.activeElement;
      vertical = false;
      document.documentElement.classList.add('gm-reader-lock');
      dialog.showModal();
    }
    layout();
    refresh();
  }
  function hide() {
    if (!dialog.open) return;
    pointer = null;
    cancelAnimationFrame(pending);
    pending = 0;
    dialog.close();
    document.documentElement.classList.remove('gm-reader-lock');
    if (opener?.isConnected) opener.focus({preventScroll: true});
    opener = null;
  }
  function dismiss() {
    if (!dialog.open) return;
    hide();
    if (history.state?.gmReader) history.back();
    else if (parsePage()) history.replaceState(history.state, '', location.pathname + location.search);
  }
  function sync() {
    const route = parsePage();
    if (route) show(route.id, route.page);
    else hide();
  }

  next.onclick = () => turn(current + 1);
  prev.onclick = () => turn(current - 1);
  inc.onclick = () => magnify(zoom + 1);
  dec.onclick = () => magnify(zoom - 1);
  reset.onclick = () => magnify(0);
  mode.onclick = () => { vertical = !vertical; layout(); };
  part('close').onclick = dismiss;
  dialog.addEventListener('cancel', e => { e.preventDefault(); dismiss(); });
  dialog.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    switch (e.key) {
      case 'ArrowLeft': turn(current + 1); break;
      case 'ArrowRight': turn(current - 1); break;
      case 'Home': turn(1); break;
      case 'End': turn(N); break;
      case '+': case '=': magnify(zoom + 1); break;
      case '-': magnify(zoom - 1); break;
      case '0': magnify(0); break;
      case 'Escape': dismiss(); break;
      default: return;
    }
    e.preventDefault();
    e.stopPropagation();
  });

  stage.addEventListener('scroll', () => {
    if (!vertical || pending) return;
    pending = requestAnimationFrame(() => {
      pending = 0;
      if (!vertical || !dialog.open) return;
      const midpoint = stage.scrollTop + stage.clientHeight / 2;
      const i = pages.findIndex(({box}) => midpoint < box.offsetTop + box.offsetHeight + 5);
      if (i !== -1 && i + 1 !== current) {
        current = i + 1;
        refresh();
      }
    });
  }, {passive: true});
  // One-finger swipes turn pages here. A browser fling can swallow the
  // next tap on the toolbar. Keep native scrolling for tall or zoomed pages.
  stage.addEventListener('touchmove', e => {
    if (e.cancelable && !vertical && !zoom && e.touches.length === 1 &&
        (window.visualViewport?.scale || 1) <= 1.01) e.preventDefault();
  }, {passive: false});
  stage.addEventListener('pointerdown', e => {
    pointer = null;
    if (!e.isPrimary || e.button !== 0 || e.target.closest('button') || (window.visualViewport?.scale || 1) > 1.01) return;
    pointer = {id: e.pointerId, x: e.clientX, y: e.clientY, left: stage.scrollLeft, top: stage.scrollTop};
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', e => {
    if (pointer?.id !== e.pointerId || e.pointerType !== 'mouse' || !(zoom || vertical)) return;
    stage.scrollLeft = pointer.left - e.clientX + pointer.x;
    stage.scrollTop = pointer.top - e.clientY + pointer.y;
  });
  stage.addEventListener('pointercancel', () => { pointer = null; });
  stage.addEventListener('pointerup', e => {
    const start = pointer;
    pointer = null;
    if (start?.id !== e.pointerId || zoom || vertical) return;
    const x = e.clientX - start.x, y = e.clientY - start.y;
    if (Math.abs(x) >= 38 && Math.abs(x) > Math.abs(y) * 1.4) {
      turn(current + Math.sign(x));
    } else if (Math.hypot(x, y) < 10) {
      const bounds = stage.getBoundingClientRect();
      turn(current + (e.clientX < bounds.left + bounds.width / 2 ? 1 : -1));
    }
  });
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const a = e.target.closest('a[data-read]');
    if (!a) return;
    const route = parsePage(a.hash);
    if (!route) return;
    e.preventDefault();
    if (!parsePage()) history.pushState({gmReader: true}, '', a.hash);
    show(route.id, route.page, a);
  });
  window.addEventListener('popstate', sync);
  window.addEventListener('hashchange', sync);
  window.addEventListener('pageshow', sync);
  window.addEventListener('resize', () => layout(true));
  sync();
})();
