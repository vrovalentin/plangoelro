const assert=require('node:assert/strict')
const html=require('node:fs').readFileSync(__dirname+'/index.html','utf8')
const engine=html.slice(html.indexOf('const netCount='),html.indexOf('let web,positions'))
require('node:vm').runInNewContext(engine+'\n'+needs.toString()+'\n;('+check.toString()+')()', {assert,console})

// Для устранения каждой исходной аварии нужно передвинуть хотя бы
// один из её концов или задетую опору. Проверяем нижнюю границу.
function needs(net,p,limit){
 const sets=netState(net,p).faults.map(([q,k,l])=>[...net.edges[k],...(l<0?[p.indexOf(q)]:net.edges[l])].filter(j=>j>=net.locks&&j<net.count))
 function covers(left,n){
  if(!left.length)return true
  if(!n)return false
  return left[0].some(a=>covers(left.filter(f=>!f.includes(a)),n-1))
 }
 return !covers(sets.sort((a,b)=>a.length-b.length),limit-1)
}

function check(){
 let previous=0,homes48=0
 assert.equal(journey.length,48)
 journey.forEach((_,i)=>{
  const net=journeyDistrict(i)
  const {homes,steps,pads,locks,count,guard,edges}=net
  const p=net.points.slice(),initial=netState(net,p)
  assert.equal(net.id,i)
  assert.equal(homes.length,2+Math.floor(i/8))
  homes48+=homes.length
  assert.equal(guard!=null,i>=32)
  assert.equal(pads.length>0,i>=8)
  assert(initial.faults.length>=previous&&initial.faults.length>0)
  previous=initial.faults.length
  assert(needs(net,p,[1,2,3,4,6,6][Math.floor(i/8)]))
  const conflicts=initial.faults.map(([q,k,l])=>
   [...edges[k],...(l<0?[p.indexOf(q)]:edges[l])].filter(j=>j>=locks&&j<count))
  assert(conflicts.some(g=>g.length&&g.every(j=>!pads.includes(j))))
  if(pads.length)assert(conflicts.some(g=>g.length&&g.every(j=>pads.includes(j))))
  if(guard!=null){
   assert(homes.includes(guard)&&initial.power.has(guard))
   assert(steps.some(([j,x,y])=>{
    const v=p.slice()
    if(y==null)exchange(v,j,x)
    else v[j]=net.goal[j]
    const s=netState(net,v)
    return s.faults.length<initial.faults.length&&!s.power.has(guard)
   }))
  }
  for(const [j,x,y] of steps.slice().reverse()){
   assert(j>=locks&&j<count)
   if(y==null){
    assert(pads.includes(j)&&pads.includes(x)&&x>=locks&&x<count)
    exchange(p,j,x)
   }else{
    assert(!pads.includes(j)&&onLand(net.goal[j],net)&&onLand(p[j],net))
    assert(p.every((q,k)=>j===k||netDistance(net.goal[j],q)>=(k<count?63:80)))
    p[j]=net.goal[j]
   }
   if(guard!=null)assert(netState(net,p).power.has(guard))
  }
  assert.deepEqual(p,net.goal)
  const end=netState(net,p)
  assert.equal(end.faults.length,0)
  assert.equal(end.lit,homes.length)
 })
 assert.equal(homes48,216)
 console.log('Кампания из 48 районов проверена, подключено 216 посёлков.')
 const counts=[]
 for(let i=0;i<24;i++){
  const original=makeNet(i,false),net=makeNet(i),p=net.points.slice()
  const {pads,edges,locks,count}=net
  assert.equal(net.homes.length,5+Math.floor(i/8))
  assert.equal(net.homes.length,netHomeCount(i))
  for(const [side,j] of net.homes.slice(-2).entries()){
   assert(side===0?net.goal[j][1]<0:net.goal[j][1]>700)
   assert.equal(edges.filter(e=>e.includes(j)).length,1)
   assert.deepEqual(p[j],net.goal[j])
  }
  assert.equal(new Set(pads).size,pads.length)
  assert(pads.every(j=>j>=locks&&j<count&&!net.moved.includes(j)))
  // У каждой партии есть две независимые аварии. Для одной все
  // изменяемые концы на площадках, для другой все на свободной земле.
  const groups=netState(net,p).faults.map(([q,k,l])=>
   [...edges[k],...(l<0?[p.indexOf(q)]:edges[l])].filter(j=>j>=locks&&j<count))
  for(const pad of [true,false]){
   assert(groups.some(g=>g.length&&g.every(j=>pads.includes(j)===pad)), 'Необязательная механика в районе '+(i+1))
  }
  counts.push(groups.length)
  for(let k=swapPlan(i)-1;k>=0;k--)exchange(p,pads[k],pads[k+1])
  assert.deepEqual(p,original.points)
  assert.equal(net.count,netCount(i))
  assert.equal(net.moved.length,netPlan(i))
  assert(needs(net,p,4+Math.floor(i/5)), 'Слишком простой район '+(i+1))
  for(const j of net.moved){
   assert(j>=net.locks&&j<net.count)
   assert(onLand(p[j],net)&&onLand(net.goal[j],net))
   assert(p.every((q,k)=>j===k||netDistance(net.goal[j],q)>=(k<net.count?63:80)))
   p[j]=net.goal[j]
  }
  const {power,faults}=netState(net,p)
  assert.equal(faults.length,0)
  assert.equal(power.size,p.length)
  const live=liveDistrict(i),v=live.points.slice()
  const initial=netState(live,v)
  assert(initial.power.has(live.guard))
  assert(supplyPath(live,initial.bad).size>0)
  // Хотя бы один ход сокращает число аварий, но отключает посёлок.
  assert(live.steps.some(([j,x,y])=>{
   const trial=v.slice()
   if(y==null)exchange(trial,j,x)
   else trial[j]=live.goal[j]
   const s=netState(live,trial)
   return s.faults.length<initial.faults.length&&!s.power.has(live.guard)
  }), 'Порядок ходов в районе '+(i+1))
  const affected=initial.faults.map(([q,k,l])=>
   [...live.edges[k],...(l<0?[v.indexOf(q)]:live.edges[l])].filter(j=>j>=locks&&j<count))
  for(const pad of [true,false])assert(affected.some(g=>g.length&&g.every(j=>live.pads.includes(j)===pad)))
  for(const [j,x,y] of live.steps.slice().reverse()){
   assert(j>=locks&&j<count)
   assert(maintainsPower(live,v,j,live.goal[j],y==null?x:null))
   if(y==null){
    assert(live.pads.includes(j)&&live.pads.includes(x)&&x>=locks&&x<count)
    exchange(v,j,x)
   }else{
    assert(!live.pads.includes(j)&&onLand(v[j],live))
    assert(v.every((q,k)=>j===k||netDistance(live.goal[j],q)>=(k<count?63:80)))
    v[j]=live.goal[j]
   }
  }
  assert.deepEqual(v,live.goal)
  assert.equal(netState(live,v).lit,netHomeCount(i))
 }
 console.log('Проверены 24 района с защитой посёлка и 24 обычных. Аварии обычного режима:',counts.join(', '))
}
