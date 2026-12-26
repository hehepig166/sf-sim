// Run without arguments to check local links and row associations offline.
// --refresh reads a single HTML page. It never follows or fetches clip URLs.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const source = 'https://lowekeyflexin.github.io/sf6-moves/ingrid/'
const target = new URL('../data/ingrid/gallery.json',import.meta.url)
const files = new Map()

// Match by the stable part of the public link, never by position on the page.
// A bare number in parentheses is the number of Sun Crests spent.
function add(file,label,...ids) {
  files.set(file,{label,ids:ids.length ? ids : [label]})
}

for (const button of ['LP','MP','HP','LK','MK','HK']) {
  for (const d of ['5','2','9']) add(d+button.toLowerCase(),d+button,(d==='9' ? '8' : d)+button)
}
add('sun-bright','6MP')
add('halo-flight','6HP')
add('pretty-heel-kick','5MP > 5MK')
add('glowing-touch','4MK > 5HP','4MK','4MK > 5HP')
add('luminous-uppercut','4HP > 5HP','4HP','4HP > 5HP')
add('satellite-leap','9HK > HK','8HK > 8HK')
add('throw-fwd','LPLK')
add('throw-back','4LPLK')
add('drive-impact','HPHK')
add('parry','MPMK')

for (const [suffix,weight] of [['l','L'],['m','M'],['h','H'],['od','']]) {
  add('sun-shot-'+suffix,'236'+(weight || 'P')+'P')
  add('sun-rise-'+suffix,'236'+(weight || 'K')+'K')
}
for (const [prefix,air] of [['sun-flare',''],['solar-burst','air ']]) {
  const mode = air ? ' (air)' : ''
  for (const button of ['LP','MP']) add(prefix+'-'+button[0].toLowerCase(),air+'214'+button,'214'+button+mode)
  for (const [suffix,id] of [['h','214HP'],['od','214PP']]) {
    // With no crests HP shares MP's reference row, separately on ground and in air.
    add(prefix+'-'+suffix,air+id+' (0)',(id==='214HP' ? '214MP' : id)+mode)
    for (const n of [1,2]) {
      add(prefix+'-'+suffix+'-crest'+n,air+id+' ('+n+')',id+' ('+air+n+' stock)')
    }
  }
}
add('sun-veil','22K')
add('sun-veil-od','22KK')
add('vanishing-sun-back','4KKK')
add('vanishing-sun-down','2KKK')
add('vanishing-sun-forward','6KKK')
for (const [file,id] of [['shining-sun','236236K'],['order-of-the-sun','214214P']]) {
  for (const [n,suffix] of ['','-crest','-crest2'].entries()) add(file+suffix,id+' ('+n+')',id)
}
add('cosmic-ray-block','236236P (block)','236236P')
add('cosmic-ray-hit','236236P (hit)','236236P')
add('cosmic-ray-ca','236236P (CA)')

function lookup(path) {
  const match = /^gifs\/([a-z0-9-]+)-\d{6}\.gif$/.exec(path)
  assert(match && files.has(match[1]),'Review gallery link '+path)
  return files.get(match[1])
}

export function validateGallery(index,reference) {
  assert.equal(index.source,source)
  assert.match(index.date,/^\d{4}-\d{2}-\d{2}$/)
  assert.equal(new Date(index.date).toISOString().slice(0,10),index.date)
  assert.equal(index.clips.length,files.size,'Review gallery entry count')
  const names = new Set()
  const ids = new Set(reference.map(row => row.id))
  for (const clip of index.clips) {
    const {url,label} = clip
    assert(url.startsWith(source),'Unexpected Ingrid link origin')
    assert.deepEqual(clip,{url,...lookup(url.slice(source.length))})
    assert(!names.has(label),'Duplicate gallery label '+label)
    names.add(label)
    for (const id of clip.ids) assert(ids.has(id),'Unknown Ingrid row '+id)
  }
}

export function parseGallery(html,reference) {
  const generated = html.match(/generated ([A-Z][a-z]+ \d{1,2}, \d{4}) /)
  assert(generated,'Missing gallery generation date')
  const date = new Date(generated[1]+' UTC').toISOString().slice(0,10)
  const clips = []
  for (const [tag] of html.matchAll(/<img\b[^>]*>/gi)) {
    const path = tag.match(/\ssrc="([^"]+)"/)?.[1]
    const {label,ids} = lookup(path)
    const alt = tag.match(/\salt="([^"]+)"/)?.[1] ?? ''
    const input = alt.split(' - ')[0].replaceAll('&gt;','>').replace(' (hold)','')
    assert.equal(input,label.split(' (')[0],'Review gallery command for '+path)
    const spent = label.match(/\((\d)\)$/)?.[1]
    if (spent) assert.equal(alt.match(/(\d+) crests?\b/)?.[1] ?? '0',spent,'Review Sun Crests for '+path)
    clips.push({label,url:source+path,ids})
  }
  const index = {source,date,clips}
  validateGallery(index,reference)
  return index
}

async function main(args) {
  assert(!args.length || args.length===1 && args[0]==='--refresh','Use node scripts/ingrid-gallery.js [--refresh]')
  const {reference} = JSON.parse(readFileSync(new URL('../data/ingrid/2026-12-17.json',import.meta.url)))
  if (args.length) {
    const page = await fetch(source,{redirect:'error',signal:AbortSignal.timeout(20000)})
    assert(page.ok && page.headers.get('content-type')?.startsWith('text/html'),'Expected gallery HTML, got HTTP '+page.status)
    const index = parseGallery(await page.text(),reference)
    writeFileSync(target,JSON.stringify(index,null,2)+'\n')
  }
  const saved = JSON.parse(readFileSync(target))
  validateGallery(saved,reference)
  const covered = new Set(saved.clips.flatMap(clip => clip.ids))
  console.log('Ingrid gallery',saved.date,saved.clips.length,'links,',covered.size,'reference rows')
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await main(process.argv.slice(2))
