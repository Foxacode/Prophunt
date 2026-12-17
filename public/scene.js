import * as T from 'three'
import {part,layout,model,pose,eye,types,walls,doors,zones,zoneAt,zoneName,tabletop} from './world.js'
import {venues} from './venues.js'
import {aim,panels} from './target.js'

const scene=new T.Scene()
const camera=new T.PerspectiveCamera(72,1,.04,75)
const renderer=new T.WebGLRenderer()
document.body.append(renderer.domElement)
let quality=1,zoom=1
export function graphics(level) {
  if(level===quality) return
  quality=level
  resize()
}
export function dolly(delta) {
  zoom=T.MathUtils.clamp(zoom+Math.sign(delta)*.12,.6,1.8)
}
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio,[.72,1,1.5][quality],
    Math.sqrt([640000,1440000,2560000][quality]/(innerWidth*innerHeight))))
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  menuDirty=true
}
let menuDirty=true
resize()
window.addEventListener('resize',resize)
scene.background=new T.Color('#99d8e5')
scene.fog=new T.FogExp2('#ffcc92',.026)
const light=new T.HemisphereLight(0xfff2dc,0xe9a188,1.52)
const sun=new T.DirectionalLight(0xffedd2,1.74)
sun.position.set(6,10,5)
scene.add(light,sun)

const fixed=new T.Group()
const restaurant=new T.Group(),themed=new T.Group()
scene.add(restaurant,themed)
let decor=scene
const box=(...args)=>part(fixed,...args)
const wood='#673328',cream='#ffe4ab',red='#ae3424',gold='#ffc65b'
const sphere=new T.SphereGeometry(.5,10,8)
const plane=new T.PlaneGeometry()
function texture(w,h,draw) {
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  draw(canvas.getContext('2d'))
  const t=new T.CanvasTexture(canvas)
  t.colorSpace=T.SRGBColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=4
  return t
}
function surface(material,x,y,z,w,h,angle=0,horizontal=false) {
  const mesh=new T.Mesh(plane,material)
  mesh.scale.set(w,h,1)
  mesh.position.set(x,y,z)
  if(horizontal) mesh.rotation.x=-Math.PI/2
  else mesh.rotation.y=angle
  decor.add(mesh)
  return mesh
}
function tiles(color,cols,rows,offset) {
  return texture(512,512,ctx=>{
    ctx.fillStyle='#644137'
    ctx.fillRect(0,0,512,512)
    const w=512/cols,h=512/rows
    for(let i=0;i<rows;i++) for(let j=-1;j<cols;j++) {
      const x=w*(j+(offset&&i%2 ? .5 : 0)),y=i*h
      ctx.fillStyle=color
      ctx.fillRect(x+1,y+1,w-2,h-2)
      ctx.fillStyle=`rgba(43,13,22,${Math.random()*.22})`
      ctx.fillRect(x+1,y+1,w-2,h-2)
      ctx.fillStyle='#fff2bb66'
      ctx.fillRect(x+2,y+2,w-4,2)
      ctx.fillStyle='#330a1133'
      ctx.fillRect(x+1,y+h-4,w-2,3)
    }
    for(let i=0;i<17000;i++) {
      ctx.fillStyle=i%2?'#ffeebb24':'#3903101f'
      ctx.fillRect(Math.random()*512,Math.random()*512,Math.random()*6,2)
    }
  })
}
const halo=texture(128,128,ctx=>{
  const grad=ctx.createRadialGradient(64,64,0,64,64,64)
  grad.addColorStop(0,'white')
  grad.addColorStop(.45,'#ffffff88')
  grad.addColorStop(1,'#ffffff00')
  ctx.fillStyle=grad
  ctx.fillRect(0,0,128,128)
})
function plaque(text,x,y,z,w,h,angle=0,bg='#235342') {
  const sign=texture(768,160,ctx=>{
    ctx.fillStyle=bg
    ctx.fillRect(0,0,768,160)
    ctx.strokeStyle=ctx.fillStyle=cream
    ctx.lineWidth=6
    ctx.strokeRect(9,9,750,142)
    ctx.font='italic bold 88px Georgia'
    ctx.textAlign='center'
    ctx.fillText(text,384,108,712)
  })
  return surface(new T.MeshBasicMaterial({map:sign}),x,y,z,w,h,angle)
}
const signs=[],floors=[],wallMeshes=[]
const brick=tiles('#c66946',6,12,true)
for(const {x,z,w,d,height,base,vertical} of [...walls,...doors]) {
  const len=vertical?d:w
  const tex=brick.clone()
  tex.repeat.set(len/5,height/5)
  const wall=new T.Mesh(new T.BoxGeometry(w,height,d),new T.MeshLambertMaterial({map:tex}))
  wall.position.set(x,base+height/2,z)
  scene.add(wall)
  wallMeshes.push(wall)
  function trim(color,y,h,depth) {
    box(color,x,y,z,vertical?depth:w,h,vertical?d:depth)
  }
  if(base) {
    trim(wood,3.87,.19,.45)
    for(const s of [-1,1]) {
      box(wood,x+(vertical?0:s*2),1.92,z+(vertical?s*2:0),.42,3.84,.42)
      const dx=vertical?s:0,dz=vertical?0:s
      const zone=zoneAt(x-dx,z-dz)
      const args=[x+dx*.18,4.44,z+dz*.18,3.56,.82,Math.atan2(dx,dz)]
      signs.push({zone,args,original:plaque(zone[0],...args)})
    }
  } else {
    trim('#e6aa70',2.52,2.28,.335)
    trim(wood,1.37,.16,.39)
    trim(wood,.12,.24,.4)
    trim(wood,4.83,.34,.42)
    for(let i=-len/2+.1;i<len/2;i+=4) box(wood,x+(vertical?0:i),2.4,z+(vertical?i:0),.4,4.8,.4)
  }
}
for(const [name,l,t,r,b,color,tint] of zones) {
  const w=r-l,d=b-t,x=(l+r)/2,z=(t+b)/2
  const parquet=name==='Réserve'||name==='Comptoir'
  const floor=tiles(color,parquet?2:5,parquet?12:5,parquet||name==='Cour')
  floor.repeat.set(w/4,d/4)
  floors.push(surface(new T.MeshLambertMaterial({map:floor}),x,0,z,w,d,0,true))
  if(name==='Cour') continue
  box(name==='Arcade'?'#32263c':cream,x,5.06,z,w,.12,d)
  for(let i=l+2;i<r;i+=4) box(wood,i,4.8,z,.25,.4,d)
  for(let i=l+4;i<r;i+=8) for(let j=t+3;j<b;j+=6) {
    box(wood,i,4.52,j,.055,.95,.055)
    box(wood,i,4.12,j,.56,.11,.56)
    box(tint,i,3.85,j,.37,.5,.37)
    box(wood,i,3.57,j,.5,.09,.5)
    for(const dx of [-.2,.2]) for(const dz of [-.2,.2])
      box(wood,i+dx,3.84,j+dz,.038,.54,.038)
    box(gold,i,3.49,j,.115,.15,.115,sphere)
    box(gold,i,4.2,j,.21,.08,.21)
  }
}
decor=restaurant
const houseSign=texture(1536,416,ctx=>{
  ctx.fillStyle='#792819'
  ctx.fillRect(0,0,1536,416)
  ctx.fillStyle='#ae3924'
  ctx.fillRect(12,12,1512,392)
  ctx.strokeStyle='#fac578'
  ctx.lineWidth=5
  ctx.strokeRect(22,22,1492,372)
  ctx.lineWidth=2
  ctx.strokeRect(32,32,1472,352)
  ctx.textAlign='center'
  ctx.font='bold 40px Georgia'
  ctx.fillStyle='#ffda8c'
  ctx.fillText('★    T R A T T O R I A    ★',768,98)
  ctx.font='italic bold 207px Georgia'
  ctx.fillStyle='#692414'
  ctx.fillText('di Nonno',770,286)
  ctx.fillStyle='#fff4cc'
  ctx.fillText('di Nonno',768,277)
  ctx.font='bold 35px Georgia'
  ctx.fillText('P I Z Z A     •     P A S T A     •     V I N O',768,353)
  for(const s of [-1,1]) {
    ctx.save()
    ctx.translate(768+s*550,200)
    ctx.scale(s,1)
    ctx.strokeStyle=ctx.fillStyle='#ffd38c'
    ctx.lineWidth=7
    ctx.beginPath()
    ctx.moveTo(-49,123)
    ctx.quadraticCurveTo(103,38,40,-111)
    ctx.stroke()
    for(let i=0;i<6;i++) {
      const y=88-i*34,x=53-.005*y*y
      for(const side of [-1,1]) {
        ctx.beginPath()
        ctx.ellipse(x+23*side,y-18,33,10,-side*.69,0,Math.PI*2)
        ctx.fill()
      }
    }
    ctx.restore()
  }
})
box(wood,-10.1,2.62,6.24,6.58,1.9,.16)
surface(new T.MeshBasicMaterial({map:houseSign}),-10.1,2.62,6.33,6.35,1.72)
plaque('Buon appetito !',-18,2.75,17.76,7,1.55,Math.PI,red)
plaque('FORNO A LEGNA',-20.8,2.95,-5.76,5,1.05)
plaque('PIZZA  •  PLAY',16,2.85,17.76,5,1.1,Math.PI,'#6c246c')
const menu=texture(512,660,ctx=>{
  ctx.fillStyle='#17362e'
  ctx.fillRect(0,0,512,660)
  ctx.strokeStyle=ctx.fillStyle='#ffde95'
  ctx.lineWidth=3
  ctx.strokeRect(14,14,484,632)
  ctx.textAlign='center'
  ctx.font='italic bold 65px Georgia'
  ctx.fillText('Il Menù',256,97)
  ctx.font='bold 24px Georgia'
  ctx.fillText('—   D E L   G I O R N O   —',256,148)
  ctx.textAlign='left'
  ctx.fillStyle='#fff2d0'
  ctx.font='italic 40px Georgia'
  for(const [i,dish] of ['Margherita','Diavola','Quattro formaggi','Tiramisù'].entries()) {
    ctx.fillText(dish,47,231+i*76,305)
    ctx.fillText(['9 €','12 €','14 €','6 €'][i],381,231+i*76)
  }
  ctx.fillStyle='#d75537'
  for(const x of [217,275]) {
    ctx.beginPath()
    ctx.arc(x,550,39,0,Math.PI*2)
    ctx.fill()
  }
  ctx.fillStyle='#a4bc59'
  for(const s of [-1,1]) {
    ctx.beginPath()
    ctx.ellipse(246+s*20,507,34,11,s*.65,0,Math.PI*2)
    ctx.fill()
  }
})
const slate=new T.MeshBasicMaterial({map:menu})
for(const [x,z,side] of [[0,6,1],[-22,6,1],[0,6,-1]]) {
  box(wood,x,2.65,z+side*.23,1.98,2.49,.13)
  surface(slate,x,2.65,z+side*.305,1.81,2.33,side<0?Math.PI:0)
}

// Paysage peint une seule fois, partagé entre les fenêtres et les arcades de la cour.
const landscape=texture(1024,656,ctx=>{
  const sky=ctx.createLinearGradient(0,0,0,460)
  sky.addColorStop(0,'#65c4d3')
  sky.addColorStop(1,'#ffe0a3')
  ctx.fillStyle=sky
  ctx.fillRect(0,0,1024,656)
  function oval(color,x,y,w,h) {
    ctx.fillStyle=color
    ctx.beginPath()
    ctx.ellipse(x,y,w,h,0,0,Math.PI*2)
    ctx.fill()
  }
  oval('#fff6bc',723,165,71,71)
  for(const [x,y] of [[156,135],[270,193],[885,240]]) {
    oval('#fff2d7',x,y,118,13)
    oval('#fff2d7',x-16,y-11,52,19)
  }
  for(const [x,y,color] of [[732,530,'#95aaa0'],[200,569,'#7e9982'],[830,620,'#93a449'],[253,679,'#dbac4f']])
    oval(color,x,y,645,234)
  function villa(x,y,w,h) {
    ctx.fillStyle='#ffe0a1'
    ctx.fillRect(x,y,w,h)
    ctx.fillStyle='#cb7141'
    ctx.fillRect(x,y,w*.25,h)
    ctx.fillStyle='#a7482e'
    ctx.beginPath()
    ctx.moveTo(x-8,y+2)
    ctx.lineTo(x+w*.45,y-34)
    ctx.lineTo(x+w+8,y+2)
    ctx.fill()
    ctx.fillStyle='#453642'
    for(let i=x+w*.33;i<x+w-8;i+=24) ctx.fillRect(i,y+17,10,22)
  }
  villa(408,282,62,163)
  villa(292,359,154,97)
  villa(459,348,99,109)
  for(const x of [110,147,207,594,632,707,805,914]) {
    const y=438+42*Math.cos(x*.01)
    oval('#32574a',x,y-54,17,100)
    oval('#497347',x+6,y-64,11,90)
  }
  for(let i=0;i<14;i++) oval('#3a6544',i*85,668,118,90+47*Math.sin(i))
})
function windowFrame(x,z,side) {
  box(wood,x,2.74,z+.23*side,3.55,2.51,.14)
  const panorama=landscape.clone()
  panorama.repeat.set(.59,.82)
  panorama.offset.set(x===-4?.18:x<0||x===12?.4:0,.08)
  surface(new T.MeshBasicMaterial({map:panorama}),x,2.74,z+.31*side,3.33,2.29,side<0?Math.PI:0)
  box(cream,x,2.74,z+.35*side,.067,2.32,.08)
  box(cream,x,3.28,z+.35*side,3.35,.07,.08)
  box(cream,x,1.54,z+.37*side,3.78,.12,.45)
  for(const s of [-1,1]) {
    box('#154736',x+s*1.98,2.74,z+.32*side,.52,2.44,.12)
    for(let i=0;i<10;i++) box('#287259',x+s*1.98,1.76+i*.213,z+.4*side,.41,.15,.065).rotation.x=.35*side
  }
  for(let i=-7;i<=7;i++) {
    const c=i%2?cream:red
    box(c,x+i*.3,4.07,z+.56*side,.3,.085,.85).rotation.x=.38*side
    box(c,x+i*.3,3.85,z+.938*side,.3,.26,.08,sphere)
  }
}
for(const x of [-12,-4,4]) windowFrame(x,18,-1)
for(const x of [12,20]) windowFrame(x,-18,1)
const leaf=new T.SphereGeometry(.5,6,4)
for(const [x,z,side] of [[-13.1,6,1],[-7.1,6,1],[-22,6,1],[-12,18,-1],[-4,18,-1],[4,18,-1],[12,-18,1],[20,-18,1]]) {
  for(let i=0;i<15;i++) {
    const a=i*2.4
    const y=4.48-i*.064
    box(i%2?'#41743c':'#80a342',x+.33*Math.cos(a),y,z+side*(.53+.18*Math.sin(a)),.39,.18,.22,leaf).rotation.z=Math.cos(a)*.71
    if(i%4===1) box(i%3?gold:red,x+.33*Math.cos(a),y-.065,z+side*.72,.146,.18,.14,leaf)
  }
}
for(const z of [-15,-9,-3]) for(let j=0;j<16;j++) {
  const y=4.69-.85*Math.sin((j+.5)*Math.PI/16)
  box(wood,8.5+j,y,z,1.04,.035,.035).rotation.z=-.17*Math.cos((j+.5)*Math.PI/16)
  box(gold,8.5+j,y-.12,z,.14,.2,.14,sphere)
}
for(const z of [2,6,10,15]) {
  box('#ee51bd',23.74,3,z,.11,.08,3.7)
}
for(const x of [-22,-20,-18,-14,-12,-10]) {
  box('#485369',x,4.45,-14,.04,1,.04)
  box('#aa4353',x,3.65,-14,.58,.95,.53,sphere)
  box(cream,x,3.98,-14,.43,.08,.43)
}
for(const x of [-22,-21,-20,-19,-18]) {
  box(wood,x,4.19,1,.07,1.39,.07)
  box('#9b5942',x,3.36,1,.73,.75,.17,sphere)
  box('#dda577',x,3.36,1.06,.61,.61,.11,sphere)
}

const shade=new T.MeshBasicMaterial({map:halo,color:'#310d1d',transparent:true,opacity:.62,depthWrite:false})
function shadow(kind) {
  const m=new T.Mesh(plane,shade)
  m.rotation.x=-Math.PI/2
  m.position.y=.012
  m.scale.setScalar(types[kind][0]*3.55)
  return m
}
const paint=new T.MeshLambertMaterial()
function batches(group,destination,material=paint) {
  const shapes=new Map()
  group.updateMatrixWorld()
  group.traverse(m=>{
    if(!m.isMesh) return
    if(!shapes.has(m.geometry)) shapes.set(m.geometry,[])
    shapes.get(m.geometry).push(m)
  })
  for(const [geometry,list] of shapes) {
    const batch=new T.InstancedMesh(geometry,material,list.length)
    list.forEach((m,i)=>{
      batch.setMatrixAt(i,m.matrixWorld)
      batch.setColorAt(i,m.material.color)
    })
    destination.add(batch)
  }
}
batches(fixed,restaurant)
fixed.clear()
decor=scene
function clearBatches(group) {
  for(const mesh of group.children) if(mesh.isInstancedMesh) mesh.dispose()
  group.clear()
}
const furniture=new T.Group()
scene.add(furniture)
const templates=new Map()
function propModel(p) {
  if(p.kind==='chef') return model(p.kind,p.hat)
  if(!templates.has(p.kind)) templates.set(p.kind,model(p.kind))
  return templates.get(p.kind).clone()
}

let currentSeed,currentVenue=0,props=[],gates=[],live=[],copies=[],neutralTile
function setTheme(id) {
  if(currentVenue===id) return
  currentVenue=id
  const v=venues[id]
  restaurant.visible=id===0
  for(const mesh of themed.children) if(mesh.geometry===plane) {
    mesh.material.map.dispose()
    mesh.material.dispose()
  }
  clearBatches(themed)
  decor=themed
  for(const {zone,args,original} of signs) {
    original.visible=id===0
    if(id) plaque(zoneName(id,zone),...args,v.accent)
  }
  for(const floor of floors) {
    floor.userData.original??=floor.material.map
    if(id&&!floor.userData.neutral) {
      neutralTile??=tiles('#fffdf7',5,5,false)
      const neutral=neutralTile.clone()
      neutral.repeat.copy(floor.userData.original.repeat)
      floor.userData.neutral=neutral
    }
    floor.material.map=id?floor.userData.neutral:floor.userData.original
    floor.material.color.set(v.floor||'#ffffff')
    floor.material.needsUpdate=true
  }
  for(const wall of wallMeshes) {
    wall.material.color.set(v.wall||'#ffffff')
    wall.userData.brick??=wall.material.map
    wall.material.map=id?null:wall.userData.brick
    wall.material.needsUpdate=true
  }
  if(id) {
    for(const w of walls) {
      const {x,z,d,vertical,w:width}=w
      box(v.accent,x,1.21,z,vertical?.38:width,.46,vertical?d:.38)
      box(v.accent,x,4.51,z,vertical?.38:width,.2,vertical?d:.38)
      box(wood,x,.12,z,vertical?.36:width,.24,vertical?d:.36)
      if(id===3) {
        const length=vertical?d:width
        for(let j=-length/2+.35;j<length/2;j+=.72)
          box('#b48352',x+(vertical?0:j),2.5,z+(vertical?j:0),vertical?.34:.04,5,vertical?.04:.34)
      }
    }
    for(const {x,z,vertical} of doors) for(const s of [-1,1])
      box(v.accent,x+(vertical?0:s*2),1.9,z+(vertical?s*2:0),.38,3.8,.38)
    plaque(v.name.toUpperCase(),-10,2.65,6.25,6.5,1.6,0,v.accent)
    plaque(v.rooms[5],-16,2.8,17.74,8,1.5,Math.PI,v.accent)
    for(const [i,[,l,t,r,b]] of zones.entries()) {
      const x=(l+r)/2,z=(t+b)/2
      if(id===3) {
        for(const s of [-1,1]) {
          if(doors.some(d=>!d.vertical&&d.z===t&&Math.abs(d.x-x-s*3)<4.5)) continue
          box('#668844',x+s*3,4.43,t+.18,5,1.17,1.9,leaf)
          box('#567638',x+s*3,4.13,t+.18,3,.89,2.2,leaf)
        }
      } else {
        box(id===4?'#f4e5ce':'#cad9da',x,4.99,z,r-l,.1,b-t)
        for(let j=l+2;j<r;j+=4) box('#fffde2',j,4.87,z,.33,.1,b-t-2)
      }
      if(id===4) {
        box('#8c2038',x,.006,z,r-l,.01,2.4)
        for(const s of [-1,1]) box(gold,x,.013,z+s, r-l,.01,.09)
      }
      if(id===1) for(let j=l+2;j<r;j+=4) {
        if(doors.some(d=>!d.vertical&&d.z===t&&Math.abs(d.x-j)<4)) continue
        box('#aacbd7',j,2.95,t+.18,3.65,1.65,.04)
        box('#e2f9fd',j,3.46,t+.21,3.65,.12,.04)
      }
      if(id===2||id===5) {
        for(const s of [-1,1]) box(id===2?'#eef9e8':'#f5c935',x+s*1.3,.007,z,.09,.01,b-t-.5)
      }
      if(i!==5&&!doors.some(d=>d.vertical&&d.x===r&&Math.abs(d.z-t-2.55)<4))
        plaque(v.rooms[i],r-.26,2.7,t+2.55,3.9,.86,-Math.PI/2,v.accent)
    }
    batches(fixed,themed)
    fixed.clear()
  }
  decor=scene
}
const gates3d=doors.map(({x,z,vertical})=>{
  const gate=new T.Group()
  part(gate,'#286150',0,1.9,0,4,3.8,.29)
  for(const s of [-1,1]) {
    part(gate,cream,s,2.5,0,1.4,1.4,.31)
    part(gate,gold,s*.32,1.28,0,.18,.18,.43)
  }
  part(gate,wood,0,1.9,0,.09,3.8,.32)
  const cross=new T.Group()
  for(const s of [-1,1]) part(cross,red,0,1.9,0,.28,4.6,.45).rotation.z=s*.82
  const frame=new T.Group()
  batches(gate,frame)
  gate.clear()
  gate.add(frame,cross)
  gate.position.set(x,0,z)
  gate.rotation.y=vertical?Math.PI/2:0
  gate.visible=false
  scene.add(gate)
  return {gate,cross}
})
function setLayout(seed,venue=0,open=[]) {
  if(seed===currentSeed&&currentVenue===venue) return
  setTheme(venue)
  currentSeed=seed
  clearBatches(furniture)
  props=layout(seed,venue).filter(p=>!open.length||open.includes(zones.indexOf(zoneAt(p.x,p.z))))
  const shadows=new T.InstancedMesh(plane,shade,props.length)
  furniture.add(shadows)
  const chunks=new Map()
  props.forEach((p,i)=>{
    const group=propModel(p)
    pose(group,p)
    // Les lots spatiaux permettent à Three.js d'écarter les meubles hors champ.
    const cell=Math.floor(p.x/8)+':'+Math.floor(p.z/9)
    if(!chunks.has(cell)) chunks.set(cell,new T.Group())
    chunks.get(cell).add(group)
    const s=shadow(p.kind)
    s.position.set(p.x,p.y+.012,p.z)
    s.updateMatrix()
    shadows.setMatrixAt(i,s.matrix)
  })
  for(const chunk of chunks.values()) batches(chunk,furniture)
  cameraObstacles=props.filter(p=>!p.passable).map(p=>propBounds(new T.Box3(),p.kind,p))
}
function lighting(event) {
  const zone=zoneAt(camera.position.x,camera.position.z)
  const cold=zone===zones[0],games=zone===zones[6]
  light.color.set(event?.startsWith('Four')||event==='Coup de chaud !'?'#ffbf82':cold?'#a2eaff':games?'#d8b2ff':'#fff2dc')
  light.intensity=event?.startsWith('Baisse') ? 1.1 : games ? 1.28 : 1.95
  scene.fog.color.set(cold?'#bceaff':games?'#692861':'#ffcc92')
}

const actors=new Map()
const fallen=new T.Group()
scene.add(fallen)
let lastFound
function showFound(found) {
  if(found.length===fallen.children.length) return
  if(!found.length) {
    for(const group of fallen.children) clearBatches(group)
    fallen.clear()
  }
  for(const p of found.slice(fallen.children.length)) {
    const chef=model('chef',p.hat)
    for(const s of [-1,1]) {
      part(chef,cream,s*.48,.92,0,.19,.61,.22).rotation.z=s*.66
      part(chef,'#ffb47c',s*.69,.69,0,.2,.22,.2,sphere)
      for(const angle of [-.78,.78])
        part(chef,'#302337',s*.11,1.5,-.305,.146,.036,.02).rotation.z=angle
    }
    chef.rotation.x=[Math.PI/2,-Math.PI/2,Math.PI*.64][p.pose]
    chef.position.set(0,p.pose===2?.99:.35,p.pose===1?.98:-.98)
    const group=new T.Group()
    batches(chef,group)
    group.position.set(p.x,0,p.z)
    group.rotation.y=p.angle+Math.PI
    fallen.add(group)
  }
  lastFound=found.at(-1)
  menuDirty=true
}
const solidWalls=[...walls,...doors].map(({x,z,w,d,base,height})=>
  new T.Box3(new T.Vector3(x-w/2,base,z-d/2),new T.Vector3(x+w/2,base+height,z+d/2)).expandByScalar(.11))
let cameraObstacles=[]
function propBounds(box,kind,{x,y,z}) {
  const [r,h]=types[kind]
  box.min.set(x-r-.08,y,z-r-.08)
  box.max.set(x+r+.08,y+(kind==='table'?tabletop:h)+.08,z+r+.08)
  return box
}
setLayout(0)
const boom=new T.Ray(),contact=new T.Vector3()
const faded=new T.MeshLambertMaterial({transparent:true,opacity:.28,depthWrite:false})
let distance=0,followed
function follow(view,elapsed) {
  const actor=actors.get(view.id)
  camera.position.copy(actor.mesh.position)
  camera.position.y+=eye(view)
  if(view.kind==='chef') return
  // Le viseur prolonge le rayon de copie du serveur, même quand le bras se rétracte.
  boom.origin.copy(camera.position)
  camera.getWorldDirection(boom.direction).negate()
  const [r,h]=types[view.kind]
  let limit=zoom*Math.max(1.55,1.1+h*1.23+r*1.48)
  if(boom.direction.y>0) limit=Math.min(limit,(4.44-boom.origin.y)/boom.direction.y)
  if(boom.direction.y<0) limit=Math.min(limit,(.13-boom.origin.y)/boom.direction.y)
  function clip(box) {
    if(boom.intersectBox(box,contact)) limit=Math.min(limit,boom.origin.distanceTo(contact))
  }
  for(const wall of solidWalls) clip(wall)
  for(const i of gates) {
    if(boom.intersectBox(panels[i],contact)) limit=Math.min(limit,Math.max(0,boom.origin.distanceTo(contact)-.11))
  }
  for(const box of cameraObstacles) clip(box)
  for(const a of actors.values()) if(a!==actor) clip(propBounds(a.bounds,a.kind,a.mesh.position))
  if(followed!==actor) distance=limit
  followed=actor
  distance=Math.min(limit,distance+elapsed*.009)
  boom.at(distance,camera.position)
  const ghost=distance<r+.2||Math.abs(Math.tan(camera.rotation.x))*r>eye(view)-h
  for(const m of actor.mesh.children) if(m.isInstancedMesh) m.material=ghost?faded:paint
}
const outline=new T.Box3Helper(new T.Box3(),0xffe445)
outline.visible=false
scene.add(outline)
let lastAim=0,aimed
export function highlight(view,yaw,pitch,time) {
  if(time-lastAim>80) {
    lastAim=time
    const hit=aim({...view,yaw,pitch},props,live,gates,copies)
    aimed=hit&&!hit.id&&!hit.decoy?hit:null
    outline.visible=!!aimed
    if(aimed) {
      const {x,y,z,kind}=aimed,[r,h]=types[kind]
      outline.box.min.set(x-r,y+.01,z-r)
      outline.box.max.set(x+r,y+h,z+r)
    }
  }
  return aimed?.kind
}
const podium=new T.Group()
scene.add(podium)
let podiumKey=''
export function winners(top) {
  const key=top.map(p=>p.id).join(':')
  if(key===podiumKey) return
  podiumKey=key
  menuDirty=true
  clearBatches(podium)
  if(!key) return
  top.forEach((p,i)=>{
    const x=[0,-1.39,1.39][i],h=[1.45,.93,.54][i]
    const player=model('chef',p.hat)
    const medal=[gold,'#bed6df','#d38d56'][i]
    for(const s of [-1,1]) {
      const raised=i===0
      part(player,cream,s*.45,raised?1.31:.96,0,.19,.56,.22).rotation.z=s*(raised?-.54:.33)
      part(player,'#ffb47c',s*.57,raised?1.57:.67,0,.2,.22,.2,sphere)
      part(player,'#2e607b',s*.1,1.07,-.29,.06,.36,.035).rotation.z=-s*.52
    }
    part(player,medal,0,.88,-.32,.27,.27,.075,sphere)
    player.rotation.y=Math.PI
    player.position.set(x,h,0)
    fixed.add(player)
    box(medal,x,h/2,0,1.35,h,1.12)
    for(let j=0;j<=i;j++) box(wood,x+(j-i/2)*.16,h/2,.57,.09,.29,.03)
  })
  batches(fixed,podium)
  fixed.clear()
  podium.position.set(-16,7,12)
}
let previous=0,received=0
export function snapshot(state) {
  const {bodies,seed=0,found=[],venue,zones:open,closed=[],sealed=[],decoys=[]}=state
  if(seed!==currentSeed) menuDirty=true
  setLayout(seed,venue,open)
  gates=closed
  live=bodies
  copies=decoys
  gates3d.forEach(({gate,cross},i)=>{
    gate.visible=closed.includes(i)
    cross.visible=sealed.includes(i)
  })
  const visible=bodies.concat(decoys.map(q=>({...q,id:'copy'+q.slot})))
  showFound(found)
  received=performance.now()
  for(const [id,a] of actors) {
    if(!visible.some(p=>p.id===id && p.kind===a.kind)) {
      scene.remove(a.mesh)
      clearBatches(a.mesh)
      actors.delete(id)
    }
  }
  for(const p of visible) {
    if(!actors.has(p.id)) {
      const mesh=new T.Group()
      batches(propModel(p),mesh)
      const shade=shadow(p.kind)
      mesh.add(shade)
      pose(mesh,p)
      scene.add(mesh)
      actors.set(p.id,{mesh,kind:p.kind,shade,from:new T.Vector3(),to:new T.Vector3(),bounds:new T.Box3()})
    }
    const a=actors.get(p.id)
    a.from.copy(a.mesh.position)
    a.to.set(p.x,p.y,p.z)
    a.shade.visible=p.y===0||p.served
    a.mesh.rotation.y=p.angle
  }
}
export function render(time,view,yaw,pitch,event) {
  if(!view && !menuDirty) return
  const elapsed=time-previous
  previous=time
  if(!view||view.hunter) outline.visible=false
  for(const [id,a] of actors) {
    a.mesh.visible=id!==view?.id||view.kind!=='chef'
    if(a===followed&&id!==view?.id) {
      for(const m of a.mesh.children) if(m.isInstancedMesh) m.material=paint
    }
    a.mesh.position.lerpVectors(a.from,a.to,Math.min(1,Math.max(0,(time-received)/50)))
  }
  if(view) {
    if(camera.view?.enabled) camera.clearViewOffset()
    menuDirty=true
    camera.rotation.set(pitch,yaw,0,'YXZ')
    follow(view,elapsed)
  } else {
    menuDirty=false
    followed=null
    if(podiumKey) {
      const narrow=innerWidth<=800
      const freeWidth=narrow?innerWidth:innerWidth*.93-416
      const offset=narrow?0:(innerWidth-freeWidth)/2
      const depth=Math.max(narrow?9:4.6,3.5*innerHeight/freeWidth)
      camera.position.set(-16,9.75,12+depth)
      camera.lookAt(-16,8.68,12)
      camera.setViewOffset(innerWidth,innerHeight,-offset,narrow?innerHeight*.33:0,innerWidth,innerHeight)
    } else if(lastFound) {
      const {x,z}=lastFound
      camera.position.set(x,2.95,z+.01)
      camera.lookAt(x,0,z)
      camera.setViewOffset(innerWidth,innerHeight,-innerWidth*.24,0,innerWidth,innerHeight)
    } else {
      if(camera.view?.enabled) camera.clearViewOffset()
      camera.position.set(-12.55,2.23,12.92)
      camera.lookAt(-13.05,1.65,6)
    }
  }
  lighting(event)
  renderer.render(scene,camera)
}
