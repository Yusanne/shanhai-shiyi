'use strict';
const video = document.getElementById('player');
const buttons = [...document.querySelectorAll('[data-layout]')];
function switchLayout(layout) {
  if (video.className === layout) return;
  const time = video.currentTime || 0;
  const playing = !video.paused;
  video.className = layout;
  video.poster = 'film/' + layout + '.jpg';
  video.src = 'film/' + layout + '.mp4';
  buttons.forEach(b => b.setAttribute('aria-pressed',String(b.dataset.layout === layout)));
  if (time > 0) {
    video.preload = 'metadata';
    video.currentTime = time;
  }
  if (playing) video.play().catch(()=>{});
}
buttons.forEach(b => b.onclick = () => switchLayout(b.dataset.layout));
switchLayout(innerWidth < 670 ? 'portrait' : 'landscape');
const scenes = [[0,'片头'],[8,'万物图鉴'],[23,'关系图谱'],[38,'原典阅读'],[51,'山经路线'],[63.17,'海经罗盘'],[70.4,'全书分析'],[84.3,'搜索全书'],[94,'关于项目'],[104,'片尾']];
const chapters = scenes.map(([time,title]) => {
  const button = document.createElement('button');
  button.textContent = title;
  button.onclick = () => {
    video.currentTime = time ? time + .72 : 0;
    video.play().catch(()=>{});
  };
  document.getElementById('chapters').append(button);
  return button;
});
video.ontimeupdate = () => chapters.forEach((b,i) => {
  if (video.currentTime >= scenes[i][0] && video.currentTime < (scenes[i+1]?.[0] ?? 113)) b.setAttribute('aria-current','true');
  else b.removeAttribute('aria-current');
});
