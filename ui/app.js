'use strict';
const features = ['jiuweihu','jingwei','lushu','yinglong','xuangui','feiyi','baiyuan','kuafu','zhuyin','chiru'];
const collection = [...features.map(id => plates.get(id)), ...atlas.filter(a => !features.includes(a.id))];
let current = collection[0];
let graphTarget = 'mountain:青丘山';
let readingTarget = readLink(current);
let analysisTarget = '#analysis/motif';
let mode = 'atlas';

function changeTheme(night) {
  document.documentElement.classList.toggle('night', night);
  const button = document.querySelector('[data-action="theme"]');
  button.innerHTML = icon(night ? 'sun' : 'moon');
  button.title = night ? '切换日间模式' : '切换夜读模式';
  button.setAttribute('aria-label', button.title);
}
changeTheme(preference('theme') === 'night');
const wind = document.querySelector('[data-action="motion"]');
function changeMotion(enabled) {
  document.documentElement.classList.toggle('still',!enabled);
  if (!wind) return;
  wind.innerHTML = icon('wind');
  wind.setAttribute('aria-pressed',String(enabled));
  wind.title = enabled ? '关闭页面动效' : '开启页面动效';
}
changeMotion(preference('motion') !== 'off');
document.querySelector('.search-trigger').innerHTML = icon('search') + '<span>搜索全书</span><kbd>/</kbd>';

function topNavigation() {
  const tabs = [
    ['atlas','万物图鉴',atlasLink(current)], ['graph','关系图谱',href('graph', graphTarget)],
    ['map','山海舆图',lastMap], ['read','原典阅读',readingTarget], ['analysis','全书分析',analysisTarget],
    ['about','关于项目','#about']
  ];
  const compact = {atlas:'图鉴',graph:'图谱',map:'舆图',read:'原典',analysis:'分析',about:'关于'};
  nav.classList.toggle('changed',nav.dataset.section !== mode);
  nav.dataset.section = mode;
  nav.innerHTML = tabs.map(([id,label,link]) => `<a href="${link}" aria-label="${label}"${selected(id === mode)}><span>${label}</span><span class="compact-label">${compact[id]}</span></a>`).join('');
  document.title = (mode === 'atlas' ? current.name + ' · 万物图鉴' : tabs.find(t => t[0] === mode)[1]) + ' · 山海拾遗';
}

function plateQuote(item) {
  const text = escapeHTML(item.quote).replaceAll(item.name,`<span>${item.name}</span>`);
  return item.id === 'jiuweihu' ? text.replace('九尾，', '九尾，<br>') : text;
}

// Distant geese on the empty part of the sky. The illustration stays intact.
const flight = `<svg class="flight" width="0" height="0" aria-hidden="true" viewBox="0 0 120 66" fill="currentColor">
  ${['translate(23 36)','translate(68 18) scale(.78)','translate(98 49) scale(.64)'].map(position =>
    `<g transform="${position}">
      <path class="far-wing" d="M-4 0Q-9 -9 -18 -9Q-7 -12 4 0Z"/>
      <path d="M-19 0Q-16 -2 -12 -1Q-7 0 -4 -1Q0 -3 6 -1L14 -2 11 0 18 1 6 1Q0 4 -6 .5Z"/>
      <path class="near-wing" d="M-4 0Q1 -10 7 -11L18 -15Q16 -12 10 -9L7 -6Q4 -2 3 1Z"/>
    </g>`).join('')}
</svg>`;

function showPlate(item) {
  const previous = collection.indexOf(current);
  current = item;
  graphTarget = item.entity || item.id;
  readingTarget = readLink(item);
  lastMap = mapLocation(item.book,item.number);
  const index = collection.indexOf(item);
  const delta = index - previous;
  const backward = main.querySelector('.atlas') && (Math.abs(delta) === collection.length-1 ? delta > 0 : delta < 0);
  const slot = Math.floor(index / 7) * 7;
  const group = collection.slice(Math.min(slot,collection.length - 7), slot + 7);
  main.innerHTML = `<article class="atlas${backward ? ' backward' : ''}">
    <div class="scene">
      <div class="wrap hero">
        ${flight}
        <div class="copy">
          <a class="eyebrow" href="${readLink(item)}">${item.chapter.replace(' · ', '<i></i>')}</a>
          <div class="title-line"><h1 class="${/[猨杻榖棪狌鱬]/.test(item.name) ? 'serif' : ''}">${item.name}</h1>${tag(item)}</div>
          <div class="roman" lang="zh-Latn">${item.pinyin}</div>
          <blockquote>${plateQuote(item)}</blockquote>
          <div class="actions">
            <a class="primary" href="${readLink(item)}">${icon('book')}原文细读</a>
            <a class="outline" href="${graphLink(item)}">${icon('graph')}查看图谱</a>
          </div>
        </div>
        <div class="painting">
          <button data-action="zoom" data-id="${item.id}" class="picture" aria-label="放大${item.name}意象图">
            <img alt="${item.name}，据经文绘制的 AI 意象图" fetchpriority="high">
          </button>
          <div class="image-status" role="status" hidden></div>
          <div class="art-controls"><a href="film.html" class="film-link"><svg width="19" height="19" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9.5"/><path d="m10 8 6 4-6 4z" fill="currentColor" stroke="none"/></svg>宣发片</a>
            <button data-action="zoom" data-id="${item.id}">${icon('expand')}AI 意象图</button>
            ${item.scan ? `<button data-action="scan" data-id="${item.id}">${icon('scroll')}明刊古图</button>` : ''}
          </div>
        </div>
        <div class="folio" aria-hidden="true"><span>山海经图录</span><i></i><b>拾<br>遗</b></div>
      </div>
    </div>
    <section class="wrap shelf" aria-label="图鉴选录">
      <div class="shelf-head">
        <h2>图鉴选录</h2><span class="count"><b>${pad(index + 1)}</b> / ${collection.length}</span>
        <div class="rule"></div>
        <button data-action="tours">${icon('route')}主题巡游</button>
        <button data-action="catalog">${icon('grid')}全部图鉴</button>
      </div>
      <div class="rail">
        ${roundButton('previous', 'prev', '上一则')}
        <div class="thumbnails">${group.map(a => `<a href="${atlasLink(a)}"${selected(item === a)}><img src="${art(a,true)}" data-full="${art(a)}" alt=""><span>${a.name}</span></a>`).join('')}</div>
        ${roundButton('next', 'next', '下一则')}
      </div>
    </section>
  </article>`;
  loadArt(main.querySelector('.painting'), item);
  const rail = main.querySelector('.thumbnails');
  const active = rail.querySelector('[aria-current]');
  active.title = '放大' + item.name;
  active.onclick = e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    openArt(item,false);
  };
  rail.scrollLeft = active.offsetLeft - (rail.clientWidth - active.clientWidth) / 2;
}

function turn(step) {
  const i = (collection.indexOf(current) + step + collection.length) % collection.length;
  location.hash = atlasLink(collection[i]);
}

// Keep the illustrated index usable if a separately packaged thumbnail is missing.
document.addEventListener('error', e => {
  const img = e.target;
  if (!(img instanceof HTMLImageElement) || !img.dataset.full) return;
  const original = img.dataset.full;
  delete img.dataset.full;
  img.onerror = () => { img.hidden = true; };
  img.src = original;
}, true);

// A low-resolution reproduction is useful while the full illustration is unavailable.
// A historical scan must never be replaced by an AI illustration.
function loadArt(container, item, scan = null) {
  const img = container.querySelector('img');
  const status = container.querySelector('.image-status');
  const url = scan ? scan.file : art(item);
  function failed(hasPreview) {
    status.hidden = false;
    status.innerHTML = `<span>${hasPreview ? '当前为预览图' : '图片未能载入'}</span><button class="link">重新加载</button>`;
    status.querySelector('button').onclick = () => load(true);
  }
  function load(retry) {
    status.hidden = true;
    img.hidden = false;
    img.onload = () => {
      status.hidden = true;
      container.removeAttribute('aria-busy');
    };
    img.onerror = () => {
      container.removeAttribute('aria-busy');
      img.onerror = () => { img.hidden = true; failed(false); };
      if (scan) { img.hidden = true; failed(false); return; }
      img.onload = () => failed(true);
      img.src = art(item,true);
    };
    container.setAttribute('aria-busy','true');
    img.src = retry && location.protocol !== 'file:' ? url + '?retry=' + Date.now() : url;
  }
  load(false);
}

function openArt(item, old) {
  const scan = old ? item.scan : null;
  const source = scan ? scan.file : art(item);
  if (!overlay.showModal) { location.href = source; return; }
  const note = scan
    ? `<h3>${scan.title}</h3><p>${scan.note}</p><p class="source-note">明刊蒋应镐绘《山海经十八卷》<br>日本国立国会图书馆藏</p>
       <a class="link" href="${scan.url}" target="_blank" rel="noopener">馆藏原页 ${icon('external')}</a>`
    : `<div class="overline">${item.chapter}</div><blockquote>${plateQuote(item)}</blockquote><p class="source-note">依据选文绘制的 AI 意象图</p>`;
  showDialog(item.name + (scan ? ' · 明刊古图' : ' · 意象图'), `<figure>
    <div class="art-canvas">
      <div class="art-pan" tabindex="0" aria-label="图片，可点击放大并滚动查看">
        <button class="art-sheet${scan ? ' scan' : ''}" aria-label="放大图片"><img alt="${scan ? scan.title : item.name + '意象图'}" draggable="false"></button>
      </div>
      <div class="image-status" role="status" hidden></div>
    </div>
    <figcaption>
      <div class="zoom-tools">
        <button data-size="-1" aria-label="缩小图片">−</button>
        <button data-size="0" aria-label="恢复初始大小">100%</button>
        <button data-size="1" aria-label="放大图片">＋</button>
        <a href="${source}" target="_blank" rel="noopener" class="link">原图 ${icon('external')}</a>
      </div>
      <div class="art-note">${note}</div>
      ${item.scan ? `<button class="outline" data-other-art>${scan ? icon('expand')+'查看意象图' : icon('scroll')+'对照明刊古图'}</button>` : ''}
    </figcaption>
  </figure>`,'art-view');
  const canvas = overlay.querySelector('.art-canvas');
  const pan = canvas.querySelector('.art-pan');
  const sheet = canvas.querySelector('.art-sheet');
  const other = overlay.querySelector('[data-other-art]');
  if (other) other.onclick = () => openArt(item,!scan);
  loadArt(canvas,item,scan);

  let scale = 1;
  const controls = overlay.querySelectorAll('[data-size]');
  function resize(next, x = pan.clientWidth/2, y = pan.clientHeight/2) {
    const oldScale = scale;
    scale = Math.min(4,Math.max(1,next));
    const left = (pan.scrollLeft+x)*scale/oldScale-x;
    const top = (pan.scrollTop+y)*scale/oldScale-y;
    sheet.style.width = sheet.style.height = (scale*100)+'%';
    sheet.classList.toggle('magnified', scale>1);
    sheet.setAttribute('aria-label',scale>1 ? '恢复初始大小' : '放大图片');
    pan.scrollTo(left,top);
    controls[0].disabled = scale === 1;
    controls[1].textContent = scale*100+'%';
    controls[2].disabled = scale === 4;
  }
  controls.forEach(b => { b.onclick = () => {
    const step = Number(b.dataset.size);
    resize(step ? scale+step*.5 : 1);
  }; });
  let drag, moved = false;
  sheet.onpointerdown = e => {
    moved = false;
    if (scale === 1 || e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = {x:e.clientX, y:e.clientY, left:pan.scrollLeft, top:pan.scrollTop};
    sheet.setPointerCapture(e.pointerId);
  };
  sheet.onpointermove = e => {
    if (!drag) return;
    const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
    if (Math.abs(dx)+Math.abs(dy)>4) moved = true;
    if (moved) pan.scrollTo(drag.left-dx,drag.top-dy);
  };
  sheet.onlostpointercapture = () => { drag = null; };
  sheet.onclick = e => {
    if (moved && e.detail) return;
    const rect = pan.getBoundingClientRect();
    if (!e.detail || scale>1) resize(scale>1 ? 1 : 2);
    else resize(2,e.clientX-rect.left,e.clientY-rect.top);
  };
  resize(1);
}

function openTours() {
  const highlights = [
    ['青丘山','英水从哪里流出','mountain:青丘山','water'],
    ['九尾狐','谁吃了谁','creature:无名兽·如狐而九尾','effect'],
    ['柜山','一山望三处','mountain:柜山','position'],
    ['长右','四耳兽与洪水','creature:长右','omen'],
    ['浮玉山','苕水从山阴流出','mountain:浮玉山','water']
  ];
  const path = highlights.map(([name,desc,id,type]) => {
    const edge = edges.findIndex(e => e.source === id && e.type === type);
    return rowOf(nodes.get(id),href('graph',id,edge),desc);
  }).join('');
  showDialog('主题巡游', routes.map((route, i) => `<section class="tour">
    <h3><small>${pad(i+1)}</small>${route.title}</h3><p>${route.description}</p>
    <div class="tour-path">${route.nodes.map(id => `<a href="${atlasLink(plates.get(id))}">${plates.get(id).name}</a>`).join(icon('next'))}</div></section>`).join('') + '<h3 class="overline">南山经 · 五处图谱选读</h3>' + path);
}

function catalog(graph = false) {
  const full = graph === 'full';
  const items = full ? names : graph ? entities : collection;
  const cats = ['all', ...new Set(items.map(a => a.category))];
  showDialog(full ? '全本 · 实体索引' : graph ? '南山经 · 实体索引' : '全部图鉴', `
    <div class="filter-tabs">
      ${full ? `<select aria-label="筛选篇章" id="index-book"><option value="">全部篇章</option>${chapters.map(b=>`<option value="${b}">${b}（${stats[b].实体}）</option>`).join('')}</select>` : ''}
      ${cats.map((c, i) => `<button data-filter="${c}" aria-pressed="${i === 0}">${categories[c] || '全部'}</button>`).join('')}</div>
    <div class="catalog-results"></div>`, 'catalog');
  const results = overlay.querySelector('.catalog-results');
  const choose = overlay.querySelector('#index-book');
  let active = 'all';
  if (choose) choose.onchange = () => filter(active);
  function filter(cat) {
    active = cat;
    results.innerHTML = items.filter(a => (!choose?.value || choose.value===a.book) &&
      (cat === 'all' || a.category === cat)).map(a => {
      if (graph) return `<a class="index-entry" href="${graphLink(a)}" title="${a.name}">${graphName(a)}<small>${full ? a.book+" " : ""}${section(numberOf(a))}</small></a>`;
      return `<a href="${mode === 'graph' ? href('graph',a.id) : atlasLink(a)}"><img src="${art(a,true)}" data-full="${art(a)}" alt="" loading="lazy"><span>${a.name}</span></a>`;
    }).join('');
    if (!results.childElementCount) results.innerHTML = '<p class="empty">当前筛选条件下未识别到独立实体。</p>';
    overlay.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', b.dataset.filter === cat));
  }
  overlay.querySelector('.filter-tabs').onclick = event => {
    const button = event.target.closest('[data-filter]');
    if (button) filter(button.dataset.filter);
  };
  filter('all');
}

function search() {
  showDialog('搜索全书', `<label class="search-box">${icon('search')}<input aria-label="搜索名称或经文" placeholder="输入名称、篇名或经文片段" type="search" autocomplete="off"></label>
    <div id="results" aria-live="polite"></div>`, 'search-view');
  const input = overlay.querySelector('input');
  const results = overlay.querySelector('#results');
  const group = (title, rows) => rows.length ? `<h3>${title} · ${rows.length}</h3>${rows.join('')}` : '';
  function update() {
    const key = input.value.trim();
    if (!key) {
      results.innerHTML = '<h3>试试这些词</h3><div class="suggestions">' + ['九尾','大旱','若呵','招摇山','凤皇','精卫'].map(q => `<button>${q}</button>`).join('') + '</div>';
      return;
    }
    const hits = collection.filter(a => [a.name,a.chapter,a.pinyin,a.quote,a.translation,a.reading,a.omen,...a.effects || [],...a.motifs || []].join(' ').toLowerCase().includes(key.toLowerCase()));
    const matches = entities.filter(e => [e.name,graphName(e),e.quote,e.omen,...e.motifs || [],...e.effects || []].join(' ').includes(key));
    const machine = names.filter(n => n.name.includes(key));
    const passages = [];
    for (const [book, paragraphs] of Object.entries(books)) {
      paragraphs.forEach((text,i) => {
        const at = text.indexOf(key);
        if (at < 0 && !(i === 0 && book.includes(key))) return;
        const start = Math.max(0,at - 16);
        const preview = (start ? '…' : '') + text.slice(start, start + Math.max(48, key.length + 24)) + (text.length > start + Math.max(48, key.length + 24) ? '…' : '');
        passages.push(`<a class="passage-hit" href="${href('read',book,i+1,at >= 0 ? 'find-' + key : '')}"><small>${book} · ${section(i+1)}</small>${mark(preview,key)}</a>`);
      });
    }
    results.innerHTML = group('图鉴',hits.map(a => rowOf(a, atlasLink(a), a.chapter)))
      + group('南山经精校卷',matches.map(e => rowOf(e, graphLink(e), categories[e.category] + ' · ' + section(numberOf(e)))))
      + group('原典', passages)
      + group('机器抽取 · 首现段',machine.map(n => rowOf(n,graphLink(n),n.book + ' · ' + section(n.number))))
      || '<p class="empty">未找到相关条目。请试试名称中的一两个字，或换用原文字形。</p>';
  }
  input.oninput = update;
  input.onkeydown = e => {
    if (e.isComposing) return;
    if (e.key === 'Escape') { e.preventDefault(); overlay.close(); }
    if (e.key === 'Enter') results.querySelector('a')?.click();
  };
  results.onclick = e => { if (e.target.matches('button')) { input.value = e.target.textContent; update(); input.focus(); } };
  update();
}

function render() {
  if (overlay.open) overlay.close();
  let parts;
  try { parts = location.hash.slice(1).split('/').map(decodeURIComponent); } catch { parts = []; }
  const [page, id, sub, detail] = parts;
  let sameRoute = false;
  mode = page;
  main.onkeydown = null;
  if (page === 'map') {
    sameRoute = showMap(id,sub,detail);
  } else if (page === 'analysis' && id === 'travel') {
    mode = 'map';
    showMap(sub);
  } else if (page === 'graph') {
    graphTarget = nodes.has(id) || plates.has(id) || fullGraph.has(id) ? id : 'mountain:青丘山';
    current = plateFor(graphTarget) || current;
    readingTarget = readLink(nodes.get(graphTarget) || current);
    showGraph(graphTarget, sub);
  } else if (page === 'read') {
    const book = chapters.includes(id) ? id : chapters[0];
    const number = Math.min(books[book].length, Math.max(1, parseInt(sub,10) || 1));
    const item = [...atlas, ...entities].find(n => n.id === detail && (n.book || '南山经') === book && numberOf(n) === number);
    const candidate = /^edge-\d+$/.test(detail) ? edges[Number(detail.slice(5))] : null;
    const edge = candidate?.evidence.pian === book && candidate.evidence.duan === section(number) ? candidate : null;
    const phrase = detail?.startsWith('find-') && books[book][number-1].includes(detail.slice(5)) ? detail.slice(5) : '';
    readingTarget = href('read',book,number,edge || phrase ? detail : item?.id || '');
    if (edge && ![edge.source,edge.target].includes(graphTarget)) graphTarget = edge.source;
    showReading(book,number,item,edge,phrase);
  } else if (page === 'analysis') {
    analysisTarget = href(...parts);
    showAnalysis(id,sub);
  } else if (page === 'about') {
    showAbout();
  } else {
    mode = 'atlas';
    showPlate(plates.get(page === 'atlas' ? id : page) || collection[0]);
  }
  topNavigation();
  if (!sameRoute) window.scrollTo(0,0);
  if (!sameRoute || document.activeElement === document.body) main.focus({preventScroll:true});
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  switch (el.dataset.action) {
    case 'search': search(); break;
    case 'motion': {
      const enabled = wind.getAttribute('aria-pressed') !== 'true';
      changeMotion(enabled);
      preference('motion',enabled ? 'on' : 'off');
      break;
    }
    case 'theme': {
      const night = !document.documentElement.classList.contains('night');
      changeTheme(night);
      preference('theme', night ? 'night' : 'day');
      break;
    }
    case 'zoom': case 'scan': openArt(plates.get(el.dataset.id) || current, el.dataset.action === 'scan'); break;
    case 'next': turn(1); break;
    case 'previous': turn(-1); break;
    case 'catalog': catalog(); break;
    case 'entities': catalog(true); break;
    case 'full-index': catalog('full'); break;
    case 'tours': openTours(); break;
    case 'close': overlay.close(); break;
  }
});
overlay.addEventListener('click', e => {
  if (e.target === overlay || e.target.closest('a[href^="#"]')) overlay.close();
});
document.addEventListener('keydown', e => {
  if (overlay.open || e.altKey || e.ctrlKey || e.metaKey || e.target.matches('select, input, textarea')) return;
  if (e.key === '/') { e.preventDefault(); search(); }
  if (mode === 'atlas' && ['ArrowLeft','ArrowRight'].includes(e.key)) {
    e.preventDefault();
    turn(e.key === 'ArrowRight' ? 1 : -1);
  }
});
document.querySelector('.skip').onclick = e => { e.preventDefault(); main.focus(); };
window.addEventListener('hashchange', render);
render();
