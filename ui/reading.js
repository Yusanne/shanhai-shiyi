'use strict';

function detailPanel(item) {
  const original = plateFor(item.id);
  const variant = original && !books[original.book][original.number-1].includes(original.quote);
  return `<div class="detail-header">
    <h2 title="${item.name}">${graphName(item)} ${tag(item)}</h2>
    ${original ? `<a href="${atlasLink(original)}" title="查看${original.name}图鉴"><img class="mini" src="${art(original,true)}" alt="${original.name}意象图"></a>` : ''}
    </div>
    ${original ? `<h3>今译</h3><p>${original.translation}</p><h3>细读</h3><p>${original.reading}</p>`
      : `<h3>原句摘录</h3><blockquote>${item.quote}</blockquote>`}
    ${variant ? `<details><summary>图鉴引文与底本有异</summary><p>图鉴选文另据传世文本，字形、标点或节略与本页底本有别。</p><blockquote>${original.quote}</blockquote></details>` : ''}
    ${item.motifs?.length ? `<p class="muted">形态母题 · ${item.motifs.join('、')}</p>` : ''}
    ${item.omen || item.effects?.length ? `<p class="muted">文本记载 · ${[item.omen,...item.effects || []].filter(Boolean).join('、')}</p>` : ''}
    <div class="actions">
      ${original ? `<a class="link" href="${atlasLink(original)}">图鉴 ${icon('right')}</a>` : ''}
      <a class="link" href="${graphLink(item)}">关系图谱 ${icon('right')}</a>
      ${original?.scan ? `<button class="link" data-action="scan" data-id="${original.id}">明刊古图 ${icon('scroll')}</button>` : ''}
    </div>`;
}

function showReading(book, number, item, edge, phrase) {
  lastMap = mapLocation(book,number);
  const observations = records.filter(n => n.book === book && n.number === number);
  const paragraphs = books[book];
  const text = paragraphs[number-1];
  const related = atlas.filter(a => a.book === book && a.number === number);
  const local = book === '南山经' ? entities.filter(e => numberOf(e) === number && !plateFor(e.id)) : [];
  const firstMentions = names.filter(n => n.book === book && n.number === number);
  const keyword = edge?.evidence.quote || phrase || item?.sourceQuote || item?.quote;
  const matches = [...related, ...local];
  const corresponding = phrase && matches.find(n => n.quote.includes(phrase) || phrase.includes(n.name));
  const focus = edge ? null : item || corresponding || matches[0];
  if (phrase && observations.some(r=>r.quote===phrase)) {
    graphTarget = observations.find(r=>r.quote===phrase).source;
  } else if (!edge && !focus) {
    graphTarget = bookRoot(book,number).id;
  } else if (focus) {
    current = plateFor(focus.id) || current;
    graphTarget = focus.entity || focus.id;
  }
  const column = edge ? `<div class="overline">关系证据 · ${kinds[edge.type]}</div>
    <h2>${edge.label}</h2><blockquote>${edge.evidence.quote}</blockquote>
    <p class="muted">南山经精校卷 · ${section(number)}</p>
    <div class="actions">${[...new Set([edge.source,edge.target])].map(id => `<a class="link" href="${href('graph',id,edges.indexOf(edge))}">${graphName(nodes.get(id))}图谱 ${icon('right')}</a>`).join('')}</div>`
    : focus ? detailPanel(focus) : `<h2>本段索引</h2>
      <p class="muted">全本机器卷 · 本段首现的实体</p>
      ${firstMentions.map(n => `<div class="connection"><a href="${graphLink(n)}" title="${n.name}">${graphName(n)} ${icon('next')}</a><small>${categories[n.category]}</small></div>`).join('') || '<p>本段暂未识别出首次出现的实体。</p>'}`;
  const bookIndex = chapters.indexOf(book);
  const prev = number > 1 ? href('read',book,number-1) : bookIndex ? href('read',chapters[bookIndex-1], books[chapters[bookIndex-1]].length) : '';
  const next = number < paragraphs.length ? href('read',book,number+1) : bookIndex < chapters.length-1 ? href('read',chapters[bookIndex+1],1) : '';
  main.innerHTML = `<article class="wrap page">
    <header class="page-title"><h1>原典阅读</h1>
      <div class="selectors">
        <select aria-label="选择篇章" id="book">${chapters.map(p => `<option ${book === p ? 'selected' : ''}>${p}</option>`).join('')}</select>
        <select aria-label="选择段落" id="paragraph">${paragraphs.map((p,i) => `<option value="${i+1}" ${number === i+1 ? 'selected' : ''}>${section(i+1)}　${p.slice(0,12)}…</option>`).join('')}</select>
        <small>共 ${paragraphs.length} 段</small>
      </div>
    </header>
    <div class="two-col reading">
      <section class="transcript landscape">
        <div class="overline">《山海经》　·　${section(number)}</div>
        <h2>${book}</h2>
        <p class="source-text">${mark(text,keyword)}</p>
        <div class="stepper">
          ${prev ? `<a href="${prev}">${icon('prev')} ${number > 1 ? '上一段' : '上一篇'}</a>` : '<span></span>'}
          <small>${number}　/　${paragraphs.length}</small>
          ${next ? `<a href="${next}">${number < paragraphs.length ? '下一段' : '下一篇'} ${icon('next')}</a>` : ''}
        </div>
        ${related.length + local.length ? `<div class="in-text"><small>同段条目</small>${[...related,...local].map(n => `<a href="${readLink(n)}"${selected(n === focus || (focus && n.entity === focus.id))}>${graphName(n)}</a>`).join('')}</div>` : ''}
      </section>
      <aside class="evidence">${column}
        <div class="actions"><a class="link" href="${lastMap}">${icon('route')} ${rangeBooks.includes(book) ? '本段所在山系' : '海经方位索引'}</a></div>
        ${observations.length ? `<details class="observations"><summary>本段关系 · 机器抽取 ${observations.length} 条</summary>
          ${observations.map(r=>`<a class="excerpt" href="${machineLink(r)}"><small>${relationLabels[r.type]} · ${rareLabel(r.label)} ${icon('right')}</small><p>${r.quote}</p></a>`).join('')}</details>` : ''}
      </aside>
    </div>
    <p class="footnote">公版原文 · 据数据集 v1.1 收录的分段本。生僻字依底本保留，部分字形需设备字体支持。</p>
  </article>`;
  main.querySelector('#book').onchange = e => {location.hash = href('read',e.target.value,1);};
  main.querySelector('#paragraph').onchange = e => {location.hash = href('read',book,e.target.value);};
}

const analysisTabs = {motif:'形态母题',omen:'灾异征兆',effect:'功效记载',coverage:'篇章矩阵'};
const motifs = '白首 白尾 六足 状如牛 马尾 一目 赤尾 赤喙 状如乌 牛尾 状如马 状如婴儿 彘鬣 其尾 白喙 文首 赤足 有翼 赤首 蛇尾'.split(' ');
const omenKeys = [['旱','旱'],['水','水'],['兵徭','兵|繇|徭'],['吉兆','安宁|大穰|天下和'],['疫','疫'],['火','火'],['风','风'],['虫蝗','蝗|虫']];

function groupRecords(tab) {
  const result = new Map();
  function add(key, record) {
    if (!result.has(key)) result.set(key,[]);
    result.get(key).push(record);
  }
  if (tab === 'motif') {
    for (const n of names) {
      if (n.category !== 'creature') continue;
      for (const token of motifs) if (n.quote.includes(token)) add(token,n);
    }
  } else {
    for (const r of records.filter(r => r.type === tab)) {
      if (tab === 'omen') {
        add(omenKeys.find(([,pattern]) => new RegExp(pattern).test(r.label))?.[0] || '其他',r);
      } else {
        const key = r.label.replace(/^(食之|食者|服之|佩之|御)(可以)?(已|无|不)?/,'');
        add(key || '未分型',r);
      }
    }
  }
  return [...result].sort((a,b) => b[1].length - a[1].length);
}

function frequencyView(tab, key) {
  const groups = groupRecords(tab);
  const [term,results] = groups.find(([k]) => k === key) || groups[0];
  const explain = {
    motif:`在 ${counts.by_category.creature} 个异兽实体的首现原句中查找选定词组，每个实体对同一词组只计一次。`,
    omen:`按征兆词归类 ${counts.by_type.omen} 条「见则」记载。点选一类，比较各篇的原句。`,
    effect:`从 ${counts.by_type.effect} 条功效记载中提取关键词。仅展示古籍中的说法，不作医学建议。`
  };
  const rows = groups.map(([name,list]) => `<a class="bar-row" href="${href('analysis',tab,name)}"${selected(name === term)}>
    <span>${name}</span><span class="bar-track"><i style="width:${list.length / groups[0][1].length*100}%"></i></span><b>${list.length}</b>
    </a>`).join('');
  const shared = tab === 'motif' ? groups.filter(([name]) => name !== term)
    .map(([name,list])=>[name,list.filter(n=>results.includes(n)).length])
    .filter(([,count])=>count).sort((a,b)=>b[1]-a[1]) : [];
  const comparisons = shared.length ? `<div class="shared">同句还见 ${shared.map(([name,count])=>
    `<a href="${href('analysis',tab,name)}">${name} · ${count}</a>`).join('')}</div>` : '';
  const sources = chapters.map(book => {
    const subset = results.filter(r => r.book === book);
    if (!subset.length) return '';
    return `<h3>${book} · ${subset.length} 则</h3>${subset.map(r => `<a href="${readLink(r)}" class="excerpt">
      <small>${section(r.number)} ${r.name ? graphName(r) : rareLabel(r.label)}${icon('right')}</small>
      <p>${mark(r.quote,term)}</p></a>`).join('')}`;
  }).join('');
  return `<p class="context">${explain[tab]}</p>
    <div class="two-col analysis"><section class="bars">${rows}</section>
    <aside class="examples"><div class="overline">原文举证</div><h2>${term} <small>共 ${results.length} 则</small></h2>${comparisons}${sources}</aside></div>`;
}

function showAnalysis(id,key) {
  const lastScroll = main.querySelector('.bars')?.scrollTop || 0;
  const tab = Object.hasOwn(analysisTabs,id) ? id : 'motif';
  const tabChanged = main.querySelector('[data-analysis]')?.dataset.analysis !== tab;
  main.innerHTML = `<article class="wrap page${tabChanged ? ' draw-bars' : ''}" data-analysis="${tab}">
    <header class="page-title"><h1>全书分析</h1>
      <div class="tabs">${Object.entries(analysisTabs).map(([slug,label]) => `<a href="${href('analysis',slug)}"${selected(tab === slug)}>${label}</a>`).join('')}</div>
    </header>
    <div class="overline">全本机器抽取卷　·　${chapters.length} 篇　<span>${names.length} 个实体　${counts.edges} 条关系</span></div>
    ${tab === 'coverage' ? matrix() : frequencyView(tab,key)}
    <p class="footnote">全本卷按篇抽取，同名实体分立。结果尚未逐篇人工校验，统计与南山经精校卷分列。</p>
  </article>`;
  const cells = main.querySelector('.matrix');
  if (cells) cells.onclick = e => {
    const unknown = e.target.closest('[data-pending]');
    if (unknown) return viewPending(unknown.dataset.pending);
    const target = e.target.closest('[data-book][data-type]');
    if (target) viewCell(target.dataset.book,target.dataset.type);
  };
  const bars = main.querySelector('.bars');
  if (bars && key) {
    bars.scrollTop = lastScroll;
    const active = bars.querySelector('[aria-current]');
    const rect = active.getBoundingClientRect(), bounds = bars.getBoundingClientRect();
    if (rect.bottom > bounds.bottom || rect.top < bounds.top) bars.scrollTop += rect.top - bounds.top;
  }
}

function showAbout() {
  main.innerHTML = `<article class="wrap page about landscape">
    <header class="page-title"><h1>关于项目</h1></header>
    <div class="essay">
      <div class="overline">山海拾遗　·　《山海经》知识图谱</div>
      <h2>读到一只异兽，循着原句找到它的山。</h2>
      <p>从 <a class="link" href="#atlas/jiuweihu">九尾狐</a> 出发，可以读到青丘山的草木、水流与鸟兽，也可以沿着经文向东，走到箕尾山。图鉴收录 32 则选文，配有今译、细读和三条主题巡游路线。</p>
      <div class="film-intro">
        <div><a class="primary" href="film.html">观看宣发片　01′52″</a>
        <a class="link" href="share.png" download="山海拾遗-网站二维码.png">下载网站二维码 ${icon('download')}</a></div>
        <a href="share.png" aria-label="放大网站二维码"><img src="share.png" loading="lazy" alt="山海拾遗网站二维码" width="116" height="116"></a>
      </div>
      <h3>两卷数据如何使用</h3>
      <p><a class="link" href="#graph/mountain:青丘山">南山经精校卷</a> 覆盖 43 段，含 ${entities.length} 个实体与 ${edges.length} 条带引文的关系。另取与开发样本不重叠的 20 段人工记录，逐段核对六类信息。方位修订参考过这些记录，结果仅作回归检查。</p>
      <p><a class="link" href="#analysis/motif">全本机器卷</a> 覆盖 18 篇，含 ${names.length} 个实体与 ${counts.edges} 条关系。<a class="link" href="#map">舆图</a>按经文排列 26 条山系的 447 站，<a class="link" href="#analysis/coverage">篇章矩阵</a>可逐条回读。功效与征兆仅为古籍记载。</p>
      <h3>资料与复核</h3>
      <div class="materials">
        <a href="data/report.pdf" target="_blank" rel="noopener">${icon('book')}评测短文 <small>PDF · 3 页</small>${icon('external')}</a>
        <a href="data/shanhai-v1.1.zip" download="山海拾遗_数据集v1.1.zip">${icon('grid')}结构化数据集 <small>ZIP · v1.1</small>${icon('download')}</a>
        <a href="data/annotate.html" target="_blank" rel="noopener">${icon('scroll')}独立标注工作台 <small>200 句</small>${icon('external')}</a>
      </div>
      <h3>原文与图像</h3>
      <p>舆图的青绿山水与海岛背景由 AI 绘制。山经路线依经文顺序展开，图上的间距和曲线只作示意。<a class="link" href="#map/海经">海经罗盘</a>按篇名方位收录十三篇原文。</p>
      <p>原典阅读使用数据集 v1.1 所收公版分段原文。图鉴选文另有校读，异文并列留存。意象图由 AI 据选文绘制。古图取自日本国立国会图书馆藏明刊蒋应镐绘《山海经十八卷》，31 则可对照馆藏扫描页。</p>
      <p>山海拾遗项目组 · 标注层 CC BY-NC 4.0 · <a href="ui/OFL.txt" class="link">题字字体 Ma Shan Zheng</a></p>
      <div class="actions">
        <a class="outline" href="水墨翻页.html">${icon('scroll')}立项画册</a>
        <a class="outline" href="data/shanhai.json" download>${icon('book')}下载图鉴数据</a>
      </div>
      <footer class="credits" aria-labelledby="credits-title">
        <h3 id="credits-title">项目成员</h3>
        <dl>
          <dt>组长</dt><dd><span>潘雨萱</span></dd>
          <dt>组员</dt><dd><span>李奕陶</span><span>张芮涵</span><span>鲍家仁</span><span>徐宇航</span></dd>
        </dl>
      </footer>
    </div>
  </article>`;
}
