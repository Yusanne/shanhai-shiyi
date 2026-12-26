'use strict';
const { books, atlas, links, routes, entities, edges, names, records, counts, stats } = window.SHANHAI;
const chapters = Object.keys(books);
const categories = { creature:'异兽', mountain:'山岳', water:'水域', plant:'草木', deity:'神祇', mineral:'矿物', tribe:'方国', reference:'待考', anchor:'语境' };
const main = document.querySelector('main');
const overlay = document.querySelector('dialog');
const nav = document.querySelector('#nav');
const byId = list => new Map(list.map(item => [item.id, item]));
const plates = byId(atlas);
const nodes = byId(entities);
const fullGraph = byId([...names,...window.SHANHAI.anchors]);
const bookRoot = (book,number) => names.find(n => n.book===book && n.number===number) ||
  fullGraph.get(records.find(r => r.book===book && r.number===number)?.source) ||
  names.find(n=>n.book===book) || fullGraph.get(records.find(r => r.book===book)?.source);
const machineLink = r => href('graph',r.source,records.indexOf(r));
const southAtlas = new Map(atlas.filter(a => a.entity).map(a => [a.entity, a]));
const plateFor = id => plates.get(id) || southAtlas.get(id);
const numberOf = item => item.number || Number(item.section[1].slice(1));
const titleOf = item => item.alias?.split('（')[0] || item.display || item.name;
const pad = (n, size = 2) => String(n).padStart(size, '0');
const section = number => '段' + pad(number, 3);
const art = (item, small = false) => 'images/shanhai/atlas/' + (small ? 'thumbs/' : '') + item.id + '.webp';
const href = (...parts) => '#' + parts.map(p => encodeURIComponent(p)).join('/');
const atlasLink = item => href('atlas', item.id);
const graphLink = item => href('graph', item.entity || item.id);
const readLink = item => href('read', item.book || '南山经', numberOf(item), (!item.machine && item.id) || 'find-' + (item.quote || item.name));
const escapeHTML = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const mark = (text, key) => key ? escapeHTML(text).replaceAll(escapeHTML(key), matched => '<mark>' + matched + '</mark>') : escapeHTML(text);
// A file URL can deny storage access. All navigation still works with the hash alone.
function preference(key, value) {
  try {
    if (value === undefined) return localStorage.getItem('shanhai.' + key);
    localStorage.setItem('shanhai.' + key, value);
  } catch { return null; }
}

const paths = {
  wind:'<path d="M2 8h10a3 3 0 1 0-3-3M4 12h15a2.6 2.6 0 1 0-2.6-2.6M2 16h11a2.6 2.6 0 1 1-2.6 2.6"/>',
  search:'<circle cx="10.5" cy="10.5" r="7.25"/><path d="m16 16 5 5"/>',
  moon:'<path d="M20.7 14.2A9 9 0 0 1 9.8 3.3a9 9 0 1 0 10.9 10.9Z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  book:'<path d="M2 4q5-2 10 1 5-3 10-1v15q-5-2-10 1-5-3-10-1ZM12 5v15"/>',
  graph:'<circle cx="12" cy="5" r="3"/><circle cx="5" cy="18" r="3"/><circle cx="19" cy="18" r="3"/><path d="m10.5 8-4 7m7-7 4 7M8 18h8"/>',
  grid:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
  list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5"/>',
  right:'<path d="M3 12h17m-6-6 6 6-6 6"/>',
  next:'<path d="m9 5 7 7-7 7"/>', prev:'<path d="m15 5-7 7 7 7"/>',
  close:'<path d="m5 5 14 14M5 19 19 5"/>',
  expand:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  scroll:'<path d="M6 4h14v16H6V4ZM4 2h4M4 22h4M4 4v16M18 2h4m-4 20h4M16 8v8m-5-7v4"/>',
  pin:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  route:'<circle cx="5" cy="6" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M7.5 6H18a3 3 0 0 1 0 6H6a3 3 0 0 0 0 6h10.5"/>',
  download:'<path d="M12 3v13m-5-5 5 5 5-5M3 16v5h18v-5"/>',
  external:'<path d="M13 4h7v7M10 14 20 4M9 5H4v15h15v-5"/>',
};
const icon = name => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round">' + paths[name] + '</svg>';
const selected = active => active ? ' aria-current="page"' : '';
const roundButton = (action, glyph, label) => `<button class="round" data-action="${action}" title="${label}" aria-label="${label}">${icon(glyph)}</button>`;
const tag = item => `<span class="seal">${categories[item.category]}</span>`;
const rowOf = (item, link, explanation) => `<a class="result" href="${link}"><span>${graphName(item)}</span><small>${explanation}</small>${icon('next')}</a>`;
function showDialog(title, content, type = '') {
  overlay.className = type;
  overlay.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${title}</h2>${roundButton('close', 'close', '关闭')}</div><div class="dialog-body">${content}</div>`;
  if (!overlay.open) overlay.showModal();
  overlay.querySelector('input')?.focus();
}
