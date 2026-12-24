import {styles} from '../src/visualizer/styles.js'
import http from 'node:http'
import {randomUUID} from 'node:crypto'
import {WebSocketServer} from 'ws'

export function attach(server){
  const hub=new WebSocketServer({server,maxPayload:24,perMessageDeflate:false})
  const rooms=new Map()
  hub.on('connection',(socket,req)=>{
    socket.on('error',()=>socket.terminate())
    const url=new URL(req.url,'http://localhost')
    if(url.pathname!=='/api/live' || !['https://'+req.headers.host,'http://'+req.headers.host].includes(req.headers.origin)) return socket.close(1008)
    const id=url.searchParams.get('watch')
    if(id!==null){
      const room=rooms.get(id)
      if(!room || room.size>=60) return socket.close(1013)
      room.add(socket)
      socket.on('close',()=>room.delete(socket))
      socket.on('message',()=>socket.close(1008))
      return
    }
    if(rooms.size>=100) return socket.close(1013)
    const key=randomUUID(),viewers=new Set()
    rooms.set(key,viewers)
    socket.send(key)
    let last=0
    socket.on('message',(data,binary)=>{
      if(!binary || data.length!==24 || data[21]>=styles.length) return socket.close(1008)
      if(Date.now()-last<24) return
      last=Date.now()
      for(const peer of viewers) if(peer.readyState===1 && !peer.bufferedAmount) peer.send(data)
    })
    socket.on('close',()=>{
      rooms.delete(key)
      for(const peer of viewers) peer.close(1000)
    })
  })
  return server
}

export default attach(http.createServer((req,res)=>res.writeHead(426).end()))
