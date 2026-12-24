import test from 'node:test'
import assert from 'node:assert/strict'
import {monitorRender} from '../src/export/progress.js'

test('a stalled export identifies its last active stage',async()=>{
  const session={finish(_,mark){
    mark('Finalizing file')
    return new Promise(()=>{})
  }}
  await assert.rejects(monitorRender(session,()=>{},()=>{},10),/Finalizing file stalled/)
})

test('repeated frame progress keeps the stage stable and returns the file',async()=>{
  const stages=[]
  const session={async finish(progress,mark){
    for(let i=0;i<5;i++) mark('Rendering video')
    mark('Finalizing file')
    return 'file'
  }}
  assert.equal(await monitorRender(session,()=>{},s=>stages.push(s)),'file')
  assert.deepEqual(stages,['Finishing capture','Rendering video','Finalizing file'])
})
