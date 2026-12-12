const assert = require('node:assert/strict')
const {test} = require('node:test')
const {sample,drive,defaults,frameBudget} = require('./pico.js')

const fist = (x,y=0,curl=1) => ({point:{x,y,z:0},curl})
const wheel = (left,right,prev={steer:0},cfg=defaults) => drive(left,right,prev,.016,cfg)

test('lower fist determines direction, dead zone filters small jitter',()=>{
  assert.ok(wheel(fist(-.2,-.1),fist(.2)).steer<0)
  assert.ok(wheel(fist(-.2),fist(.2,-.1)).steer>0)
  assert.equal(wheel(fist(-.2,.01),fist(.2)).steer,0)
})
test('full throttle by default, variable throttle only when enabled',()=>{
  for(const x of [.08,.12,.23,.36])assert.equal(wheel(fist(-x),fist(x)).throttle,1)
  const variable=x=>wheel(fist(-x),fist(x),{steer:0},{...defaults,variable:true}).throttle
  assert.ok(variable(.1)<variable(.2))
  assert.equal(variable(.25),1)
})
test('midpoint movement while turning activates drift in both directions',()=>{
  const held=wheel(fist(-.2),fist(.2))
  const turn=wheel(fist(-.2,.14),fist(.2,-.14),held)
  assert.equal(turn.drift,false)
  assert.equal(wheel(fist(-.2,.12),fist(.2,.12),held).drift,false)
  for(const offset of [-.12,.12]){
    const shift=(dy,prev)=>wheel(fist(-.2,.14+dy),fist(.2,-.14+dy),prev)
    const drifting=shift(offset,turn)
    assert.ok(drifting.drift)
    assert.ok(shift(offset*.6,drifting).drift)
    assert.equal(shift(0,drifting).drift,false)
    assert.ok(wheel(fist(-.2,0,0),fist(.2),drifting).brake)
  }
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

test('render scale adapts to sustained misses, not isolated stalls',()=>{
  const step=frameBudget()
  assert.equal(step(.4,90),1)
  for(let i=0;i<50;i++)step(1/45,90)
  assert.equal(step(0,90),.95)
  for(let i=0;i<300;i++)step(1/45,90)
  assert.equal(step(0,90),.8)
  for(let i=0;i<360;i++)step(1/90,90)
  assert.equal(step(0,90),.8)
  for(let i=0;i<2200;i++)step(1/90,90)
  assert.equal(step(0,90),1)
})
