#!/usr/bin/env node
/**
 * Build the bundled vocabulary from ECDICT (MIT, skywind3000/ECDICT).
 * Input : .cache/ecdict.csv
 * Output: data/words.json
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SRC = path.join(root, '.cache', 'ecdict.csv')
const OUT = path.join(root, 'data', 'words.json')
const TAGS = new Set(['cet4', 'cet6', 'ky', 'ielts', 'toefl', 'gre'])

function parseCsvLine(line) {
  const out = []
  let cur = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (quoted) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++ } else quoted = false
      } else cur += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') { out.push(cur); cur = '' }
    else cur += ch
  }
  out.push(cur)
  return out
}

const text = fs.readFileSync(SRC, 'utf8')
const lines = text.split(/\r?\n/)
const header = parseCsvLine(lines[0])
const idx = Object.fromEntries(header.map((h, i) => [h, i]))
const words = []
let skipped = 0

for (let li = 1; li < lines.length; li++) {
  const line = lines[li]
  if (!line) continue
  const cols = parseCsvLine(line)
  const w = (cols[idx.word] || '').trim()
  if (!/^[a-z][a-z'-]*$/.test(w)) { skipped++; continue }
  const tags = (cols[idx.tag] || '').split(/\s+/).filter(t => TAGS.has(t))
  if (tags.length === 0) { skipped++; continue }
  const translation = (cols[idx.translation] || '').replace(/\r/g, '').trim()
  if (!translation) { skipped++; continue }
  const first = translation.split('\n')[0]
  if (/^(人名|地名|\[人名\]|\[地名\])/.test(first)) { skipped++; continue }
  const phonetic = (cols[idx.phonetic] || '').trim()
  const frq = Number(cols[idx.frq] || 0) || 0
  const bnc = Number(cols[idx.bnc] || 0) || 0
  const collins = Number(cols[idx.collins] || 0) || 0
  const oxford = Number(cols[idx.oxford] || 0) || 0
  words.push({
    w, p: phonetic, t: translation,
    g: tags.join(' '),
    f: frq, b: bnc, c: collins, o: oxford,
    e: (cols[idx.exchange] || '').trim(),
  })
}

// de-duplicate by word, keep the entry with the richest translation
const byWord = new Map()
for (const w of words) {
  const prev = byWord.get(w.w)
  if (!prev || w.t.length > prev.t.length) byWord.set(w.w, w)
}
const list = [...byWord.values()].sort((a, b) => rank(a) - rank(b) || a.w.localeCompare(b.w))
function rank(w) { return (w.f || w.b || 1e7) }

const meta = {}
for (const tag of TAGS) meta[tag] = list.filter(w => w.g.split(' ').includes(tag)).length

fs.mkdirSync(path.dirname(OUT), { recursive: true })
fs.writeFileSync(OUT, JSON.stringify({ version: 1, meta, words: list }))
console.log(`words: ${list.length} (skipped ${skipped})`)
console.log(meta)
console.log(`size: ${(fs.statSync(OUT).size / 1024 / 1024).toFixed(2)} MB`)
