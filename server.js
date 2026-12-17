import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {randomInt,randomUUID} from 'node:crypto'
import {WebSocketServer,WebSocket} from 'ws'
import {start,input,tick,check,inPlay,validVenue} from './game.js'
import {minPlayers,maxPlayers} from './public/world.js'

const files=new Map()
const threeModule=import.meta.resolve('three')
for(const name of ['index.html','style.css','client.js','world.js','scene.js','venues.js','target.js','audio.js','three.module.js','three.core.js']) {
  const url=name.startsWith('three.')?new URL(name,threeModule):new URL(`./public/${name}`,import.meta.url)
  files.set('/'+name,readFileSync(url))
}
const server=createServer((req,res)=>{
  const path=req.url.split('?')[0]
  if(path==='/health') {
    return res.writeHead(200,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}).end('OK')
  }
  const file=files.get(path==='/'?'/index.html':path)
  if(!file) return res.writeHead(404).end()
  const mime=path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':'text/html'
  res.writeHead(200,{'Content-Type':mime+'; charset=utf-8'}).end(file)
})
const sockets=new WebSocketServer({server,maxPayload:1024})
const rooms=new Map()
function send(ws,data) {
  if(ws.readyState===WebSocket.OPEN) ws.send(JSON.stringify(data))
}
function createRoom() {
  const letters='ABCDEFGHJKLMNPQRSTUVWXYZ'
  let code
  do {
    code=Array.from({length:4},()=>letters[randomInt(letters.length)]).join('')
  } while(rooms.has(code))
  const room={code,phase:'lobby',mode:'classic',venue:0,players:[],round:0,first:0,
    broadcast(data) { for(const p of this.players) send(p.ws,data) }}
  rooms.set(code,room)
  return room
}
function publish(room,now) {
  const {code,phase,round,result,event,players}=room
  const playing=inPlay(room)
  const roster=players.map(({id,name,hat,points,total,hunter,hp,stats,vote,spectator})=>
    ({id,name,hat,points,total,hunter,hp,spectator,vote,stats:playing?undefined:stats}))
  const bodies=players.filter(p=>p.hp).map(({id,kind,x,y,z,angle,yaw,pitch,hat,hunter,landing})=>
    ({id,kind,x,y,z,angle,yaw,pitch,hat,hunter,served:!!landing}))
  for(const p of players) {
    if(playing && p.ws.bufferedAmount>65536) continue
    const blind=phase==='hide' && (p.hunter||p.spectator)
    const remaining=at=>Math.max(0,Math.ceil(((at??0)-now)/1000))
    send(p.ws,{type:'state',code,phase,round,result,event,roster,id:p.id,seed:room.seed,found:room.found,
      mode:room.mode,venue:room.venue,zones:room.zones,closed:room.closed,sealed:room.sealed,
      rounds:room.rounds,matchTime:remaining(room.deadline),decoys:playing&&!blind?room.decoys:[],
      seconds:(playing||phase==='break')&&phase!=='solo'?remaining(room.end):0,
      bodies:playing&&!blind?bodies:[],locked:p.locked,
      power:remaining(p.powerAt),sound:remaining(p.soundAt),boost:remaining(p.boostAt),
      decoy:p.decoy,swap:remaining(p.swapAt),previousKind:p.previousKind,whistle:remaining(room.whistle)})
  }
}
sockets.on('connection',ws=>{
  let room,p
  const notice=text=>send(ws,{type:'notice',text})
  ws.on('message',raw=>{
    let m
    try { m=JSON.parse(raw) } catch { return notice('Message invalide') }
    if(!m || typeof m.type!=='string') return notice('Commande invalide')
    const now=Date.now()
    if(m.type==='ping') return send(ws,{type:'pong'})
    if(!room) {
      if(m.type!=='join' || typeof m.name!=='string'||!m.name.trim()||m.name.length>18)
        return notice('Pseudo requis (18 caractères max.)')
      if(m.solo && (m.code!==''||!validVenue(m.venue))) return notice('Carte inconnue')
      const target=m.code===''?createRoom():rooms.get(m.code)
      if(!target) return notice('Salle introuvable')
      if(target.mode==='solo') return notice('Exploration privée')
      if(target.players.length>=maxPlayers) return notice('Salle complète')
      if(target.players.some(q=>q.name.toLowerCase()===m.name.trim().toLowerCase())) return notice('Pseudo déjà pris')
      room=target
      p={ws,id:randomUUID(),name:m.name.trim(),hat:[0,1,2,3].includes(m.hat)?m.hat:0,total:0,points:0,
        spectator:inPlay(room),hp:0,vote:null}
      room.players.push(p)
      if(m.solo) {
        room.mode='solo'
        p.vote=m.venue
        start(room,now)
      }
    } else if(m.type==='vote') {
      if(inPlay(room)||!validVenue(m.venue)) return notice('Vote indisponible')
      p.vote=m.venue
    } else if(m.type==='mode') {
      if(room.players[0]!==p||!['lobby','scores','final'].includes(room.phase)||
        !['classic','tournament'].includes(m.mode)) return notice('Mode indisponible')
      if(m.mode!==room.mode) {
        room.mode=m.mode
        room.round=0
        room.rounds=room.deadline=undefined
      }
    } else if(m.type==='start') {
      if(room.players[0]!==p || !['lobby','scores','final'].includes(room.phase)) return notice('Départ impossible')
      if(room.players.length<minPlayers) return notice(`Il faut au moins ${minPlayers} joueurs`)
      if(room.round===0||room.phase==='final') room.first=randomInt(room.players.length)
      start(room,now)
    } else {
      const phase=room.phase,found=room.found?.length
      const message=input(room,p,m,now)
      if(message) notice(message)
      // Une fin de manche déclenchée par un clic ne passera plus dans le tick.
      if(phase!==room.phase||found!==room.found?.length) publish(room,now)
      return
    }
    publish(room,now)
  })
  ws.on('error',err=>console.error('WebSocket :',err.message))
  ws.on('close',()=>{
    if(!room) return
    const i=room.players.indexOf(p)
    room.players.splice(i,1)
    if(!room.players.length) return rooms.delete(room.code)
    if(i<room.first) room.first--
    room.first%=room.players.length
    check(room,Date.now())
    publish(room,Date.now())
  })
  ws.alive=true
  ws.on('pong',()=>{ws.alive=true})
})
setInterval(()=>{
  const now=Date.now()
  for(const room of rooms.values()) {
    if(!inPlay(room)&&room.phase!=='break') continue
    const before=room.phase,remaining=Math.ceil((room.end-now)/1000)
    tick(room,now)
    if(before==='break'&&room.phase==='break'&&remaining===room.lastCountdown) continue
    room.lastCountdown=remaining
    publish(room,now)
  }
},50)
setInterval(()=>{
  for(const ws of sockets.clients) {
    if(!ws.alive) ws.terminate()
    else { ws.alive=false; ws.ping() }
  }
},15000)
const host=process.env.HOST||(process.env.NODE_ENV==='production'?'0.0.0.0':'127.0.0.1')
server.listen(Number(process.env.PORT??3000),host,()=>{
  console.log(`Pizza Panique : http://${server.address().address}:${server.address().port}`)
})
