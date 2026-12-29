'use strict'

const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { inspect } = require('./check.cjs')
const handoff = readFileSync(join(__dirname, 'handoff.md'), 'utf8')
const base = require('./snapshot.json')
const time = Date.parse(base.at)
const variants = [
  ['Approval pending', {}],
  ['New remote commit', { remote: { ...base.remote, head: '2'.repeat(40) } }],
  ['Same number, wrong repository', { remote: { ...base.remote, repo: 'example/stationery' } }],
  ['Checks completed', { checks: { rollup: 'passed', actions: 'passed' } }],
  ['Merged on the host', { remote: { ...base.remote, state: 'merged' }, checks: { rollup: 'passed', actions: 'passed' } }]
]
for (const [name, changes] of variants) {
  const result = inspect(handoff, { ...base, ...changes }, time)
  console.log(name, '→', result.state, '·', result.next)
}
console.log('Fictional replay at', base.at, '· no files or remote state changed.')
