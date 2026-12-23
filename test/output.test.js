import test from 'node:test'
import assert from 'node:assert/strict'
import {clipTime} from '../src/export/output.js'

test('recording times accept a playhead fallback, seconds and fractional timestamps',()=>{
  assert.equal(clipTime('',23),23)
  assert.equal(clipTime(' ',null),null)
  assert.equal(clipTime('01:05.25'),65.25)
  assert.equal(clipTime('65.25'),65.25)
  assert.equal(clipTime('0:00'),0)
  for(const bad of ['1:60','-1','3:','abc']) assert.ok(Number.isNaN(clipTime(bad)))
})

import {clockText,videoRate,setupClip} from '../src/export/clip.js'

test('clip markers round-trip timestamps and share target rates with the encoder',()=>{
  for(const seconds of [0,1.001,3.05,59.999,60,130.25,3600]){
    assert.equal(clipTime(clockText(seconds,true)),seconds)
  }
  assert.deepEqual([720,1080,2160].map(videoRate),[10000000,28000000,65000000])
})

test('clip controls recover after a failed track and reset stale validation',t=>{
  const fields={}
  const element=id=>fields[id]??=Object.assign(new EventTarget(),{
    value:'',style:{setProperty(){},removeProperty(){}},setAttribute(){}
  })
  globalThis.document={getElementById:element}
  t.after(()=>delete globalThis.document)
  const audio=Object.assign(new EventTarget(),{duration:20,currentTime:0,playbackRate:1})
  const lock=setupClip(audio,null,clipTime)
  audio.error={code:4}
  audio.dispatchEvent(new Event('error'))
  assert.equal(fields.previewClip.disabled,true)
  audio.error=null
  audio.dispatchEvent(new Event('loadstart'))
  assert.equal(fields.previewClip.disabled,false)
  fields.clipStart.value='0:10'
  fields.clipEnd.value='0:05'
  fields.clipEnd.oninput()
  assert.equal(fields.previewClip.disabled,true)
  fields.outputStatus.textContent='Invalid range'
  fields.clearClip.onclick()
  assert.equal(fields.previewClip.disabled,false)
  assert.equal(fields.outputStatus.textContent,'')
  lock(true)
  assert.equal(fields.previewClip.disabled,true)
  lock(false)
  assert.equal(fields.previewClip.disabled,false)
  audio.currentTime=2.5
  fields.clipEnd.value='0:05'
  lock(true)
  audio.currentTime=5
  lock(false)
  assert.equal(fields.clipStart.value,'0:02.5')
  assert.equal(fields.previewClip.disabled,false)
  fields.clearClip.onclick()
  lock(true)
  assert.equal(fields.clipStart.value,'')
})
