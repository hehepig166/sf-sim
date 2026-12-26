import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseGallery, validateGallery } from '../scripts/ingrid-gallery.js'

const read = name => JSON.parse(readFileSync(new URL('../data/ingrid/'+name+'.json',import.meta.url)))
const gallery = read('gallery')
const {reference} = read('2026-12-17')
const ids = label => gallery.clips.find(clip => clip.label===label).ids

test('66 external links cover the same 61 Ingrid reference rows in both versions', () => {
  validateGallery(gallery,reference)
  validateGallery(gallery,read('2026-10-22').reference)
  assert.equal(gallery.date,'2026-06-01')
  assert.equal(new Set(gallery.clips.map(clip => clip.url)).size,66)
  const covered = new Set(gallery.clips.flatMap(clip => clip.ids))
  assert.equal(covered.size,61)
  const missing = reference.map(row => row.id).filter(id => !covered.has(id))
  assert.deepEqual(missing,[
    '6HPHK','MPMK / 66 (cancel)','5PPPKKK','22PPP','214214K','4268KK',
    '5LP or 5LK (Monoid)','5MP or 5MK (Monoid)','5HP or 5HK (Monoid)',
    '5HP+5HK (Monoid)','j.A (Monoid)','214236HP/HK'
  ])
})

test('gallery commands distinguish jump aliases, target openers, crests, air and super outcomes', () => {
  assert.deepEqual(ids('9MK'),['8MK'])
  assert.deepEqual(ids('9HK > HK'),['8HK > 8HK'])
  assert.deepEqual(ids('4HP > 5HP'),['4HP','4HP > 5HP'])
  assert.deepEqual(ids('4MK > 5HP'),['4MK','4MK > 5HP'])
  assert.deepEqual(ids('214HP (0)'),['214MP'])
  assert.deepEqual(ids('air 214HP (0)'),['214MP (air)'])
  assert.deepEqual(ids('214HP (1)'),['214HP (1 stock)'])
  assert.deepEqual(ids('air 214PP (2)'),['214PP (air 2 stock)'])
  for (const n of [0,1,2]) assert.deepEqual(ids('236236K ('+n+')'),['236236K'])
  assert.deepEqual(ids('236236P (hit)'),ids('236236P (block)'))
  assert.deepEqual(ids('236236P (CA)'),['236236P (CA)'])
})

test('metadata refresh is independent of order and rejects changed, missing or untrusted links', () => {
  const cards = gallery.clips.map(({label,url}) => {
    const input = label.split(' (')[0].replace('>','&gt;')
    const crest = label.match(/\(([12])\)$/)?.[1]
    const detail = crest ? ' - '+crest+' crests' : ''
    return '<img alt="'+input+detail+'" src="'+url.slice(gallery.source.length)+'">'
  }).reverse()
  const html = 'generated June 01, 2026 10:56 PM PT '+cards.join('')
  assert.deepEqual(parseGallery(html,reference).clips,gallery.clips.toReversed())
  assert.throws(() => parseGallery(html.replace(cards[0],''),reference),/entry count/)
  assert.throws(() => parseGallery(html.replace(cards[0],cards[1]),reference),/Duplicate/)
  assert.throws(() => parseGallery(html.replace('gifs/','https://example.com/'),reference),/gallery link/)
  assert.throws(() => parseGallery(html.replace('2 crests','1 crest'),reference),/Sun Crests/)
  assert.throws(() => parseGallery(html.replace('9MK','9LK'),reference),/command/)
  assert.throws(() => validateGallery(gallery,reference.filter(r=>r.id!=='5LP')),/Unknown Ingrid row/)
})
