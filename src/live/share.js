import {styles} from '../visualizer/scenes.js'

export function share() {
  const $=s=>document.querySelector(s)
  const button=$('#share'),status=$('#shareStatus'),links=$('#links')
  let socket,last=0
  const stop=()=>{
    socket?.close()
    socket=null
    button.textContent='Start live link'
    links.hidden=true
    status.textContent='Link closed'
  }
  $('#copy').onclick=async()=>{
    const link=$('#url')
    try {await navigator.clipboard.writeText(link.value);status.textContent='Link copied'}
    catch {link.select();status.textContent='Copy the selected link'}
  }
  function update(){
    if(!socket?.room) return
    $('#url').value=location.origin+'/watch.html#'+socket.room+($('#obs').checked?'/obs':'')
  }
  $('#obs').onchange=update
  button.onclick=()=>{
    if(socket) return stop()
    button.textContent='End live link'
    status.textContent='Connecting...'
    const ws=socket=new WebSocket(location.origin.replace(/^http/,'ws')+'/api/live')
    ws.onmessage=e=>{
      if(ws!==socket) return
      ws.room=e.data
      update()
      links.hidden=false
      status.textContent='Anyone with the link can watch until you stop sharing'
    }
    ws.onclose=()=>{
      if(socket===ws) {
        stop()
        status.textContent='Disconnected. Start a new link to reconnect.'
      }
    }
  }
  window.addEventListener('pagehide',stop)
  return (levels,colors,style,size,gain)=>{
    if(!socket?.room || socket.readyState!==1 || socket.bufferedAmount || performance.now()-last<40) return
    last=performance.now()
    const packet=new Uint8Array(24)
    for(let i=0;i<12;i++) packet[i]=Math.round(255*levels[i])
    colors.forEach((hex,i)=>packet.set(hex.slice(1).match(/../g).map(v=>parseInt(v,16)),12+i*3))
    packet[21]=styles.indexOf(style)
    packet[22]=Math.round(size*100)
    packet[23]=Math.round(gain*100)
    socket.send(packet)
  }
}
