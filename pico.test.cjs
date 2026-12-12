const assert = require('node:assert/strict')
const {test} = require('node:test')
const {sample,drive,defaults} = require('./pico.js')

const fist = (x,y=0,curl=1) => ({point:{x,y,z:0},curl})
const wheel = (left,right,prev={steer:0},cfg=defaults) => drive(left,right,prev,.016,cfg)

test('lower fist determines direction, dead zone filters small jitter',()=>{
  assert.ok(wheel(fist(-.2,-.1),fist(.2)).steer<0)
  assert.ok(wheel(fist(-.2),fist(.2,-.1)).steer>0)
  assert.equal(wheel(fist(-.2,.01),fist(.2)).steer,0)
})
test('speed follows separation and caps at configured distance',()=>{
  assert.ok(wheel(fist(-.1),fist(.1)).throttle < wheel(fist(-.2),fist(.2)).throttle)
  assert.equal(wheel(fist(-.25),fist(.25)).throttle,1)
})
test('release and implausible distances brake immediately',()=>{
  const held=wheel(fist(-.2),fist(.2))
  assert.equal(wheel(fist(-.2),fist(.2,0,.6),held).grip,true)
  for(const right of [fist(.2,0,.4),fist(-.19),fist(.8)]){
    assert.deepEqual(wheel(fist(-.2),right,held),{grip:false,steer:0,brake:true,throttle:0})
  }
})
test('joint sampling distinguishes fists, extended fingers and missing joints',()=>{
  const hand={get:name=>name}
  const read=tip=>sample(hand,{getJointPose:name=>{
    const y=name==='wrist'?0:name.endsWith('tip')?tip:.09
    return y==null?null:{transform:{position:{x:0,y,z:0}}}
  }},{})
  assert.ok(read(.06).curl>.65)
  assert.ok(read(.17).curl<.55)
  assert.equal(read(null),undefined)
})

test('brief occlusion holds steering but a visible open hand always brakes',()=>{
  const held=wheel(fist(-.2),fist(.2))
  const gap=drive(null,fist(.2),held,.05,defaults)
  assert.ok(gap.grip)
  assert.ok(drive(null,fist(.2),gap,.06,defaults).brake)
  assert.ok(drive(null,fist(.2,0,.2),gap,.01,defaults).brake)
  assert.ok(drive(null,null,held,.01,{...defaults,grace:0}).brake)
})
