// Draws every .dx on the page from the JSON beside it. A text is "words" or ["中文", "English"].
// Language follows <html lang>; the page dispatches "langchange" on document after switching it.
(()=>{
const en=()=>document.documentElement.lang.startsWith('en'),raw=v=>Array.isArray(v)?v[en()?1:0]:v??'';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),t=v=>esc(raw(v));
const UI={all:['全部','All'],tap:['点一格看细节','Tap a step for details'],pick:['先选一个。','Choose one first.'],run:['看结果','See the result'],next:['下一个','Next'],again:['重来','Restart'],ok:['挡住了','Stopped'],bad:['进来了','Got in']};
let uid=0;
const marker=id=>`<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>`;
const key=L=>L?`<div class="dx-key">${Object.entries(L).map(([k,v])=>`<span><i class="t-${esc(k)}"></i>${t(v)}</span>`).join('')}</div>`:'';

function laneFlow(el,s){
 const id='dxa'+ ++uid,B=s.box;let kind='',cur=null;
 function draw(){
  const K=s.kinds||[],k=K.find(x=>x.id===kind);
  el.innerHTML=(K.length?`<div class="dx-bar" role="group">${[{id:'',label:UI.all},...K].map(x=>`<button type="button" data-kind="${esc(x.id)}" aria-pressed="${x.id===kind}">${t(x.label)}</button>`).join('')}<span>${k?t(k.why):t(UI.tap)}</span></div>`:'')
  +`<div class="dx-scroll" tabindex="0"><svg viewBox="0 0 ${s.width} ${s.height}" style="min-width:${Math.min(820,s.width)}px" role="group" aria-label="${t(s.alt)}">${marker(id)}`
  +s.bands.map((b,i)=>`<rect x="0" y="${b.y}" width="${s.width}" height="${b.h}" fill="${i%2?'#fff':'#eef2f9'}"/><text x="8" y="${b.y+20}" class="b">${t(b.title)}</text>`).join('')
  +s.lanes.map((l,i)=>`<text x="${(i+.5)*B.col}" y="30" class="b c">${t(l.title)}</text>`).join('')
  +s.edges.map(e=>`<path d="${e.d}" class="ln${e.fail?' fail':''}${off(e)}" data-k marker-end="url(#${id})"/>`).join('')
  +s.nodes.map(n=>`<g class="dx-node t-${esc(n.tone||'system')}${off(n)}" data-k data-id="${esc(n.id)}" role="button" tabindex="0" aria-expanded="false"><rect class="n" x="${n.x}" y="${n.y}" width="${B.w}" height="${B.h}" rx="9"/><text x="${n.x+B.w/2}" y="${n.y+31}" class="b c">${t(n.label)}</text></g>`).join('')
  +s.edges.filter(e=>e.label).map(e=>`<text x="${e.at[0]}" y="${e.at[1]}" text-anchor="${e.at[2]}" class="halo${off(e)}" data-k>${t(e.label)}</text>`).join('')
  +`</svg></div><div class="dx-pop" role="status" hidden></div>${key(s.legend)}`;cur=null}
 const off=x=>kind&&!x.kinds.includes(kind)?' off':'';
 function show(g){el.querySelectorAll('.dx-node').forEach(n=>n.setAttribute('aria-expanded',n===g));cur=g;const p=el.querySelector('.dx-pop');p.hidden=!g;if(!g)return;
  const n=s.nodes.find(x=>x.id===g.dataset.id);p.innerHTML=`<b>${t(n.label)}</b>${[].concat(n.detail||[]).length?(n.detail||[]).map(d=>`<div>${t(d)}</div>`).join(''):''}`;
  const r=g.querySelector('rect').getBoundingClientRect(),o=el.getBoundingClientRect();p.style.top=r.bottom-o.top+8+'px';p.style.left=Math.max(8,Math.min(r.left-o.left,o.width-p.offsetWidth-8))+'px'}
 el.addEventListener('click',e=>{const b=e.target.closest('[data-kind]'),g=e.target.closest('.dx-node');if(b){kind=kind===b.dataset.kind?'':b.dataset.kind;draw();el.querySelector(`[data-kind="${CSS.escape(kind)}"]`).focus({preventScroll:true})}else show(g&&g!==cur?g:null)});
 el.addEventListener('keydown',e=>{const g=e.target.closest('.dx-node');if(e.key==='Escape')show(null);else if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();show(g===cur?null:g)}});
 document.addEventListener('click',e=>{if(cur&&!el.contains(e.target))show(null)});
 el.addEventListener('scroll',()=>cur&&show(null),true);return draw}

function choice(el,s){
 const id='dxc'+ ++uid,start=c=>({c,p:null,run:null,err:false}),ui={...UI,...s.ui};let S=start(0);
 const wrap=v=>{const w=raw(v),max=en()?23:12,out=[];let r=w;while(r.length>max){let i=en()?r.lastIndexOf(' ',max):r.lastIndexOf('，',max-1)+1;if(i<1)i=max;out.push(r.slice(0,i));r=r.slice(i).trim()}return[...out,r]};
 const who=(y,a,cls)=>`<text x="0" y="${y}" class="t ${cls}" style="fill:${cls==='bad'?'#b92d21':'#2448d8'}">${t(a.title)}</text>${wrap(a.sub).map((l,i)=>`<text x="0" y="${y+23+i*20}" class="s">${esc(l)}</text>`).join('')}`;
 function band(y,col,state){if(state==='wait')return`<rect x="222" y="${y}" width="240" height="46" fill="url(#${id}h)"/><text x="342" y="${y+30}" class="t c">?</text>`;const stop=state==='stop';
  return`<rect x="222" y="${y}" width="${stop?232:314}" height="46" fill="${col}"/>${stop?`<path d="M428 ${y+13}l20 20m0-20l-20 20" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`:''}`}
 function draw(focus){
  const c=s.cases[S.c],r=S.run===null?null:c.options[S.run],good=S.run===c.ok,last=S.c===s.cases.length-1,foe=!r?'wait':good||r.foe==='stop'?'stop':'pass',me=r&&r.me==='stop'?'stop':'pass';
  const word=r&&(r.result||(good?ui.ok:ui.bad)),cls=good?'good':'bad';
  el.innerHTML=`<div class="dx-head"><h3>${t(s.title)}</h3><button type="button" data-do="reset">${t(ui.again)}</button></div><ol class="dx-path">${s.cases.map((x,i)=>`<li class="${i<S.c||(i===S.c&&good)?'done':i===S.c?'on':''}"><b>${i+1}</b><span>${t(x.name)}</span></li>`).join('')}</ol>
  <div class="dx-cols"><div><div class="dx-lead"><div><h3>${t(c.name)}</h3><p>${t(c.scene)}</p></div><strong class="${r?cls:''}">${r?t(word):'?'}</strong></div>
  <div class="dx-scroll dx-door" tabindex="0"><svg viewBox="0 0 724 230" role="img" aria-label="${t(c.name)}: ${r?t(word):'?'}"><defs><pattern id="${id}h" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="#fff3f1"/><rect width="4" height="10" fill="#f3c4bf"/></pattern><pattern id="${id}g" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="16" height="16" fill="#14213d"/><rect width="8" height="16" fill="#f0b429"/></pattern></defs>${who(48,c.me,'me')}${who(140,c.foe,'bad')}<rect x="462" y="20" width="14" height="190" fill="url(#${id}g)"/>${band(46,'#2448d8',me)}${band(136,'#cf3427',foe)}<rect x="536" y="20" width="188" height="190" rx="6" fill="${foe==='pass'?'#8f2219':'#14213d'}"/><text x="630" y="108" class="t c w">${t(c.target.title)}</text><text x="630" y="132" class="s c" style="fill:#c6d1f0">${t(c.target.sub)}</text></svg></div>
  ${r?`<ol class="dx-steps ${cls}">${r.steps.map((x,i)=>`<li><b>${i+1}</b>${t(x)}</li>`).join('')}</ol>`:''}</div>
  <div><h3 tabindex="-1" class="dx-q">${t(s.question)}</h3><div class="dx-opts">${c.options.map((o,i)=>`<button type="button" data-o="${i}" aria-pressed="${S.p===i}"><b>${t(o.name)}</b><span>${t(o.hint)}</span></button>`).join('')}</div>${S.err?`<p class="dx-why bad">${t(ui.pick)}</p>`:r?`<p class="dx-why ${cls}">${t(r.why)}</p>`:''}<button type="button" class="dx-go" data-do="${good?(last?'reset':'next'):'run'}">${t(good?(last?ui.again:ui.next):ui.run)}</button></div></div><div class="dx-live" aria-live="polite">${S.err?t(ui.pick):r?`${t(word)}. ${t(r.why)}`:''}</div>`;
  if(focus)el.querySelector(focus)?.focus({preventScroll:true})}
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.o){S={...start(S.c),p:+b.dataset.o};return draw(`[data-o="${b.dataset.o}"]`)}
  const a=b.dataset.do;if(a==='run'){S.err=S.p===null;S.run=S.p;return draw('.dx-go')}S=start(a==='next'?S.c+1:0);draw('.dx-q')});
 return()=>draw()}

function timebar(el,s){return()=>{
 const X=v=>200+(v-s.from)/(s.to-s.from)*770,h=44+s.rows.length*80;
 el.innerHTML=`<div class="dx-scroll" tabindex="0"><svg viewBox="0 0 1000 ${h}" style="min-width:760px" role="img" aria-label="${t(s.alt)}">${(s.ticks||[]).map(k=>`<path d="M${X(k.at)} 34V${h-6}" stroke="#a9b6cc" stroke-dasharray="3 5"/><text x="${X(k.at)}" y="24" class="m c">${t(k.label)}</text>`).join('')}
 ${s.rows.map((r,i)=>{const y=48+i*80;return`<text x="4" y="${y+22}" class="b">${t(r.label)}</text><text x="4" y="${y+43}" class="m">${t(r.sub)}</text>${r.bars.map(b=>`<rect x="${X(b.from)}" y="${y}" width="${X(b.to)-X(b.from)}" height="50" class="t-${esc(b.tone||'system')}"/>${b.label?`<text x="${(X(b.from)+X(b.to))/2}" y="${y+31}" class="b c">${t(b.label)}</text>`:''}`).join('')}`}).join('')}
 ${s.mark?`<path d="M${X(s.mark.at)} 34V${h-6}" stroke="#b92d21" stroke-width="2"/><text x="${X(s.mark.at)+8}" y="24" class="b" style="fill:#b92d21">${t(s.mark.label)}</text>`:''}</svg></div>${key(s.legend)}`}}

const TYPES={'lane-flow':laneFlow,choice,timebar};
document.querySelectorAll('.dx:not([data-ready])').forEach(el=>{const s=JSON.parse(el.querySelector('script[type="application/json"]').textContent);el.dataset.ready='';const draw=TYPES[s.type](el,s);draw();document.addEventListener('langchange',draw)});
})();
