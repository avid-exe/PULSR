import test from 'node:test'
import assert from 'node:assert/strict'
import {parseLrc,currentLine} from '../src/lyrics.js'
import {parseLyricsfile} from '../src/lyricsfile.js'
import {timeWords,wordIndex} from '../src/words.js'
import {captionPainter} from '../src/captions.js'

test('enhanced LRC keeps offsets, repeated cues and the untagged opening word',()=>{
  const lines=parseLrc('[offset:100]\n[00:02][00:12]North <00:02.70>East <00:03.30>South<00:04>')
  assert.equal(lines[0].text,'North East South')
  for(const [i,line] of lines.entries()){
    assert.deepEqual(line.words.map(w=>line.text.slice(w.start,w.end)),['North','East','South'])
    assert.equal(wordIndex(line,3.2+i*10),2)
    assert.equal(wordIndex(line,2.6+i*10),1)
    assert.equal(wordIndex(line,1.899+i*10),-1)
  }
})

test('line-only estimates end at the next cue and preserve native timestamps',()=>{
  const lines=timeWords(parseLrc('[00:00]One Two\n[00:02]\n[00:03]<00:03>One <00:03.10>Two'),9)
  assert.equal(lines[0].estimated,true)
  assert.equal(wordIndex(lines[0],.99),0)
  assert.equal(wordIndex(lines[0],1),1)
  assert.equal(lines[1].words,undefined)
  assert.equal(lines[2].estimated,undefined)
  assert.equal(wordIndex(lines[2],3.1),1)
})

test('LRCLIB native timestamps include silent gaps and repeated words',()=>{
  const lines=parseLyricsfile(`lines:
- text: Go Go
  start_ms: 1170
  end_ms: 2800
  words:
  - text: Go
    start_ms: 1170
  - text: Go
    start_ms: 1530
`)
  assert.equal(lines[0].words[1].start,3)
  assert.equal(wordIndex(lines[0],1.53),1)
  assert.equal(lines[currentLine(lines,2.8)].text,'')
  assert.throws(()=>parseLyricsfile('lines: [&a {text: Hi, start_ms: 1}, *a]'))
})

test('captions highlight only the active word after wrapping and timing adjustment',()=>{
  const lines=parseLrc('[00:00]<00:00>One   <00:01>Two <00:02>Three')
  const boxes=[],colors=[],stack=[]
  const c={canvas:{width:100,height:140},save(){stack.push(this.fillStyle)},restore(){this.fillStyle=stack.pop()},
    beginPath(){},rect(...box){boxes.push(box)},clip(){},
    strokeText(){},fillText(){if(this.fillStyle!=='#bcbcc5') colors.push(this.fillStyle)},
    measureText:s=>({width:s.length*10})}
  const opts={lines,delay:.2,x:50,y:50,size:100,motion:false,highlight:true}
  const paint=captionPainter(opts)
  paint(c,1.19,false,'#fff296')
  paint(c,1.2,false,'#ff7788')
  paint(c,2.2,false,'#ffffff')
  assert.deepEqual(colors,['#fff296','#ff7788','#ffffff'])
  assert.deepEqual(boxes.map(([x,,width])=>[x,width]),[[15,30],[55,30],[25,50]])
  assert.ok(boxes[2][1]>boxes[1][1])
  captionPainter({...opts,highlight:false})(c,1.3)
  assert.equal(boxes.length,3)
})
