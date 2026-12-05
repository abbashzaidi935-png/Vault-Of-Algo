const INF=1e9,R=24;
const LAY=[
 [[60,200],[170,80],[190,310],[320,180],[340,55],[470,320],[510,150],[720,210]],
 [[60,110],[160,260],[210,60],[330,310],[370,160],[500,65],[520,270],[720,230]],
 [[60,290],[180,140],[250,320],[390,70],[430,230],[590,150],[720,80]],
 [[60,190],[170,60],[240,270],[390,325],[420,130],[580,230],[720,130]],
 [[60,300],[150,160],[200,325],[310,60],[360,210],[510,320],[540,110],[720,170]],
 [[60,80],[190,200],[200,320],[360,120],[400,300],[560,200],[720,260]]];
const FB=[[0,1,3],[0,2,2],[0,3,8],[1,3,2],[1,4,7],[2,3,9],[2,5,6],[3,6,3],[3,5,8],[4,6,4],[5,7,9],[6,7,4],[3,7,12]].map(([u,v,w])=>({u,v,w}));
const fmt=x=>x>=INF?'∞':x<0?'−'+(-x):''+x;
function segDist(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy;let t=L?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L:0;t=Math.max(0,Math.min(1,t));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)}
// For equal road counts, the preview uses the cheaper trip.
function shortest(graph, mode) {
  const costs = graph.map(() => INF), hops = [...costs], pred = graph.map(() => -1);
  costs[0] = hops[0] = 0;
  // Every main-map road points to a later stop in this array.
  for (const [u, roads] of graph.entries()) {
    for (const {v, w} of roads) {
      const cost = costs[u] + w, count = hops[u] + 1;
      const better = mode === 'hops'
        ? count < hops[v] || (count === hops[v] && cost < costs[v])
        : cost < costs[v];
      if (better) { costs[v] = cost; hops[v] = count; pred[v] = u; }
    }
  }
  return {cost: costs, hops, pred};
}
function pathTo(pred, target) {
  const path = [];
  for (let stop = target; stop >= 0; stop = pred[stop]) path.push(stop);
  return path.reverse();
}
function greedy(graph, exit) {
  const path = [0], visited = new Set(path);
  let cost = 0, stop = 0;
  while (stop !== exit) {
    const roads = graph[stop].filter(edge => !visited.has(edge.v));
    if (!roads.length) return {path, cost, dead: stop};
    const next = roads.sort((a,b) => a.w - b.w || a.v - b.v)[0];
    cost += next.w;
    stop = next.v;
    visited.add(stop);
    path.push(stop);
  }
  return {path, cost};
}
function place(P,E){const placed=[];return E.map((e,i)=>{let best=null,bc=1e9;
 for(const t of[.5,.36,.64,.26,.74,.18,.82]){const bx=P[e.u][0]+(P[e.v][0]-P[e.u][0])*t,by=P[e.u][1]+(P[e.v][1]-P[e.u][1])*t;let c=0;
  P.forEach(p=>{if(Math.hypot(p[0]-bx,p[1]-by)<R+20)c+=3});
  placed.forEach(q=>{if(Math.abs(q[0]-bx)<42&&Math.abs(q[1]-by)<24)c+=3});
  E.forEach((f,j)=>{if(j!==i&&segDist([bx,by],P[f.u],P[f.v])<19)c++});
  if(c<bc){bc=c;best=[bx,by]}if(!c)break}
 placed.push(best);return best})}
function mk(P,E,names,note,lite){const g=names.map(()=>[]);E.forEach((e,i)=>g[e.u].push({v:e.v,w:e.w,i}));const EI=new Map();E.forEach((e,i)=>EI.set(e.u*100+e.v,i));const ex=names.length-1;
 const m={n:names,P,E,g,EI,ex,T:place(P,E),note,main:true,sfx:'',allVisible:false};
 if(!lite){m.sp=shortest(g,'cost');m.hp=shortest(g,'hops');m.gr=greedy(g,ex)}return m}
function valid(m){const o=m.sp.cost[m.ex];return m.sp.cost.every(c=>c<INF)&&m.hp.cost[m.ex]>=o+3&&(m.gr.dead!==undefined||m.gr.cost>=o+3)}
export function generate(rng){
 for(let a=1;a<=50;a++){const L=LAY[Math.floor(rng()*LAY.length)],n=L.length;
  const P=L.map(([x,y])=>[Math.round(x+(rng()-.5)*24),Math.round(Math.max(45,Math.min(335,y+(rng()-.5)*24)))]);
  const l='BCDEFG'.slice(0,n-2).split('');for(let i=l.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[l[i],l[j]]=[l[j],l[i]]}
  const names=['A',...l,n===8?'H':'G'],C=[];
  for(let u=0;u<n;u++)for(let v=u+1;v<n;v++){const dx=P[v][0]-P[u][0],L2=Math.hypot(dx,P[v][1]-P[u][1]);if(dx<55||L2>440||L2<100)continue;
   if(P.every((p,k)=>k===u||k===v||segDist(p,P[u],P[v])>=30))C.push([u,v])}
  const E=[],inc=Array(n).fill(0),w=(u,v)=>{const L2=Math.hypot(P[v][0]-P[u][0],P[v][1]-P[u][1]);return 1+Math.floor(rng()*9)+(L2>230?Math.round(L2/60):0)};
  for(const[u,v]of C){if(rng()<.6){E.push({u,v,w:w(u,v)});inc[v]++}else rng()}
  for(let v=1;v<n;v++)if(!inc[v]){const o=C.filter(c=>c[1]===v);if(o.length){const u=o[Math.floor(rng()*o.length)][0];E.push({u,v,w:w(u,v)})}}
  const m=mk(P,E,names,`attempt ${a}/50`);if(valid(m))return m}
 return mk(LAY[0].map(p=>p.slice()),FB,'ABCDEFGH'.split(''),'fallback map')}
const SBX=(()=>{const m=mk([[120,200],[380,95],[380,305],[640,200]],[{u:0,v:1,w:4},{u:0,v:2,w:6},{u:1,v:3,w:3},{u:2,v:1,w:-5}],['S','B','C','X'],'',true);m.main=false;m.sfx='%';m.allVisible=true;return m})();
export function mount(container, ctx) {
  const $ = id => container.querySelector('#' + id);
  const controller = new AbortController();
  const listen = (el, type, fn) => el.addEventListener(type, fn, {signal: controller.signal});
  container.innerHTML = `<div id="strip" class="strip" role="status"></div>
  <div id="setup" hidden>Here, numbers show battery use. Most roads use power. One road gives power back with a <span class="term" tabindex="0" data-tip="An electric car can gain power as it slows down on a hill.">downhill recharge</span>.</div>
  <div class="workspace">
    <div class="board"><svg id="svg" viewBox="0 0 780 400" preserveAspectRatio="xMidYMid meet"></svg></div>
    <aside class="side"><div class="box"><h2>Map key</h2>
        <p class="legend"><span>Locked</span><span>Can reach</span><span>Beaten</span></p>
        <button id="undo">Undo</button> <button id="reset">Reset</button></div>
      <div class="box row" id="bhbox"><h2>BEFORE YOU START</h2><button id="bh">Preview Fewest Hops</button><div class="read mono" id="read"></div></div>
      <div class="box row" id="cmp" hidden><h2>TRY ANOTHER WAY</h2><button id="bg">Preview Cheapest Next Step</button><div class="read mono" id="read2"></div></div>
      <div class="box tk" id="take" hidden><h2>CLEARED</h2>
        <p><b>Dijkstra’s Algorithm</b> locks the stop with the lowest total first. If all roads add time, that stop is safe to lock.</p>
        <p><span>Breaks when:</span> a road takes away cost. A later stop could give you a cheaper trip.</p>
        <button id="bneg" class="pri">Test a Negative Shortcut</button></div>
      <div id="tip" hidden></div>
      <div class="box row" id="sbx" hidden><h2>BATTERY TEST</h2>
        <div id="sbxmsg"></div><button id="bback">Back to Map</button></div>
    </aside>
  </div>`;
  let M = generate(ctx.rng), S = fresh(), H = [], MAIN = null;
  function fresh(){const k=M.n.length,s={dist:Array(k).fill(INF),pred:Array(k).fill(-1),locked:Array(k).fill(false),order:[0],beat:{},bp:{},flash:{n:{},e:[]},preview:null,read:'',read2:'',end:null,reveal:false,msg:{t:M.main?'Home is locked at 0 min. Lock any gold stop to see its hidden roads. You do not have to stay on one line.':'Smallest open stop is B (4%).',k:''}};
   s.dist[0]=0;s.locked[0]=true;for(const e of M.g[0]){s.dist[e.v]=e.w;s.pred[e.v]=0}return s}
  const edgeIdx=p=>p.slice(1).map((v,i)=>M.EI.get(p[i]*100+v));
  function route(v){const r=[];let x=v,g=0;while(x>=0&&g++<20){r.unshift(x);x=S.beat[x]!==undefined&&S.bp[x]!==undefined?S.bp[x]:S.pred[x]}return r}
  const names=v=>route(v).map(x=>M.n[x]).join(' -> ');
  function cheapestOpen() {
    let best = -1;
    for (const [i, cost] of S.dist.entries()) {
      if (!S.locked[i] && cost < INF && (best < 0 || cost < S.dist[best])) best = i;
    }
    return best;
  }
  function lock(u){const s=S,n=M.n;s.locked[u]=true;s.order.push(u);s.flash={n:{},e:[]};s.preview=null;s.read='';const beats=[],imps={};
   const beatIt=(v,c,ei,from)=>{if(c<s.dist[v]&&c<(s.beat[v]===undefined?INF:s.beat[v])){beats.push({v,old:s.dist[v],c});s.beat[v]=c;s.bp[v]=from;s.flash.n[v]=`${fmt(s.dist[v])} → ${fmt(c)}`;s.flash.e.push(ei);return true}return false};
   const relax=(from,cost,e)=>{const v=e.v,c=cost+e.w;if(s.locked[v])return beatIt(v,c,e.i,from);
    if(c<s.dist[v]){s.flash.n[v]=`${fmt(cost)} + ${e.w<0?'('+fmt(e.w)+')':e.w} = ${fmt(c)}`;if(!imps[v])imps[v]={v,from:s.dist[v]};imps[v].to=c;s.dist[v]=c;s.pred[v]=from;s.flash.e.push(e.i)}return false};
   for (const edge of M.g[u]) relax(u, s.dist[u], edge);
   let t,k='';
   if(M.main){t=`${names(u)} (${s.dist[u]} min)`;const nt=[];
    Object.values(imps).forEach(i=>{if(i.from<INF)nt.push(`${n[i.v]} (${i.to} min)`)});beats.forEach(b=>nt.push(`${n[b.v]} (${b.c} min)`));
    nt.forEach(x=>t+=`. Faster path to ${x}`);if(nt.length)t+='.';if(beats.length)k='err'}
   else if (beats.length) {
     t = 'B was locked at 4%, so the computer skips the -5% hill to 1%. Click Work (7%) to finish.';
     k = 'err';
   } else if (u === M.ex) {
     t = 'Work locked at 7%, but the real best trip is 4%. The rule broke on the -5% hill.';
     k = 'err';
     s.end = 'battery-break';
   } else {
     t = 'Smallest open stop is C (6%).';
   }
   s.msg={t,k};
   if(M.main&&u===M.ex)finish()}
  function finish() {
    const time = S.dist[M.ex];
    const open = cheapestOpen();
    const cheaperOpen = open >= 0 && S.dist[open] < time;
    if (time > M.sp.cost[M.ex]) {
      const reason = cheaperOpen
        ? ` while cheaper stops (like ${M.n[open]} at ${S.dist[open]} min) were still open.`
        : ', but an earlier stop was beaten.';
      S.end = 'rush';
      S.msg = {t: `Locked Work at ${time} min${reason} Undo or Reset to try again.`, k: 'err'};
      return;
    }
    S.end = 'clear';
    S.reveal = true;
    const message = cheaperOpen
      ? `Work is locked at ${time} min (fastest), but cheaper stops (like ${M.n[open]} at ${S.dist[open]} min) were still open. You got lucky.`
      : `Work is locked at ${time} min. You found the fastest route.`;
    S.msg = {t: message, k: 'ok'};
  }
  function onNode(u){if(S.end||S.locked[u])return;
   if (!M.main) {
     const best = cheapestOpen();
     if (S.dist[u] !== S.dist[best]) {
       let message = `Smallest open stop is ${M.n[best]} (${S.dist[best]}%).`;
       if (M.n[u] === 'C' && M.n[best] === 'B') {
         message = 'Lock B (4%) first. The computer always locks the smallest open stop before it checks C.';
       } else if (u === M.ex && M.n[best] === 'C') {
         message = 'Lock C (6%) first. 6% is less than Work (7%), so the computer checks C before Work.';
       }
       $('strip').textContent = message;
       ctx.audio.error();
       return;
     }
   }
   if(S.dist[u]>=INF){S.msg={t:`You cannot reach ${M.n[u]} yet.`,k:''};ctx.audio.error();return render()}
   H.push(structuredClone(S));lock(u);render();
   if (S.end === 'clear') { ctx.audio.success(); ctx.onComplete(); }
   else if (S.msg.k === 'err') ctx.audio.error();
   else ctx.audio.click()}
  function render(){hideTip();const s=S,C={n:'#4a6580',a:'#E3A857',t:'#4FD1C5',g:'#6FCF7F',r:'#E2574C'};
   let h='<defs>'+Object.entries(C).map(([k,c])=>`<marker id="m${k}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0,0L8,4L0,8z" fill="${c}"/></marker>`).join('')+'</defs>';
   const opt=new Set(),optN=new Set();if(s.end==='clear'){let x=M.ex;optN.add(x);while(s.pred[x]>=0){opt.add(M.EI.get(s.pred[x]*100+x));x=s.pred[x];optN.add(x)}}
   let lines='',badges='',nodes='',flashes='';
   M.E.forEach((e,i)=>{let k='n',w=2,dash='',cls='';
    if(s.preview&&s.preview.e.includes(i)){k='a';w=3.5;dash='6 4'}
    else if(opt.has(i)){k='g';w=4}
    else if(s.flash.e.includes(i)){k=e.w<0?'r':'t';w=3.5;cls='fl'}
    else if(e.w<0&&M.allVisible){k='r';w=3}
    const p=M.P[e.u],q=M.P[e.v],dx=q[0]-p[0],dy=q[1]-p[1],L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L;
    lines+=`<line class="${cls}" x1="${p[0]+ux*R}" y1="${p[1]+uy*R}" x2="${q[0]-ux*(R+3)}" y2="${q[1]-uy*(R+3)}" stroke="${C[k]}" stroke-width="${w}" stroke-dasharray="${dash}" marker-end="url(#m${k})"/>`;
    const vis=(M.allVisible && e.w >= 0)||s.reveal||s.locked[e.u],b=M.T[i];
    badges+=`<rect x="${b[0]-19}" y="${b[1]-10}" width="38" height="20" rx="4" fill="#0A1420" stroke="${C[k]}"/><text x="${b[0]}" y="${b[1]+4.5}" text-anchor="middle" class="mono" font-size="13" font-weight="700" fill="${!vis?'#7f95aa':k==='n'?'#D7E2EE':C[k]}">${vis?(M.sfx&&e.w>0?'+':'')+fmt(e.w)+M.sfx:'?'}</text>`});
   for(let i=0;i<M.n.length;i++){const lk=s.locked[i],fr=!lk&&s.dist[i]<INF,bt=s.beat[i]!==undefined,[x,y]=M.P[i];
    const beaten = bt || (s.end === 'battery-break' && i === M.ex);
    let col=beaten?C.r:lk?C.t:fr?C.a:'#3a4f66',fill=beaten?'#3a1614':lk?'#0f3a40':'#101F30';
    if(optN.has(i)&&!bt){col=C.g;fill='#173a22'}
    const fl=s.flash.n[i]||'',fc=bt&&fl.includes('→')?C.r:C.a,tag=i===0?'HOME':i===M.ex?'WORK':'';
    if (fl) {
      const width = fl.length * 7.5 + 12;
      const top = Math.max(2, y - R - 25);
      flashes += `<g transform="translate(${x},${top})"><rect x="${-width/2}" width="${width}" height="19" rx="5"/>
        <text y="13" text-anchor="middle" class="mono" font-size="12" fill="${fc}">${fl}</text></g>`;
    }
    nodes+=`<g class="${lk?'':'nd'}" role="button" tabindex="${lk || s.end ? -1 : 0}" aria-label="Stop ${M.n[i]}, ${fmt(s.dist[i])}${M.sfx || ' min'}" data-n="${i}">${i===M.ex?`<circle cx="${x}" cy="${y}" r="${R+5}" fill="none" stroke="${col}" opacity=".5"/>`:''}<circle class="${fl?'nf':''}" cx="${x}" cy="${y}" r="${R}" fill="${fill}" stroke="${col}" stroke-width="2.5"/>
    <text x="${x}" y="${y-3}" text-anchor="middle" font-size="15" font-weight="700" fill="#D7E2EE">${M.n[i]}</text>
    <text x="${x}" y="${y+14}" text-anchor="middle" class="mono" font-size="12.5" font-weight="700" fill="${beaten?C.r:lk?C.t:fr?C.a:'#7f95aa'}">${fmt(M.main ? s.beat[i] ?? s.dist[i] : s.dist[i])+M.sfx}</text>

    ${tag?`<text x="${x}" y="${y+R+(i===M.ex?20:15)}" text-anchor="middle" class="mono" font-size="10" letter-spacing="1.5" fill="#7f95aa">${tag}</text>`:''}
    ${bt?`<text x="${x}" y="${y+R+(tag?32:15)}" text-anchor="middle" class="mono" font-size="11" font-weight="700" fill="${C.r}">Beaten: ${fmt(s.dist[i])}${M.sfx} → ${fmt(s.beat[i])}${M.sfx}</text>`:''}</g>`}
   const tt=M.main?'':'<text x="16" y="26" class="mono" font-size="12" letter-spacing="1.5" fill="#7f95aa">BATTERY USED (%) · ONE-WAY ROADS</text>';
   $('svg').innerHTML=h+tt+lines+badges+nodes+`<g class="math-flashes">${flashes}</g>`;
   const main=M.main;
   $('strip').textContent=s.msg.t;$('strip').className='strip '+s.msg.k;$('setup').hidden=main;
   $('bhbox').hidden=!main;$('bh').disabled=s.order.length>1;$('read').textContent=s.read;
   $('cmp').hidden=!(main&&s.end==='clear');$('read2').textContent=s.read2;
   $('take').hidden=!(main&&s.end==='clear');$('sbx').hidden=main;$('undo').disabled=!H.length;
   if(!main){const done=s.end==='battery-break';$('sbxmsg').innerHTML=done?'<p style="margin:0">Work stayed stuck at 7% instead of 4% (6% - 5% + 3%). Once B was locked, the computer never updated X. One fix is <span class="term" tabindex="0" data-tip="Bellman-Ford checks the roads again so a new shortcut can fix an old total.">re-checking roads</span>, while modern GPS maps <span class="term" tabindex="0" data-tip="Some maps also guess how far the goal is. That helps them find a route sooner.">build on this base</span> to search faster.</p>':'Click stops to lock them. Watch the line above the map.'}}
  listen($('svg'), 'click',e=>{const g=e.target.closest('[data-n]');if(g)onNode(+g.dataset.n)});
  listen($('reset'), 'click', () => {S=fresh();H=[];render()});
  listen($('undo'), 'click', () => {if(H.length){S=H.pop();render()}});
  listen($('bh'), 'click', () => {if(S.order.length>1||!M.main)return;const p=pathTo(M.hp.pred,M.ex);S.preview={k:'h',e:edgeIdx(p)};S.read=`Fewest Hops: ${p.length-1} roads, ${M.hp.cost[M.ex]} min`;render()});
  listen($('bg'), 'click', () => {if(S.end!=='clear'||!M.main)return;const g=M.gr;S.preview={k:'g',e:edgeIdx(g.path)};S.read2=g.dead!==undefined?`Cheapest Next Step: stopped at ${M.n[g.dead]}, no route to Work`:`Cheapest Next Step: ${g.cost} min`;render()});
  listen($('bneg'), 'click', () => {if(S.end!=='clear'||!M.main)return;MAIN={M,S,H};M=SBX;S=fresh();H=[];render()});
  listen($('bback'), 'click', () => {if(MAIN){M=MAIN.M;S=MAIN.S;H=MAIN.H;MAIN=null;render()}});
  const tip=$('tip');let pin=null;
  function showTip(el){tip.textContent=el.dataset.tip;tip.hidden=false;const r=el.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;tip.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';tip.style.top=(r.bottom+h+12>innerHeight?r.top-h-8:r.bottom+8)+'px'}
  const hideTip=()=>{tip.hidden=true;pin=null};
  function term(target) {
    return container.contains(target) ? target.closest('.term') : null;
  }
  listen(container, 'mouseover', e => { const el = term(e.target); if (el && !pin) showTip(el); });
  listen(container, 'mouseout', e => { if (term(e.target) && !pin) hideTip(); });
  listen(container, 'focusin', e => { const el = term(e.target); if (el && !pin) showTip(el); });
  listen(container, 'focusout', () => { if (!pin) hideTip(); });
  listen(container.ownerDocument, 'click', e => {
    const el = term(e.target);
    if (!el || pin === el) hideTip();
    else { pin = el; showTip(el); }
  });
  listen(container.ownerDocument, 'keydown', e => {
    if (e.key === 'Escape') hideTip();
    if (!container.contains(e.target) || !['Enter', ' '].includes(e.key)) return;
    const el = e.target.closest('[data-n], .term');
    if (el) { e.preventDefault(); el.dispatchEvent(new MouseEvent('click', {bubbles:true})); }
  });
  render();
  return () => { controller.abort(); hideTip(); container.replaceChildren(); };
}

export default {
  id: 'dijkstra', title: 'The Transit Map', algoName: "Dijkstra’s Algorithm",
  analogy: 'Lock stops to find the fastest trip from Home to Work. Each road shows minutes.',
  takeaway: {
    rule: 'Lock the stop with the lowest total first.',
    breaksWhen: 'A road can take away cost and make a locked trip cheaper.'
  },
  mount
};
