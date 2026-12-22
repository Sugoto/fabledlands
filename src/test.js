let total=0,errors=[],unstable=[],empty=[],loose=[],invalid=[],deferred=[],rawActions=[]
function open(b,k){state.b=b;state.k=''+k;state.visits[pos()]=1;delete state.rules;state.scene={};actions=[];settle();return passage()}
function seed(){vol=1;pick=0;state=null;start();return clone(state)}
let basic=seed(),rich=clone(basic);rich.stats.gold=4500;rich.stats.stamina=rich.stats.max=30;rich.stats.rank=5
for(let i=1;i<=6;i++)for(let k in books[i].parts){
 total++
 for(let init of [basic,rich])try{
  state=clone(init);let h=open(i,k)
  let before=JSON.stringify(state);settle();if(JSON.stringify(state)!==before)unstable.push(pos())
  if(!h.trim())empty.push(pos())
  if(/undefined|NaN|\[object|\{[a-z]/.test(h))invalid.push(pos())
  if(!h.includes('<button')&&init===basic)loose.push(pos())
  if(/<button[^>]*>(?:(?!<\/button>)[^])*?<button/.test(h))rawActions.push(pos())
 }catch(e){errors.push([i,k,e.message])}
}
for(let [k,v] of Object.entries({errors,unstable,empty,loose,invalid,rawActions}))console.log(total,k,v.length,v.slice(0,12))
assert.equal(total,4369)
assert.deepEqual([...invalid,...rawActions,...errors,...empty,...unstable],[])
function tap(label,html=B.innerHTML){let h=[...html.matchAll(/<button [^>]*data-a="(\d+)"[^>]*>([\s\S]*?)<\/button>/g)].find(m=>m[2].includes(label));assert(h,'Missing '+label+' at '+pos());actions[+h[1]]()}
function jump(b,n,init=rich){state=clone(init);undo=[];open(b,n);draw()}
let rand=Math.random
Math.random=()=>0
jump(1,1,basic);tap('Turn to 20');tap('Head into the nearby forest');tap('Scouting · beat');assert(!B.innerHTML.includes('630 ›'));tap('36 ›');assert.equal(state.stats.stamina,5)
draw();settle();assert.equal(state.stats.stamina,5);tap('Turn to 128');tap('Turn to 195');assert(word('Aspen'));tap('181 ›');tap('Each day');assert.equal(state.stats.stamina,6);assert.equal(state.stats.gold,15)
revert();assert.equal(state.stats.gold,16);assert.equal(state.stats.stamina,5)
Math.random=()=>0.999
jump(1,257,basic);tap('Scouting · beat');tap('630 ›');tap('237 ›');tap('Charisma · beat');assert.equal(Object.values(state.rules.rolls)[0].x,17)
jump(1,14);assert.equal(state.stats.stamina,25);tap('Auto fight');assert(Object.values(state.rules.battles)[0].won);tap('476');assert.equal(pos(),'1:476')
jump(1,452);tap('Buy 50');assert.equal(state.stats.gold,4450);assert.equal(state.items.length,4);tap('Sell 45');assert.equal(state.stats.gold,4495)
jump(1,10);assert.equal(state.ticks[pos()],1);tap('tick the box by the town house');assert(word('1.10.1'));assert.equal(state.stats.gold,4300);tap('300 ›');assert.equal(pos(),'1:300');tap('Roll 2d6');assert(!state.lock['1.300'])
jump(1,10);tap('405 ›');tap('605 ›');assert(!B.innerHTML.includes('100 ›'));tap('Money banked');$('cash').value=100;tap('Deposit',D.innerHTML);assert.equal(state.stats.gold,4400);$('cash').value=100;tap('Withdraw',D.innerHTML);assert.equal(state.stats.gold,4490)
jump(1,555);tap('Buy 250');assert.equal(vessel().type,'barque');tap('Buy 190');assert.equal(room(),0);tap('Sell 170');assert.equal(room(),1)
jump(1,618);tap('write Lacuna');assert.equal(state.stats.gold,4470);travel(1,52);tap('Cross off the money');assert.equal(state.stats.gold,4460);assert(has(state.bless,'scouting'))
jump(1,122);travel(1,10);tap('Enter the sewers');assert.equal(pos(),'1:460')
jump(4,100);tap('Book 2');assert.equal(state.b,2)
Math.random=rand
console.log('Adventure scenarios OK')
