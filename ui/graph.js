'use strict';
const kinds = {ritual:'祠祭',narrative:'叙事',contain:'物产',travel:'行程',water:'水系',position:'方位',effect:'功效记载',omen:'征兆记载'};
const mountains = entities.filter(n => n.category === 'mountain');
const missingNames = {'丽𪊨之水':'丽麂之水','𪁺𱉜':'基山三首鸟','𫚖鱼':'浮玉山鱼','𨴯水':'成山之水'};

// Keep the transcription in the tooltip and quotation. Isolate uncommon characters
// from labels that may otherwise appear as missing glyphs on mobile.
const rareLabel = text => text.replace(/[\u{10000}-\u{10ffff}]+/gu,'〔异字〕');
function graphName(node) {
  const label = missingNames[node.name] || titleOf(node);
  if (!label) return '';
  const printed = rareLabel(label);
  return label !== printed ? categories[node.category] + '·' + pad(numberOf(node),3) : printed;
}

// Keep every label readable on a small canvas by splitting large neighbourhoods into pages.
function drawNetwork(focus, connections, id, edge, page) {
  const small = matchMedia('(max-width: 600px)').matches;
  const rx = small ? 150 : 298, ry = small ? 164 : 182;
  const size = 8;
  const shown = connections.slice(size * page, size * (page+1));
  const total = shown.length;
  const pages = Math.ceil(connections.length/size);
  const portrait = plateFor(id);
  const center = {x:400, y:247};
  const rays = [], dots = [];
  function dot(n, x, y, radius, link, label, active) {
    const item = plateFor(n.id);
    label = rareLabel(label);
    if (n.machine && [...label].length > 5) label = [...label].slice(0,4).join('') + '…';
    const color = active ? 'accent' : n.category;
    const initial = item
      ? `<image href="${art(item,true)}" x="-${radius}" y="-${radius}" width="${radius*2}" height="${radius*2}" clip-path="circle(${radius}px at ${radius}px ${radius}px)"/>`
      : `<text class="node-glyph" y="9">${n.glyph || categories[n.category]?.[0] || '记'}</text>`;
    return `<a href="${link}" class="point ${color}" style="--order:${dots.length}" aria-label="${label}">
      <title>${n.name || label}</title><g transform="translate(${x},${y})">
      <circle r="${radius+5}" class="ring"/><circle r="${radius}" class="base"/>${initial}
      <text class="node-name" y="${radius+(small ? 24 : 31)}">${label}</text></g></a>`;
  }
  shown.forEach(({rel,other,i}, j) => {
    const angle = total <= 2 ? (j+1) * Math.PI : j * 2*Math.PI/total - Math.PI/2;
    const dx = Math.cos(angle) * rx, dy = Math.sin(angle) * ry;
    const isSelf = rel.source === rel.target;
    const name = isSelf ? rel.label.split('·').pop() : graphName(other);
    const label = (small && {effect:"功效",omen:"征兆"}[rel.type]) || kinds[rel.type] || (rel.label.includes('对读') ? '对读' : '关联');
    const edgeLink = href('graph',id,i);
    const x = center.x + dx, y = center.y + dy;
    const yOffset = small && dy < 0 && dy > -145 ? -16 : dy > 150 ? (small ? 14 : 27) : dy < -150 ? 4 : 0;
    const tx = center.x + dx*.56, ty = center.y + dy*.56 + yOffset;
    const width = label.length * 16 + 18;
    rays.push(`<a href="${edgeLink}" class="ray ${rel.type || 'atlas-link'} ${edge === i ? 'chosen' : ''}" style="--order:${j}" aria-label="查看${name}的${label}证据">
      <title>${rel.label}</title>
      <path d="M400 247 L${x} ${y}"/><path class="hit-area" d="M400 247 L${x} ${y}"/>
      <rect x="${tx-width/2}" y="${ty-15}" width="${width}" height="30" rx="3"/>
      <text x="${tx}" y="${ty+5}">${label}</text></a>`);
    dots.push(dot(isSelf ? {glyph:rel.type === 'omen' ? '兆' : '效'} : other,x,y,small ? 20 : 30,isSelf ? edgeLink : href('graph',other.id),name,i === edge));
  });
  return `<div class="network landscape">
    <svg viewBox="${small ? '182 34 436 440' : '0 0 800 502'}" role="group" aria-label="${graphName(focus)}的关联图">
      <ellipse cx="400" cy="247" rx="${rx}" ry="${ry}" class="orbit"/>
      <ellipse cx="400" cy="247" rx="${rx+20}" ry="${ry+20}" class="orbit outer"/>
      ${rays.join('')}${dots.join('')}
      ${dot(focus,400,247,small ? 36 : portrait ? 68 : 52,href('graph',id),graphName(focus),true)}
    </svg>
    ${connections.length > size ? `<button class="link switch-group" data-page="${(page+1)%pages}">${page+1}/${pages} 换组 ${icon('next')}</button>` : ''}
  </div>`;
}

function showGraph(id, edgeParam) {
  const previousSlice = main.querySelector('#diagram')?.dataset.slice;
  const curated = nodes.has(id);
  const machine = fullGraph.has(id);
  const parallel = !curated && !machine;
  const data = machine ? fullGraph : curated ? nodes : plates;
  const relations = machine ? records : curated ? edges : links;
  const focus = data.get(id);
  const plate = plateFor(id);
  const connections = [];
  for (const [i,rel] of relations.entries()) {
    if (rel.source !== id && rel.target !== id) continue;
    const other = data.get(rel.source === id ? rel.target : rel.source);
    connections.push({rel,other,i});
  }
  const edge = connections.find(r => String(r.i) === edgeParam);
  const evidence = edge?.rel.evidence;
  const number = machine && edge ? edge.rel.number : evidence ? Number(evidence.duan.slice(1)) : numberOf(focus);
  const book = focus.book || '南山经';
  const jump = machine && edge ? readLink(edge.rel) : evidence ? href('read',book,number, 'edge-' + edge.i) : readLink(focus);
  readingTarget = jump;
  lastMap = mapLocation(book,number);

  const currentMount = focus.category === 'mountain' ? id :
    mountains.find(m => numberOf(m) === numberOf(focus))?.id;
  const trails = machine ? chapters.map(b=>({id:bookRoot(b,1).id,name:b})) : curated ? mountains : collection;
  const machineTarget = machine ? focus : bookRoot(book,number);
  const southMountain = book==='南山经' && mountains.find(n=>numberOf(n)===number);
  const comparePlate = plate || atlas.find(a=>a.book===book && a.number===number);
  const caption = machine ? '全本机器卷' : curated ? '南山经精校卷' : '图鉴对读';
  const aside = `<aside class="evidence">
    <div class="overline">${edge ? (parallel ? '对读关系' : '关系证据') : '条目档案'} <span>·</span> ${book} ${section(number)}</div>
    <h2 title="${focus.name}">${graphName(focus)}${tag(focus)}</h2>
    ${focus.display_missing || (machine && rareLabel(focus.name)!==focus.name) ? `<p class="muted">标签已简写，原字为 ${focus.name}（${[...focus.name].map(c => 'U+'+c.codePointAt(0).toString(16).toUpperCase()).join(' ')}）</p>`
      : focus.alias || focus.display ? `<p class="muted">底本记录 · ${focus.name}</p>` : ''}
    ${edge ? `<h3>${parallel ? '图鉴关联' : kinds[edge.rel.type]} · ${edge.rel.label}</h3>` : ''}
    <blockquote>${(machine && edge ? edge.rel.quote : evidence?.quote) || focus.quote}</blockquote>
    ${focus.confirmed_missing?.length ? `<p class="muted">经文明言无 · ${focus.confirmed_missing.join('、')}</p>` : ''}
    ${curated && focus.category === 'reference' ? '<p class="muted">方位参照，具体所指待考。</p>' : ''}
    ${machine ? `<p class="muted">全本机器抽取 · ${focus.kind ? '语境节点记录本段的短语或指代，不计入实体。' : '关系与归属待人工复核。'}</p>` : ''}
    ${parallel ? '<p class="muted">引文取自当前图鉴。对读、同名等关联由编者选配。</p>' : ''}
    ${focus.omen || focus.effects?.length ? `<p class="muted">文本记载 · ${[focus.omen,...focus.effects || []].filter(Boolean).join('、')}</p>` : ''}
    <div class="actions">
      <a class="link" href="${jump}">查看原文 ${icon('right')}</a>
      <a class="link" href="${lastMap}">山海舆图 ${icon('route')}</a>
      ${plate ? `<a class="link" href="${atlasLink(plate)}">返回图鉴 ${icon('right')}</a>` : ''}
    </div>
    <div class="related-title">关联条目 <span>${connections.length}</span></div>
    ${connections.map(({i,rel,other}) => `<div class="connection">
      <a class="edge-link" href="${href('graph',id,i)}"${selected(edge?.i === i)}>${kinds[rel.type] || '关联'} · ${rareLabel(rel.label)}</a>
      ${id !== other.id ? `<a href="${href('graph',other.id)}">${graphName(other)} ${icon('next')}</a>` : ''}
    </div>`).join('') || '<p class="muted">此条目暂未建立单独的关系，可回到原文查看语境。</p>'}
  </aside>`;
  main.innerHTML = `<article class="wrap page graph-page">
    <header class="page-title"><h1>关系图谱</h1>
      <div class="tabs">
        <a href="${href('graph',plate?.entity || (curated ? id : southMountain?.id || 'mountain:青丘山'))}"${selected(curated)}>南山经精校卷</a>
        <a href="${graphLink(machineTarget)}"${selected(machine)}>全本机器卷</a>
        <a href="${href('graph',comparePlate?.id || 'jingwei')}"${selected(parallel)}>图鉴对读</a>
      </div>
      <button class="link" data-action="${machine ? 'full-index' : curated ? 'entities' : 'catalog'}">${icon('grid')}${parallel ? '全部图鉴' : '实体索引'}</button>
    </header>
    <div class="two-col">
      <div class="chart">
        <div class="chart-info">${caption}　${machine ? names.length : data.size} 个实体 · ${relations.length} 条关系</div>
        <div id="diagram"></div>
        <div class="chart-guide">点名称切换条目　·　点连线查看${parallel ? '对读关系' : '证据'}</div>
      </div>${aside}
    </div>
    <section class="trail"><h3>${machine ? '切换篇章' : curated ? '沿山寻迹' : '图鉴选录'}</h3>
      ${roundButton('back-trail','prev','向前浏览')}
      <div class="trail-items" tabindex="0">${trails.map(n => `<a href="${href('graph',n.id)}"${selected(machine ? n.name === book : n.id === (curated ? currentMount : id))}>${n.name}</a>`).join('')}</div>
      ${roundButton('forward-trail','next','向后浏览')}
    </section>
  </article>`;
  const diagram = main.querySelector('#diagram');
  // Opening evidence on the same page should not replay the network entrance.
  const draw = page => {
    const slice = id + '/' + page;
    diagram.classList.toggle('unfold',slice !== (diagram.dataset.slice || previousSlice));
    diagram.dataset.slice = slice;
    diagram.innerHTML = drawNetwork(focus, connections, id, edge?.i, page);
  };
  draw(edge ? Math.floor(connections.indexOf(edge)/8) : 0);
  diagram.onclick = e => {
    const btn = e.target.closest('[data-page]');
    if (btn) draw(Number(btn.dataset.page));
  };
  const trail = main.querySelector('.trail-items');
  const back = main.querySelector('[data-action="back-trail"]');
  const forward = main.querySelector('[data-action="forward-trail"]');
  back.onclick = () => trail.scrollBy(-trail.clientWidth * .85, 0);
  forward.onclick = () => trail.scrollBy(trail.clientWidth * .85, 0);
  trail.onscroll = () => {
    back.disabled = trail.scrollLeft <= 1;
    forward.disabled = trail.scrollLeft + trail.clientWidth >= trail.scrollWidth - 1;
  };
  const active = trail.querySelector('[aria-current]');
  if (active) trail.scrollLeft = active.offsetLeft - (trail.clientWidth - active.clientWidth) / 2;
  trail.onscroll();
}

matchMedia('(max-width: 600px)').addEventListener('change', () => {
  if (mode === 'graph') showGraph(graphTarget,location.hash.split('/')[2]);
});
