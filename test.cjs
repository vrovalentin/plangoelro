// Run the same puzzle logic as the self-contained page without a browser.
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const html = fs.readFileSync(__dirname + '/index.html', 'utf8')
const engine = html.slice(html.indexOf('const areas='), html.indexOf('function layout()'))
const geography = html.slice(html.indexOf('const reports='),html.indexOf('function atlasArt('))
const career = html.slice(html.indexOf('const ranks='),html.indexOf('function starShape('))
const checked = vm.runInNewContext(engine + geography + career + '\n;(' + check.toString() + ')()', {assert, console, saved:{}, project:false, freeNet:false, campaign48:false})
assert.equal(checked,24)

function check() {
  assert.deepEqual(Array.from(goals.slice(0,12)).join(','), '1,2,2,4,4,4,2,5,4,5,6,8')
  assert.equal(areas.length, 24)
  assert.equal(sites.length, areas.length)
  assert.equal(new Set(reports).size, areas.length)
  assert.equal(totals().total,85)
  assert.equal(totals().homes,0)
  assert.equal(slogans.length, 6)
  saved.records={0:1,4:2,8:1,12:3}
  assert.equal(completed(0),1)
  assert.equal(ranks[Math.floor(totals().done/4)],'Инженер участка')
  saved.records={}
  for(let i=0;i<areas.length;i++){
    assert(cells[i].length && !cells[i].includes('NaN'))
    saved.records ??= {}
    saved.records[i]=goals[i]+1
    assert.equal(totals().done,i+1)
    assert.equal(era(),Math.min(2,Math.floor((i+1)/8)))
    assert.equal(completed(Math.floor(i/4)),i%4+1)
    assert.equal(totals().stars,i)
    saved.records[i]=goals[i]
    assert.equal(totals().stars,i+1)
  }
  assert.equal(totals().homes,85)
  for (index = 0; index < areas.length; index++) {
    links = initial(index)
    columns = links.length - 1
    n = links[0].length
    rows = links.map((p,c) => p.map((_,j) => [c,j]))
    const target = goals[index]
    assert(target > 0)
    for (let step = 0; step < target; step++) {
      assert(grid().lit < n)
      const [c,a,b] = nextMove()
      assert(legal(index,a,b))
      const before = keyOf(links)
      change(links,c,a,b,joint(c))
      assert.equal(plan(index,links).steps, target-step-1)
      change(links,c,a,b,joint(c))
      assert.equal(keyOf(links),before)
      change(links,c,a,b,joint(c))
    }
    assert.equal(grid().lit,n)
    assert.equal(grid().faults.length,0)
  }
  // All components are reversible. Every legal edge changes distance by at most one.
  for (const [tag,table] of routes) {
    const [size,count,near] = tag.split(':')
    const permutations = Number(size)===3 ? 6 : 24
    assert.equal(table.size,permutations ** Number(count))
    for (const [key,entry] of table) {
      const part = key.split('/').map(s=>[...s].map(Number))
      for (let c=0;c<count;c++) for(let a=0;a<size;a++) for(let b=a+1;b<size;b++){
        if(near==='true' && b!==a+1) continue
        change(part,c,a,b,c+1<count)
        const d=table.get(keyOf(part)).steps
        assert(Math.abs(d-entry.steps)<=1)
        if(c===entry.c && a===entry.a && b===entry.b) assert.equal(d,entry.steps-1)
        change(part,c,a,b,c+1<count)
      }
    }
  }
  console.log('OK:',areas.length,'districts,',routes.size,'routing tables')
  return areas.length
}
