import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

test('audio capture preserves both channels and the final partial block',()=>{
  let Processor
  const chunks=[]
  runInNewContext(readFileSync(new URL('../src/export/capture.js',import.meta.url),'utf8'),{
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

test('clip end cuts both channels inside a processing block and signals once',()=>{
  let Processor
  const chunks=[]
  runInNewContext(readFileSync(new URL('../src/export/capture.js',import.meta.url),'utf8'),{
    AudioWorkletProcessor:class {port={postMessage:data=>chunks.push(data)}},
    registerProcessor:(_,type)=>Processor=type
  })
  const node=new Processor({processorOptions:{frames:8201}})
  for(let i=0;i<65;i++) node.process([[new Float32Array(128)]])
  node.port.onmessage()
  assert.deepEqual(chunks.map(x=>x?[x[0].length,x[1].length]:null),[[8192,8192],[9,9],null])
})
