// Only the shipped campaign has these encounter rules. Custom tables are normalized at runtime.
'use strict'
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const file = process.argv[2] || path.join(__dirname, '../current/adventure-editor/adventure-levels.tsv')
const chapters = [
  // First slot, scene, weather, chapter enemies, optional original enemies
  [6002, 5, 6, [107,108,109], [5,6,7,20,23]],
  [51,   0, 1, [100,105,106,111], [3,5,6,7,12,13,18,23]],
  [7001, 1, 4, [101,104,113], [5,6,7,8,23]],
  [8001, 2, 2, [102,103,112,114], [3,5,6,7,11,14,16,21,23]],
  [9001, 3, 3, [116], [6,14,16,23]],
  [10001,4, 5, [115,119,120], []]
]
// The guide, ghouls and bats enter via other zombies.
const bosses = new Map([[109,[6006,11,12,13]], [105,[55,30]], [104,[7005,30]],
  [112,[8005,30]], [116,[9005,10]], [119,[10005,20]]])
const lines = fs.readFileSync(file,'utf8').trimEnd().split(/\r?\n/)
assert.equal(lines.shift(), 'PVZ-ADVENTURE 2')
let waves = 0, entries = 0
const appearances = new Map()
for (const [index,[first,scene,weather,special,original]] of chapters.entries()) {
  const allowed = new Set([0,1,2,4,...special,...original])
  for (let stage=1; stage<=5; ++stage) {
    const name = (index+6)+'-'+stage
    const header = lines.shift().split('\t')
    const id = first+stage-1
    assert.equal(header[0], index===1?'mod':'level', name)
    assert.equal(+header[1], id, name)
    assert.equal(+header[3], scene, name)
    const count = +header[8]
    assert.ok(count>=8 && count<=100, name)
    assert.equal(+header[9], Math.min(10,count), name)
    for (let i=1; i<=count; ++i) {
      const where = name+' wave '+i
      const [tag,n,...row] = lines.shift().split('\t')
      const ids = row.map(Number)
      assert.equal(tag,'wave',where)
      assert.ok(ids.length===+n && +n>=1 && +n<=50,where)
      assert.equal(ids.filter(z=>z===1).length, +(i%header[9]===0 && !ids.includes(119)),where)
      for (const z of ids) {
        assert.ok(allowed.has(z),where+' unexpected zombie '+z)
        if (z>=100) {
          if (!appearances.has(z)) appearances.set(z,[])
          appearances.get(z).push([id,i])
        }
        if (z===109 || z===119) assert.deepEqual(ids,[z],where)
        if ([104,105,112].includes(z)) assert.deepEqual(ids,[1,z],where)
        if (z===116) assert.ok(ids.filter(v=>v===0).length>=4,where)
        if (z===102) assert.equal(ids.filter(v=>v!==0).length,1,where)
      }
      waves++
      entries+=ids.length
    }
    const board = lines.shift().split('\t')
    assert.equal(board[0],'board',name)
    assert.equal(+board[1],weather,name)
    while (lines[0]?.startsWith('tile\t')) lines.shift()
  }
  for (const z of special) assert.ok(appearances.has(z),'missing zombie '+z)
}
assert.equal(lines.length,0)
for (const [z,[id,...positions]] of bosses)
  assert.deepEqual(appearances.get(z),positions.map(i=>[id,i]),'boss '+z)
console.log('OK: 30 levels, '+waves+' waves, '+entries+' entries, '+appearances.size+' directly scheduled seasonal enemies')
