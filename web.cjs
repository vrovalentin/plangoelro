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
 const counts=[]
 for(let i=0;i<24;i++){
  const original=makeNet(i,false),net=makeNet(i),p=net.points.slice()
  const {pads,edges,locks,count}=net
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
 }
 console.log('Проверены 24 района. Аварии на старте:',counts.join(', '))
}
