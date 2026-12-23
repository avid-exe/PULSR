import test from 'node:test'
import assert from 'node:assert/strict'
import {paletteFromPixels} from '../src/audio/cover.js'

test('invisible pixels do not influence artwork colours',()=>{
  assert.equal(paletteFromPixels(Uint8Array.of(255,0,0,0)),null)
  const green=paletteFromPixels(Uint8Array.of(255,0,0,0,0,180,0,255))
  assert.match(green[0],/^#3bff3b$/)
})

test('dark monochrome covers keep the spectrum visible and neutral',()=>{
  const palette=paletteFromPixels(Uint8Array.of(0,0,0,255))
  assert.equal(palette.length,3)
  for(const hex of palette) {
    const [r,g,b]=hex.slice(1).match(/../g)
    assert.ok(parseInt(r,16)>150 && r===g && g===b)
  }
})
