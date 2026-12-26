'use strict';
const itineraries = window.SHANHAI.ranges;
const rangeBooks = chapters.slice(0,5);
const directions = {东:'→',西:'←',南:'↓',北:'↑',东北:'↗',西北:'↖',东南:'↘',西南:'↙'};
const numerals = ['〇','一','二','三','四','五','六','七','八','九','十','十一','十二'];
let lastMap = '#map';
let mapScale = 1;
const rangeTitle = r => r.book[0] + (r.index === 1 ? '山首经' : '次' + numerals[r.index] + '经');
const mapURL = (r,i) => href('map',r.book,r.index,i);
function mapLocation(book,number) {
  const route = itineraries.find(r => r.book === book &&
    (r.number === number || r.stops.some(n => n.number === number)));
  if (!route) {
    if (!rangeBooks.includes(book)) return href('map','海经');
    const fallback = itineraries.find(r => r.book === book && r.number >= number);
    return fallback ? mapURL(fallback,0) : href('map',book);
  }
  return mapURL(route,Math.max(0,route.stops.findIndex(n => n.number === number)));
}

function compassRose() {
  const ticks = Array.from({length:72},(_,i) =>
    `<path transform="rotate(${i*5})" d="M0 -205v${i%3 ? 6 : 13}"/>`);
  const needles = Array.from({length:8},(_,i) => {
    const tip = i%2 ? 125 : 179;
    return `<g transform="rotate(${i*45})" fill="${i ? '#235448' : '#ae3821'}">
      <path d="M0 -${tip} 20 -46 0 -62Z"/><path fill="#f9e9bf" d="M0 -${tip} -20 -46 0 -62Z"/>
    </g>`;
  });
  return `<svg class="dial" viewBox="-216 -216 432 432" fill="none" stroke="currentColor" aria-hidden="true">
    <circle r="212" stroke-width="1.5"/><circle r="205"/><circle r="188"/>
    <circle r="151" stroke-dasharray="2 5"/><circle r="112"/><circle r="109"/>
    ${ticks.join('')}${needles.join('')}
    <circle r="86" fill="#faf0d8"/><circle r="80" stroke-width="2"/>
  </svg>`;
}

function seaCompass() {
  return `<div class="scroll-frame"><div class="compass">
    ${compassRose()}
    ${['北','东','南','西'].map((d,i) => `<section class="direction dir-${i}"><h2>${d}</h2>
      ${['海外','海内','大荒'].map(prefix => {
        const b = prefix+d+'经';
        return `<a href="${href('read',b,1)}">${b}<small>${books[b].length} 段</small></a>`;
      }).join('')}</section>`).join('')}
    <a class="pole" href="${href('read','海内经',1)}">海内经</a>
  </div></div>
  <div class="map-caption">${icon('book')}<small>按篇名方位排列，点选篇章阅读原文</small></div>`;
}

const peakMark = `<svg viewBox="0 0 36 28" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="m2 23 9-14 4 6 6-11 13 19H2m7 0 6-8 4 5 4-7 6 10"/><circle cx="7" cy="5" r="2.5" stroke="none" fill="currentColor"/>
</svg>`;
const stopTitle = (s,i) => rareLabel(s.name) === s.name ? s.name : '第'+pad(i+1)+'站';
const leg = (s,i) => i ? [directions[s.direction],s.distances.join(' · ')].filter(Boolean).join(' ') : '起点';

// Only the sequence is spatial. Headings and distances come from the original passages.
function scrollRoute(route) {
  const count = route.stops.length;
  const spacing = 109, margin = 116;
  const width = (count-1)*spacing + 2*margin;
  const points = route.stops.map((_,i) => ({
    x:margin+i*spacing, y:50+7*Math.sin(i*1.24+.36)+3*Math.cos(i*.83)
  }));
  const segments = points.slice(1).map(({x,y},i) => {
    const a = points[i];
    return `M${a.x} ${a.y} C${a.x+49} ${a.y} ${x-49} ${y} ${x} ${y}`;
  });
  return `<div class="scroll-frame"><div class="scroll-map" tabindex="0" role="region" aria-label="${rangeTitle(route)}，可横向拖动，按左右键逐站浏览">
    <div class="map-paper" style="--length:${width}px">
      <div class="map-landscape" aria-hidden="true"></div>
      <svg class="itinerary" viewBox="0 0 ${width} 100" preserveAspectRatio="none" fill="none" aria-hidden="true">
        <path d="${segments.join(' ')}" class="path-paper"/>
        <path d="${segments.join(' ')}" class="path-guide"/>
        ${segments.map(d => `<path d="${d}" class="path-ink" pathLength="1"/>`).join('')}
      </svg>
      ${route.stops.map((s,i) => `<a href="${mapURL(route,i)}" draggable="false" class="pin ${i%2 ? 'below' : 'above'}"
        style="left:${points[i].x/width*100}%;top:${points[i].y}%" aria-label="第${i+1}站 ${s.name} ${leg(s,i)}" title="${escapeHTML(s.quote)}">
        <span class="pin-head">${peakMark}</span>
        <span class="pin-label"><strong>${stopTitle(s,i)}</strong><span>${leg(s,i)}</span></span>
      </a>`).join('')}
    </div>
  </div></div>`;
}

function openStops(route,index) {
  showDialog(rangeTitle(route)+' · 沿途站点',route.stops.map((s,i) =>
    `<a class="station-row" href="${mapURL(route,i)}"${selected(i===index)}>
      <span>${pad(i+1)}</span>${stopTitle(s,i)}<small>${leg(s,i)}</small>${icon('next')}
    </a>`).join(''),'station-dialog');
  overlay.querySelector('[aria-current]').scrollIntoView({block:'center'});
}

function dragScroll(view) {
  // Touch scrolling stays native. Delay capture so clicking a mountain still follows its link.
  let drag;
  view.onpointerdown = e => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || view.clientWidth === view.scrollWidth) return;
    drag = {x:e.clientX,left:view.scrollLeft};
  };
  view.onpointermove = e => {
    if (!drag || !e.buttons) return;
    const dx = e.clientX-drag.x;
    if (!view.hasPointerCapture(e.pointerId)) {
      if (Math.abs(dx)<5) return;
      view.setPointerCapture(e.pointerId);
      view.classList.add('dragging');
    }
    view.scrollLeft = drag.left-dx;
  };
  view.onpointerup = view.onpointercancel = view.onlostpointercapture = () => {
    drag = null;
    view.classList.remove('dragging');
  };
}

function stopNotes(route,index) {
  const stop = route.stops[index];
  const curated = route.book === '南山经';
  const matches = (curated ? entities : names).filter(n => numberOf(n) === stop.number &&
    (n.book || '南山经') === route.book && n.category !== 'mountain');
  const mountain = curated && mountains.find(m => numberOf(m) === stop.number);
  const more = atlas.filter(a => a.book === stop.book && a.number === stop.number);
  return `<section class="stop-notes">
    <div>
      <div class="overline">${route.book}　·　${section(stop.number)}　/　第 ${pad(index+1)} 站</div>
      <h2 title="${stop.name}">${stop.name === rareLabel(stop.name) ? stop.name : rangeTitle(route)+' · 第'+pad(index+1)+'站'}</h2>
      ${stop.name === rareLabel(stop.name) ? '' : '<small>山名含生僻字，见下方原句。</small>'}
      <blockquote>${stop.quote}</blockquote>
      <div class="actions"><a class="link" href="${href('read',stop.book,stop.number,'find-'+stop.quote)}">原典阅读 ${icon('right')}</a>
        ${mountain ? `<a class="link" href="${graphLink(mountain)}">关系图谱 ${icon('right')}</a>` :
            `<a class="link" href="${href('graph',stop.id)}">关系图谱 ${icon('right')}</a>` + more.map(a => `<a class="link" href="${atlasLink(a)}">${a.name}图鉴 ${icon('right')}</a>`).join('')}
      </div>
    </div>
    <div><h3>${curated ? '同段条目' : '同段首现 · 机器抽取'}</h3>
      <div class="stop-links">${matches.map(n => `<a href="${graphLink(n)}">${plateFor(n.id) ? `<img class="mini" src="${art(plateFor(n.id),true)}" alt="">` : ''}${graphName(n)}</a>`).join('')
          || '<p class="muted">此段暂无其他索引条目，可直接回读原文。</p>'}</div>
      <a class="ritual-link" href="${readLink(route)}">${rangeTitle(route)} · 总叙${route.ritual ? '与祠礼' : '（本段未载祠礼）'} ${icon('right')}</a>
    </div>
  </section>`;
}

function mountainMap(route,rows) {
  return `<div class="map-tools">
    <label class="range-picker">${peakMark}<select id="choose-range" aria-label="选择山系">${rows.map(r =>
      `<option value="${r.index}" ${r === route ? 'selected' : ''}>${rangeTitle(r)}</option>`).join('')}</select>${icon('next')}</label>
    <button class="stations" aria-haspopup="dialog">${icon('list')}沿途站点</button>
    <div class="map-step">
      <button data-step="-1" aria-label="上一站">${icon('prev')}<span>上一站</span></button>
      <span class="map-progress"><b></b> / ${pad(route.stops.length)}</span>
      <button data-step="1" aria-label="下一站"><span>下一站</span>${icon('next')}</button>
    </div>
  </div>
  ${scrollRoute(route)}
  <div class="map-caption">
    <small><span class="pan-hint">左右拖动画卷</span><span class="map-order">按经文顺序绘制</span><span class="map-distance">，方位与里数照录</span><i>非实地坐标</i></small>
    <button class="locate" title="回到当前站" aria-label="回到当前站">${icon('pin')}</button>
    <button data-size="-1" aria-label="缩小">−</button>
    <button data-size="0" title="重置缩放" aria-label="重置缩放"></button>
    <button data-size="1" aria-label="放大">＋</button>
  </div>
  <div class="stop-detail" aria-live="polite"></div>`;
}

// Pan the same continuous painting from edge to edge, even on the 48-stop scroll.
function fitLandscape(view) {
  const surface = view.querySelector('.map-paper');
  const painting = view.querySelector('.map-landscape');
  const width = view.clientWidth;
  const length = surface.offsetWidth;
  const travel = length-width;
  const span = Math.min(length,Math.max(width*1.22,surface.offsetHeight*3.1));
  painting.style.width = width+'px';
  painting.style.backgroundSize = span+'px 100%';
  view.classList.toggle('pannable',travel > 0);
  view.onscroll = () => {
    const progress = travel > 0 ? Math.min(1,Math.max(0,view.scrollLeft/travel)) : 0;
    painting.style.backgroundPositionX = progress*100+'%';
  };
  view.onscroll();
}
function centerStation(view,animate = false) {
  const pin = view.querySelector('.pin[aria-current]');
  const smooth = animate && !document.documentElement.classList.contains('still') &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches;
  view.scrollTo({left:pin.offsetLeft-view.clientWidth/2,behavior:smooth ? 'smooth' : 'instant'});
}
window.addEventListener('resize',() => {
  const view = main.querySelector('.scroll-map');
  if (view && view.clientWidth+'px' !== view.querySelector('.map-landscape').style.width) {
    fitLandscape(view);
    centerStation(view);
  }
});

function showMap(book,group,station) {
  const sea = book === '海经';
  if (!sea && !rangeBooks.includes(book)) book = rangeBooks[0];
  const rows = itineraries.filter(r => r.book === book);
  const route = rows.find(r => r.index === Number(group)) || rows[0];
  const index = route?.stops[Number(station)] ? Number(station) : 0;
  lastMap = sea ? href('map','海经') : mapURL(route,index);
  // Keep the scroll, focus and loaded painting when turning a single page of the itinerary.
  const sameRoute = !sea && main.querySelector('.map-page')?.dataset.range === rangeTitle(route);
  if (!sameRoute) {
    const tabbar = `<div class="tabs">${[...rangeBooks,'海经'].map(b =>
      `<a href="${href('map',b)}"${selected(b === book)}>${b}</a>`).join('')}</div>`;
    main.innerHTML = `<article class="wrap page map-page" data-range="${sea ? book : rangeTitle(route)}">
      <header class="page-title"><h1>山海舆图</h1>${tabbar}</header>
      ${sea ? seaCompass() : mountainMap(route,rows)}</article>`;
  }
  if (sea) {
    graphTarget = bookRoot('海内经',1).id;
    readingTarget = href('read','海内经',1);
    return false;
  }
  const active = route.stops[index];
  readingTarget = href('read',active.book,active.number,'find-'+active.quote);
  graphTarget = active.id;
  if (book === '南山经') graphTarget = mountains.find(m => numberOf(m) === active.number)?.id || graphTarget;

  const view = main.querySelector('.scroll-map');
  const paper = view.querySelector('.map-paper');
  const pins = paper.querySelectorAll('.pin');
  const pin = pins[index];
  const prev = main.querySelector('[data-step="-1"]');
  const next = main.querySelector('[data-step="1"]');
  pins.forEach((el,i) => {
    if (i === index) el.setAttribute('aria-current','step');
    else el.removeAttribute('aria-current');
    el.classList.toggle('visited',i<index);
  });
  const from = Number(paper.dataset.station ?? index);
  paper.dataset.station = index;
  const steps = Math.abs(index-from);
  paper.querySelectorAll('.path-ink').forEach((line,i) => {
    const offset = index > from ? i-from : from-1-i;
    if (offset >= 0 && offset < steps) line.style.setProperty('--delay',Math.min(80,210/steps)*offset+'ms');
    line.classList.toggle('visited',i<index);
  });
  main.querySelector('.map-progress b').textContent = pad(index+1);
  main.querySelector('.stop-detail').innerHTML = stopNotes(route,index);
  if (document.activeElement.matches('.pin')) pin.focus({preventScroll:true});

  function zoom(scale) {
    mapScale = Math.max(.8,Math.min(2,Math.round(scale*10)/10));
    paper.style.setProperty('--scale',mapScale);
    main.querySelector('[data-size="-1"]').disabled = mapScale === .8;
    main.querySelector('[data-size="1"]').disabled = mapScale === 2;
    main.querySelector('[data-size="0"]').textContent = Math.round(mapScale*100)+'%';
    fitLandscape(view);
    centerStation(view);
  }
  if (!sameRoute) {
    dragScroll(view);
    zoom(mapScale);
  } else if (pin.offsetLeft-view.scrollLeft < 105 || pin.offsetLeft-view.scrollLeft > view.clientWidth-105) {
    centerStation(view,true);
  }
  main.querySelector('.locate').onclick = () => centerStation(view,true);
  main.querySelectorAll('[data-size]').forEach(b => {b.onclick = () => {
    const step = Number(b.dataset.size);
    zoom(step ? mapScale + step*.2 : 1);
  };});
  main.querySelector('#choose-range').onchange = e => {location.hash = href('map',book,e.target.value);};
  main.querySelector('.stations').onclick = () => openStops(route,index);
  const move = step => {
    if (route.stops[index+step]) location.hash = mapURL(route,index+step);
  };
  prev.disabled = !index;
  next.disabled = index === route.stops.length-1;
  prev.onclick = () => move(-1);
  next.onclick = () => move(1);
  main.onkeydown = e => {
    if (mode !== 'map' || e.target.matches('select') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      move(e.key === 'ArrowRight' ? 1 : -1);
    }
  };
  return sameRoute;
}

const pending = window.SHANHAI.pending;
const relationLabels = {travel:'行程',water:'水系',contain:'物产',position:'方位',effect:'功效',omen:'征兆',ritual:'祠祭',narrative:'叙事'};
function matrix() {
  const types = Object.keys(relationLabels);
  const cell = (book,type) => {
    const n = records.filter(r => r.type === type && r.book === book).length;
    const alpha = n ? 7+Math.round(Math.log1p(n)*7) : 0;
    return `<td><button class="${n ? '' : 'empty-cell'}" data-type="${type}" data-book="${book}" style="--strength:${alpha}%" aria-label="${book}${relationLabels[type]}，${n} 条">${n || '—'}</button></td>`;
  };
  return `<p class="context">每格为该篇抽取到的关系条数。点击数字查看引文，横线表示未检出。末列另列未命中任何规则的句子，供逐句复查。</p>
    <div class="matrix-wrap"><table class="matrix"><thead><tr><th>篇章</th>${types.map(t => `<th>${relationLabels[t]}</th>`).join('')}<th>关系合计</th><th>未命中句</th></tr></thead>
    <tbody>${chapters.map(book => `<tr><th><a href="${href('read',book,1)}">${book}</a></th>${types.map(t=>cell(book,t)).join('')}<td>${stats[book].关系}</td><td><button class="pending" data-pending="${book}" aria-label="${book}未命中 ${stats[book].未命中句} 句">${stats[book].未命中句}</button></td></tr>`).join('')}</tbody>
    <tfoot><tr><th>合计</th>${types.map(t=>`<td>${counts.by_type[t]}</td>`).join('')}<td>${records.length}</td><td>${pending.length}</td></tr></tfoot></table></div>`;
}
function viewCell(book,type) {
  const evidence = records.filter(r => r.type === type && r.book === book);
  const content = evidence.map(r => `<a class="excerpt" href="${readLink(r)}"><small>${section(r.number)}　${r.label} ${icon('right')}</small><p>${r.quote}</p></a>`).join('');
  showDialog(book+' · '+relationLabels[type]+'　'+evidence.length+' 条',content ||
    `<p>本篇暂无这类机器抽取结果。</p><a class="link" href="${href('read',book,1)}">回读本篇 ${icon('right')}</a>`);
}

function viewPending(book) {
  const items = pending.filter(item=>item.book===book);
  const lines = items.map(r=>`<a class="excerpt" href="${readLink(r)}"><small>${section(r.number)} ${icon('right')}</small><p>${r.quote}</p></a>`).join('');
  showDialog(book+' · 待复查　'+items.length+' 句',`<p class="context">这些句子没有触发当前抽取规则。可回读上下文，判断有无遗漏。</p>` + lines);
}
