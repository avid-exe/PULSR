import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import server from '../api/live.js'
import {WebSocket} from 'ws'
import {styles} from '../src/visualizer/scenes.js'
test('a viewer can receive bands but cannot publish', {timeout:5000},async t=>{
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const host='127.0.0.1:'+server.address().port
  const join=(query='')=>new WebSocket('ws://'+host+'/api/live'+query,{origin:'http://'+host})
  const source=join()
  t.after(()=>{source.terminate();server.close()})
  const [key]=await once(source,'message')
  const watcher=join('?watch='+key)
  t.after(()=>watcher.terminate())
  await once(watcher,'open')
  const packet=Buffer.alloc(24,1)
  assert.equal(styles.indexOf('Twin Peaks'),4)
  for(const name of ['Twin Peaks','3D Vinyl','Liquid Chrome','Cassette','Inside the Bass']){
    packet[21]=styles.indexOf(name)
    await new Promise(resolve=>setTimeout(resolve,35)) // Live rooms throttle updates to one per 24 ms.
    source.send(packet)
    assert.deepEqual((await once(watcher,'message'))[0],packet)
  }
  watcher.send(Buffer.alloc(24))
  assert.equal((await once(watcher,'close'))[0],1008)
})
