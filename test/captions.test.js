import {test} from 'node:test'
import assert from 'node:assert/strict'
import {captionTime,captionPainter,layoutCaption} from '../src/lyrics/captions.js'
import {parseLrc} from '../src/lyrics/lyrics.js'

function context(width,height){
  return {
    canvas:{width,height},draws:[],measures:0,
    save(){},restore(){},strokeText(){},
    fillText(text,x,y){this.draws.push({text,x,y,alpha:this.globalAlpha})},
    measureText(text){
      this.measures++
      return {width:parseFloat(this.font.split(' ')[1])*.56*text.length}
    }
  }
}

test('caption clock interpolates media time but skips jumps and seeks',()=>{
  assert.equal(captionTime(12,12.4,.5),12.2)
  assert.equal(captionTime(12,12.4,-1),12)
  for(const next of [undefined,11,45]) assert.equal(captionTime(12,next,.5),12)
})

test('export fonts apply to measurement and drawing, and zero glow preserves the highlight',()=>{
  const lines=parseLrc('[00:00]<00:00>East <00:01>West')
  for(const [font,family] of [['sans','system-ui'],['serif','Georgia'],['mono','Consolas']]){
    for(const glow of [0,25,50,100]){
      const c=context(1280,720),passes=[]
      const measure=c.measureText.bind(c)
      c.measureText=text=>{
        assert.ok(c.font.includes(family))
        return measure(text)
      }
      c.beginPath=c.rect=c.clip=()=>{}
      c.fillText=function(text){
        assert.ok(this.font.includes(family))
        if(this.shadowOffsetX) passes.push([text,this.globalAlpha])
        else this.draws.push(this.fillStyle)
      }
      captionPainter({lines,delay:0,size:100,x:50,y:89,font,glow,highlight:true})(c,.4,false,'#ff434b')
      assert.deepEqual(c.draws,['#bcbcc5','#ff434b'])
      assert.deepEqual(passes,glow===0?[]:glow===100?[['East',1],['East',1]]:[['East',glow/50]])
    }
  }
})

test('export respects offsets, silence and sample-only preview text',()=>{
  const c=context(1280,720)
  const lines=parseLrc('[00:01]First\n[00:02]\n[00:03]Next')
  const paint=captionPainter({lines,delay:.2,size:100,x:40,y:25,motion:false})
  paint(c,1.19)
  paint(c,1.2)
  paint(c,2.2)
  paint(c,3.2)
  assert.deepEqual(c.draws.map(d=>d.text),['First','Next'])
  assert.deepEqual(c.draws[0],{text:'First',x:512,y:180,alpha:1})
  assert.equal(paint(c,2.5,true),true)
  paint(c,2.5)
  assert.equal(c.draws.length,3)
})

test('motion settles without measuring the same cue on every frame',()=>{
  const c=context(720,1280)
  const paint=captionPainter({lines:parseLrc('[00:03]Next'),delay:0,size:100,x:50,y:50,motion:true})
  paint(c,3)
  const count=c.measures
  paint(c,3.25)
  assert.equal(c.measures,count)
  assert.ok(c.draws[0].y>c.draws[1].y)
  assert.equal(c.draws[1].alpha,1)
})

test('layout scales, wraps and stays within wide, square and vertical frames',()=>{
  for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[3840,2160]]){
    const c=context(w,h)
    const size=value=>layoutCaption(c,'Test',{size:value,x:50,y:50}).px
    assert.equal(size(200),4*size(50))
    for(const n of [0,100]){
      for(const text of ['A complete line of lyrics that wraps across the screen','a'.repeat(90)]){
        const {rows,x,y,step}=layoutCaption(c,text,{size:200,x:n,y:n})
        assert.equal(rows.join('').replaceAll(' ',''),text.replaceAll(' ',''))
        assert.ok(rows.length<=3 && rows.length>1)
        assert.ok(Math.min(y,h-y)>=rows.length*step/2)
        for(const row of rows) assert.ok(Math.min(x,w-x)>=c.measureText(row).width/2)
      }
    }
  }
})
