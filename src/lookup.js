let next=0
export async function lookup({artist,title,album},signal) {
  if(!artist || !title) return
  const delay=Math.max(0,next-Date.now())
  next=Date.now()+delay+1200
  await new Promise(resolve=>setTimeout(resolve,delay))
  signal.throwIfAborted()
  const clean=s=>s.replace(/[^\p{L}\p{N} ]/gu,' ').slice(0,120)
  const query='artist:"'+clean(artist)+'" AND recording:"'+clean(title)+'"'
  const result=await fetch('https://musicbrainz.org/ws/2/recording/?'+new URLSearchParams({query,limit:3,fmt:'json'}),{signal})
  if(!result.ok) return
  const records=(await result.json()).recordings || []
  const releases=records.flatMap(r=>r.releases || [])
  const match=releases.find(r=>r.title===album) || releases[0]
  if(!match) return
  const res=await fetch('https://coverartarchive.org/release/'+match.id+'/front-500',{signal})
  if(res.ok) return res.blob()
}
