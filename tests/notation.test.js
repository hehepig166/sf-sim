import test from 'node:test'
import assert from 'node:assert/strict'
import { notation } from '../src/ui/notation.js'

const labels = id => [...notation(id).matchAll(/aria-label="([^"]+)"/g)].map(m=>m[1])

test('commands distinguish sequential directions from simultaneous attacks', () => {
  assert.deepEqual(labels('5MP'),['Medium punch'])
  assert.deepEqual(labels('2MK'),['down','plus','Medium kick'])
  assert.deepEqual(labels('236HP'),['down','down-forward','forward','plus','Heavy punch'])
  assert.deepEqual(labels('214LK'),['down','down-back','back','plus','Light kick'])
  assert.deepEqual(labels('623LP'),['forward','down','down-forward','plus','Light punch'])
  assert.deepEqual(labels('6KKK'),['forward','plus','Light kick','plus','Medium kick','plus','Heavy kick'])
  assert.deepEqual(labels('5HP+HK'),['Heavy punch','plus','Heavy kick'])
  assert.doesNotMatch(notation('236HP'),/HP|236|kbd/)
})
