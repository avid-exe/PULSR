import {makeDemo} from './demo.js'

// Reuse the original PCM loop when the queue is cleared. Keep the fallback
// for browsers where a policy prevents starting a worker.
let demo
export function demoSource(){
  if(!demo) demo=new Promise(resolve=>{
    try{
      const worker=new Worker('/src/demo-worker.js')
      worker.onmessage=event=>resolve(event.data)
      worker.onerror=event=>{
        event.preventDefault()
        worker.terminate()
        resolve(makeDemo())
      }
    }catch{
      resolve(makeDemo())
    }
  })
  return demo
}
