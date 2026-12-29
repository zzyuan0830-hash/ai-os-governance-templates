'use strict'

// A local consistency check for a human handoff. No provider SDK or Git access.
const { createHash } = require('node:crypto')
const fields = ['Goal', 'State', 'Decisions', 'Changes', 'Validation', 'Open Issues', 'Next Action', 'Risks']
const day = 24 * 60 * 60 * 1000
const oid = value => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value)
const valid = ok => { if (!ok) throw new Error('Invalid snapshot or handoff') }

function shape(obj, keys) {
  valid(obj && typeof obj === 'object' && !Array.isArray(obj))
  valid(Object.keys(obj).length === keys.length && keys.every(k => Object.hasOwn(obj, k)))
}

function identity(row) {
  for (const name of [row.repo, row.headRepo]) {
    valid(typeof name === 'string' && /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(name))
  }
  valid(typeof row.branch === 'string' && /^[^\s\x00-\x1f]{1,255}$/.test(row.branch))
  valid(Number.isSafeInteger(row.pr) && row.pr > 0)
  valid(oid(row.head))
}

function validate(s) {
  shape(s, ['v', 'at', 'target', 'remote', 'tree', 'worker', 'validation', 'checks', 'handoffSha256'])
  valid(typeof s.handoffSha256 === 'string' && /^[a-f0-9]{64}$/.test(s.handoffSha256))
  valid(s.v === 1 && typeof s.at === 'string' && Number.isFinite(Date.parse(s.at)))
  valid(new Date(s.at).toISOString() === s.at)
  shape(s.target, ['repo', 'headRepo', 'pr', 'branch', 'head'])
  shape(s.remote, ['repo', 'headRepo', 'pr', 'branch', 'head', 'state'])
  identity(s.target)
  identity(s.remote)
  valid(['open', 'draft', 'closed', 'merged', 'unknown'].includes(s.remote.state))
  valid(['clean', 'dirty', 'unknown'].includes(s.tree))
  valid(['done', 'working', 'needs_input', 'none', 'unknown'].includes(s.worker))
  shape(s.validation, ['head', 'outcome'])
  valid(['passed', 'failed', 'unknown'].includes(s.validation.outcome))
  valid(s.validation.outcome === 'unknown' && s.validation.head === null || oid(s.validation.head))
  shape(s.checks, ['rollup', 'actions'])
  const states = ['passed', 'failed', 'pending', 'action_required', 'none', 'unknown']
  valid(states.includes(s.checks.rollup) && states.includes(s.checks.actions))
}

// Deliberately narrow Markdown profile. Ignore code blocks and HTML comments.
function sections(text) {
  valid(typeof text === 'string')
  const rows = []
  let fence = null
  for (const line of text.replace(/<!--[\s\S]*?(?:-->|$)/g, '').split(/\r?\n/)) {
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line)
    if (fence) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = null
      continue
    }
    if (marker) { fence = marker[1]; continue }
    // A tab after up to three spaces reaches the fourth Markdown column.
    if (/^(?: {4}| {0,3}\t)/.test(line)) continue
    const title = /^##\s+(.+)$/.exec(line)
    if (title) rows.push({ label: title[1].trim(), filled: false })
    else if (rows.length && line.trim() && !/^\s*(?:#|>|[-*]\s*$)/.test(line)) rows.at(-1).filled = true
  }
  const missing = fields.filter(name => !rows.some(r => r.label === name && r.filled))
  const ordered = rows.length === fields.length && rows.every((r, i) => fields[i] === r.label)
  return { missing, complete: !fence && ordered && missing.length === 0 }
}

function digest(text) {
  return createHash('sha256').update(text.replace(/\r\n/g, '\n')).digest('hex')
}

function inspect(text, s, now = Date.now()) {
  validate(s)
  valid(Number.isFinite(now))
  const card = sections(text)
  const issues = []
  const flag = (condition, code) => { if (condition) issues.push(code) }
  const age = now - Date.parse(s.at)
  const linked = ['repo', 'headRepo', 'pr', 'branch'].every(k => s.target[k] === s.remote[k])
  flag(!linked, 'different_target')
  flag(age < -300000 || age >= day, 'refresh_snapshot')
  flag(s.remote.state === 'unknown', 'unknown_pr')
  flag(s.worker === 'needs_input', 'needs_input')
  flag(s.worker === 'working', 'working')
  flag(s.worker === 'unknown', 'unknown_worker')
  flag(s.tree !== 'clean', 'check_local_tree')
  flag(s.target.head !== s.remote.head, 'head_changed')
  flag(digest(text) !== s.handoffSha256, 'handoff_changed')
  flag(!card.complete, 'complete_handoff')
  flag(s.validation.head !== null && s.validation.head !== s.target.head, 'retest')
  flag(s.validation.outcome === 'failed', 'validation_failed')
  flag(s.validation.outcome === 'unknown', 'missing_validation')
  const checks = [s.checks.rollup, s.checks.actions]
  flag(checks.includes('failed'), 'check_failed')
  flag(checks.includes('action_required'), 'wait_for_approval')
  flag(checks.includes('pending'), 'checks_running')
  flag(checks.includes('unknown'), 'refresh_checks')
  flag(checks.every(v => v === 'none'), 'no_checks_observed')
  flag(s.remote.state === 'draft', 'draft')
  const state = linked && age >= -300000 && age < day ? s.remote.state : 'unknown'
  const final = ['closed', 'merged'].includes(state)
  const next = final ? 'review_history' : (issues[0] || 'human_review')
  // The return object never contains a repository, branch, title, command or prose.
  return { state, next, issues, missing: card.missing }
}

module.exports = { inspect, sections, digest }

if (require.main === module) {
  const fs = require('node:fs')
  try {
    const read = file => {
      const stats = fs.lstatSync(file)
      valid(stats.isFile() && stats.size <= 262144)
      return fs.readFileSync(file, 'utf8')
    }
    valid(process.argv.length === 4)
    const result = inspect(read(process.argv[2]), JSON.parse(read(process.argv[3])))
    console.log(JSON.stringify(result, null, 2))
    process.exitCode = result.next === 'human_review' ? 0 : 1
  } catch {
    console.error('Check the two local input files. Usage: node check.cjs handoff.md snapshot.json')
    process.exitCode = 2
  }
}
