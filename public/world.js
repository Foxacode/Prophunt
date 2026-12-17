import * as T from 'three'
import {venues,extraTypes,furnish,buildProp} from './venues.js'

export const minPlayers=2, maxPlayers=6

// Demi-largeur de collision, hauteur et nom du déguisement.
export const types = {
  ...extraTypes,
  stool: [.36, .74, 'Tabouret'], crate: [.43, .85, 'Caisse'],
  table: [.84, 1.4, 'Table'], pizza: [.39, .17, 'Pizza'],
  plant: [.45, 1.4, 'Basilic'], oven: [1, 2.1, 'Four'],
  soda: [.24, .78, 'Soda'], counter: [.88, 1.15, 'Comptoir'],
  chair:[.43,1.1,'Chaise'], barrel:[.55,1.32,'Tonneau'], sack:[.46,1.03,'Farine'],
  cheese:[.38,.31,'Parmesan'], bottle:[.16,.81,'Bouteille'], cup:[.21,.3,'Espresso'],
  salt:[.13,.36,'Salière'], tomato:[.22,.4,'Tomate'], lemon:[.19,.28,'Citron'],
  mushroom:[.22,.45,'Champignon'], tin:[.2,.48,'Conserve'], pot:[.52,.58,'Marmite'],
  bin:[.4,1,'Poubelle'], box:[.52,.79,'Carton'], ham:[.39,1.1,'Jambon'],
  fridge:[.79,2.6,'Frigo'], shelf:[1,2.65,'Étagère'], register:[.43,1.29,'Caisse enregistreuse'],
  coffee:[.57,1.65,'Machine à café'], arcade:[.72,2.35,'Borne'], pinball:[.92,1.85,'Flipper'],
  vending:[.8,2.42,'Distributeur'], scooter:[1.08,1.57,'Scooter'],
  tree:[1.1,3.05,'Citronnier'], fountain:[1.35,2.05,'Fontaine'],
  chef: [.34, 1.95, 'Chef']
}
// Chaque zone : nom, limites ouest/nord/est/sud, sol et couleur d'ambiance.
export const zones=[
  ['Chambre froide',-24,-18,-8,-6,'#86b6c7','#80ddff'],
  ['Réserve',-8,-18,8,-6,'#ac7552','#ffaa55'],
  ['Cour',8,-18,24,0,'#d2b08a','#ffec93'],
  ['Cuisine',-24,-6,-8,6,'#e0bc8d','#ff7c36'],
  ['Comptoir',-8,-6,8,6,'#a85c42','#ffb352'],
  ['Grande salle',-24,6,8,18,'#cc7352','#ffbf72'],
  ['Arcade',8,0,24,18,'#54416c','#d65bff']
]
export function zoneAt(x,z) {
  return zones.find(([,left,top,right,bottom])=>x>=left&&x<right&&z>=top&&z<bottom)
}
export const walls=[],doors=[]
function partition(vertical,line,from,to,...openings) {
  function segment(a,b,base,height,list) {
    const mid=(a+b)/2
    list.push({x:vertical?line:mid,z:vertical?mid:line,w:vertical ? .32 : b-a,
      d:vertical?b-a:.32,base,height,vertical})
  }
  for(const center of openings) {
    segment(from,center-2,0,5,walls)
    segment(center-2,center+2,3.8,1.2,doors)
    from=center+2
  }
  segment(from,to,0,5,walls)
}
for(const s of [-1,1]) {
  partition(true,24*s,-18,18)
  partition(false,18*s,-24,24)
}
partition(true,-8,-18,6,-12,1)
partition(true,8,-18,18,-11,-3,12)
partition(false,-6,-24,8,-16,4)
partition(false,6,-24,8,-16,-4,4)
partition(false,0,8,24,16)
export const links=doors.map(({x,z,vertical})=>[-1,1].map(s=>
  zones.indexOf(zoneAt(x+(vertical?s:0),z+(vertical?0:s)))))

export function zonePlan(seed,size) {
  // Les deux départs sont toujours ouverts ; chaque ajout touche la zone jouable.
  const open=[4,5]
  while(open.length<size) {
    const next=links.filter(pair=>pair.filter(i=>open.includes(i)).length===1)
    const pair=next[seed%next.length]
    open.push(pair.find(i=>!open.includes(i)))
    seed=Math.floor(seed/next.length)
  }
  return open
}
export function doorNear(p) {
  return doors.findIndex(d=>Math.hypot(p.x-d.x,p.z-d.z)<2.4)
}
export function zoneName(venue,zone) {
  return venues[venue].rooms?.[zones.indexOf(zone)]??zone[0]
}
export function clearFloor(x,z,r) {
  return Math.abs(x)+r<24 && Math.abs(z)+r<18 &&
    !walls.some(w=>Math.abs(x-w.x)<w.w/2+r && Math.abs(z-w.z)<w.d/2+r)
}
export const map = []
export const tabletop=1.025
function put(kind,x,z,angle=0,y=0) { map.push({kind,x,z,angle,y}) }
function row(z,x,step,...kinds) { kinds.forEach((kind,i)=>put(kind,x+i*step,z)) }
for(const x of [-21,-11,-5,4]) {
  for(const z of [9,15]) {
    put('table',x,z)
    put('chair',x-1.48,z,-Math.PI/2)
    put('chair',x+1.48,z,Math.PI/2)
  }
}
for(const x of [-22,-10,-6,6]) put('plant',x,17)
row(12,-23,1.4,'barrel','bottle','stool')
row(12,4,1.25,'register','salt','plant')
row(-4,-6,2,'coffee','counter','counter','counter','register')
row(3.8,-6,1.35,'barrel','barrel','bottle')
row(-1,-6,1.7,'stool','stool','stool')
row(3.5,3.5,1.5,'stool','coffee','cup')
row(-4.6,-22,2.4,'oven','oven')
row(-4.5,-12,1.8,'fridge','bin')
row(1,-21,1.8,'counter','counter','pot')
row(4.7,-23,1.2,'sack','sack','mushroom','tomato')
row(4.7,-12,1.1,'crate','tomato','box')
row(-2,-12,1.2,'pot','salt','tin')
row(-16.6,-22,2.4,'fridge','fridge','shelf','shelf','fridge','fridge')
row(-13,-21,1.4,'ham','cheese','ham','mushroom')
row(-8,-23,1.45,'crate','cheese','crate','lemon')
row(-9,-13,1.2,'ham','box','soda','tin')
row(-16.5,-6,3,'shelf','shelf','shelf','shelf','shelf')
for(const x of [-6,-2,2,6]) {
  put('barrel',x,-13.5)
  put('box',x,-9)
  put('crate',x+1.12,-9)
  put('sack',x,-7.6)
}
row(-11,-4,1.2,'tin','bottle','cheese','sack','tomato','box')
for(const x of [10,22]) {
  put('tree',x,-16)
  put('tree',x,-6)
  put('lemon',x-1.4,-5)
  put('plant',x,-1.4)
}
put('fountain',16,-9)
row(-15,14,3,'scooter','scooter')
row(-3,13,1.55,'barrel','crate','bin')
for(const x of [10,12,20,22]) {
  put('arcade',x,1.2)
  put('stool',x,2.65)
  put('pinball',x,16.5,Math.PI)
  put('arcade',x,8,Math.PI)
}
row(4.7,15,2,'vending','vending')
row(12,19,1.3,'soda','bin','cup','soda')

// Les tasses ne doivent pas trahir les joueurs en indiquant les tables libres.
function serve(props,random) {
  const tables=props.filter(p=>p.kind==='table')
  for(const i of [1,3,6]) {
    const {x,z}=tables[i]
    props.push({kind:'cup',x,y:tabletop,z:z+.61,angle:0})
  }
  if(random) {
    for(let i=tables.length-1;i>0;i--) {
      const j=Math.floor(random()*(i+1))
      const tmp=tables[i]
      tables[i]=tables[j]
      tables[j]=tmp
    }
  }
  for(const i of [0,2,4,6,7]) {
    const {x,z}=tables[i]
    props.push({kind:'pizza',x,y:tabletop,z,angle:0})
  }
}
serve(map)

// Même graine côté serveur et navigateur ; le plan de référence reste immuable.
export function layout(seed,venue=0) {
  if(!seed&&!venue) return map
  let state=seed
  function random() {
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return state/4294967296
  }
  const props=venue?furnish(venue,zones,random):restaurantLayout(random)
  const stock=venues[venue].small
  // Un tirage par secteur de 8 × 6 pour éviter les grappes et les pièces vides.
  for(const zone of zones) {
    const [,left,top,right,bottom]=zone
    if(!venue&&zone===zones[1]) {
      // Dans la réserve, garder les allées étroites libres en utilisant les cartons.
      const supports=props.filter(p=>['box','crate','barrel'].includes(p.kind)&&zoneAt(p.x,p.z)===zone)
      for(let i=0;i<4&&supports.length;i++) {
        const [base]=supports.splice(Math.floor(random()*supports.length),1)
        const kind=stock[Math.floor(random()*stock.length)]
        props.push({kind,x:base.x,z:base.z,y:types[base.kind][1],angle:random()*Math.PI*2})
      }
      continue
    }
    for(let l=left;l<right;l+=8) for(let t=top;t<bottom;t+=6) {
      const kind=stock[Math.floor(random()*stock.length)]
      for(let attempt=0;attempt<64;attempt++) {
        const x=l+.8+random()*6.4,z=t+.8+random()*4.4
        if(zone===zones[4]&&Math.abs(x)<1.3) continue
        if(doorNear({x,z})>=0) continue
        if(!freeSpace(props,kind,x,z)) continue
        props.push({kind,x,z,y:0,angle:random()*Math.PI*2,passable:true})
        break
      }
    }
  }
  return props
}

function freeSpace(props,kind,x,z,group=[],margin=.32) {
  const r=types[kind][0]
  if(!clearFloor(x,z,r+.05)) return false
  if(Math.abs(x)<2.1+r && z>-.75-r && z<5.4+r) return false
  if(Math.abs(x+16)<2+r && Math.abs(z-16)<1+r) return false
  for(const door of doors) {
    if(Math.abs(x-door.x)<door.w/2+r+.45 && Math.abs(z-door.z)<door.d/2+r+.45) return false
  }
  return !props.some(q=>!group.includes(q) &&
    Math.max(Math.abs(x-q.x),Math.abs(z-q.z))<r+types[q.kind][0]+margin)
}

function restaurantLayout(random) {
  const props=map.filter(p=>!p.y).map(p=>({...p}))
  const groups=[]
  const loose=[]
  for(let i=0;i<props.length;i++) {
    const p=props[i]
    // Les chaises suivent leur table.
    if(p.kind==='table') {
      groups.push(props.slice(i,i+3))
      i+=2
    } else if(p.kind!=='counter') {
      groups.push([p])
      if(types[p.kind][0]<=.52) loose.push(p)
    }
  }
  function free(p,x,z,group) {
    return freeSpace(props,p.kind,x,z,group,.035)
  }
  for(const p of loose) {
    const q=loose[Math.floor(random()*loose.length)]
    if(p===q||p.kind===q.kind) continue
    const pair=[p,q]
    if(free(p,q.x,q.z,pair)&&free(q,p.x,p.z,pair)) {
      const {x,z}=p
      p.x=q.x
      p.z=q.z
      q.x=x
      q.z=z
    }
  }
  for(const group of groups) {
    const p=group[0]
    const reach=group.length>1 ? .65 : types[p.kind][0]>.52 ? .85 : 1.15
    for(let attempt=0;attempt<8;attempt++) {
      const dx=(random()*2-1)*reach,dz=(random()*2-1)*reach
      if(!group.every(q=>free(q,q.x+dx,q.z+dz,group))) continue
      for(const q of group) {
        q.x+=dx
        q.z+=dz
      }
      if(group.length===1 && types[p.kind][0]<=.52) p.angle+=Math.floor(random()*4)*Math.PI/2
      break
    }
  }
  serve(props,random)
  return props
}

const cube = new T.BoxGeometry()
const round = new T.CylinderGeometry(.5,.5,1,12)
const smallRound = new T.CylinderGeometry(.5,.5,1,7)
const rim = new T.TorusGeometry(.321,.04,5,24)
const ball = new T.SphereGeometry(.5,8,6)
const materials = new Map()
export function part(group,color,x,y,z,w,h,d,shape=cube) {
  if (!materials.has(color)) materials.set(color,new T.MeshLambertMaterial({color}))
  const m = new T.Mesh(shape===round && w<=.32 ? smallRound : shape,materials.get(color))
  m.scale.set(w,h,d)
  m.position.set(x,y,z)
  group.add(m)
  return m
}
export const colors = ['#ed413b','#00a585','#8060dc','#ff982c']
export function model(kind,hat=0) {
  const g = new T.Group()
  const add = (...args)=>part(g,...args)
  const red='#e83c32', gold='#ffb745', brown='#91412a', white='#fff6d9', ink='#302337'
  const wood='#bd7040', steel='#98b4bb', green='#307257', neon='#46ebee'
  function legs(x,z,h) {
    for(const i of [-1,1]) for(const j of [-1,1]) add(brown,i*x,h/2,j*z,.085,h,.085)
  }
  function jar(x,y,z,c) {
    add(c,x,y+.16,z,.18,.32,.18,round)
    add(white,x,y+.16,z,.185,.12,.185,round)
    add(gold,x,y+.34,z,.16,.05,.16,round)
  }
  switch(kind) {
    case 'chair':
      legs(.31,.31,.52)
      add(wood,0,.5,0,.82,.1,.82)
      add(green,0,.57,0,.73,.08,.69)
      for(const x of [-.32,.32]) add(brown,x,.8,.35,.09,.59,.1)
      for(const y of [.82,1.04]) add(wood,0,y,.35,.79,.12,.11)
      for(const x of [-.31,.31]) add(gold,x,1.04,.414,.052,.052,.024)
      add(brown,0,.24,0,.71,.07,.07)
      break
    case 'barrel':
      add(wood,0,.65,0,1,1.3,1,round)
      for(let i=0;i<12;i++) add(brown,.497*Math.sin(i*Math.PI/6),.65,.497*Math.cos(i*Math.PI/6),.03,1.29,.03)
      for(const y of [.14,.65,1.18]) add(ink,0,y,0,1.09,.095,1.09,round)
      add(brown,0,1.3,0,.89,.035,.89,round)
      add(gold,.24,1.31,0,.13,.04,.13,round)
      add(white,0,.92,.5,.41,.23,.03)
      for(const x of [-.08,0,.08]) add('#803557',x,.93,.526,.085,.085,.045,ball)
      add(green,.04,1,.53,.11,.048,.03).rotation.z=.34
      break
    case 'box':
      add('#cb8951',0,.38,0,1,.76,.95)
      add('#f4c884',0,.39,0,.17,.78,.97)
      add(white,-.25,.47,.48,.25,.21,.02)
      for(let i=0;i<4;i++) add(ink,-.32+i*.045,.47,.496,.02,.12,.01)
      break
    case 'sack':
      add('#edd09a',0,.43,0,.92,.94,.8,ball)
      add('#d8ad75',0,.93,0,.42,.2,.38,round)
      add(brown,0,.84,0,.45,.08,.4,round)
      add(red,0,.44,.38,.4,.27,.05,ball)
      add(white,0,.45,.41,.27,.07,.02)
      for(let i=0;i<6;i++) add(brown,(i-2.5)*.07,.59,.354,.04,.012,.018).rotation.z=.5
      break
    case 'cheese':
      add('#e99024',0,.15,0,.75,.3,.75,round)
      add('#ffdf73',0,.3,0,.69,.02,.69,round)
      for(const [x,z] of [[-.2,0],[.1,.15],[.16,-.12]]) add(gold,x,.312,z,.1,.01,.1,round)
      break
    case 'ham':
      add('#983941',0,.42,0,.76,.84,.72,ball)
      add('#ffd3ac',0,.77,0,.38,.19,.38,round)
      add(white,0,.94,0,.13,.27,.13,round)
      for(const x of [-.07,.07]) add(white,x,1.04,0,.17,.17,.17,ball)
      break
    case 'bottle':
      add(green,0,.26,0,.3,.52,.3,round)
      add(green,0,.51,0,.3,.24,.3,ball)
      add(green,0,.66,0,.13,.27,.13,round)
      add(red,0,.77,0,.15,.09,.15,round)
      add(white,0,.29,0,.31,.22,.31,round)
      add(red,0,.29,.154,.1,.13,.016).rotation.z=.8
      add(gold,0,.61,0,.145,.043,.145,round)
      break
    case 'cup':
      add(white,0,.025,0,.42,.05,.42,round)
      add(white,0,.17,0,.29,.25,.29,round)
      add(brown,0,.296,0,.25,.01,.25,round)
      add('#f2c49b',0,.303,0,.155,.006,.155,round)
      add(brown,.025,.308,.01,.105,.007,.105,round)
      add(white,.15,.18,0,.13,.13,.05)
      break
    case 'tin':
    case 'salt': {
      const d=types[kind][0]*1.92,h=types[kind][1]
      add(kind==='tin'?red:white,0,h/2,0,d,h,d,round)
      for(const y of [.04,h-.04]) add(steel,0,y,0,d+.01,.08,d+.01,round)
      add(gold,0,h/2,0,d+.005,.08,d+.005,round)
      break
    }
    case 'lemon':
    case 'tomato':
      add(kind==='lemon'?'#ffe236':red,0,.16,0,types[kind][0]*2,.32,.32,ball)
      add(green,.02,.32,0,.2,.07,.12,ball).rotation.z=.4
      break
    case 'mushroom':
      add(white,0,.16,0,.21,.32,.21,round)
      add('#d58b59',0,.31,0,.44,.29,.44,ball)
      break
    case 'pot':
    case 'bin': {
      const h=types[kind][1],d=.75
      add(kind==='pot'?steel:green,0,h*.42,0,d,h*.84,d,round)
      add(ink,0,h*.83,0,.8,.07,.8,round)
      add(steel,0,h*.92,0,.25,.09,.18)
      if(kind==='pot') for(const x of [-.4,.4]) add(ink,x,.35,0,.24,.09,.21)
      break
    }
    case 'fridge':
      add(steel,0,1.3,0,1.51,2.6,1.3)
      add(white,0,.93,.67,1.45,1.75,.09)
      add(white,0,2.21,.67,1.45,.68,.09)
      add(ink,-.58,1.36,.74,.08,.62,.08)
      for(let i=0;i<3;i++) add([red,gold,green][i],.12+i*.16,1.56-.18*i,.73,.12,.12,.025)
      for(let i=0;i<4;i++) add(ink,0,.17+i*.07,.72,1.19,.023,.02)
      add('#ffe494',-.27,2.15,.73,.39,.42,.014).rotation.z=.17
      add(red,-.29,2.31,.75,.08,.08,.04,ball)
      for(let i=0;i<3;i++) add(wood,-.27+i*.014,2.19-i*.077,.747,.23,.018,.009).rotation.z=.17
      break
    case 'shelf':
      for(const x of [-.92,.92]) add(brown,x,1.32,0,.13,2.64,.91)
      for(let i=0;i<5;i++) {
        const y=.14+i*.61
        add(wood,0,y,0,1.98,.12,.92)
        if(i<4) for(let j=0;j<6;j++) jar(-.73+j*.29,y+.06,.1,[green,red,brown][(i+j)%3])
      }
      break
    case 'coffee':
    case 'register':
      add(wood,0,.41,0,.86,.82,.8)
      add(brown,0,.45,.4,.66,.5,.035)
      if(kind==='coffee') {
        add(red,0,1.22,-.16,1,.79,.52)
        add(steel,0,1.48,.21,1.04,.25,.55)
        add(ink,0,.89,.22,1.02,.12,.59)
        for(const x of [-.24,.24]) {
          add(ink,x,1.33,.29,.09,.14,.09,round)
          add(white,x,1.05,.29,.21,.2,.21,round)
          add(gold,x,1.5,.49,.11,.11,.04,ball)
        }
      } else {
        add(ink,0,1,-.06,.78,.34,.62)
        add(green,0,1.21,-.23,.65,.16,.14)
        for(let i=0;i<5;i++) add(white,i*.13-.26,1.18,.14,.1,.04,.14)
      }
      break
    case 'vending':
    case 'arcade': {
      const vending=kind==='vending', c=vending?red:'#532981'
      add(c,0,1.16,-.11,1.38,2.32,1.13)
      add(ink,0,1.44,.46,1.19,1.34,.08)
      add(vending?white:neon,0,2.21,.47,1.31,.13,.11)
      add(ink,0,.39,.47,.76,.22,.08)
      if(vending) {
        for(let i=0;i<3;i++) {
          add(steel,0,.81+i*.41,.54,1.19,.04,.24)
          for(let j=0;j<4;j++) jar(-.42+j*.28,.83+i*.41,.54,[gold,green,red][i])
        }
      } else {
        add('#173a62',0,1.56,.51,1.04,.84,.03)
        for(let i=0;i<5;i++) add(i%2?gold:neon,.18*i-.36,1.64,.54,.12,.1,.03)
        add('#ed5fa9',0,.97,.54,1.42,.17,.35)
        for(const s of [-1,1]) {
          add(neon,s*.697,1.15,-.1,.018,1.89,.058).rotation.x=.32
          add(gold,s*.696,1.15,0,.018,.45,.45).rotation.x=.78
        }
        add(steel,0,.44,.525,.24,.19,.025)
        add(ink,0,.44,.542,.034,.12,.014)
        add(red,-.39,1.14,.62,.15,.17,.15,ball)
        for(const x of [.16,.4]) add(gold,x,1.07,.62,.15,.06,.15,round)
      }
      break
    }
    case 'pinball':
      legs(.47,.72,.89)
      add(ink,0,.94,0,1.19,.32,1.8)
      add('#cb3077',0,1.46,-.78,1.2,.8,.24)
      add(gold,0,1.45,-.64,.91,.5,.06)
      for(let i=0;i<6;i++) add(i%2?neon:red,.33*Math.cos(i),1.13,.49*Math.sin(i),.2,.08,.2,round)
      break
    case 'scooter':
      for(const x of [-.71,.71]) {
        add(ink,x,.32,0,.62,.24,.62,round).rotation.x=Math.PI/2
        add(steel,x,.32,0,.32,.26,.32,round).rotation.x=Math.PI/2
      }
      add(red,-.11,.57,0,1.76,.39,.55,ball)
      add(red,-.55,.72,0,.97,.62,.64,ball)
      add(brown,-.46,1,0,.99,.21,.6,ball)
      add(red,.56,.91,0,.28,.94,.56).rotation.z=.17
      add(ink,.46,1.36,0,.1,.1,1)
      add(white,.6,1.4,0,.4,.33,.34,ball)
      add(gold,.77,1.4,0,.09,.23,.23,ball)
      add(red,-.98,.74,0,.09,.12,.23)
      for(const s of [-1,1]) {
        add(steel,.43,1.44,s*.39,.035,.22,.035).rotation.z=.35
        add(ink,.39,1.54,s*.39,.12,.13,.19,ball)
        add(white,-.55,.77,s*.31,.38,.055,.025)
      }
      break
    case 'tree':
      add(wood,0,.43,0,.37,.86,.37,round)
      add(brown,0,1,0,.25,1.96,.25,round)
      add(green,0,2.1,0,2,1.92,2,ball)
      for(let i=0;i<13;i++) add('#ffdf32',.92*Math.sin(i*2.4),2.1+.36*Math.sin(i),.92*Math.cos(i*2.4),.26,.31,.24,ball)
      break
    case 'fountain':
      add('#ad826b',0,.12,0,2.55,.24,2.55,round)
      for(const [d,y] of [[2.68,.3],[1.41,1.29],[.78,1.91]]) {
        add(steel,0,y,0,d,.26,d,round)
        add(neon,0,y+.13,0,d-.17,.04,d-.17,round)
      }
      add('#d5b992',0,1,0,.35,1.99,.35,round)
      for(let i=0;i<8;i++) {
        const a=i*Math.PI/4
        for(const [r,y,h] of [[.68,.88,.94],[.37,1.7,.6]]) {
          add('#84e7ec',r*Math.sin(a),y,r*Math.cos(a),.048,h,.048,round)
        }
      }
      break
    case 'pizza':
      add('#86432b',0,.024,0,.78,.048,.78,round)
      add('#dd9856',0,.052,0,.78,.024,.78,round)
      add('#ea5627',0,.084,0,.69,.046,.69,round)
      add('#ffcf59',0,.109,0,.588,.016,.588,round)
      add('#ed963a',0,.106,0,1,1,1,rim).rotation.x=Math.PI/2
      for(let i=0;i<8;i++) {
        const a=i*Math.PI/4
        const x=Math.cos(a),z=Math.sin(a)
        add(i%2?'#c32c21':'#fff4cd',.193*x,.124,.193*z,.135,.02,.13,round)
        add('#8b421c',.324*x,.144,.324*z,.05,.011,.026,ball).rotation.y=-a
        add(ink,.248*Math.cos(a+.4),.123,.248*Math.sin(a+.4),.04,.014,.04,round)
        if(i%2) add('#388344',.078*x,.138,.078*z,.14,.023,.062,ball).rotation.y=-a
      }
      break
    case 'table':
    case 'stool': {
      const table=kind==='table', h=table?1:.74, w=table?1.65:.7
      add(ink,0,.04,0,.65,.08,.65,round)
      add(brown,0,h/2,0,.18,h-.08,.18,round)
      add(table?gold:red,0,h-.09,0,w,.18,w,round)
      add(white,0,h-.14,0,w+.01,.035,w+.01,round)
      if(table) {
        add(white,0,1.005,0,1.63,.025,1.63,round)
        for(let i=-3;i<=3;i++) for(let j=-3;j<=3;j++) {
          const color=i%2&&j%2?'#b82b2b':i%2||j%2?'#ec8572':white
          add(color,i*.165,tabletop-.005,j*.165,.165,.01,.165)
        }
        add(gold,.29,1.053,-.5,.21,.056,.21,round)
        add(white,.29,1.165,-.5,.105,.21,.105,round)
        add('#ff872a',.29,1.328,-.5,.078,.147,.078,ball)
        add('#ffffad',.29,1.31,-.5,.082,.079,.082,ball)
        for(const x of [-.57,.57]) {
          add(white,x,1.04,0,.32,.03,.32,round)
          add('#bddadb',x,1.059,0,.26,.012,.26,round)
          add(white,x,1.067,0,.22,.01,.22,round)
          add('#176653',x,1.034,.244,.232,.018,.098)
          add(steel,x,1.055,.244,.21,.025,.022)
          add(steel,x-Math.sign(x)*.092,1.055,.244,.075,.025,.053,ball)
        }
      }
      break
    }
    case 'soda':
      add(red,0,.29,0,.41,.58,.41,round)
      add(white,0,.33,0,.42,.13,.42,round)
      add(white,0,.59,0,.47,.06,.47,round)
      add('#008f86',.06,.69,0,.055,.18,.055).rotation.z=-.3
      break
    case 'plant':
      add('#d65b38',0,.26,0,.64,.52,.64,round)
      add(gold,0,.49,0,.71,.11,.71,round)
      for(let i=0;i<7;i++) add(i%2?'#39994a':'#76c743',.23*Math.cos(i),.9,.23*Math.sin(i),.42,1,.4,ball).rotation.z=-.45*Math.cos(i)
      break
    case 'crate':
      add(brown,0,.42,0,.8,.84,.8)
      for(let i=0;i<4;i++) add('#e49044',0,.11+i*.21,0,.86,.17,.86)
      add('#ffe695',0,.43,0,.3,.25,.87)
      for(const s of [-1,1]) {
        for(const x of [-.34,.34]) {
          add(wood,x,.425,s*.425,.1,.84,.029)
          for(const y of [.105,.74]) add(ink,x,y,s*.445,.043,.043,.014)
        }
        add(red,0,.43,s*.443,.15,.14,.025,ball)
        add(green,.023,.5,s*.443,.097,.035,.023).rotation.z=.42
      }
      break
    case 'counter':
      add('#028477',0,.52,0,1.72,1.04,1.68)
      add(white,0,1.07,0,1.76,.16,1.76)
      add(gold,0,.81,0,1.73,.07,1.7)
      for(const x of [-.41,.41]) {
        add(green,x,.42,0,.72,.6,1.71)
        add(gold,x,.64,0,.23,.05,1.74)
      }
      add(wood,0,.05,0,1.76,.1,1.74)
      break
    case 'oven':
      add(brown,0,.68,0,1.96,1.36,1.9)
      add(red,0,1.11,0,2,1.98,1.9,ball)
      add(ink,0,1.06,.92,1.44,.78,.12)
      add('#ff792a',0,.82,.99,1.2,.24,.02)
      add(white,0,.62,0,2,.11,2)
      for(let i=0;i<9;i++) {
        const a=i*Math.PI/8
        add(i%2?wood:'#e5a267',.81*Math.cos(a),.89+.79*Math.sin(a),.968,.18,.29,.065).rotation.z=a
      }
      for(const x of [-.49,0,.49]) add('#673328',x,.32,.953,.37,.12,.06)
      break
    case 'chef':
      add(ink,0,.32,0,.54,.64,.42)
      add(white,0,.89,0,.66,.78,.53)
      add(colors[hat],0,1.22,0,.7,.14,.55)
      add('#ffb47c',0,1.48,0,.62,.57,.57,ball)
      for(const x of [-.11,.11]) add(ink,x,1.5,-.27,.06,.09,.05)
      add(ink,0,1.39,-.27,.32,.07,.06)
      add(colors[hat],0,1.77,0,.7,.38,.68,ball)
      break
    default:
      buildProp(kind,add,round,ball)
  }
  return g
}
export function eye(p) {
  const [r,h]=types[p.kind]
  return p.kind==='chef'?1.51:h+Math.max(.19,r*.36)
}
export function pose(group,p) {
  group.position.set(p.x,p.y??0,p.z)
  group.rotation.y=p.angle
}
