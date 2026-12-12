const assert = require('node:assert/strict')
const {test} = require('node:test')
const {sample,drive,defaults,frameBudget,presets,nearDetail,cullScenery} = require('./pico.js')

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

test('presets preserve close detail and have separate dynamic scale floors',()=>{
  assert.equal(defaults.preset,'balanced')
  for(const profile of Object.values(presets)){
    assert.ok(nearDetail(9**2,1,false,profile))
    assert.equal(nearDetail(80**2,1,true,profile),false)
    const budget=frameBudget(profile)
    for(let i=0;i<500;i++)budget(1/45,90)
    assert.equal(budget(0,90),profile.minScale)
  }
  assert.equal(nearDetail(40**2,2,false,presets.quality),true)
  assert.equal(nearDetail(40**2,2,false,presets.balanced),false)
})

test('a mixed batch retains colors, switches once per crossing and restores on exit',()=>{
  const attribute=itemSize=>({itemSize,array:new Float32Array(3*itemSize),clearUpdateRanges(){},addUpdateRange(){}})
  const mesh=()=>({count:0,instanceMatrix:attribute(16),instanceColor:attribute(3)})
  const obj=mesh(),far=mesh(),matrices=new Float32Array(48)
  const colors=new Float32Array([1,0,0,0,1,0,0,0,1])
  matrices[14]=-10
  matrices[30]=-30
  matrices[46]=40
  const batches=[{obj,colors,matrices,radii:[1,1,1]}]
  const lod={profile:presets.balanced,batches:new Map([[obj,{far,near:new Uint8Array(3)}]])}
  const camera={position:{x:0,z:0},rotation:{y:0},userData:{lod},fov:100,aspect:1}
  const check=(z,nearCount,farCount)=>{
    camera.position.z=z
    cullScenery(batches,camera)
    assert.deepEqual([obj.count,far.count],[nearCount,farCount])
  }
  check(0,1,1)
  assert.equal(far.instanceMatrix.array[14],-30)
  assert.equal(far.instanceColor.array[1],1)
  check(-6,2,0)
  check(-4,2,0)
  check(0,1,1)
  camera.userData.lod=null
  cullScenery(batches,camera)
  assert.equal(obj.count,3)
  assert.deepEqual(obj.instanceColor.array,colors)
  assert.deepEqual(obj.instanceMatrix.array,matrices)
})
