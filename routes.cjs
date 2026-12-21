// Offline surveyor. node routes.cjs --generate creates a deterministic set of boards.
// node routes.cjs verifies the campaign stored in index.html.
const fs=require('node:fs'),assert=require('node:assert/strict')
let seed=31971
function rnd(n){seed=seed*16807%2147483647;return Math.floor(seed/2147483647*n)}
function solve({size:N,pairs,rock,bridges},extra=10,verify=false){
 const cells=N*N,bit=Array.from({length:2*cells},(_,i)=>1n<<BigInt(i))
 const bridge=new Set(bridges),avoid=new Set(rock.concat(...pairs))
 let work=0
 const graphs=pairs.map(line=>{
  const [a,b,via]=line,allowed=i=>!avoid.has(i)||line.includes(i)
  const edges=Array.from({length:cells},(_,i)=>{
   let out=[]
   if(!allowed(i)||bridge.has(i))return out
   for(let d of [1,-1,N,-N]){
    let path=[],mask=0n,j=i
    do{
     if((d===1&&j%N===N-1)||(d===-1&&j%N===0))break
     j+=d
     if(j<0||j>=cells||!allowed(j))break
     path.push(j)
     mask|=bit[j+(bridge.has(j)&&Math.abs(d)===N?cells:0)]
     if(!bridge.has(j))out.push({j,path,mask})
    }while(bridge.has(j))
   }
   return out
  })
  // Relaxation with weighted straight-through bridge edges.
  function distances(goal){
   let q=[goal],dist=Array(cells).fill(Infinity);dist[goal]=0
   for(let i of q)for(let {j,path} of edges[i])if(dist[i]+path.length<dist[j]){
    dist[j]=dist[i]+path.length;q.push(j)
   }
   return dist
  }
  const end=distances(b),stage=via==null?null:distances(via)
  const estimate=(i,visited)=>visited?end[i]:stage[i]+end[via]
  let lower=estimate(a,!stage)
  function enumerate(max){
   let ways=[]
   function walk(i,path,used,visited){
    if(++work>150000)throw 'skip'
    if(i===b){if(visited)ways.push({path,used,cost:path.length-1-lower});return}
    for(let e of edges[i]){
     if(used&e.mask||e.path.some(k=>path.includes(k)))continue
     let passed=visited||e.j===via
     if(path.length-1+e.path.length+estimate(e.j,passed)<=max)walk(e.j,path.concat(e.path),used|e.mask,passed)
    }
   }
   walk(a,[a],bit[a],!stage)
   return ways
  }
  return {lower,enumerate}
 })
 let lower=graphs.reduce((x,g)=>x+g.lower,0)
 if(!isFinite(lower))return
 for(let e=0;e<=extra;e+=2){
  let ways=graphs.map(g=>g.enumerate(g.lower+e))
  if(ways.some(w=>!w.length))continue
  let order=pairs.map((_,i)=>i).sort((a,b)=>ways[a].length-ways[b].length)
  let count=0,answer,selection=[]
  function search(k,used,left){
   if(k===order.length){count++;answer=selection.slice();return}
   let i=order[k]
   for(let v of ways[i]){
    if(++work>350000)throw 'skip'
    if(v.cost>left||used&v.used)continue
    selection[i]=v.path;search(k+1,used|v.used,left-v.cost)
    if(count>24)return
   }
  }
  search(0,0n,e)
  if(count){
   const result={answer,count,plan:lower+e,extra:e,work,choices:ways.map(w=>w.length)}
   if(verify)result.detour=e-ways.reduce((s,paths)=>s+Math.min(...paths.map(p=>p.cost)),0)
   return result
  }
 }
}
function candidate(k){
 let size=[5,6,6,6,6,6,7,7,7,7,7,8,7,7,8,8,8,8,8,9,9,9,9,9][k]
 let count=[3,3,3,4,3,4,4,4,4,4,5,5,4,4,4,5,5,5,5,5,5,5,6,6][k]
 let cells=Array.from({length:size**2},(_,i)=>i)
 const pick=(ok=()=>true)=>{let a=cells.filter(ok);if(!a.length)throw 'skip';return cells.splice(cells.indexOf(a[rnd(a.length)]),1)[0]}
 const d=(a,b)=>Math.abs(a%size-b%size)+Math.abs(Math.floor(a/size)-Math.floor(b/size))
 let bridges=Array.from({length:k<12?0:1},()=>pick(i=>i>=size&&i<size*(size-1)&&i%size&&i%size!==size-1&&cells.filter(j=>d(i,j)===1).length===4))
 let pairs=Array.from({length:count},()=>{
  let a=pick(),b=pick(j=>d(a,j)>=3&&d(a,j)<=size+2)
  return [a,b]
 })
 let via=k<4||k===12?0:k<8||k<16&&k>=12?1:2
 for(let i=0;i<via;i++){
  const [a,b]=pairs[i]
  pairs[i].push(pick(x=>d(x,a)>=2&&d(x,b)>=2&&d(x,a)+d(x,b)<=d(a,b)+4))
 }
 let rock=Array.from({length:1+rnd(size-2)},()=>pick(i=>bridges.every(j=>d(i,j)>1)))
 return {size,pairs,rock,bridges}
}
function generate(){
 let list=[]
 for(let k=0;k<24;k++){
  let best=-1,board
  for(let attempt=0;attempt<10000;attempt++){
   try{
    let v=candidate(k),s=solve(v,k<4?4:k<12?6:8)
    if(!s)continue
    let overlap=v.bridges.filter(b=>s.answer.filter(p=>p.includes(b)).length===2).length
    if(overlap<v.bridges.length)continue
    let target=k<1?0:k<3?2:k<8?4:k<17?6:8
    const score=4*Math.min(s.extra,target)-Math.abs(target-s.extra)*3+Math.log(s.work)*.55+12*s.plan/v.size**2-Math.log(s.count)*2
    if(score>best){best=score;board={...v,...s}}
    if(attempt>(k<18?380:800)&&board)break
   }catch(e){if(e!=='skip')throw e}
  }
  if(!board)throw Error('none '+k)
  list.push(board);console.log(k+1,board.plan,board.extra,board.count,board.choices)
 }
 return list
}
if(process.argv.includes('--generate')){
 let boards=generate()
 fs.writeFileSync(__dirname+'/survey.json',JSON.stringify(boards))
}else{
 const html=fs.readFileSync(__dirname+'/index.html','utf8')
 const levels=JSON.parse(html.split('const surveys=')[1].split('\n')[0])
 assert.equal(levels.length,24)
 let detours=[]
 for(let l of levels){
  let s=solve(l,l.extra,true)
  assert.equal(s.plan,l.plan);assert.deepEqual(s.answer,l.answer)
  detours.push(s.detour)
  const occupied=new Set(l.rock)
  for(let [id,path] of l.answer.entries()){
   const [a,b,via]=l.pairs[id]
   assert.equal(path[0],a);assert.equal(path.at(-1),b)
   assert(via==null||path.includes(via))
   assert.equal(new Set(path).size,path.length)
   path.forEach((cell,j)=>{
    let delta=cell-path[j-1]
    if(j)assert(Math.abs(delta)===l.size||Math.abs(delta)===1&&Math.floor(cell/l.size)===Math.floor(path[j-1]/l.size))
    let key=cell
    if(l.bridges.includes(cell)){
     assert.equal(path[j+1]-cell,delta)
     if(Math.abs(delta)>1)key+=l.size**2
    }
    assert(!occupied.has(key));occupied.add(key)
   })
  }
 }
 console.log('Forced extra sections by district:',detours.join(', '))
 console.log('Verified all 24 optimal routes')
}
