// Limit time without progress, never the total length of an export.
// Check every completed frame, even when the rounded percentage is unchanged.
export async function monitorRender(session,progress,stageChanged,limit=45000){
  let stage,last,timer
  function mark(name){
    last=performance.now()
    if(stage===name) return
    stage=name
    stageChanged(name)
  }
  mark('Finishing capture')
  const stalled=new Promise((_,reject)=>{
    timer=setInterval(()=>{
      if(performance.now()-last>=limit){
        reject(new Error(stage+' stalled'))
      }
    },Math.min(1000,limit))
  })
  try {
    return await Promise.race([session.finish(progress,mark),stalled])
  } finally {
    clearInterval(timer)
  }
}
