// JaFL XML interpreter. Each operation has a stable tree path per visit.
// A visit owns its rolls, branches and effect receipts. Drawing it is idempotent.
const eq=(x,y)=>String(x).toLowerCase()===String(y).toLowerCase()
const diceTags=['random','training','rankcheck','difficulty']
const goods=['item','armour','weapon','tool']
const downs=['curse','disease','poison']
const crew=['poor','average','good','excellent']
const capacities={barque:1,brigantine:2,galleon:3}
const tickKey=()=>pos().replace(':','.')
function initRules(){
 let s=state
 for(let k of ['ticks','values','cache','illness','extra','perks'])s[k]??={}
 s.fleet??=[];s.trail??=[];s.faith??=[];s.bless??=[];s.lock??={}
 s.rules??={vars:{},flags:{},done:{},limits:{},cond:{},rolls:{},battles:{},receipts:[]}
 if(!s.rules.arrived){
  s.rules.before=s.stats.stamina
  let a=here()[1]
  s.rules.arrived=true;s.at=surroundings(s.b,s.k,s.at)
  if(a.dock||a.todock){s.port=a.dock||a.todock;if(s.sailing&&vessel())vessel().port=s.port;s.sailing=false
   let j=s.fleet.findIndex(x=>x.port===s.port);if(j>=0)s.ship=j}
 }
}
function vessel(){return state.fleet?.[state.ship??0]}
function aboard(){return vessel()&&(state.sailing||vessel().port===state.port)}
function room(){let v=vessel();return v?capacities[v.type]-v.hold.length:0}
function vault(name){return state.cache[name]??={gold:0,items:[]}}
function has(arr,x){return arr?.some(y=>eq(x,y))}
function flag(arr,x,take=false){
 if(!x)return
 let i=arr.findIndex(y=>eq(x,y))
 if(take){if(x==='*')arr.length=0;else if(i>=0)arr.splice(i,1)}
 else if(i<0)arr.push(x)
}
function word(x){return !!x&&x.split('|').some(z=>z.split(/[&,]/).every(w=>has(state.words,w.trim())))}
function value(x,base=0){
 if(x==null)return 0
 if(typeof x==='number'||/^-?\d+$/.test(x))return +x
 let s=state,v=s.rules.vars
 if(x==='*')return base
 if(x==='half')return Math.ceil(base/2)
 if(/^\d+d$/i.test(x))return sum(roll(+x.slice(0,-1)))
 if(Object.hasOwn(v,x))return Number(v[x])||0
 if(Object.hasOwn(s.values,x))return Number(s.values[x])||0
 if(x==='shards')return s.stats.gold
 if(x==='prestamina')return s.rules.before??s.stats.stamina
 if(x==='armour'||x==='armourbonus')return best('defence')
 if(x==='weapon'||x==='weaponbonus')return best('combat')
 if(x==='crew')return crew.indexOf(vessel()?.crew)+1
 if(x==='cargo')return vessel()?.hold.length||0
 if(Object.hasOwn(s.stats,x)||x==='defence')return stat(x)
 // Only numeric operations in the source expression grammar; never evaluate code.
 let tokens=String(x).match(/[A-Za-z_][\w.]*|\d+|[-+*/()]/g)||[],i=0
 function factor(){let t=tokens[i++];if(t==='-')return -factor();if(t==='('){let n=plus();i++;return n}return t&&t!==x?value(t):0}
 function mult(){let n=factor();while(tokens[i]==='*'||tokens[i]==='/'){let op=tokens[i++],d=factor();n=op==='*'?n*d:Math.trunc(n/(d||1))}return n}
 function plus(){let n=mult();while(tokens[i]==='+'||tokens[i]==='-'){let op=tokens[i++],d=mult();n+=op==='+'?d:-d}return n}
 return plus()
}
function matches(x,a){
 let k=goods.find(k=>a[k]),name=a[k]||a.item
 if(k&&k!=='item'&&k!==x.type)return false
 if(name&&!['?','*','t'].includes(name)&&!name.split('|').some(n=>eq(x.name,n)))return false
 if(a.tags&&!a.tags.split(',').every(t=>(x.tags||'').toLowerCase().split(',').includes(t.toLowerCase())))return false
 if(a.bonus!=null&&(+x.bonus||0)!==+a.bonus)return false
 return true
}
function meets(a){
 let s=state,v=vessel(),st=s.stats,ok=true
 let compare=n=>(a.equals==null||n===value(a.equals))&&(a.greaterthan==null||n>value(a.greaterthan))&&(a.lessthan==null||n<value(a.lessthan))
 if(a.codeword)ok=word(a.codeword)
 if(a.title)ok&&=word(a.title)
 if(a.box)ok&&=word(a.box)
 if(a.ticks!=null)ok&&=(s.ticks[pos()]||0)===+a.ticks
 if(a.god)ok&&=has(s.faith,a.god)||word(a.god)
 if(a.safeAddGod||a.safeAddGodd)ok&&=!s.faith.length&&!s.godless
 if(a.blessing)ok&&=a.blessing==='?'?s.bless.length>0:has(s.bless,a.blessing)
 if(a.shards!=null)ok&&=(a.cache?vault(a.cache).gold:st.gold)>=value(a.shards)
 if(a.var)ok&&=compare(value(a.var))
 if(a.name)ok&&=compare(s.values[a.name]||0)
 if(a.ability&&(a.equals||a.greaterthan||a.lessthan))ok&&=compare(a.modifier==='natural'?st[a.ability]:stat(a.ability))
 if(a.profession)ok&&=eq(a.profession,s.role)
 if(a.gender)ok&&=eq(a.gender,s.gender||'m')
 if(a.dead)ok&&=(st.stamina<=0)===(a.dead==='t')
 if(a.resurrection)ok&&=!!s.pact
 if(a.book)ok&&=!!books[a.book]
 if(a.docked)ok&&=s.fleet.some(z=>eq(z.port,a.docked))
 for(let d of downs)if(a[d])ok&&=Object.values(s.illness).some(x=>x.type===d&&(a[d]==='?'||eq(x.name,a[d])))
 if(a.ship)ok&&=eq(v?.type,a.ship)
 if(a.crew)ok&&=eq(v?.crew,a.crew)
 if(a.cargo)ok&&=v?.hold.includes(a.cargo)
 if(goods.some(k=>a[k])||a.tags)ok&&=(a.cache?vault(a.cache).items:s.items).some(x=>matches(x,a))
 return a.not==='t'?!ok:!!ok
}
function receipt(t){if(!t)return;state.rules.receipts.push(t);record(t)}
function delta(k,n,permanent=false,fatal=false){
 let t=state.stats;if(!Object.hasOwn(t,k))return
 let before=t[k]
 if(permanent&&k==='stamina'){t.max=Math.max(1,t.max+n);t.stamina=Math.min(t.max,t.stamina)}
 let prior=permanent&&k==='stamina'?before:t[k]
 if(fatal&&prior+n<=0)t.stamina=0
 t[k]=Math.min(k==='stamina'?t.max:abilities.includes(k)?12:1e9,Math.max(abilities.includes(k)||k==='rank'?1:0,prior+n))
 if(before!==t[k])receipt(cap(k)+' '+(t[k]>before?'+':'')+(t[k]-before))
}
function penalty(k){
 let n=0
 for(let v of Object.values(state.illness||{}))for(let f of v.mods)if(eq(f.ability,k)||f.ability==='*')n+=Number(f.bonus)||0
 return n
}
function removeMatching(inv,a){
 let key=goods.find(k=>a[k])
 let list=inv.filter(x=>matches(x,a))
 if(a.using==='t')list.sort((x,y)=>(+y.bonus||0)-(+x.bonus||0))
 if(a[key]!=='*'&&a.multiple!=='t')list=list.slice(0,1)
 for(let it of list)inv.splice(inv.indexOf(it),1)
 if(list.length)receipt('Lost '+list.map(it=>it.name).join(', '))
}
function modify(t,a,kids=[],target){
 let s=state,st=s.stats,q=t==='lose'?-1:1,v=vessel(),cache=a.cache?vault(a.cache):null,box=cache||st
 if(a.codeword||a.title){
  let label=a.codeword||a.title
  if(a.titlePattern){s.values[label]=(s.values[label]||0)+1;label=a.titlePattern.replace('{0}',s.values[label])}
  let change=word(label)!==(q===1)
  flag(s.words,label,q<0)
  if(change&&a.hidden!=='t')receipt((q<0?'Removed ':'Recorded ')+label)
 }
 if(t==='tick'&&!Object.keys(a).length){s.ticks[pos()]=(s.ticks[pos()]||0)+1;receipt('Box '+s.ticks[pos()]+' marked')}
 if(a.count&&a.name)s.values[a.name]=(s.values[a.name]||0)+value(a.count)
 if(a.name&&!a.count&&!a.ability)s.values[a.name]=(s.values[a.name]||0)+value(a.amount||1)
 if(a.god){flag(s.faith,a.god,q<0);if(q<0&&s.pact?.god===a.god)delete s.pact;receipt((q>0?'Initiated into ':'Left ')+a.god)}
 if(a.blessing){flag(s.bless,a.blessing,q<0);receipt((q>0?'Blessing: ':'Spent blessing: ')+a.blessing)}
 if(a.profession)s.role=cap(a.profession)
 if(a.special){
  if(a.special==='godless')s.godless=true
  if(a.special==='lock'||a.special==='unlock')s.lock[a.cache]=a.special==='lock'
  if(a.special==='difficultyCurse'||a.special==='difficultyRestore')s.dice=a.special==='difficultyCurse'?1:2
  if(['defence','attack','armourlock','weaponlock'].includes(a.special))s.rules.vars[a.special]=value(a.bonus||1)
 }
 if(a.shards!=null){
  let n=q*value(a.shards,box.gold)
  if(cache){cache.gold=Math.max(0,cache.gold+n);if(n)receipt('Stored Shards '+n)}
  else delta('gold',n)
 }
 if(a.stamina)delta('stamina',q*value(a.stamina,st.stamina),false,a.fatal==='t')
 if(a.staminato)delta('stamina',value(a.staminato)-st.stamina)
 if(a.ability){
  let attr=(target||a.ability).toLowerCase()
  for(let k of attr==='*'?abilities:[attr])delta(k,q*value(a.amount||1,st[k]),true,a.fatal==='t')
 }
 if(q<0){
  if(a.resurrection)delete s.pact
  for(let type of downs)if(a[type])for(let [key,o] of Object.entries(s.illness))if(type===o.type&&(['*','?'].includes(a[type])||eq(o.name,a[type]))){delete s.illness[key];receipt('Cured '+o.name)}
  if(goods.some(k=>a[k])||a.tags)removeMatching(cache?cache.items:s.items,a)
  if(a.itemAt){let ix=value(a.itemAt)-1;if(s.items[ix])receipt('Lost '+s.items.splice(ix,1)[0].name)}
  if(a.ship&&v){receipt('Lost '+v.type);s.fleet.splice(s.ship||0,1);s.ship=0;s.sailing=false}
 }else if(a.item||a.weapon){
  let it=s.items.find(i=>matches(i,a));if(it&&a.addbonus)it.bonus=(+it.bonus||0)+value(a.addbonus)
  if(it&&a.addtag)it.tags=(it.tags||'')+','+a.addtag
  if(it&&a.removetag)it.tags=(it.tags||'').split(',').filter(x=>x!==a.removetag).join(',')
 }
 if(a.crew&&v)v.crew=crew.includes(a.crew)?a.crew:crew[Math.max(0,Math.min(3,crew.indexOf(v.crew)+q))]
 if(a.cargo&&v){
  if(q<0){if(a.cargo==='*')v.hold=[];else{let i=a.cargo==='?'?0:v.hold.indexOf(a.cargo);if(i>=0)v.hold.splice(i,1)}}
  else if(room()>0)v.hold.push(a.cargo)
 }
}
function collect(t,a,kids=[]){
 let s=state,name=a.name||a.tool||a.item||t
 if(/^\d+ shards$/i.test(name)){delta('gold',parseInt(name));return}
 if(a.replace)removeMatching(s.items,{item:a.replace})
 if(s.items.length>=12)throw Error('Make room in your pack before taking this.')
 let x=item(t,a);x.name=name
 let effect=kids.find(v=>v[0]==='effect'&&v[1].type==='use')
 if(effect){x.use=effect;x.left=+effect[1].uses||1}
 s.items.push(x);receipt('Acquired '+x.name)
}
function pay(n){if(n>state.stats.gold)throw Error('Not enough Shards.');delta('gold',-n)}
function transact(fn,message='Saved',quiet=false){
 backup()
 try{let a=state.rules.receipts.length;fn();settle();let text=state.rules.receipts.slice(a).join(' · ');if(!text)record(message);save();closeBox();draw();if(!quiet)toast(text.length<130&&text||message)}
 catch(e){state=undo.pop();draw();closeBox();toast(e.message)}
}
function storage(a,items){
 let v=vault(a.name),rate=+a.withdrawCharge||0,mult=+a.multiples||1;
 if(state.lock[a.name])return toast('Resolve the event before opening storage.')
 function move(from,to,i){
  if(to===state.items&&to.length>=12)return
  transact(()=>to.push(from.splice(i,1)[0]),'Transferred');storage(a,items)
 }
 function transfer(q){
  let n=Math.trunc(+$('cash').value)
  if(!Number.isSafeInteger(n)||n<=0||q===1&&n%mult||n>(q===1?state.stats.gold:v.gold)){return $('msg').textContent='Check the amount and available balance.'}
  transact(()=>{v.gold+=q*n;delta('gold',q===1?-n:Math.floor(n*(1-rate)))})
  storage(a,items)
 }
 let list=(x,y)=>x.map((it,i)=>btn(esc(it.name)+' →',()=>move(x,y,i),'chip mt')).join('')||'Empty'
 modal(esc(a.text||'Storage'),'<p>Carried '+state.stats.gold+' · Stored '+v.gold+' Shards</p>'+(items?'<h3>Store</h3>'+list(state.items,v.items)+'<h3 class="mt">Retrieve</h3>'+list(v.items,state.items):'')+'<label>Shards'+(mult>1?' in multiples of '+mult:'')+'<input type="number" id="cash" min="1" step="'+mult+'" inputmode="numeric"></label><div class="flex">'+btn('Deposit',()=>transfer(1))+btn('Withdraw',()=>transfer(-1))+'</div><p id="msg">'+(rate?'Withdrawal fee '+rate*100+'%':'')+'</p>')
}
function fleetPanel(){
 return state.fleet.map((v,i)=>'<div class="entry">'+esc(cap(v.type)+' · '+v.crew+' crew')+'<br>'+esc(v.port||'At sea')+' · '+v.hold.length+'/'+capacities[v.type]+'<p>'+esc(v.hold.join(', '))+'</p>'+(i===state.ship?'<small>Selected</small>':v.port===state.port?btn('Select ship',()=>transact(()=>state.ship=i)):'')+'</div>').join('')||'<p>No ships owned.</p>'
}
function purchase(a){
 if(a.ship){
  state.ship=state.fleet.push({type:a.ship,crew:a.initialCrew||'poor',port:state.port||pos(),hold:[]})-1
  state.port??=pos();receipt('Bought '+a.ship)
 }else if(a.cargo||a.crew){
  if(!aboard())throw Error('You need a ship in this port.')
  if(a.cargo){if(room()<=0)throw Error('Your hold is full.');vessel().hold.push(a.cargo);receipt('Loaded '+a.cargo)}
  else{if(crew.indexOf(a.crew)!==crew.indexOf(vessel().crew)+1)throw Error('Upgrade your crew one step at a time.');vessel().crew=a.crew;receipt('Crew: '+a.crew)}
 }
}
function trade(t,a){
 let inv=state.items,v=vessel(),name=itemName(item(t,a))
 let j=t==='trade'?(a.ship?state.fleet.findIndex(z=>z.port===state.port&&z.type===a.ship):aboard()?v.hold.indexOf(a.cargo):-1):inv.findIndex(x=>t==='weapon'||t==='armour'?x.type===t&&(+x.bonus||0)===(+a.bonus||0):eq(x.name,a.name))
 function deal(buy){transact(()=>{
  if(buy){pay(value(a.buy));if(t==='trade')purchase(a);else collect(t,a)}
  else if(j>=0){
   if(a.ship){if(state.fleet[j].hold.length)throw Error('Unload the cargo before selling.');state.fleet.splice(j,1);state.ship=0}
   else (a.cargo?v.hold:inv).splice(j,1)
   delta('gold',value(a.sell))
  }
 },'Trade recorded')}
 return '\n<div class="market">'+icon(itemIcon({...item(t,a),...(a.ship?{type:'ship'}:{})}),26)+'<span>'+esc(name)+'</span>'+(a.buy?btn('Buy '+esc(a.buy),()=>deal(true),'',state.stats.gold<value(a.buy)?'disabled':''):'')+(a.sell?btn('Sell '+esc(a.sell),()=>deal(false),'',j<0?'disabled':''):'')+'</div>\n'
}
function travel(b,k,a={}){
 if(!books[b]?.parts[k])return toast('That passage is outside the six available books.')
 if(a.sail==='t'&&!aboard())return toast('Select a ship docked here first.')
 backup()
 try{
  if(a.shards&&a.pay!=='f')pay(value(a.shards))
  if(a.item&&(a.pay==='t'||a.shards&&a.pay!=='f'))removeMatching(state.items,a)
  if(a.sail==='t'){state.sailing=true;vessel().port=null;state.port=null}
  if(a.returning)state.trail.pop();else state.trail.push([state.b,state.k])
  if(state.trail.length>80)state.trail.shift()
  state.b=b;state.k=String(k);state.moves++;state.visits[pos()]=(state.visits[pos()]||0)+1
  state.scene={};delete state.rules;record(place(state));settle();save();go('play')
 }catch(e){state=undo.pop();draw();toast(e.message)}
}
function rollsFor(node,chosen){
 let [t,a,...kids]=node,s=state,q=s.rules
 let ab=chosen||a.ability?.toLowerCase(),dc=t==='rankcheck'?s.stats.rank:t==='difficulty'?value(a.level):t==='training'?s.stats[ab]:null
 let mod=value(a.add||0),n=+(a.dice||(t==='rankcheck'?1:t==='difficulty'?s.dice||2:2))
 let checks=ab?.split('|')||[]
 if(t==='difficulty')mod+=checks.reduce((v,k)=>v+(stat(k)||0),0)
 for(let x of kids)if(x[0]==='adjust'&&meets(x[1])){
  let o=x[1];mod+=value(o.amount??o.value??o.ability??o.name??0)
 }
 let dice=roll(n),x=sum(dice)+mod,ok=dc===null?null:t==='rankcheck'?x<=dc:x>dc
 return {ab,dc,mod,dice,x,ok}
}
function playRoll(id,node,chosen){
 let [t,a]=node,opts=a.ability&&!['?','*'].includes(a.ability)?a.ability.toLowerCase().split('|'):abilities
 if(!chosen&&['training','difficulty'].includes(t)&&opts?.length>1)return modal('Choose a skill',opts.map(x=>btn(cap(x),()=>playRoll(id,node,x),'chip mt')).join(''))
 transact(()=>{
  let r=rollsFor(node,chosen);state.rules.rolls[id]=r
  record((r.ab?cap(r.ab):'Roll')+' · '+r.x+(r.ok===null?'':r.ok?' · success':' · failure'))
  if(t==='difficulty'&&!r.ok&&has(state.bless,r.ab))r.pending=true
 },'Dice rolled',true)
}
function chooseRoll(id,node,reroll){
 transact(()=>{let q=state.rules,r=q.rolls[id]
  if(reroll){flag(state.bless,r.ab,true);q.rolls[id]=rollsFor(node,r.ab);receipt('Used '+r.ab+' blessing')}else delete r.pending
 })
}
function inRange(range,x){return range.split(',').some(r=>{let [l,h]=r.trim().split('-');return x>=parseInt(l)&&x<=(h||(/\+/.test(l)?Infinity:+l))})}
function resultLine(r){
 return '<div class="stage result">'+faces(r.dice)+'<b>'+r.x+'</b> <span class="soft">from '+r.dice.join(' + ')+(r.mod?(r.mod>0?' + ':' − ')+Math.abs(r.mod):'')+(r.ab&&r.dc!==null?', needed more than '+r.dc:'')+'</span>'+(r.ok===null?'':r.ok?'<em>Success</em>':'<em class="bad">Failure</em>')+'</div>'
}
function fightStep(node,id,all=false){
 let [,a]=node
 transact(()=>{
  let s=state,q=s.rules,f=q.battles[id]
  if(!f){let hp=Math.max(0,value(a.stamina)-value(a.preDamage));f=q.battles[id]={hp,max:hp,turn:0,hit:0,history:[]}}
  const hurt=(attacker)=>{
   let dice=roll(attacker?2:+a.attackDice||2),str=attacker?stat('combat')+value(q.vars.attack):value(a.combat)
   let defence=attacker?value(a.defence):a.playerDefence?value(a.playerDefence):stat('defence')+value(q.vars.defence)-(a.modifiers==='noarmour'?best('defence'):0)
   let d=Math.max(0,sum(dice)+str-defence)
   if(attacker)f.hp=Math.max(0,f.hp-d)
   else if(d>0){
    f.hit+=d
    if(f.replace)delta(abilities[roll(1)[0]-1],-1,false,true)
    else if(a.abilityDamaged)delta(a.abilityDamaged,-d,true)
    else s.stats.stamina=Math.max(0,s.stats.stamina-d)
   }
   f.history.push({dice,t:(attacker?'You':a.name)+' · '+sum(dice)+' + '+str+' against '+defence+' → '+d+' damage'})
   if(f.history.length>6)f.history.shift()
  }
  f.replace=JSON.stringify(here()).includes('"fightdamage",{"type":"replace"')
  let loops=0
  do{
   f.turn++
   let first=f.turn!==1||a.playerFirst!=='f'
   if(first)hurt(true)
   for(let j=0;j<(+a.attacks||1)&&f.hp>value(a.flee)&&s.stats.stamina>0;j++)hurt(false)
   if(!first&&s.stats.stamina)hurt(true)
   f.won=f.hp<=value(a.flee)
   f.end=f.won||!s.stats.stamina||!!(f.hit&&pos()==='4:238')
  }while(all&&!f.end&&++loops<80)
  record(a.name+' · '+f.hp+' remaining · Stamina '+s.stats.stamina)
 },'Round resolved',true)
}
function saveLocation(a,v){
 if(a.remove){delete state.extra[a.remove];return}
 state.extra[a.key||a.section]={...a,text:a.text||v}
}
function applyNode(node,choice){
 let [t,a,...kids]=node,s=state,q=s.rules
 if(t==='set'){
  q.vars[a.var]=a.value==='matches'?s.items.filter(x=>matches(x,a)).length:a.dock?s.port===a.dock?1:0:a.cache?vault(a.cache).gold:value(a.value)
 }else if(t==='group'){
  for(let x of kids)if(Array.isArray(x)&&!['text','goto','random','difficulty'].includes(x[0]))applyNode(x,choice)
 }else if(t==='adjustmoney'){
  let v=vault(a.name||a.cache);v.gold=Math.floor(v.gold*Number(a.multiply));receipt('Balance: '+v.gold+' Shards')
 }else if(t==='rest'){
  let cost=value(a.shards);if(s.stats.stamina>=s.stats.max&&cost>0)throw Error('Already at full Stamina.')
  pay(cost);delta('stamina',a.stamina?value(a.stamina):s.stats.max)
 }else if(t==='resurrection'){
  if(a.section){pay(value(a.shards));s.pact={b:+(a.book||s.b),k:a.section,god:a.god,name:a.text||'Resurrection'};receipt('Resurrection arranged')}
 }else if(t==='transfer'){
  let src=a.from?vault(a.from):{items:s.items,gold:s.stats.gold},dst=a.to?vault(a.to):{items:s.items,gold:s.stats.gold}
  if(a.shards){let n=Math.min(src.gold,value(a.shards,src.gold));src.gold-=n;dst.gold+=n;if(!a.from)s.stats.gold=src.gold;if(!a.to)s.stats.gold=dst.gold}
  if(goods.some(x=>a[x])){
   let list=src.items.filter(x=>matches(x,a)).slice(0,+a.limit||999)
   if(choice)list=list.filter(x=>x.name===choice)
   for(let x of list){if(!a.to&&dst.items.length>=12)break;dst.items.push(x);src.items.splice(src.items.indexOf(x),1)}
  }
 }else if(t==='buy'||t==='sell'){
  if(t==='buy'){
   pay(value(a.shards))
   if(a.crew||a.ship||a.cargo)purchase(a)
   else if(a.item||a.tool)collect(a.tool?'tool':'item',a,kids)
  }else{removeMatching(s.items,a);delta('gold',value(a.shards))}
 }else if(goods.includes(t)){collect(t,a,kids)}
 else if(t==='extrachoice'){saveLocation(a,kids.filter(x=>typeof x==='string').join(''))}
 else if(downs.includes(t)){
  let k=a.name||t
  if(a.lift==='t')delete s.illness[k]
  else {let mods=kids.filter(x=>x[0]==='effect').map(x=>x[1]);s.illness[k]={name:k,type:t,mods};receipt(k)}
 }else if(['tick','gain','lose'].includes(t)){
  if(choice&&a.item==='?')modify(t,{...a,item:choice},kids)
  else modify(t,a,kids,choice)
 }
 if(a.price!=null)q.flags[a.price]=true
}
function runEffect(node,id,chosen){
 let [t,a,...kids]=node
 if(a.ability==='?'&&!chosen)return modal('Choose an ability',abilities.map(k=>btn(cap(k),()=>runEffect(node,id,k),'chip mt')).join(''))
 if(a.item==='?'&&!chosen&&!a.using){
  let list=(a.from?vault(a.from).items:state.items).filter(it=>matches(it,a))
  if(list.length>1)return modal('Choose an item',list.map(x=>btn(esc(itemName(x)),()=>runEffect(node,id,x.name),'chip mt')).join(''))
 }
 let dest=kids.find(x=>x[0]==='goto'),revive=kids.find(x=>x[0]==='resurrection'&&!x[1].section)&&state.pact
 if(t==='group'&&kids.some(x=>x[0]==='resurrection'&&!x[1].section)&&!revive)return toast('No resurrection arranged.')
 let before=state.moves
 transact(()=>{
  let q=state.rules
  if(q.done[id]&&t!=='rest'&&t!=='buy')return
  if(t==='lose'&&a.shards&&value(a.shards)>state.stats.gold)throw Error('Insufficient Shards.')
  if(t==='group')for(let x of kids)if(x[0]==='lose'&&x[1].shards&&value(x[1].shards)>state.stats.gold)throw Error('Insufficient Shards.')
  if(a.group&&q.limits[a.group]===0)throw Error('Selection limit reached.')
  if(a.group&&q.limits[a.group])q.limits[a.group]--
  applyNode(node,chosen);if(t!=='rest'&&t!=='buy')q.done[id]=true
  if(t==='buy'&&a.quantity){q.done[id]=(q.done[id]||0)+1}
  if(revive){state.stats.stamina=state.stats.max;delete state.pact;state.fleet=[]}
 },'Recorded')
 if(state.moves===before&&state.rules.done[id]){
  if(revive)travel(revive.b,revive.k)
  else if(dest)travel(+(dest[1].book||state.b),dest[1].section)
 }
}
function useItem(i){
 let x=state.items[i],u=x.use
 if(!u)return
 let dest=u.find(v=>v[0]==='goto')
 transact(()=>{
  for(let e of u.slice(2))if(Array.isArray(e))applyNode(e)
  if(u[1].ability){state.rules.vars['boost'+u[1].ability]=1;receipt('Boost: '+u[1].ability)}
  if(--x.left<=0)state.items.splice(i,1)
 },'Used '+x.name)
 if(dest)travel(+(dest[1].book||state.b),dest[1].section)
}
// Passages are evaluated in source order. A mandatory check, choice of cost,
// or fight suspends evaluation until a result is available.
function settle(){
 initRules()
 let saved=actions.length
 try{interpret(true)}finally{actions.length=saved}
}
function passage(){return interpret(false)}
function interpret(apply){
 let s=state,q=s.rules,tree=here(),stop=false,last=null,lastFight=null,forced=false,links=0
 const death=s.k===books[s.b].death,block=x=>x?'\n'+x+'\n':''
 const plain=x=>typeof x==='string'?esc(x):x.slice(2).map(plain).join('')
 const children=(k,t)=>k.filter(x=>Array.isArray(x)&&(!t||x[0]===t))
 const raw=JSON.stringify(tree),recover=raw.includes('"staminato"')
 const routes=[]
 function walk(kids,id,shop=false){
  let branch=false,out=false,z=''
  for(let i=0;i<kids.length;i++){
   let x=kids[i],idx=id+'_'+i
   if(typeof x==='string'){if(!stop)z+=esc(x);continue}
   let [t,a,...kk]=x,content=plain(x).trim()
   if(stop){
    if((t==='moneycache'||t==='itemcache')&&forced)z+=block(cacheButton(t,a))
    continue
   }
   if(t==='if'||t==='elseif'||t==='else'){
    let active=q.cond[idx]??((t==='if'||!branch)&&(t==='else'||meets(a)))
    if(apply)q.cond[idx]=active
    branch=t==='if'?active:branch||active
    if(active)z+=walk(kk,idx,shop)
    continue
   }
   if(t==='fightdamage'){
    if(lastFight?.hit&&a.type!=='replace')z+=walk(kk,idx)
    continue
   }
   if(t==='outcome'){
    let val=a.var?value(a.var):last?.x
    if(out||a.range&&!inRange(a.range,val)||a.codeword&&!word(a.codeword)||a.blessing&&!has(s.bless,a.blessing))continue
    out=true
    if(a.flag&&apply)q.flags[a.flag]=true
   }
   if(t==='success'||t==='failure'){
    let ok=a.var?q.vars[a.var]>0:last?.ok
    if(ok==null||ok!==(t==='success'))continue
   }
   if(t==='choice'||t==='goto'||a.section&&['success','failure','outcome'].includes(t)){
    let b=+(a.book||s.b),k=a.section
    if(t==='choice'&&(!meets(a)||a.sail==='t'&&!aboard()))continue
    if(a.sail==='t'&&!aboard())continue
    if(a.price!=null&&!q.flags[a.price])continue
    if(!death&&!s.stats.stamina&&recover&&!a.dead&&k!==books[b]?.death)continue
    if(a.dead==='t'&&s.stats.stamina>0||!death&&s.stats.stamina<=0&&a.dead!=='t'&&k!==books[b]?.death)continue
    if(t==='goto'&&a.hidden==='t')continue
    let target=(b!==s.b?'Book '+b+' · ':'')+k
    if(!books[b]?.parts[k]){z+='<i class="tag">'+(content||target)+' (outside this collection)</i>';continue}
    let follow=()=>travel(b,k,a),label=content||a.codeword||''
    if(t==='goto'){
     let only=a.force!=='f'&&!a.sail&&!a.price
     z+=btn(label?(label+(a.book&&b!==s.b?' [Book '+b+']':'')):'Turn to '+target,follow,only?'link onward':'link')
     if(only){forced=true;stop=true;z+='<span class="stop">.</span>'}
    }else{
     let lead=a.range||(['success','failure'].includes(t)?cap(t):'')
     let inner=walk(kk,idx).trim()||esc(a.codeword||'')
     if(lead)inner='<i class="tag">'+esc(lead)+'</i> '+inner
     if(a.box)inner=inner.replace('□','✓')
     if(inner.includes('<button'))z+=block('<div class="stage">'+inner+btn(target+' ›',follow)+'</div>')
     else z+=block(btn('<span>'+(inner||'Continue')+'</span><span>'+target+' ›</span>',follow,'choice'+(lead?' good':'')))
    }
    links++;continue
   }
   if(t==='return'){
    let last=s.trail.at(-1)
    if(last){z+=btn(content||'Return',()=>travel(...last,{returning:true}),'link');links++}
    else z+=content
    continue
   }
   if(t==='image'){z+=btn(content||esc(a.title),()=>atlas(a.file),'link');continue}
   if(t==='market'){z+=walk(kk,idx,true);continue}
   if(t==='header'){z+=block('<div class="sm">'+esc(cap(a.type||a.header1||'goods'))+'</div>');continue}
   if(t==='itemcache'||t==='moneycache'){z+=block(cacheButton(t,a));continue}
   if(t==='field'){z+=block('<i>'+esc(a.label||a.text)+' · '+(s.values[a.name]||0)+'</i>');continue}
   if(t==='items'){if(apply&&a.group)q.limits[a.group]??=+a.limit;continue}
   if(t==='trade'||shop&&goods.includes(t)){z+=trade(t,a);continue}
   if(t==='sectionview'){z+=btn(content,()=>indexBox(s.b),'link');continue}
   if(t==='fight'){
    let f=q.battles[idx];lastFight=f
    if(s.stats.stamina<=0&&!f)continue
    let left=f?.hp??a.stamina,most=f?.max||a.stamina,bar=(n,of,you)=>'<div class="bar'+(you?' you':'')+'"><i style="width:'+Math.max(0,Math.min(100,n/of*100||(f?0:100)))+'%"></i></div>'
    let h='<h3>'+esc(a.name)+'</h3><div class="odds">Combat '+esc(a.combat)+', Defence '+esc(a.defence)+'</div><div class="vital"><span>Foe</span>'+bar(left,most)+'<b>'+esc(left)+'</b></div><div class="vital"><span>You</span>'+bar(s.stats.stamina,s.stats.max,true)+'<b>'+s.stats.stamina+'</b></div>'
    if(f?.history.length)h+='<div class="blows">'+f.history.slice(-2).map(y=>{let who=y.t.split(' · ')[0],d=+(/(\d+) damage/.exec(y.t)?.[1]||0);return '<div class="blow">'+esc(who==='You'?'You roll':who+' rolls')+faces(y.dice)+'<b>'+(d?d+' damage':'Miss')+'</b></div>'}).join('')+'</div>'
    if(!f?.end){
     h+='<div class="flex mt">'+btn(icon('combat')+' Fight round',()=>fightStep(x,idx),'action')+btn('Auto fight',()=>fightStep(x,idx,true))+'</div>'
     stop=true
     const flee=o=>{if(!Array.isArray(o))return;if(o[0]==='choice'&&o[1].flee==='t')h+=btn(plain(o),()=>travel(+(o[1].book||s.b),o[1].section),'chip mt');else o.slice(2).forEach(flee)}
     flee(tree)
    }else h+='<div class="verdict">'+(f.won?'Victory':s.stats.stamina?'Wounded':'Defeat')+'</div>'
    z+=block('<div class="stage fight">'+h+'</div>');continue
   }
   if(diceTags.includes(t)){
    let r=q.rolls[idx],ab=a.ability,dc=value(a.level)
    let label=t==='difficulty'?cap(ab)+' · beat '+dc:t==='rankcheck'?'Test rank '+s.stats.rank:t==='training'?'Train '+(ab||'a skill'):'Roll '+(a.dice||2)+'d6'
    if(!r){
     last=null;z+=(content?content+' ':'')+btn(icon('die')+' '+esc(label),()=>playRoll(idx,x),'action')
     if(a.force!=='f')stop=true
    }else{
     last=r
     z+=(content||esc(label))+block(resultLine(r))
     if(r.pending){
      z+=btn('Spend blessing to reroll',()=>chooseRoll(idx,x,true))+btn('Keep failure',()=>chooseRoll(idx,x,false));stop=true;continue
     }
     if(apply&&!q.done[idx]){
      if(a.var)q.vars[a.var]=t==='difficulty'?r.x-r.dc:r.x
      if(a.flag)q.flags[a.flag]=true
      if(t==='training'&&r.ok)delta(r.ab,1)
      q.done[idx]=true
     }
    }
    continue
   }
   if(['adjust','desc','effect','include','exclude'].includes(t))continue
   if(t==='resurrection'&&!a.section){z+=content;continue}
   if(t==='group'&&children(kk).some(y=>diceTags.includes(y[0])||y[0]==='fight')){
    z+=walk(kk,idx);continue
   }
   if(t==='price'&&a.flag){z+=btn(content||a.shards+' Shards',()=>transact(()=>{pay(value(a.shards));q.flags[a.flag]=true;q.done[idx]=true}),'act',q.done[idx]?'disabled':'');continue}
   if(t==='group'||goods.includes(t)||['tick','lose','gain','rest','transfer','adjustmoney','buy','sell','set','extrachoice','resurrection',...downs].includes(t)){
    let hidden=a.hidden==='t'||t==='set',food=goods.includes(t)
    let label=t==='group'?plain(children(kk,'text')[0]||x).trim():content
    if(!label&&!hidden){
     if(t==='lose'&&a.item)label=esc(a.item)
     else if(food)label=esc(itemName(item(t,a)))
     else if(a.shards)label=esc(a.shards==='*'?'all Shards':value(a.shards)+' Shards')
     else if(t==='tick'&&!a.codeword)label='tick the box'
     else if(t==='rest')label='Rest'
     else label=esc(a.text||a.codeword||a.god||a.title||a.blessing||a.item||a.name||'')
    }
    if(t==='group'&&!children(kk,'text').length){z+=walk(kk,idx);continue}
    let choose=a.ability==='?'||a.item==='?'&&a.using!=='t'&&!a.tags&&t==='lose'
    let optional=(['buy','sell','group','rest','resurrection'].includes(t)||food)&&a.force!=='t'&&!a.replace||a.force==='f'||a.price!=null||a.flag&&!q.flags[a.flag]
    let done=q.done[idx]
    if(!done&&apply&&!choose&&(!optional||hidden)&&t!=='sell'){
     try{applyNode(x);q.done[idx]=done=true}catch{optional=true}
    }
    if(hidden)continue
    if(done&&!(t==='buy'&&a.quantity&&done<+a.quantity)){
     if(label)z+=label+(t==='set'?'':'<span class="check"> ✓</span>')
    }else{
     if(t==='group'&&children(kk,'resurrection').some(y=>!y[1].section)&&!s.pact){z+=label;continue}
     if(t==='resurrection')label=esc(a.text||'Arrange resurrection')
     if(t==='buy'&&a.crew)label=esc('Upgrade to '+a.crew+' · '+a.shards+' Shards')
     if(a.group&&q.limits[a.group]===0){z+=label;continue}
     if(a.price!=null&&q.flags[a.price]){z+=label;continue}
     if(a.flag&&!q.flags[a.flag]){z+=label;continue}
     if(choose&&!optional)stop=true
     z+=btn(label||'Choose',()=>runEffect(x,idx),'act')
    }
    continue
   }
   let body=walk(kk,idx,shop)
   if(['b','i'].includes(t)&&!body.includes('\n'))body='<'+t+'>'+body+'</'+t+'>'
   if(['p','P','outcome','failure','success'].includes(t))body=block(body)
   z+=body
  }
  return z
 }
 function cacheButton(t,a){return btn(esc(a.text||'Storage')+' · '+vault(a.name).gold+' Shards',()=>storage(a,t==='itemcache'),'chip mt')}
 let html=walk(tree.slice(2),'n')
 if(forced)for(let v of tree.slice(2))if(['itemcache','moneycache'].includes(v[0])&&!html.includes('data-cache')&&!html.includes(esc(v[1].text||'Storage')))html+=block(cacheButton(v[0],v[1]))
 if(!stop)for(let e of Object.values(s.extra))if(e.atsection===s.k&&+e.atbook===s.b||e.tag&&e.tag===tree[1].tag)html+=block(btn(esc(e.text||'Special route')+' › '+esc(e.section),()=>travel(+(e.book||s.b),e.section),'choice'))
 if(death)html+=block(btn('Return to library',()=>go('home'),'chip'))
 if(!links&&!stop&&!death&&raw.includes('"resurrection"')&&!raw.includes('"return"'))html+=block(btn('Resolve death',()=>travel(s.b,books[s.b].death),'action mt'))
 else if(!links&&!stop&&!death&&/start afresh|adventure ends here/i.test(html))html+=block(btn('Return to library',()=>go('home'),'chip mt'))
 else if(!links&&!stop&&!death&&s.trail.length)html+=block(btn('Retrace your path',()=>travel(...s.trail.at(-1),{returning:true}),'chip'))
 if(apply)return
 let first=true
 let text=html.split('\n').map(x=>x.trim()).filter(x=>x&&!/^[.,:;!?]+$/.test(x)).map(x=>{
  if(/^<(div|button[^>]*class="choice)/.test(x))return x
  let f=first&&/^[A-Za-z]/.test(x)&&x.length>95;first=false
  return '<p'+(f?' class="first"':'')+'>'+x+'</p>'
 }).join('')
 return text+(q.receipts.length?'<div class="ledger"><small>What changed</small>'+q.receipts.map(esc).join(', ')+'</div>':'')
}
