'use strict';
const $=id=>document.getElementById(id),D=$('dialog'),B=$('book'),M=matchMedia('(max-width:780px)'),R=['','I','II','III','IV','V','VI'],regions=['','Sokara','Golnir','The Violet Ocean','The Great Steppes','Uttaku','Akatsurai'],abilities=['charisma','combat','magic','sanctity','scouting','thievery'],chars={gold:'Shards',max:'Max health',stamina:'Stamina'},cap=s=>chars[s]||s[0].toUpperCase()+s.slice(1),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;'),clone=o=>JSON.parse(JSON.stringify(o)),icons={
star:'M12 0 14 10 24 12 14 14 12 24 10 14 0 12 10 10Z M5 5 9 7 M15 7 19 5 M5 19 9 17 M15 17 19 19 M4 9A9 9 0 0 1 9 4 M15 4A9 9 0 0 1 20 9 M20 15A9 9 0 0 1 15 20 M9 20A9 9 0 0 1 4 15',
map:'M2 5 9 2 15 5 22 2V19L15 22 9 19 2 22Z M9 2V19 M15 5V22',
book:'M12 6Q7 2 2 4V19Q8 17 12 21 16 17 22 19V4Q17 2 12 6V21',
save:'M4 4H16L21 9V21H3V4Z M8 4V10H16V5 M7 21V14H17V21',
die:'M4 3H20Q22 3 22 5V19Q22 21 20 21H4Q2 21 2 19V5Q2 3 4 3Z M7 7h.6 M16 7h.6 M12 12h.6 M7 17h.6 M16 17h.6',
next:'M3 12H21 M14 5 21 12 14 19',back:'M4 11A9 9 0 1 1 6 18 M4 4V11H11',close:'M5 5 19 19 M19 5 5 19',mark:'M6 3H18V21L12 16 6 21Z',sheet:'M6 3H18V21H6Z M9 8H15 M9 12H15 M9 16H12',menu:'M3 6H21 M3 12H21 M3 18H21',
plus:'M4 12H20 M12 4V20',heart:'M12 21C4 15 2 11 2 8A5 5 0 0 1 12 6 5 5 0 0 1 22 8C22 11 20 15 12 21Z',gem:'M12 2 20 12 12 22 4 12Z M4 12H20'};
const icon=(n,w=19)=>'<svg aria-hidden="true" width="'+w+'" height="'+w+'" viewBox="0 0 24 24"><path d="'+icons[n]+'"/></svg>';
let refreshApp=null,actions=[],state,undo=[],view='home',vol=1,pick=0,tab=0,slots=[],size=21,toastId,route={},lastY=0,storageOK=true;
const K='flReader.v2',pos=()=>state.b+':'+state.k,here=()=>books[state.b].parts[state.k],place=s=>regions[s.b]+' · '+s.k;
const btn=(s,fn,cl='chip',extra='')=>'<button type="button" class="'+cl+'" data-a="'+(actions.push(fn)-1)+'" '+extra+'>'+s+'</button>',tool=(s,n,fn)=>btn(icon(n,20)+'<span>'+s+'</span>',fn,'tool','aria-label="'+s+'" title="'+s+'"'),fleur='<div class="fleur">◆</div>';
document.addEventListener('click',e=>{let x=e.target.closest('[data-a]');if(x)actions[+x.dataset.a]?.()});
function toast(t){clearTimeout(toastId);$('toast').textContent=t;toastId=setTimeout(()=>$('toast').textContent='',2800)}
function closeBox(){if(D.open)D.close()}
function modal(t,body,cl=''){D.className=cl;D.innerHTML='<div class="flex spread dh"><h2>'+t+'</h2>'+btn(icon('close'),closeBox,'close','aria-label="Close" autofocus')+'</div>'+body;if(!D.open)D.showModal();D.scrollTop=0}
D.addEventListener('close',()=>{if(!D.open)D.innerHTML=''})
D.onclick=e=>{let r=D.getBoundingClientRect();if(e.target===D&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))closeBox()};
function save(){try{localStorage.setItem(K,JSON.stringify({state,slots,size,undo:undo.slice(-12)}));storageOK=true}catch{storageOK=false;toast('Storage unavailable. Export your save before leaving.')}}
try{let f=JSON.parse(localStorage.getItem(K)||'{}');state=f.state;slots=f.slots||[];size=f.size||21;undo=f.undo||[]}catch{storageOK=false}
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
function commit(t,hold=false){settle();let scroll=window.scrollY;record(t);save();closeBox();draw();if(hold&&M.matches)sheet();window.scrollTo(0,scroll);if(!D.open)toast(t)}
function visit(b,k){if(!/^\d+a?$/.test(k))return;return travel(+b,k)}
function start(){
 if(state&&!confirm('Start a new journey? Your current adventurer will be kept in Saves.'))return;
 if(state){slots.unshift(clone(state));slots=slots.slice(0,8)}
 let h=books[vol].heroes[pick],n=$('heroName').value.trim()||h.name;
 state={b:vol,k:'1',name:n,gender:h.gender,role:h.role,stats:clone(h.stats),items:clone(h.items),words:[],notes:'',marks:[],log:[],moves:0,visits:{[vol+':1']:1},scene:{},cargo:[]};
 undo=[];tab=0;record('Departed from '+regions[vol]);settle();save();go('play')
}
function front(){return '<section class="leaf front"><div class="sm">The collected adventures</div><h1>Fabled Lands</h1><div class="authors">Dave Morris &amp; Jamie Thomson</div><img class="engraving" alt="A sailing ship beneath a cliffside citadel" src="'+plate+'"></section>'}
function home(){
 return front()+'<section class="leaf contents">'+(state?btn('<div>Resume '+esc(state.name)+'<br><span style="font:italic 17px Oldenburg;text-transform:none;letter-spacing:0">'+place(state)+'</span></div>'+icon('next'),()=>go('play'),'action spread'):'<div class="sm">Volumes I – VI</div>')+'<h2>'+(state?'New journey':'Choose a volume')+'</h2><div class="list">'+books.slice(1).map((v,i)=>btn('<div class="number">'+R[i+1]+'</div><div class="name">'+esc(v.title)+'<em>'+regions[i+1]+'</em></div>'+icon('next'),()=>{vol=i+1;pick=0;go('heroes')},'vol')).join('')+'</div><div class="flex spread">'+btn('How to play',help,'link')+btn('Import save',importer,'link')+'</div></section>'
}
function heroPage(){
 let v=books[vol],h=v.heroes[pick];
 return '<section class="leaf contents"><div class="sm">Book '+R[vol]+' · '+regions[vol]+'</div><h2>'+esc(v.title)+'</h2><img class="panelArt" alt="" src="'+plate+'"><p>Choose a profession</p><div class="fields heroGrid">'+v.heroes.map((a,i)=>btn(a.role,()=>{pick=i;draw()},i==pick?'action':'chip')).join('')+'</div><div class="desktop list">'+v.heroes.map((a,i)=>btn(a.name,()=>{pick=i;draw()},'entry '+(i===pick?'danger':''),'style="width:100%"')).join('')+'</div>'+btn('‹ All volumes',()=>go('home'),'link')+'</section><section class="leaf contents"><div class="sm">'+h.role+' · Rank '+h.stats.rank+'</div><h2>'+esc(h.name)+'</h2><p>'+esc(h.bio)+'</p>'+statGrid(h,false)+'<p>'+h.stats.stamina+' Stamina &nbsp;·&nbsp; '+h.stats.gold+' Shards</p><p><i>'+h.items.map(a=>esc(a.name)).join(', ')+'</i></p><label class="mt">Adventurer’s name<input id="heroName" maxlength="45" value="'+esc(h.name)+'"></label>'+btn('Begin adventure '+icon('next'),start,'action begin')+'</section>'
}
function draw(){
 if(state&&!state.rules)settle()
 actions=[];route={};let game=view==='play',v=state?.b||vol;
 document.documentElement.style.setProperty('--size',size+'px');
 $('head').innerHTML=btn(icon('star',32)+'<span>Fabled Lands</span>',()=>go('home'),'brand','aria-label="Fabled Lands library"')+'<div class="tools">'+(game?tool('Undo','back',revert)+tool('Dice','die',()=>diceBox()):'')+tool('Atlas','map',()=>atlas(game?v:'world'))+tool('Guide','book',help)+tool('Saves','save',saves)+'</div>';
 B.className='book'+(game?' play':view==='home'&&state?' saved':'');
 B.innerHTML=game?reading()+dock():view==='heroes'?heroPage():home();
 $('foot').innerHTML=game?btn('‹ Library',()=>go('home'),'')+btn('Passage index',()=>indexBox(state.b),'')+btn('Reading settings',help,''):'<span>Six books &nbsp; · &nbsp; 4,369 passages</span>'+btn('Edition notes',about,'');
 if(!storageOK)$('foot').insertAdjacentHTML('beforeend','<span>Export to keep progress.</span>')
}
function textSize(done){return '<div class="flex spread sizer">'+btn('A −',()=>resize(-1,done),'chip','aria-label="Smaller text"')+'<span>Text size</span>'+btn('A +',()=>resize(1,done),'chip','aria-label="Larger text"')+'</div>'}
function more(){
 let row=(n,s,fn)=>btn(icon(n,22)+'<span>'+s+'</span>',fn,'row')
 modal('More',(refreshApp?btn('Update ready · Restart',refreshApp,'action'):'')+textSize(more)+row('sheet','Journal &amp; bookmarks',()=>{tab=2;sheet()})+row('die','Roll dice',()=>diceBox())+row('mark','Passage index',()=>indexBox(state.b))+row('save','Saves &amp; backup',saves)+row('book','Field guide',help)+row('star','Library',()=>go('home')),'sidepanel')
}
function dock(){
 let a=state.stats,b=(n,top,s,fn,aria,extra='')=>btn('<span class="top">'+icon(n,20)+top+'</span><span>'+s+'</span>',fn,'',extra+' aria-label="'+aria+'"')
 return '<nav class="mobile dock" aria-label="Adventure">'+b('heart','<b>'+a.stamina+'/'+a.max+'</b>','Hero',()=>{tab=0;sheet()},'Hero, '+a.stamina+' of '+a.max+' Stamina',a.stamina<=a.max/3?'data-low':'')+b('gem','<b>'+a.gold+'</b>','Pack',()=>{tab=1;sheet()},'Pack, '+a.gold+' Shards')+b('map','','Map',()=>atlas(state.b),'Map')+b('back','','Undo',revert,'Undo last action',undo.length?'':'disabled')+b('menu','<i class="dot"></i>','More',more,'More')+'</nav>'
}
function atlas(i){
 let key=i==='world'?i:books[i]?.map||i;
 modal('Atlas','<div class="flex wrap regions">'+['world',1,2,3,4,5,6].map(n=>btn(n==='world'?'World':regions[n],()=>atlas(n),i===n?'action':'chip')).join('')+'</div><div class="port mt"><img id="chart" data-a="'+(actions.push(()=>$('chart').classList.toggle('zoom'))-1)+'" alt="'+esc(key)+'" src="data:image/jpeg;base64,'+pics[key]+'"></div>'+btn('Toggle zoom',()=>$('chart').classList.toggle('zoom'),'chip mt'),'atlas')
}
function help(){
 modal('Field guide',textSize(help)+'<p>Choose any book and a hero. Your adventurer travels between volumes. Teal links follow the story. Use the index to jump to a passage.</p><p><b>Rules.</b> The reader applies mandatory effects and checks conditions as you travel. A tick marks a recorded instruction. Rust-coloured actions are decisions you can take. Check the ledger beneath the text for changes.</p><p><b>Dice.</b> Select a check to roll with the relevant modifiers. You must beat the difficulty, or roll at or below your Rank for a rank test. Only the applicable outcome is shown. The toolbar dice are for free rolls.</p><p><b>Fights.</b> Fight one round or resolve the encounter automatically. The amount an attack exceeds Defence is damage. Undo rolls back a roll, battle or move.</p><p><b>Record.</b> On a phone, tap the heart for your hero and the gem for your Shards and pack. The pack applies equipment bonuses and lists ships. The journal tracks codewords and changes. Sheet editing is available for corrections and unusual narrative rules.</p><p>Progress saves in this browser. Export it before changing browsers or devices.</p>'+btn('Edition notes',about))
}
function resize(d,done){size=Math.max(17,Math.min(28,size+d));save();draw();done()}
function about(){modal('Edition notes','<p><i>Fabled Lands</i> by Dave Morris and Jamie Thomson. This independent reader uses the <a href="https://sourceforge.net/p/flapp/code/HEAD/tree/trunk/" target="_blank" rel="noopener">JaFL archive</a>, revision 85. Original text and maps belong to their rights holders.</p><p>Includes the six available volumes. Book IV uses the archive title and skips 519. Later volumes are referenced only. Rules adapted from Jonathan Mann’s JaFL. This independent reader may differ on special encounters. There is no network service or AI at play time.</p><p>Typeset in Oldenburg by Sorkin Type Co.</p>'+btn('Font licences',()=>modal('Font licences','<p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(licenses)+'</p>')))}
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
function statGrid(s,live){return '<div class="stats">'+abilities.map(k=>btn('<span>'+cap(k)+'</span><b>'+(live?stat(k):s.stats[k])+'</b>',()=>diceBox(k),'stat',live?'':'disabled style="opacity:1"')).join('')+'</div>'}
function sheet(){
 if(M.matches)modal('Adventure sheet',panel(),'sidepanel');else draw()
}
function panel(){
 let s=state,a=s.stats;
 let body='<div class="hero"><div class="sm">'+esc(s.role)+' · Rank '+a.rank+'</div><h3 class="mt">'+esc(s.name)+'</h3></div><img class="panelArt" src="'+plate+'" alt=""><div class="flex spread"><span>Stamina</span><b>'+a.stamina+' / '+a.max+'</b></div><div class="meter"><div style="width:'+Math.min(100,a.stamina/a.max*100)+'%"></div></div><div class="wallet"><div><small>Defence</small><strong>'+stat('defence')+'</strong></div><div><small>Shards</small><strong>'+a.gold+'</strong></div><div><small>Pack</small><strong>'+s.items.length+'/12</strong></div></div>'+statGrid(s,true)+'<div class="flex spread wrap">'+btn('Edit sheet',edit)+btn(icon('die')+' Roll',()=>diceBox())+'</div>';
 if(tab===1)body='<div class="flex spread"><span class="sm">Pack · '+s.items.length+' / 12</span>'+btn('+ Item',addItem)+'</div><div class="mobile">'+a.gold+' Shards</div>'+s.items.map((a,i)=>'<div class="entry flex spread wrap"><span>'+esc(itemName(a))+'</span>'+(a.use?btn(esc(a.use[1].verb||'Use'),()=>useItem(i)):'')+btn('Drop',()=>{backup();s.items.splice(i,1);commit('Dropped '+a.name,true)})+'</div>').join('')+'<p><i>Strongest equipment bonuses apply automatically.</i></p><div class="sm">Ships &amp; cargo</div>'+fleetPanel()

 if(tab===2)body='<div class="sm">Codewords &amp; titles</div><p>'+esc([...s.words.filter(x=>!/^\d+\./.test(x)),...s.bless.map(v=>'Blessing of '+v),...s.faith,...Object.keys(s.illness),...Object.entries(s.values).map(([k,v])=>k+' '+v),...Object.entries(s.cache).map(([k,v])=>k+' · '+v.gold+' Shards, '+v.items.length+' items'),s.pact?.name].filter(Boolean).join(' · ')||'None recorded')+'</p><div class="sm">Notes</div><p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(s.notes||'Quests, keys, debts and promises…')+'</p>'+btn('Edit journal',notes)+'<div class="sm mt">Bookmarks</div>'+s.marks.map(k=>{let [n,x]=String(k).split(':');return btn(esc(regions[n]+' '+x),()=>visit(+n,x),'chip mt')}).join('')+'<div class="sm mt">Recent events</div>'+s.log.slice(0,16).map(x=>'<div class="entry">'+esc(x)+'</div>').join('');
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
 return '<section class="leaf desktop">'+panel()+'</section><section class="leaf">'+btn(icon('mark'),mark,'bookmark'+(active?' active':''),'aria-label="Toggle bookmark"')+'<div class="chapter">'+btn('Book '+R[s.b]+' · '+esc(v.title),()=>indexBox(s.b),'sm')+'<h2>'+esc(s.k)+'</h2>'+fleur+'</div><article class="story" id="story">'+(s.stats.stamina===0&&s.k!==v.death?'<div class="stage">No Stamina. Follow any special instructions here, or '+btn('read the death passage',()=>visit(s.b,v.death),'link')+'.</div>':'')+passage()+'</article><div class="desktop">'+fleur+'<div class="flex spread wrap">'+btn('Index',()=>indexBox(s.b))+btn(icon('map',16)+' Map',()=>atlas(s.b))+btn('Visits · '+(s.visits[pos()]||1),()=>{tab=2;sheet()})+'</div></div></section>'
}
function roll(n){return Array.from({length:n},()=>1+Math.floor(Math.random()*6))}
const sum=a=>a.reduce((s,x)=>s+x,0);
function faces(a){return '<div class="dice">'+a.map(x=>'<div aria-label="'+x+'" class="die">'+[[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][x-1].map(n=>'<i style="--x:'+(1+n%3)+';--y:'+(1+Math.floor(n/3))+'"></i>').join('')+'</div>').join('')+'</div>'}
function diceBox(ability='',id='',n=2,dc='',mod=0,rank=false){
 let base=ability?stat(ability):0;
 modal(ability?cap(ability)+' check':rank?'Rank check':'Roll dice','<div class="fields"><label>Dice<select id="dn">'+[1,2,3,4].map(x=>'<option value="'+x+'" '+(n==x?'selected':'')+'>'+x+'d6</option>').join('')+'</select></label><label>Modifier<input id="dm" type="number" value="'+(base+mod)+'"></label><label>'+(rank?'Rank':'Difficulty')+'<input id="dc" type="number" value="'+esc(dc)+'" placeholder="—"></label></div><p><i>'+(rank?'Succeed at or below your Rank.':ability?'Includes '+cap(ability)+' '+base+'. Beat the difficulty.':'Leave difficulty blank for a simple roll.')+'</i></p><div id="dr"></div>'+btn('Roll '+icon('die'),()=>{
 let a=roll(+$('dn').value),m=+$('dm').value,x=sum(a)+m,d=$('dc').value,ok=d===''?null:rank?x<=+d:x>+d;
 let t=a.join(' + ')+(m?(m>0?' + '+m:' − '+Math.abs(m)):'')+' = '+x+(ok===null?'':ok?' · Success':' · Failure');
 backup();if(id)state.scene[id]={x,ok,t};record((ability?cap(ability)+' ':'')+t);save();draw();diceBox(ability,id,a.length,d,m-base,rank);
 $('dr').innerHTML=faces(a)+'<p class="center">'+esc(t)+'</p>'+btn('Return to passage',closeBox,'chip mt');D.lastElementChild.textContent='Roll again'
 },'action mt'))
}

function itemName(a){return (a.name||a.ship||a.cargo||a.type||'item')+(+a.bonus?' (+'+a.bonus+' '+(a.ability||(a.type==='armour'?'Defence':'Combat'))+')':'')}
function item(t,a){return {...a,type:t,name:a.name||a.ship||a.cargo||a.item||a.tool||t}}
