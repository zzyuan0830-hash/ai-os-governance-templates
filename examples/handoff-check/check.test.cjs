'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const { join } = require('node:path')
const { readFileSync, existsSync } = require('node:fs')
const { spawnSync } = require('node:child_process')
const { inspect, digest, sections } = require('./check.cjs')
const card = readFileSync(join(__dirname, 'handoff.md'), 'utf8')
const fixture = require('./snapshot.json')
const t = Date.parse(fixture.at)
const fresh = { ...fixture, checks: { rollup: 'passed', actions: 'passed' } }
const changed = 'f'.repeat(40)
const review = (changes, time = t) => inspect(card, { ...fresh, ...changes }, time)

const template = join(__dirname, '../../templates/HANDOFF_TEMPLATE.md')
if (existsSync(template)) {
  test('the example and checker match the repository handoff template', () => {
    const headings = text => text.match(/^## .+$/gm)
    const source = readFileSync(template, 'utf8').replace(/\r\n/g, '\n')
    assert.deepEqual(headings(card), headings(source))
    assert.equal(sections(source).complete, false)
    const filled = source.replace(/^## .+$/gm, heading => heading + '\nExample.')
    assert.equal(sections(filled).complete, true)
  })
}

test('a finished worker cannot approve a workflow', () => {
  assert.equal(inspect(card, fixture, t).next, 'wait_for_approval')
  assert.deepEqual(review({}), { state: 'open', next: 'human_review', issues: [], missing: [] })
})

for (const [key, value] of [['repo', 'example/other'], ['headRepo', 'example/fork'], ['pr', 9], ['branch', 'other']]) {
  test('different ' + key + ' blocks a false merge claim', () => {
    const result = review({ remote: { ...fresh.remote, [key]: value, state: 'merged' } })
    assert.equal(result.state, 'unknown')
    assert.equal(result.next, 'different_target')
  })
}

test('a moved head, dirty worktree and old validation are distinct', () => {
  assert.equal(review({ remote: { ...fresh.remote, head: changed } }).next, 'head_changed')
  assert.equal(review({ validation: { head: changed, outcome: 'passed' } }).next, 'retest')
  for (const tree of ['unknown', 'dirty']) assert.equal(review({ tree }).next, 'check_local_tree')
})

test('an old card or missing section cannot be silently reused', () => {
  const edit = card.replace(/## Risks[\s\S]*/, '## Risks\n\n<!-- TODO -->')
  assert.equal(inspect(edit, fresh, t).next, 'handoff_changed')
  const result = inspect(edit, { ...fresh, handoffSha256: digest(edit) }, t)
  assert.equal(result.next, 'complete_handoff')
  assert.deepEqual(result.missing, ['Risks'])
})

test('CRLF, duplicates, ordering, quotes and fenced examples', () => {
  assert.equal(inspect(card.replace(/\n/g, '\r\n'), fresh, t).next, 'human_review')
  assert.equal(sections(card + '\n## State\nOK').complete, false)
  assert.equal(sections(card.replace('## State', '## Risks')).complete, false)
  assert.equal(sections('~~~\n' + card + '\n~~~').complete, false)
  assert.equal(sections(card + '\n~~~\nunclosed').complete, false)
  assert.equal(sections(card.replace(/## Risks[\s\S]*/, '## Risks\n> text')).complete, false)
})

test('indented code cannot fill a handoff even when its digest matches', () => {
  const headings = card.match(/^## .+$/gm)
  for (const indent of ['    ', '\t', ' \t', '   \t', '     ']) {
    const text = headings.map(title => title + '\n\n' + indent + 'example code only').join('\n\n')
    const result = inspect(text, { ...fresh, handoffSha256: digest(text) }, t)
    assert.equal(result.next, 'complete_handoff')
    assert.deepEqual(result.missing, headings.map(title => title.slice(3)))
  }
})

test('ordinary prose after indented code still fills the section', () => {
  const risks = card.replace(/## Risks[\s\S]*/, '## Risks\n\n    sample\n\tmore code\n')
  assert.deepEqual(sections(risks).missing, ['Risks'])
  for (const indent of ['', ' ', '  ', '   ']) {
    assert.equal(sections(risks + '\n' + indent + 'Awaiting review.').complete, true)
  }
})

test('freshness guard also applies to historical merge claims', () => {
  for (const time of [t - 300001, t + 86400000]) {
    const result = review({ remote: { ...fresh.remote, state: 'merged' } }, time)
    assert.equal(result.state, 'unknown')
    assert.equal(result.next, 'refresh_snapshot')
  }
  assert.equal(review({}, t + 86399999).next, 'human_review')
})

test('closed and merged remain distinct, even after local changes', () => {
  for (const state of ['merged', 'closed']) {
    const result = review({ remote: { ...fresh.remote, state }, tree: 'dirty' })
    assert.equal(result.state, state)
    assert.equal(result.next, 'review_history')
    assert.ok(result.issues.includes('check_local_tree'))
  }
})

test('negative and unknown conditions never signal readiness', () => {
  for (const changes of [
    { worker: 'needs_input' }, { worker: 'working' }, { worker: 'unknown' },
    { validation: { head: null, outcome: 'unknown' } },
    { validation: { head: fresh.target.head, outcome: 'failed' } },
    { checks: { rollup: 'none', actions: 'none' } },
    { checks: { rollup: 'failed', actions: 'passed' } },
    { checks: { rollup: 'passed', actions: 'pending' } },
    { checks: { rollup: 'passed', actions: 'unknown' } },
    { remote: { ...fresh.remote, state: 'draft' } },
    { remote: { ...fresh.remote, state: 'unknown' } }
  ]) assert.notEqual(review(changes).next, 'human_review')
})

test('rejects extra fields, partial identifiers, impossible dates and invented enums', () => {
  for (const invalid of [
    { at: 'bad' }, { at: '2026-02-31T12:00:00.000Z' }, { v: 2 }, { message: 'x' },
    { validation: { head: null, outcome: 'passed' } },
    { remote: { ...fresh.remote, extra: 0 } }, { target: { ...fresh.target, pr: '7' } },
    { remote: { ...fresh.remote, head: '1234567' } }, { worker: 'great' }
  ]) assert.throws(() => review(invalid))
})

test('only fixed codes leave the checker', () => {
  const text = card + '\nprivate-card-marker <img src=x>'
  const output = inspect(text, { ...fresh, handoffSha256: digest(text) }, t)
  assert.doesNotMatch(JSON.stringify(output), /private-card-marker|img|garden|example|swatch|1111111/i)
})

test('CLI rejects bad input with a generic message', () => {
  const result = spawnSync(process.execPath, [join(__dirname, 'check.cjs'), __filename, __filename], { encoding: 'utf8' })
  assert.equal(result.status, 2)
  assert.equal(result.stdout, '')
  assert.ok(!result.stderr.includes(__dirname))
})
