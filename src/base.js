'use strict';
const $=id=>document.getElementById(id),D=$('dialog'),B=$('book'),R=['','I','II','III','IV','V','VI'],regions=['','Sokara','Golnir','The Violet Ocean','The Great Steppes','Uttaku','Akatsurai'],abilities=['charisma','combat','magic','sanctity','scouting','thievery'],chars={gold:'Shards',max:'Max health',stamina:'Stamina'},cap=s=>chars[s]||s[0].toUpperCase()+s.slice(1),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;'),clone=o=>JSON.parse(JSON.stringify(o)),lines={close:'M5 5 19 19 M19 5 5 19',next:'M9 4 17 12 9 20'};
// Glyphs are solid game icons on a 512 grid. Lines are the two plain interface marks.
const icon=(n,w=22)=>glyphs[n]?'<svg aria-hidden="true" width="'+w+'" height="'+w+'" viewBox="0 0 512 512"><path d="'+glyphs[n]+'"/></svg>':'<svg class="ln" aria-hidden="true" width="'+w+'" height="'+w+'" viewBox="0 0 24 24"><path d="'+lines[n]+'"/></svg>';
let refreshApp=null,rolled=0,shown,lastHp,actions=[],state,undo=[],view='home',vol=1,pick=0,tab=0,slots=[],size=21,theme='dark',toastId,route={},lastY=0,storageOK=true;
const K='flReader.v2',pos=()=>state.b+':'+state.k,here=()=>books[state.b].parts[state.k],place=s=>regions[s.b]+' '+s.k;
const btn=(s,fn,cl='chip',extra='')=>'<button type="button" class="'+cl+'" data-a="'+(actions.push(fn)-1)+'" '+extra+'>'+s+'</button>',tool=(s,n,fn)=>btn(icon(n,24)+'<span>'+s+'</span>',fn,'tool','aria-label="'+s+'" title="'+s+'"');
document.addEventListener('click',e=>{let x=e.target.closest('[data-a]');if(x)actions[+x.dataset.a]?.()});
function toast(t){clearTimeout(toastId);$('toast').textContent=t;toastId=setTimeout(()=>$('toast').textContent='',2800)}
function closeBox(){if(D.open)D.close()}
function modal(t,body,cl=''){D.className=cl;D.innerHTML='<div class="flex spread dh"><h2>'+t+'</h2>'+btn(icon('close'),closeBox,'close','aria-label="Close" autofocus')+'</div>'+body;if(!D.open)D.showModal();D.scrollTop=0}
D.addEventListener('close',()=>{if(!D.open)D.innerHTML=''})
D.onclick=e=>{let r=D.getBoundingClientRect();if(e.target===D&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))closeBox()};
function save(){try{localStorage.setItem(K,JSON.stringify({state,slots,size,theme,undo:undo.slice(-12)}));storageOK=true}catch{storageOK=false;toast('Storage unavailable. Export your save before leaving.')}}
try{let f=JSON.parse(localStorage.getItem(K)||'{}');state=f.state;slots=f.slots||[];size=f.size||21;theme=f.theme==='light'?'light':'dark';undo=f.undo||[]}catch{storageOK=false}
// Android Back: sheet, then library, then exit. Only the library sits beneath a page in history.
const nav=typeof window.addEventListener==='function'&&window.history,placeKey=K+'.place'
function keepPlace(){if(state&&view==='play')try{localStorage.setItem(placeKey,JSON.stringify([pos(),state.moves,Math.round(window.scrollY)]))}catch{}}
function lastPlace(){try{let [p,m,y]=JSON.parse(localStorage.getItem(placeKey));return p===pos()&&m===state.moves?+y||0:0}catch{return 0}}
function show(v){
 let resume=v==='play'&&view!=='play'
 keepPlace();closeBox();view=v;draw();window.scrollTo(0,resume?lastPlace():0)
}
function go(v){
 let from=view;show(v)
 if(!nav||from===v)return
 if(v==='home')nav.back();else nav[from==='home'?'pushState':'replaceState']({view:v},'')
}
function boot(){
 try{view=state?'play':'home';draw()}catch{view='home';draw()}
 if(!nav)return
 nav.scrollRestoration='manual'
 nav.replaceState({view:'home'},'')
 if(view==='play'){
  nav.pushState({view},'')
  let y=lastPlace(),moves=state.moves
  window.scrollTo(0,y)
  document.fonts?.ready.then(()=>{if(view==='play'&&state.moves===moves&&Math.abs(window.scrollY-y)<200)window.scrollTo(0,y)})
 }
 window.addEventListener('popstate',e=>{
  if(D.open){closeBox();nav.pushState({view},'');return}
  let v=e.state?.view||'home'
  if(v==='play'&&!state)v='home'
  if(v!==view)show(v)
 })
 document.addEventListener('visibilitychange',()=>{if(document.hidden)keepPlace()})
 window.addEventListener('pagehide',keepPlace)
}
function backup(){if(state){undo.push(clone(state));if(undo.length>40)undo.shift()}}
function revert(){if(!undo.length)return toast('No earlier action.');let from=pos(),y=window.scrollY;state=undo.pop();save();go('play');if(pos()===from)window.scrollTo(0,y);toast('Last action undone')}
function record(t){state.log.unshift(t);state.log.length=Math.min(60,state.log.length)}
function commit(t,hold=false){settle();let scroll=window.scrollY;record(t);save();closeBox();draw();if(hold)sheet();window.scrollTo(0,scroll);if(!D.open)toast(t)}
function visit(b,k){if(!/^\d+a?$/.test(k))return;return travel(+b,k)}
function start(){
 if(state&&!confirm('Start a new journey? Your current adventurer will be kept in Saves.'))return;
 if(state){slots.unshift(clone(state));slots=slots.slice(0,8)}
 let h=books[vol].heroes[pick],n=$('heroName').value.trim()||h.name;
 state={b:vol,k:'1',name:n,gender:h.gender,role:h.role,stats:clone(h.stats),items:clone(h.items),words:[],notes:'',marks:[],log:[],moves:0,visits:{[vol+':1']:1},scene:{},cargo:[]};
 undo=[];tab=0;record('Departed from '+regions[vol]);settle();save();go('play')
}
// Where the reader stands. Arrival picks a plate from the passage's own words; quiet passages keep the last one.
const covers=['storm','castle','city','storm','camp','palace','jwave'],focus={storm:36,city:78,harbour:42,castle:24,palace:42,camp:50,temple:52,mountain:26,duel:36,road:12,forest:22,glade:70,grave:30,sea:30,serpent:42,court:36,hall:70,cave:34,ruins:36,beast:36,night:30,battle:30,domes:18,stars:40,ravine:64}
const signs=Object.entries({
 storm:/\b(storms?|gale|tempest|hurricane|shipwreck\w*|lightning)\b/gi,serpent:/\b(sea serpent|sea monster|kraken|merfolk|sea dragon)\b/gi,
 harbour:/\b(harbours?|docks?|quays?|port|wharf|jetty)\b/gi,sea:/\b(ships?|seas?|sail\w*|ocean|waves?|deck|crew|islands?|coast|beach|shore)\b/gi,
 grave:/\b(tombs?|crypts?|grave\w*|ghosts?|undead|corpses?|skeletons?|barrow)\b/gi,cave:/\b(caves?|caverns?|tunnels?|sewers?|underground|dungeons?)\b/gi,
 temple:/\b(temples?|priest\w*|shrines?|altar|monks?|worship\w*)\b/gi,court:/\b(king|queen|throne|palace|court|courtiers?|prince\w*|emperor|baron)\b/gi,
 hall:/\b(tavern|inn|ale|feast\w*|drink\w*|innkeeper)\b/gi,city:/\b(city|town|streets?|crowds?|market\w*|merchants?|guild\w*|square|village)\b/gi,
 castle:/\b(castles?|fort\w*|citadel|battlements|gatehouse)\b/gi,ruins:/\b(ruin\w*|towers?|crumbling|ancient)\b/gi,
 forest:/\b(forests?|trees?|woods?|woodland)\b/gi,glade:/\b(druids?|glades?|groves?|clearing|fa(?:e|i)r(?:y|ies))\b/gi,
 ravine:/\b(gorges?|ravines?|canyons?|chasm|valleys?)\b/gi,mountain:/\b(mountains?|peaks?|cliffs?|crags?|snow\w*|foothills)\b/gi,
 camp:/\b(camp\w*|tents?|nomads?|steppes?|horde|tribes?\w*)\b/gi,battle:/\b(army|armies|battle\w*|soldiers?|regiment)\b/gi,
 stars:/\b(night|stars?|moon\w*|dreams?|midnight)\b/gi,road:/\b(roads?|paths?|track|countryside|farm\w*|hills?)\b/gi
}),east={storm:'jwave',serpent:'jwave',harbour:'jwave',sea:'jwave',temple:'jshrine',court:'jshrine',grave:'jshrine',ruins:'jshrine',city:'jtown',hall:'jtown',castle:'jtown',mountain:'jtown',ravine:'jtown',stars:'jtown',battle:'duel',duel:'duel',beast:'beast',cave:'cave'},south={court:'palace',hall:'palace',city:'palace',castle:'domes',battle:'domes'}
function surroundings(b,k,last){
 let part=books[b].parts[k],text='',foe='';
 (function read(n){if(typeof n==='string')text+=' '+n;else if(n[0]!=='choice'){if(n[0]==='fight')foe||=n[1].name;n.slice(2).forEach(read)}})(part)
 let best=0,at=''
 if(k===books[b].death)at='grave'
 else if(foe)at=/serpent|kraken|shark|eel/i.test(foe)?'serpent':/ghost|ghoul|skelet|zombie|spectre|wraith|undead|vampire/i.test(foe)?'grave':/dragon|beast|wolf|wolves|bear|spider|snake|monster|demon|troll|hydra|manticore|worm|scorpion|boar|lion|tiger|wyvern|basilisk/i.test(foe)?'beast':'duel'
 else for(let [n,r] of signs){let c=(text.match(r)||[]).length;if(c>best){best=c;at=n}}
 if(!at)return last||covers[b]
 return b===6?east[at]||'jpines':b===5?south[at]||at:at
}
const plate=n=>'<img alt="" src="data:image/webp;base64,'+arts[n]+'">'
function setting(){
 let game=view==='play',land=game?state.b:view==='heroes'?vol:state?.b||3,n=game?(arts[state.at]?state.at:covers[land]):view==='heroes'?covers[land]:arts[state?.at]?state.at:'storm'
 document.documentElement.dataset.land=land;document.documentElement.dataset.theme=theme
 $('theme').content=(theme==='light'?['','#f8e6dc','#e8f0e1','#e8e7f9','#e0eef2','#f5e5f6','#e5ebf7']:['','#2a1110','#10261b','#171540','#0f2831','#2b0f33','#0e1e42'])[land]
 if(shown!==n){shown=n;$('scene').innerHTML=plate(n);$('scene').style.setProperty('--focus',(focus[n]??50)+'%')}
 let hp=game?state.stats.stamina:null
 if(hp!==null&&lastHp!=null&&hp<lastHp){$('wound').animate?.([{opacity:.85},{opacity:0}],{duration:800,easing:'ease-out'});if(typeof navigator==='object')navigator.vibrate?.(60)}
 lastHp=hp
}
function home(){
 return '<section class="cover"><h1>Fabled Lands</h1>'+(state?btn('<span>Continue as<b>'+esc(state.name)+'</b>'+place(state)+'</span>'+icon('next'),()=>go('play'),'action'):'')+'</section><h2 class="begin-at">'+(state?'Or begin somewhere new':'Where will you begin?')+'</h2><div class="lands">'+books.slice(1).map((v,i)=>btn('<span class="art" style="--focus:'+(focus[covers[i+1]]??50)+'%">'+plate(covers[i+1])+'</span><span><b>'+esc(v.title)+'</b><em>Book '+R[i+1]+', '+regions[i+1]+'</em></span>',()=>{vol=i+1;pick=0;go('heroes')},'land','data-land="'+(i+1)+'"')).join('')+'</div><div class="flex spread under">'+btn('How to play',help,'link')+btn('Import save',importer,'link')+'</div>'
}
function heroPage(){
 let v=books[vol],h=v.heroes[pick];
 return '<section class="creation"><h1>'+esc(v.title)+'</h1><p>Book '+R[vol]+', '+regions[vol]+'. Who are you?</p><div class="heroGrid">'+v.heroes.map((a,i)=>btn(icon(a.role.toLowerCase(),38)+a.role,()=>{pick=i;draw()},i==pick?'on':'',i==pick?'aria-pressed="true"':'')).join('')+'</div><h2>'+esc(h.name)+'</h2><p class="bio">'+esc(h.bio)+'</p>'+statGrid(h,false)+'<div class="purse"><span><b>'+h.stats.stamina+'</b> Stamina</span><span><b>'+h.stats.gold+'</b> Shards</span><span>'+h.items.map(a=>esc(a.name)).join(', ')+'</span></div><label>Your name<input id="heroName" maxlength="45" value="'+esc(h.name)+'"></label>'+'<div class="launch">'+btn('Begin adventure',start,'action begin')+'</div>'+btn('Choose another land',()=>go('home'),'link')+'</section>'
}
function draw(){
 if(state&&!state.rules)settle()
 actions=[];route={};let game=view==='play',v=state?.b||vol;
 document.documentElement.style.setProperty('--size',size+'px');setting();
 $('head').innerHTML=game?'':(view==='home'?'<span></span>':btn(icon('compass',30)+'<span>Fabled Lands</span>',()=>go('home'),'brand','aria-label="Fabled Lands library"'))+'<div class="tools">'+tool('Atlas','map',()=>atlas('world'))+tool('Guide','book',help)+tool('Saves','save',saves)+'</div>';
 B.className='book'+(game?' play':'');
 B.innerHTML=game?reading()+dock():view==='heroes'?heroPage():home();
 $('foot').innerHTML='';
 if(!storageOK)$('foot').insertAdjacentHTML('beforeend','<span>Export to keep progress.</span>')
}
function display(done){let paint=t=>btn(cap(t),()=>{theme=t;save();draw();done()},theme===t?'chip on':'chip','aria-label="'+cap(t)+' theme" aria-pressed="'+(theme===t)+'"');return '<div class="flex spread sizer">'+paint('light')+'<span>Theme</span>'+paint('dark')+'</div>'+'<div class="flex spread sizer">'+btn('A −',()=>resize(-1,done),'chip','aria-label="Smaller text"')+'<span>Text size</span>'+btn('A +',()=>resize(1,done),'chip','aria-label="Larger text"')+'</div>'}
function more(){
 let row=(n,s,fn)=>btn(icon(n,26)+'<span>'+s+'</span>',fn,'row')
 modal('More',(refreshApp?btn('Update ready · Restart',refreshApp,'action'):'')+display(more)+row('sheet','Journal &amp; bookmarks',()=>{tab=2;sheet()})+row('die','Roll dice',()=>diceBox())+row('mark','Passage index',()=>indexBox(state.b))+row('save','Saves &amp; backup',saves)+row('book','Field guide',help)+row('compass','Library',()=>go('home')),'sidepanel')
}
function dock(){
 let a=state.stats,b=(n,top,s,fn,aria,extra='')=>btn('<span class="top">'+icon(n,24)+top+'</span><span>'+s+'</span>',fn,'',extra+' aria-label="'+aria+'"')
 return '<nav class="dock" aria-label="Adventure">'+b('heart','<b>'+a.stamina+'/'+a.max+'</b>','Hero',()=>{tab=0;sheet()},'Hero, '+a.stamina+' of '+a.max+' Stamina',a.stamina<=a.max/3?'data-low':'')+b('shards','<b>'+a.gold+'</b>','Pack',()=>{tab=1;sheet()},'Pack, '+a.gold+' Shards')+b('map','','Map',()=>atlas(state.b),'Map')+b('undo','','Undo',revert,'Undo last action',undo.length?'':'disabled')+b('menu','<i class="dot"></i>','More',more,'More')+'</nav>'
}
function atlas(i){
 let key=i==='world'?i:books[i]?.map||i;
 modal('Atlas','<div class="flex wrap regions">'+['world',1,2,3,4,5,6].map(n=>btn(n==='world'?'World':regions[n],()=>atlas(n),i===n?'action':'chip')).join('')+'</div><div class="port mt"><img id="chart" data-a="'+(actions.push(()=>$('chart').classList.toggle('zoom'))-1)+'" alt="'+esc(key)+'" src="data:image/jpeg;base64,'+pics[key]+'"></div>'+btn('Toggle zoom',()=>$('chart').classList.toggle('zoom'),'chip mt'),'atlas')
}
function help(){
 modal('Field guide',display(help)+'<p>Choose any book and a hero. Your adventurer travels between volumes. Bright links follow the story. Use the index to jump to a passage.</p><p><b>Rules.</b> The reader applies mandatory effects and checks conditions as you travel. A tick marks a recorded instruction. Highlighted actions are decisions you can take. Check the ledger beneath the text for changes.</p><p><b>Dice.</b> Select a check to roll with the relevant modifiers. You must beat the difficulty, or roll at or below your Rank for a rank test. Only the applicable outcome is shown. The toolbar dice are for free rolls.</p><p><b>Fights.</b> Fight one round or resolve the encounter automatically. The amount an attack exceeds Defence is damage. Undo rolls back a roll, battle or move.</p><p><b>Record.</b> On a phone, tap the heart for your hero and the crystals for your Shards and pack. The pack applies equipment bonuses and lists ships. The journal tracks codewords and changes. Sheet editing is available for corrections and unusual narrative rules.</p><p>Progress saves in this browser. Export it before changing browsers or devices.</p>'+btn('Edition notes',about))
}
function resize(d,done){size=Math.max(17,Math.min(28,size+d));save();draw();done()}
function about(){modal('Edition notes','<p><i>Fabled Lands</i> by Dave Morris and Jamie Thomson. This independent reader uses the <a href="https://sourceforge.net/p/flapp/code/HEAD/tree/trunk/" target="_blank" rel="noopener">JaFL archive</a>, revision 85. Original text and maps belong to their rights holders.</p><p>Includes the six available volumes. Book IV uses the archive title and skips 519. Later volumes are referenced only. Rules adapted from Jonathan Mann’s JaFL. This independent reader may differ on special encounters. There is no network service or AI at play time.</p><p>Engravings by Gustave Doré. Akatsurai uses prints by Katsushika Hokusai and Utagawa Hiroshige. All are public domain or CC0 scans from Wikimedia Commons, cropped and tinted.</p><p>Icons by Lorc and Delapouite from <a href="https://game-icons.net" target="_blank" rel="noopener">game-icons.net</a>, <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>, recoloured. Set in Grenze Gotisch by Omnibus-Type and Alegreya by Juan Pablo del Peral.</p>'+btn('Font licences',()=>modal('Font licences','<p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(licenses)+'</p>')))}
function saves(){
 modal('Saved journeys','<p>'+(storageOK?'Autosave is local to this browser.':'Local storage unavailable.')+' Export a file for a portable backup.</p>'+(state?'<div class="stage"><b>'+esc(state.name)+'</b> · '+place(state)+'<div class="flex mt">'+btn('Keep snapshot',()=>{slots.unshift(clone(state));slots=slots.slice(0,8);save();saves()})+btn('Export save',exporter)+'</div></div>':'')+btn('Import save',importer)+slots.map((s,i)=>'<div class="entry"><div>'+esc(s.name)+' · '+place(s)+' · '+s.moves+' turns</div><div class="flex">'+btn('Restore',()=>restore(clone(s)))+btn('Remove',()=>{if(confirm('Remove this snapshot?')){slots.splice(i,1);save();saves()}},'chip danger')+'</div></div>').join('')+'<p><i>Up to eight recent snapshots are kept.</i></p>')
}
function restore(s){if(state&&!confirm('Replace current progress? You can undo this action.'))return;backup();state=s;tab=0;save();go('play')}
function exporter(){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({edition:'fl2',state})],{type:'application/json'}));a.download='Fabled-Lands-'+state.b+'-'+state.k+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
function importer(){$('importer').click()}
$('importer').onchange=async e=>{
 try{let f=e.target.files[0];if(!f)return;if(f.size>2000000)throw 0;
 let raw=await f.text(),{edition,state:s}=JSON.parse(raw);
 if(JSON.stringify({...s,notes:'',name:''}).includes('<'))throw 0;
 if(Object.keys(s).some(k=>['__proto__','constructor','prototype'].includes(k))||JSON.stringify(s.rules||{}).includes('<'))throw 0;
 if(edition!=='fl2'||!Number.isInteger(s.b)||!/^\d+a?$/.test(s.k)||!books[s.b]?.parts[s.k]||!s.name||!s.stats||!s.items||!s.scene||!s.visits||!s.cargo||!s.log||!s.words||!s.marks||/(__proto__|constructor|prototype)/.test(raw))throw 0;
 if([...abilities,'stamina','rank','max','gold'].some(k=>!Number.isFinite(s.stats[k]))||![s.items,s.cargo,s.log,s.words,s.marks].every(Array.isArray)||typeof s.name!=='string'||typeof s.role!=='string'||[...s.items,...s.cargo].some(v=>typeof v?.name!=='string')||!Number.isInteger(s.moves)||!Object.values(s.visits).every(Number.isFinite)||Object.values(s.scene).some(v=>v?.hp!=null&&(!Number.isFinite(v.hp)||!Number.isInteger(v.turn)||!Array.isArray(v.history)||v.history.some(q=>!Array.isArray(q.a)||q.a.some(n=>!Number.isInteger(n)||n<1||n>6)))))throw 0;
 const old=state,oldActions=actions
 try{state=s;actions=[];if(!s.rules)settle();reading()}finally{state=old;actions=oldActions}
 restore(s)
 }catch{closeBox();toast('Select a valid Fabled Lands save file.')}finally{e.target.value=''}
};
function best(k){return Math.max(0,...state.items.filter(a=>a.ability===k||k==='combat'&&a.type==='weapon'||k==='defence'&&a.type==='armour').map(a=>+a.bonus||0))}
function stat(k){return k==='defence'?stat('combat')+state.stats.rank+best(k)+penalty(k):Math.max(1,(state.stats[k]||0)+best(k)+penalty(k)+(state.rules?.vars['boost'+k]||0))}
function statGrid(s,live){return '<div class="stats">'+abilities.map(k=>btn(icon(k,24)+'<span>'+cap(k)+'</span><b>'+(live?stat(k):s.stats[k])+'</b>',()=>diceBox(k),'stat',live?'':'disabled')).join('')+'</div>'}
function sheet(){
 modal('Adventure sheet',panel(),'sidepanel')
}
function panel(){
 let s=state,a=s.stats;
 let bar='<div class="bar'+'"><i style="width:'+Math.min(100,a.stamina/a.max*100)+'%"></i></div>'
 let body='<div class="hero">'+icon(s.role.toLowerCase(),46)+'<div><h3>'+esc(s.name)+'</h3><span class="soft">'+esc(s.role)+', rank '+a.rank+'</span></div></div><div class="meter"><div class="flex spread"><span>Stamina</span><b>'+a.stamina+' of '+a.max+'</b></div>'+bar+'</div><div class="wallet"><div><strong>'+stat('defence')+'</strong>Defence</div><div><strong>'+a.gold+'</strong>Shards</div><div><strong>'+s.items.length+'/12</strong>Pack</div></div>'+statGrid(s,true)+'<div class="flex spread wrap">'+btn('Edit sheet',edit)+btn(icon('die')+' Roll dice',()=>diceBox())+'</div>';
 if(tab===1)body='<div class="flex spread"><span>'+s.items.length+' of 12 items, <b>'+a.gold+'</b> Shards</span>'+btn('Add item',addItem)+'</div>'+s.items.map((a,i)=>'<div class="entry flex">'+icon(itemIcon(a),26)+'<span>'+esc(itemName(a))+'</span>'+(a.use?btn(esc(a.use[1].verb||'Use'),()=>useItem(i)):'')+btn('Drop',()=>{backup();s.items.splice(i,1);commit('Dropped '+a.name,true)})+'</div>').join('')+'<p class="soft">Your strongest equipment applies automatically.</p><h4>Ships and cargo</h4>'+fleetPanel()
 if(tab===2)body='<h4>Codewords and titles</h4><p>'+esc([...s.words.filter(x=>!/^\d+\./.test(x)),...s.bless.map(v=>'Blessing of '+v),...s.faith,...Object.keys(s.illness),...Object.entries(s.values).map(([k,v])=>k+' '+v),...Object.entries(s.cache).map(([k,v])=>k+': '+v.gold+' Shards, '+v.items.length+' items'),s.pact?.name].filter(Boolean).join(', ')||'None yet. The story will add them as you earn them.')+'</p><h4>Notes</h4><p style="white-space:pre-wrap">'+esc(s.notes||'Keep track of quests, keys, debts and promises here.')+'</p>'+btn('Edit journal',notes)+'<h4>Bookmarks</h4>'+(s.marks.map(k=>{let [n,x]=String(k).split(':');return btn(esc(regions[n]+' '+x),()=>visit(+n,x))}).join(' ')||'<p>Tap the bookmark beside a passage to return to it later.</p>')+'<h4>Recent events</h4>'+s.log.slice(0,16).map(x=>'<div class="entry">'+esc(x)+'</div>').join('');
 return '<div class="side"><div class="tabs">'+['Hero','Pack','Journal'].map((n,i)=>btn(n,()=>{tab=i;sheet()},tab===i?'on':'')).join('')+'</div>'+body+'</div>'
}
function edit(){
 modal('Edit adventurer','<label>Name<input id="who" value="'+esc(state.name)+'" maxlength="45"></label><div class="fields">'+[...abilities,'rank','stamina','max','gold'].map(k=>'<label>'+cap(k)+'<input type="number" inputmode="numeric" id="v'+k+'" value="'+state.stats[k]+'"></label>').join('')+'</div><p><i>Base values before equipment bonuses.</i></p>'+btn('Apply changes',()=>{backup();for(let k of [...abilities,'gold','stamina','rank','max'])state.stats[k]=Math.max(k==='max'?1:0,Math.trunc(+$('v'+k).value)||0);state.name=$('who').value.trim()||state.name;commit('Sheet updated',true)},'action'))
}
function notes(){modal('Field notes','<label>Codewords, titles and blessings (comma separated)<textarea id="words">'+esc(state.words.join(', '))+'</textarea></label><label>Notes, storage and special rules<textarea id="notes">'+esc(state.notes)+'</textarea></label>'+btn('Keep notes',()=>{backup();state.words=$('words').value.split(/[,\n]/).map(x=>x.trim()).filter(Boolean);state.notes=$('notes').value;commit('Notes saved',true)},'action'))}
function addItem(cargo=false){modal('Record possession','<label>Item name<input id="it" maxlength="90"></label><label>Bonus to<select id="ab">'+['none','defence',...abilities].map(x=>'<option>'+x+'</option>').join('')+'</select></label><label>Bonus<input id="amt" type="number" value="0"></label>'+btn('Add to inventory',()=>{let name=$('it').value.trim();if(name&& (cargo===true||state.items.length<12)){backup();state[cargo===true?'cargo':'items'].push({name,ability:$('ab').value,bonus:+$('amt').value||0});commit('Added '+name,true)}else if(state.items.length>=12)modal('Pack full','<p>Drop an item before adding another.</p>');else $('it').placeholder='Enter an item name'},'action mt'))}
function mark(){let a=state.marks,k=pos();backup();a.includes(k)?a.splice(a.indexOf(k),1):a.push(k);commit(a.includes(k)?'Bookmarked':'Bookmark removed')}
function indexBox(n){
 let pick=Object.keys(books[n].parts).sort((a,b)=>parseInt(a)-parseInt(b)||a.localeCompare(b));
 modal(regions[n],'<div class="flex">'+R.slice(1).map((r,i)=>btn(r,()=>indexBox(i+1),i+1===n?'action':'chip')).join('')+'</div><label>Jump to a section<input inputmode="numeric" id="find" placeholder="Section number"></label><div class="index mt" id="numbers">'+pick.map(x=>btn(x,()=>visit(n,x),'')).join('')+'</div>');
 $('find').oninput=e=>{for(let b of $('numbers').children)b.hidden=!b.textContent.startsWith(e.target.value.trim())}
}
function reading(){
 let s=state,v=books[s.b],active=s.marks.includes(pos());
 return '<section class="page"><div class="chapter"><h2>'+esc(s.k)+'</h2>'+btn('<b>'+regions[s.b]+'</b><span>'+esc(v.title)+'</span>',()=>indexBox(s.b),'where','aria-label="Passage index for '+regions[s.b]+'"')+btn(icon('mark',26),mark,'bookmark'+(active?' active':''),'aria-label="Bookmark" aria-pressed="'+active+'"')+'</div><article class="story" id="story">'+(s.stats.stamina===0&&s.k!==v.death?'<div class="stage">You have no Stamina left. Follow any special instructions here, or '+btn('read the death passage',()=>visit(s.b,v.death),'link')+'.</div>':'')+passage()+'</article></section>'
}
function roll(n){rolled=Date.now();return Array.from({length:n},()=>1+Math.floor(Math.random()*6))}
const sum=a=>a.reduce((s,x)=>s+x,0);
const turns=['','rotateY(0deg)','rotateY(-90deg)','rotateX(-90deg)','rotateX(90deg)','rotateY(90deg)','rotateY(180deg)'],cube='<i class="f1"></i><i class="f2"></i><i class="f3"></i><i class="f4"></i><i class="f5"></i><i class="f6"></i>'
function faces(a){return '<div class="dice'+(Date.now()-rolled<900?' fresh':'')+'">'+a.map(x=>'<div role="img" aria-label="'+x+'" class="cube" style="--turn:'+turns[x]+'">'+cube+'</div>').join('')+'</div>'}
function diceBox(ability='',id='',n=2,dc='',mod=0,rank=false){
 let base=ability?stat(ability):0;
 modal(ability?cap(ability)+' check':rank?'Rank check':'Roll dice','<div class="fields"><label>Dice<select id="dn">'+[1,2,3,4].map(x=>'<option value="'+x+'" '+(n==x?'selected':'')+'>'+x+'d6</option>').join('')+'</select></label><label>Modifier<input id="dm" type="number" value="'+(base+mod)+'"></label><label>'+(rank?'Rank':'Difficulty')+'<input id="dc" type="number" value="'+esc(dc)+'" placeholder="—"></label></div><p><i>'+(rank?'Succeed at or below your Rank.':ability?'Includes '+cap(ability)+' '+base+'. Beat the difficulty.':'Leave difficulty blank for a simple roll.')+'</i></p><div id="dr"></div>'+btn(icon('die')+' Roll',()=>{
 let a=roll(+$('dn').value),m=+$('dm').value,x=sum(a)+m,d=$('dc').value,ok=d===''?null:rank?x<=+d:x>+d;
 let t=a.join(' + ')+(m?(m>0?' + '+m:' − '+Math.abs(m)):'')+' = '+x+(ok===null?'':ok?' · Success':' · Failure');
 backup();if(id)state.scene[id]={x,ok,t};record((ability?cap(ability)+' ':'')+t);save();draw();diceBox(ability,id,a.length,d,m-base,rank);
 $('dr').innerHTML=faces(a)+'<p class="center">'+esc(t)+'</p>'+btn('Return to passage',closeBox,'chip mt');D.lastElementChild.textContent='Roll again'
 },'action mt'))
}

function itemName(a){return (a.name||a.ship||a.cargo||a.type||'item')+(+a.bonus?' (+'+a.bonus+' '+(a.ability||(a.type==='armour'?'Defence':'Combat'))+')':'')}
function item(t,a){return {...a,type:t,name:a.name||a.ship||a.cargo||a.item||a.tool||t}}
function itemIcon(a){let n=a.name||'';return a.ship||a.type==='ship'?'ship':a.type==='weapon'?'weapon':a.type==='armour'?'armour':/potion|elixir|salve|vial/i.test(n)?'potion':/map|scroll|parchment|letter|book|document|deed/i.test(n)?'save':/\bkey/i.test(n)?'key':/ring|amulet|gem|jewel|pearl|crystal|necklace|talisman|charm/i.test(n)?'jewel':glyphs[a.ability]?a.ability:'item'}
