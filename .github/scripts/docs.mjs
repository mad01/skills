// Checks the docs index and the pointers to decision records:
//
//   - llms.txt links every skills/*/SKILL.md and mods/*/README.md, and every
//     link in it is a file in this repo
//   - every docs/adr/NNNN pointer names a record that exists; one with a slug
//     names the exact file
//   - every accepted record has a pointer from outside docs/adr/
//   - no two records share a number
//
//   node .github/scripts/docs.mjs
import { execFileSync } from 'node:child_process'
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

process.chdir(join(dirname(fileURLToPath(import.meta.url)), '../..'))

const RAW = 'https://raw.githubusercontent.com/mad01/skills/main/'

// Files whose pointers are examples, not pointers to a record here.
const EXAMPLES = [/^skills\/decision-records\//]

// `docs/adr/0021`, with an optional slug and leading `./` or `../`. A path or
// URL in front means the record is in another repo or component.
const POINTER = /(?<![\w./-])(?:\.{1,2}\/)*docs\/adr\/(\d{4})(-[\w-]+\.md)?/g

const problems = []
const report = (file, line, text) => problems.push(`::error file=${file},line=${line}::${file}:${line} ${text}`)

function subfiles(parent, name) {
  return readdirSync(parent, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => `${parent}/${d.name}/${name}`)
}

function checkIndex() {
  const text = readFileSync('llms.txt', 'utf8')
  const links = [...text.matchAll(/\]\(([^)]+)\)/g)]
  const linked = new Set()
  for (const m of links) {
    const line = text.slice(0, m.index).split('\n').length
    if (!m[1].startsWith(RAW)) {
      report('llms.txt', line, `links to ${m[1]}, which is not under ${RAW}`)
      continue
    }
    const path = m[1].slice(RAW.length)
    linked.add(path)
    if (!existsSync(path)) report('llms.txt', line, `links to ${path}, which does not exist`)
  }
  for (const path of [...subfiles('skills', 'SKILL.md'), ...subfiles('mods', 'README.md')]) {
    if (!linked.has(path)) report('llms.txt', 1, `has no link to ${path}`)
  }
  return linked.size
}

function checkRecords() {
  const records = new Map()
  for (const name of readdirSync('docs/adr').filter(n => /^\d{4}-.*\.md$/.test(n))) {
    const number = name.slice(0, 4)
    if (records.has(number)) report(`docs/adr/${name}`, 1, `shares its number with ${records.get(number)}`)
    records.set(number, name)
  }

  // Tracked files and new ones not yet added, so a local run sees the change.
  const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' })
    .split('\0')
    .filter(f => f && existsSync(f) && lstatSync(f).isFile() && !EXAMPLES.some(re => re.test(f)))
  const pointed = new Set()
  for (const file of files) {
    readFileSync(file, 'utf8').split('\n').forEach((text, i) => {
      for (const [pointer, number, slug] of text.matchAll(POINTER)) {
        const record = records.get(number)
        if (!record || (slug && record !== number + slug)) report(file, i + 1, `points at ${pointer}, which does not exist`)
        else if (!file.startsWith('docs/adr/')) pointed.add(number)
      }
    })
  }

  for (const [number, name] of records) {
    const accepted = /^\*\*Status:\*\* Accepted/m.test(readFileSync(`docs/adr/${name}`, 'utf8'))
    if (accepted && !pointed.has(number)) report(`docs/adr/${name}`, 1, `is accepted and nothing outside docs/adr/ points at it`)
  }
  return records.size
}

const links = checkIndex()
const records = checkRecords()
for (const p of problems) console.log(p)
if (problems.length === 0) console.log(`docs: ${links} links and ${records} records, no problem found`)
process.exitCode = problems.length === 0 ? 0 : 1
