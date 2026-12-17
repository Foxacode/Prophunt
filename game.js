import {randomInt} from 'node:crypto'
import {layout,types,doors,links,doorNear,zonePlan,clearFloor,tabletop,minPlayers} from './public/world.js'
import {venues} from './public/venues.js'
import {aim} from './public/target.js'

export const inPlay=room=>['hide','hunt','solo'].includes(room.phase)
export const validVenue=id=>Number.isInteger(id)&&id>=0&&id<venues.length
function pickMap(room) {
  const votes=venues.map((_,id)=>room.players.filter(p=>p.vote===id).length)
  const best=Math.max(...votes)
  if(!best) return room.round===1?0:randomInt(venues.length)
  const tied=votes.flatMap((v,id)=>v===best?[id]:[])
  return tied[randomInt(tied.length)]
}

function doorway(i,x,z,r) {
  const door=doors[i]
  return Math.abs(x-door.x)<door.w/2+r && Math.abs(z-door.z)<door.d/2+r
}
function toggleDoor(room,p,now) {
  const i=doorNear(p)
  if(i<0) return 'Approche-toi d’une porte'
  if(room.sealed.includes(i)) return 'Zone fermée pour cette manche'
  if(now<room.doorAt[i]) return 'Porte en mouvement'
  if(room.closed.includes(i)) room.closed=room.closed.filter(n=>n!==i)
  else {
    if(room.players.some(q=>q.hp&&doorway(i,q.x,q.z,types[q.kind][0]))||
      room.decoys.some(q=>doorway(i,q.x,q.z,types[q.kind][0]))) return 'Passage occupé'
    room.closed.push(i)
  }
  room.doorAt[i]=now+750
}

function overlaps(q,x,z,r) {
  const width=r+types[q.kind][0]
  return Math.abs(q.x-x)<width && Math.abs(q.z-z)<width
}

function ground(room,x,z,r) {
  let height=0
  for(const q of room.obstacles) {
    if(!overlaps(q,x,z,r)) continue
    const top=q.kind==='table'?tabletop:q.y+types[q.kind][1]
    height=Math.max(height,top)
  }
  return height
}

function fits(room,p,x,z,kind=p.kind,y=p.y) {
  const [r,h]=types[kind]
  if(!clearFloor(x,z,r)||y+h>3.75||ground(room,x,z,r)>y) return false
  if(room.closed.some(i=>doorway(i,x,z,r))) return false
  return !room.players.some(q=>q!==p && q.hp && overlaps(q,x,z,r))
}

function grounded(room,p) {
  return !p.vy && p.y===ground(room,p.x,p.z,types[p.kind][0])
}

function fallenPosition(room,p) {
  if(p.landing) return p.landing
  // Après un saut sur un meuble, placer le chef à son pied plutôt qu'à l'intérieur.
  if(p.y && ground(room,p.x,p.z,.34)) {
    for(let radius=.5;radius<=2.5;radius+=.5) {
      for(let i=0;i<8;i++) {
        const x=p.x+radius*Math.cos(i*Math.PI/4),z=p.z+radius*Math.sin(i*Math.PI/4)
        if(fits(room,p,x,z,'chef',0)) return {x,z}
      }
    }
  }
  return p
}

function toggleLock(room,p) {
  if(p.landing) {
    const {x,z}=p.landing
    if(!fits(room,p,x,z,p.kind,0)) return 'Descente bloquée, réessaie dans un instant'
    Object.assign(p,{x,z,y:0,locked:false,landing:null})
    return 'De retour au sol'
  }
  if(!grounded(room,p)) return 'Attends de toucher le sol'
  if(!p.locked && !p.y && p.kind==='pizza') {
    const table=room.props.find(q=>q.kind==='table'&&Math.hypot(q.x-p.x,q.z-p.z)<1.85)
    if(table) {
      const served=q=>q.y && q.kind==='pizza' && q.x===table.x && q.z===table.z
      if(room.props.some(served)||room.decoys.some(served)||!fits(room,p,table.x,table.z,p.kind,tabletop))
        return 'Table déjà servie !'
      p.landing={x:p.x,z:p.z}
      Object.assign(p,{x:table.x,z:table.z,y:tabletop,locked:true})
      return 'Pizza servie ! V pour descendre'
    }
  }
  p.locked=!p.locked
}

export function start(room,now) {
  const n=room.players.length, count=Math.round(n/4)
  const solo=room.mode==='solo',tournament=room.mode==='tournament'
  if(room.phase==='final') room.round=0
  if(!room.round&&tournament) {
    room.deadline=now+900000
    room.rounds=n===2?4:n/count
  }
  room.round++
  room.venue=pickMap(room)
  room.seed=randomInt(1,2**32)
  room.props=layout(room.seed,room.venue)
  // Les petits accessoires restent des cibles, sans bloquer la marche.
  room.obstacles=room.props.filter(q=>!q.passable)
  room.zones=zonePlan(room.seed,solo?7:n+1)
  room.sealed=links.flatMap((pair,i)=>pair.every(z=>room.zones.includes(z))?[]:[i])
  room.closed=[...room.sealed]
  room.doorAt=[]
  room.decoys=[]
  room.whistle=0
  room.phase=solo?'solo':'hide'
  room.end=now+30000
  room.duration=Math.min(240,90+30*n)*1000
  if(tournament) {
    const left=room.rounds-room.round+1
    const share=Math.floor((room.deadline-now-10000*(left-1))/left)
    room.duration=Math.min(room.duration,share-30000)
  }
  room.result=''
  room.found=[]
  room.event=''
  room.players.forEach((p,i)=>{
    const index=(i-room.first+n)%n
    const hunter=!solo && index<count
    if(room.round===1) p.total=0
    if(room.round===1||!p.stats) p.stats={hits:0,misses:0,taunts:0,survived:0,quick:0,still:0,wins:0}
    Object.assign(p,{
      vote:null,spectator:false,decoy:true,boostAt:0,doubleUsed:false,lastMiss:-Infinity,
      previousKind:null,swapAt:0,stillSince:now,poseIndex:randomInt(3),
      hunter,kind:hunter?'chef':'crate',hp:100,points:0,locked:false,y:0,vy:0,landing:null,
      x:hunter?-16+(index-1)*1.2:(index%3-1)*1.5,
      z:hunter?16:4.8-1.65*Math.floor(index/3),
      angle:0,yaw:0,pitch:hunter?0:-.24,forward:0,right:0,spin:false,
      clickAt:0,powerAt:0,speedUntil:0,soundAt:0
    })
  })
  room.first=(room.first+count)%n
}

function reward(p,n) {
  p.points+=n
  p.total+=n
}
function finish(room,result,winner,now) {
  const tournament=room.mode==='tournament'
  const more=room.round<room.rounds&&now+40000<room.deadline&&room.players.length>=minPlayers
  room.phase=tournament?(more?'break':'final'):'scores'
  room.end=now+10000
  room.result=result
  room.event=''
  for(const p of room.players) {
    if(p.spectator) continue
    if(!p.hunter&&p.hp) {
      p.stats.survived++
      p.stats.still=Math.max(p.stats.still,now-p.stillSince)
    }
    if(p.hunter===winner) {
      reward(p,50)
      p.stats.wins++
    }
  }
}
export function check(room,now) {
  if(room.phase==='break') {
    if(room.players.length<minPlayers||now+30000>=room.deadline) room.phase='final'
    else if(now>=room.end) start(room,now)
    return
  }
  if(!['hide','hunt'].includes(room.phase)) return
  if(!room.players.some(p=>p.hp && !p.hunter)) finish(room,'Service terminé ! Les chasseurs ont tout trouvé.',true,now)
  else if(!room.players.some(p=>p.hp && p.hunter)) finish(room,'Chasseurs à plat ! Les objets gagnent.',false,now)
  else if(now>=room.deadline) finish(room,'Fin de la pause ! Victoire des objets.',false,now)
  else if(now>=room.end) {
    if(room.phase==='hunt') finish(room,'Ni vu ni cuit ! Victoire des objets.',false,now)
    else {
      room.phase='hunt'
      room.huntStart=now
      room.end=Math.min(now+room.duration,room.deadline??Infinity)
      room.nextEvent=now+20000
      room.whistle=Math.max(now,Math.min(now+45000,room.end-30000))
      for(const p of room.players) p.stillSince=now
    }
  }
}
function active(room,p) {
  return p.hp>0 && inPlay(room) && (room.phase!=='hide'||!p.hunter)
}
export function tick(room,now) {
  check(room,now)
  if(!inPlay(room)) return
  if(room.phase==='hunt' && now>=room.whistle) {
    for(const p of room.players) if(p.hp&&!p.hunter)
      room.broadcast({type:'honk',x:p.x,z:p.z,tone:12,auto:true})
    room.whistle=now+(room.end-now<=30000?10000:45000)
    if(room.end-now>30000) room.whistle=Math.min(room.whistle,room.end-30000)
  }
  if(room.phase==='hunt' && now>=room.nextEvent) {
    room.event=Math.random()<.5?(room.venue?'Coup de chaud !':'Four en folie !'):'Baisse de tension…'
    room.eventEnd=now+4000
    room.nextEvent=now+30000+Math.random()*20000
  }
  if(now>room.eventEnd) room.event=''
  for(const p of room.players) {
    if(!active(room,p)||p.locked) continue
    // Pas fixe de 50 ms, même si le joueur relâche les touches en plein saut.
    if(p.vy||p.y) {
      const floor=ground(room,p.x,p.z,types[p.kind][0])
      const ceiling=3.75-types[p.kind][1]
      p.vy-=1
      p.y=Math.min(ceiling,Math.max(floor,p.y+p.vy/20))
      if(p.y===ceiling||p.y===floor) p.vy=0
      if(p.y===floor) p.doubleUsed=false
    }
    if(now-p.lastInput>400) continue
    if(p.spin && !p.hunter) p.angle+=.12
    if(!p.forward&&!p.right) continue
    const oldX=p.x,oldZ=p.z
    const speed=(now<p.speedUntil?7:4)/20/Math.max(1,Math.hypot(p.forward,p.right))
    const sin=Math.sin(p.yaw), cos=Math.cos(p.yaw)
    const x=p.x+speed*(cos*p.right-sin*p.forward)
    const z=p.z-speed*(sin*p.right+cos*p.forward)
    if(x!==p.x&&fits(room,p,x,p.z)) p.x=x
    if(z!==p.z&&fits(room,p,p.x,z)) p.z=z
    if(oldX!==p.x||oldZ!==p.z) recordStill(room,p,now)
  }
}
function recordStill(room,p,now) {
  if(room.phase!=='hunt'||p.hunter) return
  p.stats.still=Math.max(p.stats.still,now-p.stillSince)
  p.stillSince=now
}
export function input(room,p,m,now) {
  check(room,now)
  if(!active(room,p)) return
  if(m.type==='move'||m.type==='click') {
    if(!Number.isFinite(m.yaw)||!Number.isFinite(m.pitch)) return
    p.yaw=m.yaw%(Math.PI*2)
    p.pitch=Math.max(-1.54,Math.min(1.54,m.pitch))
    if(p.hunter) p.angle=p.yaw
  }
  if(m.type==='move') {
    if(![-1,0,1].includes(m.forward)||![-1,0,1].includes(m.right)) return
    Object.assign(p,{forward:m.forward,right:m.right,spin:m.spin===true,lastInput:now})
  }
  if(m.type==='lock'&&!p.hunter) return toggleLock(room,p)
  if(m.type==='door') return toggleDoor(room,p,now)
  if(m.type==='jump') {
    if(p.locked) return 'Déverrouille-toi avec V pour sauter'
    recordStill(room,p,now)
    if(grounded(room,p)) p.vy=8
    else if(!p.hunter && p.y>0 && !p.doubleUsed && now>=p.boostAt) {
      p.vy=8
      p.doubleUsed=true
      p.boostAt=now+8000
    }
    return
  }
  if(!p.hunter&&m.type==='decoy'&&p.decoy) {
    if(p.locked||!grounded(room,p)) return 'Pose le leurre au sol, sans verrou'
    room.decoys.push({kind:p.kind,x:p.x,y:p.y,z:p.z,angle:p.angle,decoy:true,slot:room.players.indexOf(p)})
    p.decoy=false
    return 'Copie déposée ! Déplace-toi pour la laisser derrière toi.'
  }
  if(!p.hunter&&m.type==='swap'&&now>=p.swapAt) {
    if(!p.previousKind) return 'Copie d’abord un objet'
    if(p.landing||!fits(room,p,p.x,p.z,p.previousKind)) return 'Pas assez de place pour changer'
    const old=p.kind
    p.kind=p.previousKind
    p.previousKind=old
    p.swapAt=now+6000
    return types[p.kind][2]+' !'
  }
  if(m.type==='power' && now>=p.powerAt) {
    p.powerAt=now+25000
    if(p.hunter) p.hp=Math.min(100,p.hp+30)
    else p.speedUntil=now+3500
  }
  if(m.type==='sound'&&!p.hunter && room.phase!=='hide' && now>=p.soundAt) {
    const tone=m.tone??0
    if(!Number.isInteger(tone)||tone<0||tone>=16) return 'Son inconnu'
    p.soundAt=now+(room.phase==='solo'?1000:room.end-now<=30000?5000:20000)
    if(room.phase==='hunt') {
      reward(p,5)
      p.stats.taunts++
    }
    room.broadcast({type:'honk',x:p.x,z:p.z,tone})
  }
  if(m.type!=='click'||now<p.clickAt) return
  if(p.landing) return 'Appuie sur V pour descendre avant de changer'
  p.clickAt=now+450
  const hit=aim(p,room.props,room.players,room.closed,room.decoys)
  if(!hit) return 'Rien en vue'
  if(!p.hunter) {
    if(hit.id||hit.decoy) return 'Vise le décor'
    if(!fits(room,p,p.x,p.z,hit.kind)) return 'Pas assez de place'
    if(p.kind!==hit.kind) p.previousKind=p.kind
    p.kind=hit.kind
    return types[p.kind][2]+' !'
  }
  if(hit.hunter) return 'Coéquipier !'
  if(hit.id) {
    const {x,z}=fallenPosition(room,hit)
    room.found.push({name:hit.name,by:p.name,hat:hit.hat,x,z,angle:hit.angle,pose:hit.poseIndex,kind:hit.kind})
    p.stats.hits++
    p.lastMiss=-Infinity
    if(now-room.huntStart<15000) hit.stats.quick++
    recordStill(room,hit,now)
    hit.hp=0
    reward(p,25)
    check(room,now)
    return
  }
  if(hit.decoy) room.decoys.splice(room.decoys.indexOf(hit),1)
  const penalty=now-p.lastMiss<3000?20:10
  p.stats.misses++
  p.lastMiss=now
  p.hp=Math.max(0,p.hp-penalty)
  check(room,now)
  return `${hit.decoy?'Leurre !':'Décor !'} −${penalty} PV`
}
