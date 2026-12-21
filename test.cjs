// Run the same puzzle logic as the self-contained page without a browser.
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const html = fs.readFileSync(__dirname + '/index.html', 'utf8')
const engine = html.slice(html.indexOf('const areas='), html.indexOf('function layout()'))
vm.runInNewContext(engine + '\n(' + check.toString() + ')()', {assert, console})

function check() {
  assert.deepEqual(Array.from(goals.slice(0,12)).join(','), '1,2,2,4,4,4,2,5,4,5,6,8')
  assert.equal(areas.length, 24)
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
}
