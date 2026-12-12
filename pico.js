// The host game bundles Three.js privately. index.html supplies its constructors.
(() => {
  const fields = [
    ['stereo','stereo','%',0,130,5,100],
    ['resolution','resolution','%',50,130,10,100],
    ['curl','curl','%',40,90,5,65],
    ['angle','angle','°',20,65,5,55],
    ['dead','dead','°',0,12,1,4],
    ['drift','driftDistance','cm',6,20,1,10],
    ['span','span','cm',30,65,1,45],
    ['grace','grace','ms',0,200,10,100],
    ['smooth','smooth','ms',0,240,10,120]
  ]
  const defaults = Object.fromEntries(fields.map(([key,,,,,,v]) => [key,v]))
  defaults.variable=false
  const clamp = x => Math.max(0,Math.min(1,x))
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
  function sample(hand,frame,space) {
    const joint = name => {
      const j = hand.get(name)
      return j && frame.getJointPose(j,space)?.transform.position
    }
    const wrist = joint('wrist'), center = joint('middle-finger-metacarpal')
    if (!wrist || !center) return
    const curls=[]
    for (const finger of ['index','middle','ring','pinky']) {
      const base = joint(finger+'-finger-phalanx-proximal')
      const tip = joint(finger+'-finger-tip')
      if (!base || !tip) continue
      // Normalize by palm length so different hand sizes use the same threshold.
      curls.push(clamp((1.68-distance(tip,wrist)/Math.max(.025,distance(base,wrist)))/1.05))
    }
    if(curls.length<3)return
    curls.sort((a,b)=>a-b)
    return {point:center,curl:(curls[1]+curls[curls.length-2])/2}
  }

  function drive(left,right,prev,dt,cfg) {
    const threshold = cfg.curl/100 - (prev.grip ? .1 : 0)
    if((!left || !right) && prev.grip && (prev.lost||0)+dt<=cfg.grace/1000 &&
      (!left || left.curl>=threshold) && (!right || right.curl>=threshold))
      return {...prev,lost:(prev.lost||0)+dt}
    const span = left && right ? distance(left.point,right.point) : 0
    if (span < .12 || span > .85 || left.curl < threshold || right.curl < threshold)
      return {grip:false,brake:true,steer:0,throttle:0}
    const angle = Math.asin((left.point.y-right.point.y)/span)*180/Math.PI
    const target = Math.sign(angle)*clamp((Math.abs(angle)-cfg.dead)/(cfg.angle-cfg.dead))
    const blend = cfg.smooth ? 1-Math.exp(-dt*1000/cfg.smooth) : 1
    const targetSpeed = .2+.8*clamp((span*100-18)/(cfg.span-18))
    const throttle = !cfg.variable ? 1 : prev.grip ? prev.throttle+(targetSpeed-prev.throttle)*blend : targetSpeed
    // Rotation changes the height difference. Translation moves the midpoint.
    const mid=(left.point.y+right.point.y)/2
    let neutral=prev.neutral??mid
    const offset=Math.abs(mid-neutral)
    const drift=offset>=cfg.drift/100*(prev.drift?.45:1) && Math.abs(target)>(prev.drift?.1:.18)
    if(!drift && Math.abs(target)<.1) neutral+=(mid-neutral)*(1-Math.exp(-dt*2))
    return {grip:true,brake:false,steer:prev.steer+(target-prev.steer)*blend,throttle,neutral,drift}
  }
  const presets={
    quality:{title:'quality',near:52,range:1.25,foveation:.35,minScale:.95,help:'qualityHelp'},
    balanced:{title:'balanced',near:24,range:1,foveation:.7,minScale:.8,help:'balancedHelp'},
    performance:{title:'performance',near:10,range:.72,foveation:.85,minScale:.75,help:'performanceHelp'}
  }
  defaults.preset='balanced'

  // Use a wider exit radius to avoid flicker near a detail boundary.
  function nearDetail(distanceSq,radius,wasNear,profile){
    const limit=(profile.near+radius)*(wasNear?1.15:1)
    return distanceSq<=limit*limit
  }

  function writeInstance(mesh,matrices,colors,id){
    const index=mesh.count++
    const out=mesh.instanceMatrix.array
    for(let k=0;k<16;k++)out[index*16+k]=matrices[id*16+k]
    if(colors){
      const rgb=mesh.instanceColor.array
      for(let k=0;k<3;k++)rgb[index*3+k]=colors[id*3+k]
    }
  }

  function upload(mesh){
    if(!mesh.count)return
    for(const attribute of [mesh.instanceMatrix,mesh.instanceColor]){
      if(!attribute)continue
      attribute.clearUpdateRanges()
      attribute.addUpdateRange(0,mesh.count*attribute.itemSize)
      attribute.needsUpdate=true
    }
  }

  // Each instance goes into exactly one draw batch. Source arrays stay immutable.
  function cullScenery(batches,camera){
    if(camera.userData.reuse)return
    const lod=camera.userData.lod
    const sin=-Math.sin(camera.rotation.y),cos=-Math.cos(camera.rotation.y)
    const slope=Math.tan(camera.fov*Math.PI/360)*camera.aspect*1.13
    for(const {obj,matrices,colors,radii} of batches){
      const split=lod?.batches.get(obj)
      obj.count=0
      // Small groups (e.g. balloons) were drawn in full on desktop.
      if(!lod && radii.length<10){
        for(let id=0;id<radii.length;id++)writeInstance(obj,matrices,colors,id)
        upload(obj)
        continue
      }
      if(split)split.far.count=0
      for(let id=0;id<radii.length;id++){
        const x=matrices[id*16+12]-camera.position.x
        const z=matrices[id*16+14]-camera.position.z
        const depth=x*sin+z*cos, r=radii[id]
        const end=lod?lod.profile.range*Math.min(205,74+r*8):Math.min(340,125+r*12)
        if(depth < -r || depth>end || Math.abs(x*cos-z*sin)>depth*slope+r*(1+slope))continue
        let target=obj
        if(split){
          const near=nearDetail(x*x+z*z,r,split.near[id],lod.profile)
          split.near[id]=Number(near)
          if(!near)target=split.far
        }
        writeInstance(target,matrices,colors,id)
      }
      upload(obj)
      if(split)upload(split.far)
    }
  }

  // Compare frame intervals with the headset refresh period. Ignore pauses and
  // allow several stable seconds before increasing the render area again.
  function frameBudget(profile=presets.balanced){
    let scale=1, stable=0, total=0, missed=0, frames=0
    return (dt,hz)=>{
      if(dt<=0 || dt>.1)return scale
      total+=dt
      frames++
      if(dt>1.45/(hz||60))missed++
      if(total>=1){
        if(missed/frames>.1){
          scale=Math.max(profile.minScale,scale-.05)
          stable=0
        }else if(missed/frames<.025){
          if(++stable>=5){
            scale=Math.min(1,scale+.05)
            stable=0
          }
        }else stable=0
        total=missed=frames=0
      }
      return scale
    }
  }
  if (typeof window === 'undefined') {
    module.exports = {drive,sample,defaults,frameBudget,presets,nearDetail,cullScenery}
    return
  }

  window.cullScenery=cullScenery

  // Sample the original curves less densely in VR. Preserve profile rows
  // (icing, stripes) and the tunnel's color indices.
  window.compactScenery = (build,name) => {
    const {patch,lathe,ellipsoid,rod,cord}=build
    build.patch=(u,v,point,...flags)=>{
      const columns=u>=12?Math.ceil(u*.55):u
      const rows=v>=20 && name!=='tunnel'?Math.ceil(v*.5):v
      patch(columns,rows,point,...flags)
    }
    build.lathe=(n,...args)=>lathe(Math.max(7,Math.ceil(n*.56)),...args)
    build.ellipsoid=(center,x,y,z,color,u=10,v=6,angle)=>{
      if(Math.max(x,y,z)<.08)return
      ellipsoid(center,x,y,z,color,Math.max(5,Math.ceil(u*.62)),Math.max(3,Math.ceil(v*.6)),angle)
    }
    build.rod=(a,b,r,color)=>rod(a,b,r,color,3)
    build.cord=(points,r,color,steps=12)=>cord(points,r,color,Math.max(4,Math.ceil(steps*.55)),3)
  }

  function prepareScenery({scene,makeProps,makeCastle,Lambert,Sphere,roadShadow}){
    const props=makeProps(true)
    const castle=makeCastle(true)
    const lit=new Lambert({vertexColors:true})
    const batches=new Map(),castles=[]
    scene.traverse(obj=>{
      if(obj.name===castle.name){
        castles.push({root:obj,original:obj.children.map(m=>[m.geometry,m.material]),near:true})
        return
      }
      if(!obj.isInstancedMesh || !obj.userData.scenery)return
      let geometry
      if(obj.userData.prop){
        geometry=props[obj.userData.prop].children[0].geometry
      }else if(obj.geometry.type==='SphereGeometry'){
        const p=obj.geometry.parameters
        geometry=new Sphere(p.radius,9,6,p.phiStart,p.phiLength,p.thetaStart,p.thetaLength)
      }else return
      const far=obj.clone()
      far.geometry=geometry
      if(obj.material.isMeshStandardMaterial && obj.material.vertexColors)far.material=lit
      far.count=0
      far.frustumCulled=false
      batches.set(obj,{far,near:new Uint8Array(obj.instanceMatrix.count)})
    })
    for(const {far} of batches.values())scene.add(far)
    function castleDetail(item,near){
      if(item.near===near)return
      item.near=near
      item.root.children.forEach((mesh,i)=>{
        mesh.geometry=near?item.original[i][0]:castle.children[i].geometry
        mesh.material=near?item.original[i][1]:lit
      })
    }
    return {
      batches,
      enable(profile){
        this.profile=profile
        roadShadow.visible=!profile
        for(const {far,near} of batches.values()){
          near.fill(0)
          far.visible=!!profile
          far.count=0
        }
        if(!profile)for(const item of castles)castleDetail(item,true)
      },
      update(position){
        for(const item of castles){
          const root=item.root
          castleDetail(item,nearDetail(root.position.distanceToSquared(position),32*root.scale.x,item.near,this.profile))
        }
      }
    }
  }

  // Batch the solid parts by finish so trim and stitches share draw calls.
  function cockpit({Group,Metal,Basic,Sphere,Ring,Box,batch}) {
    const wheel=new Group()
    function parts(parent,material){
      const b=batch(parent,material)
      return {
        ball:(color,x,y,z,w,h,d,angle=0)=>b.part(new Sphere(1,w<.04?6:14,w<.04?4:9).scale(w,h,d),color,x,y,z,0,0,angle),
        bar:(color,x,y,z,w,h,d,angle=0)=>b.part(new Box(w,h,d,2,Math.min(w,h,d)*.45),color,x,y,z,0,0,angle),
        rim:(color,r,t,z,angle=0,length=Math.PI*2)=>b.part(new Ring(r,t,10,Math.ceil(84*length/(Math.PI*2)),length),color,0,0,z,0,0,angle-length/2),
        finish:b.finish
      }
    }
    const paint=new Metal({vertexColors:true,roughness:.23,metalness:.24})
    const leather=new Metal({vertexColors:true,roughness:.58})
    const light=new Basic({vertexColors:true})
    const cherry='#f32156', vanilla='#fff1d2', gold='#ffb533', plum='#451637'
    const shell=parts(wheel,paint), grips=parts(wheel,leather), leds=parts(wheel,light)
    shell.rim(cherry,1,.137,0)
    shell.rim(vanilla,.934,.028,.121)
    shell.rim(gold,1.113,.019,.073)
    for(const side of [-1,1]){
      const a=side===1?0:Math.PI
      grips.rim(plum,1,.151,0,a,1.16)
      for(const end of [-1,1]){
        shell.rim(gold,1,.157,0,a+end*.59,.065)
        shell.rim(vanilla,1,.15,0,a+end*.67,.072)
      }
      shell.bar(plum,.59*side,.035,0,.84,.31,.17,side*.12)
      shell.bar(cherry,.59*side,.06,.09,.78,.21,.09,side*.12)
      shell.ball(gold,.62*side,.06,.151,.092,.092,.04)
      leds.ball('#fff7bd',.62*side,.06,.184,.052,.052,.015)
      for(let j=0;j<8;j++) {
        const a=.8+j*.071
        shell.ball(vanilla,side*Math.cos(a),Math.sin(a),.138,.018,.029,.01,a*side)
      }
    }
    shell.bar(plum,0,-.6,0,.36,.83,.17)
    shell.bar(gold,0,-.6,.09,.23,.75,.08)
    shell.bar(cherry,0,-.6,.13,.11,.6,.05)
    shell.ball(plum,0,0,.08,.46,.46,.18)
    shell.rim(gold,.384,.042,.198)
    shell.ball(vanilla,0,0,.187,.36,.36,.091)
    for(const side of [-1,1]){
      shell.bar('#229975',side*.055,.062,.284,.027,.225,.022,side*.51)
      shell.ball(cherry,side*.109,-.077,.278,.112,.113,.062)
      leds.ball('#ffe9e2',side*.11-.035,-.04,.335,.025,.026,.01)
    }
    shell.ball('#3ddb94',.091,.17,.282,.104,.046,.029,.36)
    shell.rim(plum,1,.151,0,Math.PI/2,.31)
    leds.rim('#79fff3',1,.156,0,Math.PI/2,.18)
    shell.finish()
    grips.finish()
    leds.finish()
    const hands=[-1,1].map(side=>{
      const hand=new Group(), fingers=new Group()
      wheel.add(hand)
      hand.add(fingers)
      const glove=parts(hand,leather), knuckles=parts(fingers,leather)
      glove.bar(cherry,.045,-.34,-.04,.39,.36,.29,.12)
      glove.bar('#42e6cd',.035,-.246,.02,.46,.139,.35,.12)
      glove.ball('#fff5e8',.05,-.008,.071,.222,.26,.174)
      glove.ball('#fff8ed',-.132,-.015,.219,.092,.166,.087,-.55)
      for(let i=0;i<4;i++){
        knuckles.ball('#fffbf0',-.023+i*.018,.172-i*.092,.184,.183-i*.009,.069,.087,.13)
      }
      glove.finish()
      knuckles.finish()
      hand.scale.x=side
      return {hand,fingers,side}
    })
    return (angle,open,size,y)=>{
      wheel.position.set(0,y,-1.08)
      wheel.scale.setScalar(size)
      wheel.rotation.set(-Math.PI/7,0,-angle)
      for(const {hand,fingers,side} of hands){
        hand.position.x=side*(1+open*.29)
        fingers.rotation.z=-open*1.12
        fingers.position.y=open*.16
        hand.rotation.z=side*open*.22
      }
      return wheel
    }
  }

  window.installPico = api => {
    const {renderer,scene,race,Group,Camera,panel,start,reset,resume,pause,unlock,surface} = api
    const tr=window.rallyText
    const cfg = {...defaults}
    const storage = 'rally.pico.v1'
    try {
      const saved = JSON.parse(localStorage.getItem(storage))
      cfg.variable=saved?.variable===true
      if(Object.hasOwn(presets,saved?.preset))cfg.preset=saved.preset
      for(const [key,,,min,max] of fields)
        if(Number.isFinite(saved?.[key]) && saved[key]>=min && saved[key]<=max) cfg[key]=saved[key]
    } catch {}
    const dialog = document.createElement('dialog')
    dialog.id='picoSetup'
    dialog.innerHTML=`<style>
      #picoOpen{height:2.65em;padding:0 1em;border-radius:2em;background:#35204a;color:white;border:3px solid white}
      #picoSetup{box-sizing:border-box;width:min(94vw,560px);max-height:92dvh;padding:22px;border:3px solid #fff6e1;border-radius:28px;background:#301738;color:#fff8ee;font:600 16px/1.45 system-ui;overflow:auto;user-select:none}
      #picoSetup::backdrop{background:#23132cb5;backdrop-filter:blur(6px)}
      #picoSetup h2{font-size:23px;margin:0;color:#ffdc58}
      #picoSetup label{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(60px,1fr) 4em;gap:10px;align-items:center;margin:10px 0}
      #picoSetup,#picoSetup *{touch-action:pan-y}
      #picoSetup select{grid-column:2/-1;border:1px solid #c996c3;color:#fff8ee;background:#49284e;padding:9px;border-radius:14px;font:inherit}
      #picoSetup .modes button{white-space:normal;overflow-wrap:anywhere}
      @media(max-width:480px){
        #picoSetup{padding:16px;font-size:14px}
        #picoSetup .modes button,#picoSetup footer button{font-size:13px;padding:8px 4px}
        #picoSetup footer{bottom:-16px}
      }
      #picoSetup input{width:100%;margin:0;accent-color:#39dfc0;touch-action:pan-y}
      #picoSetup output{text-align:right;color:#60f6d6}
      #picoSetup .modes{display:flex;gap:6px;background:#1e102a;padding:5px;border-radius:24px}
      #picoSetup .modes button{flex:1;background:transparent;color:#ffe6ee;padding:10px 2px}
      #picoSetup .modes button[aria-pressed=true]{background:#59eed0;color:#24132e}
      #picoSetup .modeHelp{margin:6px 0 12px;color:#a6f8e9}
      #picoSetup footer{display:flex;gap:8px;flex-wrap:wrap;position:sticky;bottom:-22px;background:#301738;padding:12px 0 18px}
      #picoSetup button{font:700 16px system-ui;padding:10px 16px;border:0;border-radius:24px;color:#301738;background:#fff4df}
      #picoSetup #enterVR{flex:1;background:#ffdb5b}
      #picoSetup small{display:block;color:#fcbcd3}
      #picoSetup p{margin:10px 0}
      @media(max-width:420px){
        #picoSetup .modes{flex-wrap:wrap;border-radius:18px}
        #picoSetup .modes button{flex:1 1 100%;padding:7px}
        #picoSetup footer{bottom:-16px}
      }
      @media(max-width:650px){#picoOpen{font-size:12px;padding:0 .55em}}
    </style>
    <h2 data-text="cockpit"></h2>
    <label><span data-text="language"></span><select id="settingsLanguage"></select></label>
    <p data-text="intro"></p>
    <section></section>
    <small data-text="notes"></small>
    <p id="lastRaceStats"></p>
    <p role="status"></p>
    <footer><button data-text="back"></button><button data-text="reset"></button><button id="enterVR" data-text="enter"></button></footer>`
    document.body.append(dialog)
    const open = document.createElement('button')
    open.id='picoOpen'
    open.dataset.text='settings'
    open.textContent=tr('settings')
    window.rallyLanguage.localize(dialog)
    window.rallyLanguage.selector(dialog.querySelector('#settingsLanguage'))
    document.querySelector('nav').prepend(open)
    let resumeOnClose=false
    open.onclick=()=>{
      resumeOnClose=!race.paused && ['count','running'].includes(race.phase)
      if(resumeOnClose) pause()
      dialog.showModal()
    }
    dialog.onclose=()=>{
      if(resumeOnClose && !active) resume()
      resumeOnClose=false
    }
    const [back,restore,enter] = dialog.querySelectorAll('button')
    const status = dialog.querySelector('[role=status]')
    function message(key,detail=''){
      status.dataset.key=key
      status.dataset.detail=detail
      status.textContent=tr(key)+detail
    }
    window.addEventListener('rallylanguage',()=>{
      controls()
      if(status.dataset.key)message(status.dataset.key,status.dataset.detail)
      if(previousStats)renderStats()
      progress=-1
      lastTip=lastText=''
    })
    back.onclick=()=>dialog.close()
    function controls(){
      const section=dialog.querySelector('section')
      section.innerHTML='<div class="modes" role="group" data-label="graphics"></div><small class="modeHelp"></small>'
      const modes=section.querySelector('.modes')
      const help=section.querySelector('.modeHelp')
      for(const [id,profile] of Object.entries(presets)){
        const button=document.createElement('button')
        button.textContent=tr(profile.title)
        button.setAttribute('aria-pressed',String(cfg.preset===id))
        if(cfg.preset===id)help.textContent=tr(profile.help)
        button.onclick=()=>{
          cfg.preset=id
          for(const option of modes.children)option.setAttribute('aria-pressed',String(button===option))
          help.textContent=tr(profile.help)
          save()
        }
        modes.append(button)
      }
      for(const [key,title,unit,min,max,step] of fields){
        if(key==='span'){
          const toggle=document.createElement('label')
          toggle.innerHTML='<span data-text="variable"></span><input type="checkbox"><output></output>'
          const check=toggle.querySelector('input')
          check.checked=cfg.variable
          toggle.querySelector('output').value=tr(cfg.variable?'on':'off')
          check.onchange=()=>{cfg.variable=check.checked;save();controls()}
          section.append(toggle)
          if(!cfg.variable) continue
        }
        const row=document.createElement('label')
        row.innerHTML=`${tr(title)}<input type="range" min="${min}" max="${max}" step="${step}" value="${cfg[key]}"><output>${cfg[key]}${unit}</output>`
        const slider=row.querySelector('input')
        slider.oninput=()=>{
          cfg[key]=slider.valueAsNumber
          row.querySelector('output').value=cfg[key]+unit
          save()
        }
        section.append(row)
      }
      window.rallyLanguage.localize(section)
    }
    function save(){
      try {localStorage.setItem(storage,JSON.stringify(cfg))}
      catch { message('storage') }
    }
    restore.onclick=()=>{Object.assign(cfg,defaults);controls();save()}
    controls()
    const switchButton=document.getElementById('picoSwitch')
    let supported=!!navigator.xr, pending=false, continuing=false
    if(navigator.xr?.isSessionSupported){
      navigator.xr.isSessionSupported('immersive-vr').then(ok=>{
        supported=ok
        switchButton.hidden=!ok
        enter.disabled=!ok || pending
        if(!ok) message('unsupported')
      }).catch(()=>{supported=false})
    }
    if(!navigator.xr) {
      enter.disabled=true
      message('secure')
    }
    const rig=new Group(), camera=new Camera(60,1,.06,610)
    const canvas=document.createElement('canvas')
    canvas.width=1152
    canvas.height=192
    const ctx=canvas.getContext('2d')
    const board=panel(canvas,.99,.165)
    ctx.scale(1.5,1.5)
    ctx.translate(-96,0)
    board.renderOrder=10000
    let animateWheel,wheel,scenery,profile
    let lastYaw, lastX, lastZ
    const sight=new Camera(104,1.3,.06,610)
    rig.add(board)
    const origin=new Group()
    rig.add(origin)
    origin.add(camera)
    const xr=renderer.xr
    let refresh=0, active=false, calibrated=false, input, elapsed, held, tutorial, lastText
    // Use the actual drift timer: a gesture alone cannot start a drift in midair.
    const tipCanvas=document.createElement('canvas')
    tipCanvas.width=640
    tipCanvas.height=216
    const tip=panel(tipCanvas,.47,.159)
    tip.position.set(.465,-.66,-1.08)
    tip.rotation.set(-.42,-.38,0,'YXZ')
    tip.renderOrder=9999
    const ink=tipCanvas.getContext('2d')
    const sparks=document.createElement('canvas')
    sparks.width=sparks.height=512
    const glowPen=sparks.getContext('2d')
    glowPen.translate(256,256)
    glowPen.strokeStyle=glowPen.shadowColor='white'
    glowPen.shadowBlur=16
    glowPen.lineCap='round'
    for(let i=0;i<12;i++){
      glowPen.rotate(Math.PI/6)
      glowPen.lineWidth=9
      glowPen.beginPath()
      glowPen.arc(0,0,184,0,.38)
      glowPen.stroke()
      glowPen.lineWidth=5
      glowPen.beginPath()
      glowPen.moveTo(201,0)
      glowPen.lineTo(i%2?217:235,0)
      glowPen.stroke()
    }
    const flare=panel(sparks,.47,.47)
    flare.renderOrder=9998
    flare.material.depthTest=true
    rig.add(tip,flare)
    let lastTip=''
    function drawDrift(){
      tip.visible=!tutorial && race.phase!=='done'
      const charge=race.player.drift
      flare.visible=tip.visible && charge>0
      if(!tip.visible)return
      const ready=charge>=.52
      const color=ready?'#ffdb46':'#45fff1'
      if(flare.visible){
        flare.position.copy(wheel.position)
        flare.rotation.set(wheel.rotation.x,0,Math.sign(race.player.steer)*elapsed*1.8)
        flare.material.color.set(color)
        flare.scale.setScalar(1+.035*Math.sin(elapsed*12))
      }
      const title=ready?tr('charged'):charge>0?tr('drifting'):tr('corner')
      const action=ready?tr('center'):charge>0?tr('hold'):tr('raise',cfg.drift)
      const level=Math.min(12,Math.floor(charge/.52*12))
      const key=title+action+level
      if(key===lastTip)return
      lastTip=key
      ink.clearRect(0,0,640,216)
      ink.fillStyle=ready?'#682346':'#2c153ced'
      ink.strokeStyle=color
      ink.lineWidth=5
      ink.beginPath()
      ink.roundRect(5,5,630,206,52)
      ink.fill()
      ink.stroke()
      ink.textAlign='center'
      ink.font='900 60px system-ui'
      ink.fillStyle=color
      ink.fillText(title,320,81,570)
      ink.font='bold 49px system-ui'
      ink.fillStyle='#fff6e9'
      ink.fillText(action,320,148,588)
      if(charge>0){
        for(let i=0;i<12;i++){
          ink.fillStyle=i<level?color:'#ffffff45'
          ink.fillRect(60+i*44,174,36,12)
        }
      }
      tip.material.map.needsUpdate=true
    }
    function draw(hands,dt) {
      const done=race.phase==='done'
      const count=race.phase==='count'
      const step=Math.floor(elapsed/2)%5
      const hint=tutorial && tr([continuing?'gripResume':'gripStart','tilt',cfg.variable?'spread':'gas','driftTip','openHand'][step])
      const indicator=h=>!h?tr('lost'):input.grip || h.curl>=cfg.curl/100?tr('grip'):tr('open')
      const text=done?tr('replay',race.place):tutorial?hint:count?String(Math.ceil(race.countdown/.8)):
        `${Math.round(race.player.v*3.6)} km/h   ·   ${tr('place',race.place)}   ·   ${input.brake?tr('brake'):race.player.drift>0?tr('drift'):Math.round(input.throttle*100)+'%'}`
      const detail=tutorial || !input.grip ? tr('hands',indicator(hands.left),indicator(hands.right)):''
      animateWheel(tutorial?(step===3?.46:step===1?-.65*Math.sin((elapsed-2)*Math.PI):0):input.steer*cfg.angle*Math.PI/180,
        tutorial?(step===4?1:0):Number(input.brake),
        tutorial?.208+(cfg.variable && step===2?.036*Math.sin(elapsed*4):0):.132,tutorial?-.235:-.73)
      if(tutorial && step===3)wheel.position.y+=.1*Math.sin(elapsed*Math.PI)
      drawDrift()
      board.position.set(0,tutorial?.132:.36,-1.12)
      const key=text+detail
      refresh-=dt
      if(key===lastText || refresh>0)return
      refresh=.08
      lastText=key
      ctx.clearRect(96,0,768,128)
      ctx.fillStyle='#301738ed'
      ctx.beginPath()
      ctx.roundRect(135,10,690,detail?108:68,32)
      ctx.fill()
      ctx.textAlign='center'
      ctx.font='bold 34px system-ui'
      ctx.fillStyle='#ffdf66'
      ctx.fillText(text,480,56,640)
      ctx.font='bold 24px system-ui'
      ctx.fillStyle='#9efee9'
      ctx.fillText(detail,480,96,625)
      board.material.map.needsUpdate=true
    }
    const exitCanvas=document.createElement('canvas')
    exitCanvas.width=512
    exitCanvas.height=160
    const exitButton=new Group()
    exitButton.position.set(.72,.4,-1.02)
    exitButton.rotation.set(-.32,-.65,0,'YXZ')
    const inverse=exitButton.quaternion.clone().invert()
    const cap=new Group()
    exitButton.add(cap)
    const enamel=api.batch(cap,new api.Metal({vertexColors:true,roughness:.2,metalness:.24}))
    enamel.part(new api.Box(.39,.161,.088,6,.044),'#8c144d',0,-.009,-.054)
    enamel.part(new api.Box(.386,.155,.068,6,.034),'#ffcf69',0,0,-.032)
    enamel.part(new api.Box(.374,.142,.066,6,.033),'#ff386c',0,0,-.024)
    enamel.finish()
    const face=panel(exitCanvas,.358,.124)
    face.position.z=.011
    face.renderOrder=10001
    cap.add(face)
    const haze=document.createElement('canvas')
    haze.width=256
    haze.height=128
    const glow=haze.getContext('2d')
    glow.shadowBlur=22
    glow.shadowColor='#ff5487'
    glow.fillStyle='#ff608c'
    glow.beginPath()
    glow.roundRect(37,28,182,72,36)
    glow.fill()
    const halo=panel(haze,.54,.27)
    halo.material.depthTest=true
    halo.position.z=-.06
    cap.add(halo)
    let spring=1,velocity=0
    const label=exitCanvas.getContext('2d')
    const cursorCanvas=document.createElement('canvas')
    cursorCanvas.width=cursorCanvas.height=64
    const pen=cursorCanvas.getContext('2d')
    pen.beginPath()
    pen.arc(32,32,18,0,Math.PI*2)
    pen.fillStyle='white'
    pen.fill()
    pen.lineWidth=6
    pen.strokeStyle='#422141'
    pen.stroke()
    const cursor=panel(cursorCanvas,.018,.018)
    cursor.renderOrder=10002
    const viewer=new Group()
    origin.add(viewer)
    viewer.add(cursor)
    rig.add(exitButton)
    const direction=viewer.position.clone(), head=viewer.position.clone()
    let heading=0,dwell=0,progress=-1,exiting=false
    function aim(pose,dt,session){
      if(!pose || session.visibilityState!=='visible'){
        dwell=0
        return
      }
      viewer.position.copy(pose.transform.position)
      viewer.quaternion.copy(pose.transform.orientation)
      direction.set(0,0,-1).applyQuaternion(viewer.quaternion).applyQuaternion(origin.quaternion)
      heading=Math.atan2(-direction.x,-direction.z)
      head.copy(viewer.position).applyQuaternion(origin.quaternion).add(origin.position)
        .sub(exitButton.position).applyQuaternion(inverse)
      direction.applyQuaternion(inverse)
      const distance=(.012-head.z)/direction.z
      const x=head.x+direction.x*distance
      const y=head.y+direction.y*distance
      const hit=distance>0 && Math.hypot(Math.max(0,Math.abs(x)-.119),y)<.081
      cursor.visible=hit || (distance>0 && Math.abs(x)<.38 && Math.abs(y)<.23)
      cursor.position.z=cursor.visible?-distance+.008:-1
      const goal=hit?1.13:1
      // Bounded spring steps keep the bounce stable during slow frames.
      for(let t=dt;t>0;t-=.012){
        const h=Math.min(.012,t)
        velocity+=((goal-spring)*340-velocity*18)*h
        spring+=velocity*h
      }
      cap.scale.setScalar(spring)
      halo.material.opacity=hit?.95:.48
      dwell=hit?dwell+dt:0
      if(dwell>=1.5 && !exiting){
        exiting=true
        // Let Three.js finish submitting this frame before tearing down its XR layer.
        queueMicrotask(()=>session.end().catch(()=>{exiting=false;dwell=0}))
      }
      const value=Math.floor(dwell*20)
      if(value===progress)return
      progress=value
      label.clearRect(0,0,512,160)
      const icing=label.createLinearGradient(0,0,0,160)
      icing.addColorStop(0,hit?'#abfff3':'#ffabc3')
      icing.addColorStop(.44,hit?'#14887f':'#e03167')
      icing.addColorStop(1,hit?'#073759':'#760d47')
      label.fillStyle=icing
      label.beginPath()
      label.roundRect(4,4,504,152,65)
      label.fill()
      label.strokeStyle='#fff3de'
      label.lineWidth=6
      label.stroke()
      label.font='bold 48px system-ui'
      label.shadowColor='#5a0d46'
      label.shadowBlur=5
      label.shadowOffsetY=4
      label.fillStyle='white'
      label.textAlign='center'
      label.fillText(hit?tr('aim'):tr('exit'),256,92,442)
      label.shadowBlur=label.shadowOffsetY=0
      label.fillStyle='#55ffe0'
      label.fillRect(64,116,384*clamp(dwell/1.5),12)
      face.material.map.needsUpdate=true
    }
    let rearmed=false
    // Keep only aggregate timings in memory. Exclude tutorials and system overlays.
    const histogram=new Uint32Array(501)
    let samples,totalMs,lastFrame
    let previousStats
    function renderStats(){
      const [mode,avg,p95]=previousStats
      dialog.querySelector('#lastRaceStats').textContent=tr('stats',tr(mode),avg,p95)
    }
    function showStats(){
      if(samples<60)return
      let count=0,p95=0
      while(p95<histogram.length-1 && (count+=histogram[p95])<samples*.95)p95++
      previousStats=[profile.title,(1000*samples/totalMs).toFixed(1),p95===500?'500+':p95]
      renderStats()
    }
    let budget,previousTime,viewportScale=1
    function beforeViews(time,session,views){
      if(session.visibilityState!=='visible'){
        previousTime=lastFrame=undefined
        return
      }
      if(!tutorial && race.phase==='running' && !race.paused){
        const now=performance.now()
        if(lastFrame!==undefined){
          const ms=now-lastFrame
          histogram[Math.min(Math.ceil(ms),500)]++
          samples++
          totalMs+=ms
        }
        lastFrame=now
      }else lastFrame=undefined
      if(previousTime!==undefined){
        const next=budget((time-previousTime)/1000,session.frameRate)
        if(next!==viewportScale){
          viewportScale=next
          xr.setFoveation(Math.min(1,profile.foveation+1-next))
        }
      }
      previousTime=time
      if(views[0]?.requestViewportScale){
        for(const view of views)view.requestViewportScale(viewportScale)
      }
    }
    function update(frame,dt) {
      const space=xr.getReferenceSpace()
      const pose=frame.getViewerPose(space)
      if(!calibrated && pose){
        const {position:p,orientation:q}=pose.transform
        origin.quaternion.copy(q)
        origin.rotation.order='YXZ'
        origin.rotation.set(0,-origin.rotation.y,0)
        origin.position.copy(p).negate().applyQuaternion(origin.quaternion)
        calibrated=true
      }
      aim(pose,dt,frame.session)
      const eyes=xr.getCamera().cameras
      // WebXR replaces each eye's local matrix on every frame.
      if(eyes.length===2 && cfg.stereo!==100){
        for(const i of [12,13,14]){
          const a=eyes[0].matrix.elements[i],b=eyes[1].matrix.elements[i]
          const shift=(b-a)*(1-cfg.stereo/100)/2
          eyes[0].matrix.elements[i]+=shift
          eyes[1].matrix.elements[i]-=shift
        }
      }
      const hands={}
      if(pose && frame.session.visibilityState==='visible'){
        for(const src of frame.session.inputSources)
          if(src.hand) hands[src.handedness]=sample(src.hand,frame,space)
      }
      input=drive(hands.left,hands.right,input,dt,cfg)
      elapsed+=dt
      if(!input.grip) rearmed=true
      held=input.grip ? held+dt : 0
      if(held>=.5 && (tutorial || (race.phase==='done' && rearmed))){
        tutorial=false
        rearmed=false
        if(continuing){
          continuing=false
          resume()
        }else start()
      }
      if(race.phase!=='done') rearmed=false
      draw(hands,dt)
    }
    enter.onclick=()=>enterSpace()
    switchButton.onclick=()=>enterSpace(false,true)
    async function enterSpace(auto=false,keep=false){
      if(active || pending)return
      if(!supported && auto)return start()
      pending=true
      if(keep)pause()
      continuing=keep
      enter.disabled=true
      let session
      try {
        unlock()
        session=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local','hand-tracking']})
        xr.enabled=true
        xr.setReferenceSpaceType('local')
        xr.setFramebufferScaleFactor(cfg.resolution/100)
        if(!keep)reset()
        histogram.fill(0)
        samples=totalMs=0
        lastFrame=undefined
        profile=presets[cfg.preset]
        budget=frameBudget(profile)
        previousTime=undefined
        viewportScale=1
        elapsed=held=dwell=0
        exiting=false
        tutorial=true
        calibrated=false
        lastYaw=undefined
        input=drive(null,null,{},0,cfg)
        if(!animateWheel){
          animateWheel=cockpit(api)
          wheel=animateWheel(0,0,.2,-.25)
          rig.add(wheel)
        }
        scenery??=prepareScenery(api)
        scenery.enable(profile)
        sight.userData.lod=scenery
        scene.add(rig)
        renderer.shadowMap.enabled=false
        surface.material.uniforms.shine.value=0
        active=true
        session.addEventListener('end',()=>{
          showStats()
          active=false
          continuing=false
          scene.remove(rig)
          scenery.enable(null)
          renderer.shadowMap.enabled=true
          surface.material.uniforms.shine.value=1
          xr.enabled=false
          requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')))
          if(['count','running'].includes(race.phase)) pause()
          else if(race.phase==='ready') resume()
        },{once:true})
        xr.setFoveation(profile.foveation)
        await xr.setSession(session)
        dialog.close()
      } catch(error) {
        await session?.end().catch(()=>{})
        continuing=false
        if(auto)return start()
        if(keep){
          resume()
          open.click()
        }
        message('denied', ' '+error.name)
      } finally {pending=false;enter.disabled=!supported}
    }
    return {
      beforeViews,
      begin:()=>enterSpace(true),
      get waiting(){return continuing},
      get active(){return active},
      get input(){return active?input:null},
      update,
      view(chase){
        if(!active)return chase
        // Static scenery only. The wide culling frustum already includes a margin.
        const yaw=chase.rotation.y+heading
        sight.userData.reuse=lastYaw!==undefined && Math.abs(lastYaw-yaw)<.025 &&
          Math.hypot(chase.position.x-lastX,chase.position.z-lastZ)<1.5
        if(!sight.userData.reuse){
          lastYaw=yaw
          lastX=chase.position.x
          lastZ=chase.position.z
          sight.position.copy(chase.position)
          sight.rotation.y=yaw
          scenery.update(chase.position)
        }
        return sight
      },
      camera(chase){
        if(!active)return chase
        rig.position.copy(chase.position)
        rig.rotation.set(0,chase.rotation.y,0)
        return camera
      }
    }
  }
})()
