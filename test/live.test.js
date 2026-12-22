import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import server from '../api/live.js'
import {WebSocket} from 'ws'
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
  source.send(Buffer.alloc(24,1))
  assert.deepEqual((await once(watcher,'message'))[0],Buffer.alloc(24,1))
  watcher.send(Buffer.alloc(24))
  assert.equal((await once(watcher,'close'))[0],1008)
})
