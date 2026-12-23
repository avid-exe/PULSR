import test from 'node:test'
import assert from 'node:assert/strict'
import {fileTags,parseLrc,currentLine,rankMatches,searchLyrics} from '../src/lyrics/lyrics.js'

test('file tags use the basename and keep hyphens inside artist and title',()=>{
  assert.deepEqual(fileTags('04. A-B - C - Mix.mp3'),{artist:'A-B',title:'C - Mix'})
  assert.deepEqual(fileTags('Night Signal.wav'),{artist:'',title:'Night Signal'})
  assert.deepEqual(fileTags('50 Cent - Track.wav'),{artist:'50 Cent',title:'Track'})
})

test('LRC handles repeated timestamps, offsets, empty cues and enhanced word tags',()=>{
  const text='[ar:Test]\r\n[offset:+100]\n[00:02.30][00:01.2]<00:01.20>A\n[00:03.005]\n[01:00]B\n[00:88]invalid'
  assert.deepEqual(parseLrc(text),[{time:1.1,text:'A'},{time:2.2,text:'A'},{time:2.905,text:''},{time:59.9,text:'B'}])
  assert.deepEqual(parseLrc('no timestamps'),[])
})

test('source-time lookup handles backward seeks, sample rounding, gaps and offsets',()=>{
  const cues=parseLrc('[00:33.44]Start\n[00:37.20]\n[00:40]End')
  assert.equal(currentLine(cues,0),-1)
  assert.equal(currentLine(cues,33.43998),0)
  assert.equal(currentLine(cues,38),1)
  assert.equal(currentLine(cues,40),2)
  assert.equal(currentLine(cues,33.44-.1),-1)
  assert.equal(currentLine(cues,33.34+.1),0)
})

test('only title, artist and local duration together establish a close match',()=>{
  const track={trackName:'Song!',artistName:'Test',duration:181,syncedLyrics:'[00:01]A'}
  const candidates=[{...track,duration:210},{...track,artistName:'Other'},{...track,syncedLyrics:null,plainLyrics:'A'},track]
  const results=rankMatches(candidates,'song','TEST',179)
  assert.equal(results[0].item,track)
  assert.equal(results[0].exact,true)
  assert.equal(results.find(r=>r.item.duration===210).exact,false)
  assert.equal(rankMatches([track],'song','',181)[0].exact,false)
  assert.equal(rankMatches([track],'song','test',NaN)[0].exact,false)
})

test('lookups encode only title and artist, omit cookies and allow cancellation',async t=>{
  const {signal}=new AbortController()
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    const u=new URL(url)
    assert.equal(u.origin,'https://lrclib.net')
    assert.deepEqual(Object.fromEntries(u.searchParams),{track_name:'A & B',artist_name:'C+D'})
    assert.equal(options.credentials,'omit')
    assert.equal(options.signal,signal)
    assert.equal(options.body,undefined)
    return Response.json([])
  })
  assert.deepEqual(await searchLyrics('A & B','C+D',signal),[])
})

test('lookup respects LRCLIB retry delays and identifies the application',async t=>{
  const request=t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.match(options.headers['Lrclib-Client'],/^PULSR v/)
    assert.equal(options.cache,'no-store')
    return new Response(null,{status:429,headers:{'Retry-After':'60'}})
  })
  await assert.rejects(searchLyrics('Title','Artist'),/unavailable/)
  await assert.rejects(searchLyrics('Title','Artist'),/cooldown/)
  assert.equal(request.mock.callCount(),1)
})
