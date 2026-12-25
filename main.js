'use strict';
const $=sel=>document.querySelector(sel), cards=window.CARDS, cats=[...new Set(cards.map(x=>x.cat))], art=window.ART, labels=window.LABELS;
const squash=s=>s.toLowerCase().replace(/[\s／/（）()－-]/g,'');
const texts=x=>{const n=window.ATLAS_NOTES?.[x.id];return [x.name,x.en,x.cat,x.clue,x.scene,x.meaning,n?.one,n?.myth,n?.seen,n?.cost].join(' ');};
const escapeHTML=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const panels=(c,expanded=false)=>art[c.id-1].slice(1).map((s,i)=>{const l=labels[c.id-1][i]; const svg=atlasSVG(s,l);return expanded?'<figure>'+svg+'<figcaption>'+escapeHTML(l)+'</figcaption></figure>':svg;}).join('');
const examples=window.EXAMPLES||{};
const photoPath=key=>window.EXAMPLEFILES?.[key]||'examples/'+key+'.webp';
const originals=window.ATLAS_ORIGINALS||{};
const photoRecord=key=>originals[key]||[photoPath(key),560,350,'现存版本'];
function previewPath(key){
 const rec=photoRecord(key);
 return rec[0].startsWith('original/') ? 'preview/'+key+'.webp' : rec[0];
}
function metaImage(key){const [,w,h,kind]=photoRecord(key);return w+' × '+h+' · '+kind;}
function isBlender(c){return examples[c.id]?.[4]==='Blender 实渲';}
const LAB_LINKS={
 1:{href:'lab.html?opt=pbr#experiment',label:'在实验室开关物理材质'},
 3:{href:'lab.html?opt=tone#experiment',label:'在实验室对比色调映射'},
 4:{href:'lab.html#experiment',label:'打开实时光照实验'},
 8:{href:'lab.html?opt=ibl#experiment',label:'在实验室开关环境反射'},
 15:{href:'lab.html?opt=shadow#experiment',label:'在实验室开关实时阴影'},
 18:{href:'lab.html?opt=shadow#experiment',label:'在实验室观察软影'},
 25:{href:'lab.html?opt=pbr#experiment',label:'在实验室查看物理材质高光'},
 33:{href:'lab.html?opt=pbr#experiment',label:'在实验室对比材质参数'},
 34:{href:'lab.html?opt=detail#experiment',label:'在实验室开关表面起伏'},
 63:{href:'lab.html?opt=tone#experiment',label:'在实验室开关电影色调映射'},
 91:{href:'lab.html#pipeline',label:'查看画质优化路线'},
 95:{href:'lab.html?opt=grass#experiment',label:'在实验室开关实例化植被'}
};

const imagePair=(x,lazy=false)=>[0,1].map(i=>'<img '+(lazy?'loading="lazy" ':'')+'decoding="async" width="560" height="350" alt="'+escapeHTML(x[i+2])+'" src="'+photoPath(x[i])+'">').join('');
const recipes=window.WEB_RECIPES||[];
let saved=new Set();try{saved=new Set(JSON.parse(localStorage.getItem('atlas-saved-v2')||'[]'))}catch{}
let webLevel='',savedOnly=false;
const levels=id=>recipes[id-1]?.[0]||'';
let category='全部',visible=cards.slice(),active=null,dialogFromStack=false,focusBefore=null,sceneOnly=false;
let ignorePop=false, openedByPush=false, closingFromHistory=false;

function renderExample(c){
 const target=$('#detailExample'),x=examples[c.id];target.hidden=!x;
 if(!x){target.innerHTML='';return;}
 target.innerHTML='<div class="scene-kicker"><strong>同场景对照</strong><span>'+escapeHTML(x[4])+'</span></div><div class="scene-pair">'+[0,1].map(i=>{
 const key=x[i],name=x[i+2],best=photoRecord(key);
 return '<figure><button class="open-image" type="button" aria-label="查看'+(i?' B 图':' A 图')+'原尺寸：'+escapeHTML(name)+'" data-open-image="'+i+'"><img width="'+best[1]+'" height="'+best[2]+'" alt="'+escapeHTML(name)+'" src="'+previewPath(key)+'" loading="lazy"><span>看大图</span></button><figcaption><b>'+(i?'B':'A')+'</b> '+escapeHTML(name)+'<small>'+escapeHTML(metaImage(key))+'</small></figcaption></figure>';
 }).join('')+'</div><p>'+escapeHTML(x[5])+'</p>';
 for(const b of target.querySelectorAll('[data-open-image]'))b.onclick=()=>openViewer(c,Number(b.dataset.openImage));
}
const stackMode=new URLSearchParams(location.search).get('view')==='stack';
$('#home').hidden=stackMode;$('#stackPage').hidden=!stackMode;
if(stackMode){$('.nav-stack').setAttribute('aria-current','page');$('nav a[href="#atlas"]').href='./#atlas';}
function filter(){
 const tokens=$('#search').value.trim().toLowerCase().split(/\s+/).filter(Boolean).map(squash);
 visible=cards.filter(c=>(!sceneOnly||isBlender(c))&&(category==='全部'||c.cat===category)&&(!webLevel||levels(c.id)===webLevel)&&(!savedOnly||saved.has(c.id))&&tokens.every(t=>squash(texts(c)+' '+(recipes[c.id-1]||[]).join(' ')).includes(t)));
 $('#count').textContent=visible.length+' 个画面 · '+visible.filter(x=>examples[x.id]).length+' 个有实例对照';$('#empty').hidden=visible.length!==0;
 $('#grid').innerHTML=visible.map(c=>'<button type="button" class="card" data-id="'+c.id+'"><span class="art-mini '+(examples[c.id]?'photomini':'')+'">'+(isBlender(c)?'<span class="blender-badge">Blender 实渲</span>':'')+(examples[c.id]?imagePair(examples[c.id],true):panels(c))+'</span><span class="card-copy"><span class="tag">'+escapeHTML(c.cat)+' · '+escapeHTML(levels(c.id))+(saved.has(c.id)?' · 已收藏':'')+'</span><strong>'+escapeHTML(c.name)+'</strong><span class="en">'+escapeHTML(c.en)+'</span><span class="hint">'+escapeHTML(c.scene)+'</span></span></button>').join('');
 for(const btn of $('#filters').querySelectorAll('button')) btn.setAttribute('aria-pressed',String(btn.dataset.cat===category));
}
function termUrl(id){
 const url=new URL(location.href);
 if(stackMode) url.searchParams.set('view','stack'); else url.searchParams.delete('view');
 if(id) url.searchParams.set('term', String(id)); else url.searchParams.delete('term');
 url.hash='';
 return url.pathname+url.search;
}
function writeTerm(id, push){
 const next=termUrl(id);
 if(push) history.pushState({term:id||null}, '', next);
 else history.replaceState({term:id||null}, '', next);
}
function fill(c){
 active=c;renderExample(c);$('#detailMeta').textContent=c.cat+' / 图解示意';$('#detailName').textContent=c.name;$('#detailEn').textContent=c.en;$('#detailScene').textContent=c.scene;$('#detailArt').innerHTML=panels(c,true);$('#detailClue').textContent='原帖里的画面：'+c.clue;$('#detailMeaning').textContent=c.meaning;
 const r=recipes[c.id-1];$('#webRecipe').innerHTML=r?'<div class="recipe-top"><strong>在网页游戏中实现</strong><span>'+escapeHTML(r[0])+'</span></div><p>'+escapeHTML(r[1])+'</p><p class="check-tip"><b>验收：</b>'+escapeHTML(r[2])+'</p><small>成本为相对工程难度建议，非实测帧率。<a href="lab.html">实时实验与技术路线</a></small>':'';
 const link=LAB_LINKS[c.id]||{href:'lab.html#experiment',label:'打开网页画质实验室'};
 const deep=$('#labDeep');deep.hidden=false;deep.innerHTML='<a href="'+link.href+'">'+escapeHTML(link.label)+'</a>';
 renderNotes(c);
 $('#saveCard').setAttribute('aria-pressed',String(saved.has(c.id)));$('#saveCard').textContent=saved.has(c.id)?'取消收藏':'收藏术语';$('#copyState').textContent='';
 $('#detail').scrollTop=0;
}
function termLink(id){const c=cards[id-1];return c?'<a href="?term='+id+'">'+escapeHTML(c.name)+'</a>':'';}
function renderNotes(c){
 const box=$('#detailNotes');
 const note=window.ATLAS_NOTES?.[c.id];
 if(!note){box.hidden=true;box.innerHTML='';return;}
 const related=(note.related||[]).map(termLink).join('');
 const compares=(window.TERM_COMPARES||[]).filter(x=>x.a===c.id||x.b===c.id);
 box.hidden=false;
 box.innerHTML='<section><h3>一句话原理</h3><p>'+escapeHTML(note.one)+'</p></section>'
  +'<section><h3>常见误区</h3><p>'+escapeHTML(note.myth)+'</p></section>'
  +(note.seen?'<section><h3>在哪里见过</h3><p>'+escapeHTML(note.seen)+'</p></section>':'')
  +(note.snippet?'<section><h3>Three.js 实现要点</h3><pre>'+escapeHTML(note.snippet)+'</pre></section>':'')
  +'<section><h3>性能代价</h3><p>'+escapeHTML(note.cost)+'</p></section>'
  +(related?'<section><h3>相关术语</h3><div class="related-list">'+related+'</div></section>':'')
  +compares.map(x=>'<section><h3>'+escapeHTML(x.title)+'</h3><div class="compare-grid"><div><b>'+escapeHTML(cards[x.a-1].name)+'</b><p>'+escapeHTML(x.left)+'</p></div><div><b>'+escapeHTML(cards[x.b-1].name)+'</b><p>'+escapeHTML(x.right)+'</p></div></div></section>').join('');
 box.querySelectorAll('a[href^="?term="]').forEach(a=>{a.onclick=e=>{e.preventDefault();openCard(cards[+new URL(a.href,location.href).searchParams.get('term')-1]);};});
}
function renderPaths(){
 const root=$('#paths'), list=$('#pathList');
 if(!root||!window.LEARN_PATHS)return;
 root.hidden=false;
 list.innerHTML=window.LEARN_PATHS.map(p=>'<article class="path-card"><h3>'+escapeHTML(p.title)+'</h3><p>'+escapeHTML(p.blurb)+'</p><ol>'+p.terms.map(id=>'<li>'+termLink(id)+'</li>').join('')+'</ol></article>').join('');
 list.querySelectorAll('a[href^="?term="]').forEach(a=>{a.onclick=e=>{e.preventDefault();openCard(cards[+new URL(a.href,location.href).searchParams.get('term')-1]);};});
}
let enrichPromise=null;
function loadEnrichment(){
 if(window.ATLAS_NOTES) return Promise.resolve();
 if(!enrichPromise) enrichPromise=new Promise((resolve,reject)=>{
  const s=document.createElement('script');
  s.src='enrichment.js';
  s.onload=()=>{renderPaths(); if(!stackMode) filter(); resolve();};
  s.onerror=reject;
  document.head.appendChild(s);
 });
 return enrichPromise;
}
function openCard(c,fromStack=false,random=false,fromHistory=false){
 if(!c)return;
 if(!window.ATLAS_NOTES){loadEnrichment().then(()=>openCard(c,fromStack,random,fromHistory));return;}
 focusBefore=document.activeElement;dialogFromStack=fromStack;$('#detail').dataset.random=String(random);
 $('#detail').setAttribute('aria-labelledby','detailName');fill(c);if(!$('#detail').open)$('#detail').showModal();$('#close').focus();
 if(!fromHistory){
  const current=Number(new URLSearchParams(location.search).get('term'));
  writeTerm(c.id, current!==c.id);
  openedByPush=current!==c.id;
 }
}
function closeCard(fromHistory=false){
 closingFromHistory=fromHistory;
 if($('#detail').open)$('#detail').close();
}
function step(n){if(!active)return;const ls=dialogFromStack?daily:($('#detail').dataset.random==='true'?cards:visible);const i=ls.findIndex(c=>c.id===active.id);const c=ls[(i+n+ls.length)%ls.length];if(c){fill(c);writeTerm(c.id,false);}}
$('#backCard').onclick=()=>step(-1);$('#forwardCard').onclick=()=>step(1);
$('#close').onclick=()=>closeCard();
$('#detail').addEventListener('click',e=>{if(e.target===$('#detail'))closeCard()});
$('#detail').addEventListener('close',()=>{
 const shouldSync=!!active;
 active=null;
 if(shouldSync && !closingFromHistory && new URLSearchParams(location.search).get('term')){
  if(openedByPush){ignorePop=true; history.back();}
  else writeTerm(null,false);
 }
 closingFromHistory=false;
 openedByPush=false;
 focusBefore?.focus();
});
$('#detail').addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1);}});
window.addEventListener('popstate',()=>{
 if(ignorePop){ignorePop=false;return;}
 const id=Number(new URLSearchParams(location.search).get('term'));
 if(cards[id-1]) openCard(cards[id-1], stackMode, true, true);
 else if($('#detail').open) closeCard(true);
});
if(!stackMode){
 $('#filters').innerHTML=['全部',...cats].map(x=>'<button type="button" data-cat="'+escapeHTML(x)+'">'+escapeHTML(x)+'</button>').join('');
 $('#filters').onclick=e=>{const b=e.target.closest('[data-cat]');if(b){category=b.dataset.cat;filter();}};
 $('#sceneOnly').onclick=e=>{sceneOnly=!sceneOnly;e.currentTarget.setAttribute('aria-pressed',String(sceneOnly));filter();};
 $('#search').addEventListener('input',filter);$('#grid').onclick=e=>{const b=e.target.closest('[data-id]');if(b)openCard(cards[+b.dataset.id-1]);};
 $('#webLevel').onchange=e=>{webLevel=e.target.value;filter();};
 $('#savedOnly').onclick=e=>{savedOnly=!savedOnly;e.currentTarget.setAttribute('aria-pressed',String(savedOnly));filter();};
 $('#heroPick').onclick=()=>openCard(cards[Math.floor(Math.random()*cards.length)],false,true);filter();
}
$('#saveCard').onclick=()=>{if(!active)return;if(saved.has(active.id))saved.delete(active.id);else saved.add(active.id);try{localStorage.setItem('atlas-saved-v2',JSON.stringify([...saved]))}catch{}$('#saveCard').setAttribute('aria-pressed',String(saved.has(active.id)));$('#saveCard').textContent=saved.has(active.id)?'取消收藏':'收藏术语';if(!stackMode)filter();};
$('#copyRecipe').onclick=async()=>{if(!active)return;const r=recipes[active.id-1];const msg=active.name+' ('+active.en+')\n'+r[1]+'\n验收：'+r[2];try{await navigator.clipboard.writeText(msg);$('#copyState').textContent='已复制'}catch{$('#copyState').textContent='无法自动复制，可长按选中文字。'}};
$('#copyLink').onclick=async()=>{if(!active)return;const href=new URL(termUrl(active.id), location.href).href;try{await navigator.clipboard.writeText(href);$('#copyState').textContent='链接已复制'}catch{$('#copyState').textContent='无法自动复制，可长按地址栏。'}};

const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
function dayKey(d){return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')}
function seed(s){let n=2166136261;for(const c of s){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return n>>>0;}
function dailyOrder(date,size){
 const order=cards.slice();let n=seed('render-atlas.v1:'+date);
 for(let i=order.length-1;i>0;i--){n=(Math.imul(1664525,n)+1013904223)>>>0;const j=n%(i+1);[order[i],order[j]]=[order[j],order[i]];}
 return order.slice(0,size);
}
let day='',size=store.get('atlas-stack-size')==='1'?1:3,pos=0,daily=[],revealed=new Set(), touchX=null,touchY=null;
function renderStack(){
 const c=daily[pos];if(!c)return;const shown=revealed.has(c.id);
 $('#size1').setAttribute('aria-pressed',String(size===1));$('#size3').setAttribute('aria-pressed',String(size===3));
 $('#today').textContent=new Intl.DateTimeFormat('zh-CN',{month:'long',day:'numeric'}).format(new Date());
 $('#stackPosition').textContent=(pos+1)+' / '+daily.length;$('#prev').disabled=$('#next').disabled=daily.length===1;
 $('#stackArea').innerHTML='<div class="stack-layer '+(daily.length>1?'multiple':'')+'"><div class="stack-card"><div class="art-mini '+(examples[c.id]?'photomini':'')+'">'+(examples[c.id]?imagePair(examples[c.id]):panels(c))+'</div><div class="card-copy"><span class="tag">'+escapeHTML(c.cat)+'</span><strong>'+escapeHTML(shown?c.name:c.scene)+'</strong><p class="en">'+escapeHTML(shown?c.en:'你在游戏里见过这个效果吗？')+'</p><div class="stack-actions"><button id="reveal" type="button">'+(shown?'藏起术语':'揭晓术语')+'</button>'+(shown?'<button class="detail-link" id="expand" type="button">读完整图解</button>':'')+'</div></div></div></div>';
 $('#reveal').onclick=()=>{if(shown)revealed.delete(c.id);else revealed.add(c.id);renderStack();$('#reveal').focus();};
 if(shown)$('#expand').onclick=()=>openCard(c,true);
}
function checkDay(force=false){
 const now=dayKey(new Date());if(!force&&now===day)return;
 if(now!==day){day=now;pos=0;revealed.clear();}
 daily=dailyOrder(day,size);pos=Math.min(pos,daily.length-1);renderStack();
}
function choose(n){size=n;pos=0;store.set('atlas-stack-size',String(n));checkDay(true);}
function slide(n){checkDay();if(daily.length<2)return;pos=(pos+n+daily.length)%daily.length;renderStack();}
if(stackMode){
 $('#size1').onclick=()=>choose(1);$('#size3').onclick=()=>choose(3);$('#prev').onclick=()=>slide(-1);$('#next').onclick=()=>slide(1);
 const area=$('#stackArea');
 area.addEventListener('touchstart',e=>{touchX=e.changedTouches[0].screenX;touchY=e.changedTouches[0].screenY},{passive:true});
 area.addEventListener('touchend',e=>{if(touchX===null)return;const dx=e.changedTouches[0].screenX-touchX,dy=e.changedTouches[0].screenY-touchY;touchX=touchY=null;if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.35)slide(dx<0?1:-1);},{passive:true});
 window.addEventListener('focus',()=>checkDay());document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkDay()});
 setInterval(checkDay,30000);checkDay();
}

let viewerCard=null,viewerIndex=0,viewerMode='fit',viewerFocus=null;
function setMode(mode){
 viewerMode=mode;const el=$('#viewerImage');
 el.classList.toggle('fits',mode==='fit');
 if(mode==='fit')el.style.removeProperty('width');
 else if(viewerCard)el.style.width=(photoRecord(examples[viewerCard.id][viewerIndex])[1]*Number(mode))+'px';
 [['#viewerFit','fit'],['#viewerNative','1'],['#viewerZoom','2']].forEach(([q,v])=>$(q).setAttribute('aria-pressed',String(mode===v)));
}
function setPanel(i){
 if(!viewerCard)return;
 viewerIndex=i;const x=examples[viewerCard.id],key=x[i],r=photoRecord(key);
 $('#viewerTitle').textContent=viewerCard.name+' · '+(i?'B':'A')+' · '+x[i+2];
 $('#viewerMeta').textContent=metaImage(key);
 const img=$('#viewerImage');img.alt=x[i+2];
 img.src = viewerMode==='fit' ? previewPath(key) : r[0];
 img.width=r[1];img.height=r[2];
 const d=$('#viewerDownload');d.href=r[0];d.download='渲染图鉴-'+viewerCard.id+'-'+(i?'B':'A')+'.webp';
 $('#viewerA').setAttribute('aria-pressed',String(i===0));$('#viewerB').setAttribute('aria-pressed',String(i===1));
 setMode(viewerMode);
}
function openViewer(c,i){viewerCard=c;viewerMode='fit';viewerFocus=document.activeElement;setPanel(i);$('#imageViewer').showModal();$('#viewerClose').focus();}
$('#viewerA').onclick=()=>setPanel(0);$('#viewerB').onclick=()=>setPanel(1);
$('#viewerFit').onclick=()=>{setMode('fit'); if(viewerCard) setPanel(viewerIndex);};
$('#viewerNative').onclick=()=>{setMode('1'); if(viewerCard) setPanel(viewerIndex);};
$('#viewerZoom').onclick=()=>{setMode('2'); if(viewerCard) setPanel(viewerIndex);};
$('#viewerClose').onclick=()=>$('#imageViewer').close();
$('#imageViewer').addEventListener('close',()=>viewerFocus?.focus());
$('#imageViewer').addEventListener('keydown',e=>{if(e.target===$('.viewer-stage'))return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();setPanel(e.key==='ArrowLeft'?0:1)}});

const openId=Number(new URLSearchParams(location.search).get('term'));
if(cards[openId-1]) openCard(cards[openId-1], stackMode, true, true);
else if(!stackMode) writeTerm(null, false);
if(!stackMode) loadEnrichment();
