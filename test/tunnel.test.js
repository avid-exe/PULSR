import test from 'node:test'
import assert from 'node:assert/strict'
import {travel} from '../src/visualizer/tunnel.js'
import {styles} from '../src/visualizer/styles.js'
import {styleIcons} from '../src/ui/icons.js'

test('bass pushes the camera forward without a jump when hits expire',()=>{
  const hits=[{start:1,power:1}]
  assert.equal(travel(0,hits),0)
  assert.ok(travel(1.06,hits)>travel(1.06,[]))
  assert.equal(travel(2,hits),travel(2,[]))
  for(let i=0;i<8;i++) hits.push({start:1+.131*(i+1),power:1})
  for(let i=1;i<=300;i++) assert.ok(travel(i/100,hits)>travel((i-1)/100,hits))
})

test('the tunnel has its own live protocol ID and icon',()=>{
  assert.equal(styles[8],'Inside the Bass')
  for(const name of styles) assert.ok(styleIcons[name])
})
