import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

test('audio capture preserves both channels and the final partial block',()=>{
  let Processor
  const chunks=[]
  runInNewContext(readFileSync(new URL('../src/capture.js',import.meta.url),'utf8'),{
    AudioWorkletProcessor:class {port={postMessage:data=>chunks.push(data)}},
    registerProcessor:(_,type)=>Processor=type
  })
  const node=new Processor()
  const ramp=Float32Array.from({length:17500},(_,i)=>i)
  for(let i=0;i<ramp.length;i+=128){
    const left=ramp.subarray(i,i+128)
    node.process([[left,left.map(x=>-x)]])
  }
  node.port.onmessage()
  assert.equal(chunks.pop(),null)
  assert.deepEqual(chunks.flatMap(pair=>[...pair[0]]),[...ramp])
  assert.deepEqual(chunks.flatMap(pair=>[...pair[1]]),[...ramp.map(x=>-x)])
})
