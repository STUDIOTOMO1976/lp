(() => {
'use strict';
const $=(s,root=document)=>root.querySelector(s), all=(s,r=document)=>[...r.querySelectorAll(s)];
const menu=$('#hamburger'),nav=$('#global');
function showMenu(open){
  nav.classList.toggle('open',open);
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open?'メニューを閉じる':'メニューを開く');
}
menu.onclick=()=>showMenu(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))showMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){showMenu(false);menu.focus()}});
const links=all('a',nav);
const markSection=()=>{
 const current=links.filter(a=>$(a.hash).getBoundingClientRect().top < innerHeight*.38).pop();
 links.forEach(a=>{a.classList.toggle('active',a===current);if(a===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})
};
window.addEventListener('scroll',markSection,{passive:true});markSection();
const slides=[
 ['river','夕暮れの隅田川。ふーぴょんを抱く浅倉椎菜と、川向こうの東京スカイツリー','4%'],
 ['kitchen','白い衛生帽とマスクを着け、さつまいもをむく椎菜','16%'],
 ['shout','青いメガホンを手に笑う椎菜','6%'],
 ['planet','あんこ玉と六つの惑星を見つめる椎菜とふーぴょん','54%']
];
let index=0;
const pic=$('#keyart'),source=$('.picture source');
function change(by){
 index=(index+by+slides.length)%slides.length;
 const [name,label,pos]=slides[index];
 source.srcset='assets/art/'+(index===0?'river-s':name)+'.webp?v=gm270101a';
 pic.src='assets/art/'+name+'.webp?v=gm270101a';pic.alt=label;
 pic.style.objectPosition='50% '+pos;
 $('.artnum b').textContent='0'+(index+1);
}
$('#prevArt').onclick=()=>change(-1);
$('#nextArt').onclick=()=>change(1);
let start;const shot=$('.picture');
shot.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
shot.addEventListener('touchend',e=>{if(!start||e.touches.length)return;let t=e.changedTouches[0],dx=t.clientX-start.clientX,dy=t.clientY-start.clientY;if(Math.abs(dx)>56&&Math.abs(dx)>Math.abs(dy)*1.5)change(dx<0?1:-1);start=null;},{passive:true});
const people=$('.people'),items=all('.person',people),mobile=document.createElement('article');
mobile.className='mobile-profile';mobile.setAttribute('aria-live','polite');
people.appendChild(mobile);people.classList.add('js');
const displayPerson=selected=>{
 items.forEach(item=>{item.open=item===selected;const summary=$('summary',item);summary.setAttribute('aria-expanded',String(item.open));});
 const article=$('article',selected).cloneNode(true);
 mobile.replaceChildren(...article.children);mobile.appendChild($('p',mobile));
};
items.forEach(item=>{$('summary',item).addEventListener('click',e=>{e.preventDefault();displayPerson(item)})});
displayPerson(items[0]);
const map=$('#mapView'),zoom=$('.zoomMap'),wrap=$('.mapwrap');
const mapImg=$('img',wrap);
function mapZoom(on,opening=false){
  wrap.classList.toggle('zoom',on);
  zoom.setAttribute('aria-pressed',String(on));
  zoom.setAttribute('aria-label',on?'相関図を全体表示':'相関図を拡大');
  $('span',zoom).textContent=on?'全体表示':'拡大';
  // Start the enlarged phone view at Shiina, with the family to her left.
  const focus=opening ? 0.55 : 0.5;
  wrap.scrollLeft=on ? wrap.scrollWidth*focus-wrap.clientWidth/2 : 0;
  wrap.scrollTop=on&&!opening ? (wrap.scrollHeight-wrap.clientHeight)/2 : 0;
}
all('.showMap').forEach(b=>b.onclick=()=>{
  if(typeof map.showModal!=='function'){location.href=$('img',$('.thumb')).currentSrc;return;}
  mapImg.loading='eager';
  map.showModal();
  mapZoom(matchMedia('(max-width:760px) and (orientation:portrait)').matches,true);
});
zoom.onclick=()=>mapZoom(!wrap.classList.contains('zoom'));
$('.closeMap').onclick=()=>map.close();
map.addEventListener('click',e=>{if(e.target!==map)return;let b=map.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)map.close()});
const search=$('#search'),chapters=all('.chapter'),expand=$('#allchapters'),status=$('.found');
const human=t=>t.normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).replace(/[\s.・　]/g,'').replace(/揚ゲ|アゲ/g,'アゲ').replace(/大学芋/g,'大学イモ').replace(/海老/g,'エビ').replace(/薩摩芋/g,'サツマイモ');
const chapterData=chapters.map(c=>[c,human($('.chtitle',c).textContent+$('.part',c).textContent),all('li',c).map(li=>[li,human(li.textContent),Number($('span',li).textContent.replace('ep.',''))])]);
const update=()=>{
 const visible=chapters.filter(c=>!c.hidden);
 const opened=visible.length&&visible.every(c=>c.open);
 expand.hidden=!visible.length;expand.classList.toggle('expanded',!!opened);
 expand.firstChild.textContent=opened?'すべて閉じる ':'すべて開く ';
};
let stored;
function filter(){
 const q=human(search.value);const number=q.match(/^(?:第|ep)?(\d+)話?$/);
 let count=0;
 if(q&&!stored)stored=chapters.map(c=>c.open);
 chapterData.forEach(([c,name,entries],k)=>{
   let hits=0;
   entries.forEach(([li,combined,n])=>{
    const match=!q||(number?n===Number(number[1]):(name.includes(q)||combined.includes(q)));
    li.hidden=!match;if(match)hits++;
   });
   count+=hits;c.hidden=!hits;
   if(q)c.open=hits>0;else if(stored)c.open=stored[k];
 });
 if(!q)stored=null;
 status.textContent=q?'検索結果　'+count+'件':'';
 $('.reset').hidden=!!count;update();
}
search.addEventListener('input',filter);
$('#clearsearch').onclick=()=>{search.value='';filter();search.focus()};
expand.onclick=()=>{let next=!expand.classList.contains('expanded');chapters.forEach(c=>{if(!c.hidden)c.open=next});update()};
chapters.forEach(c=>c.addEventListener('toggle',update));
function localChapter(){if(!/^#chapter-\d+$/.test(location.hash))return;const c=$(location.hash);if(!c)return;search.value='';filter();c.open=true;c.scrollIntoView()}
window.addEventListener('hashchange',localChapter);localChapter();filter();
})();
