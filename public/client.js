import {colors,types,zoneAt,zoneName,zones,doorNear,minPlayers,maxPlayers} from './world.js'
import {venues} from './venues.js'
import {sounds,enableAudio,ambience,honk,levels} from './audio.js'

const $=id=>document.getElementById(id)
function label(id,text) {
  const node=$(id)
  if(node.textContent!==text) node.textContent=text
}
let messageTimer
function notify(text,persistent=false) {
  clearTimeout(messageTimer)
  label('notice',text)
  $('notice').hidden=false
  if(!persistent) messageTimer=setTimeout(()=>$('notice').hidden=true,2300)
}
let scene
try { scene=await import('./scene.js') }
catch(error) {
  notify('3D indisponible : vérifie WebGL 2 et recharge la page.',true)
  throw error
}
const socket=new WebSocket(`${location.protocol==='https:'?'wss':'ws'}://${location.host}`)
const keys=new Set()
let state,me,view,watch=0,yaw=0,pitch=0,dragMode=false
const playing=()=>['hide','hunt','solo'].includes(state?.phase)
const captured=()=>dragMode||document.pointerLockElement===document.body
function release() {
  dragMode=false
  keys.clear()
  $('wheel').hidden=true
  if(document.pointerLockElement) document.exitPointerLock()
}
function send(type,data={}) {
  if(socket.readyState===WebSocket.OPEN) socket.send(JSON.stringify({type,...data}))
  else notify('Connexion indisponible. Recharge la page.',true)
}
socket.onclose=()=>{
  release()
  ambience(null)
  state=me=view=null
  $('hud').hidden=true
  notify('Connexion perdue. Recharge la page pour revenir.',true)
}

let sensitivity,frames=0,since=performance.now(),pingAt=0,ping='—'
const options=['quality','sensitivity','effects','music','metrics']
function preferences(save) {
  try {
    for(const id of options) {
      const node=$(id),key='pizza.'+id
      if(save) localStorage.setItem(key,id==='metrics'?node.checked:node.value)
      else {
        const value=localStorage.getItem(key)
        if(value===null) continue
        if(id==='metrics') node.checked=value==='true'
        else if(id!=='quality'||['0','1','2'].includes(value)) node.value=value
      }
    }
  } catch(error) {
    console.warn('Stockage local des réglages indisponible',error)
    notify('Réglages temporaires : stockage local indisponible')
  }
}
function configure() {
  scene.graphics(Number($('quality').value))
  sensitivity=.0024*Number($('sensitivity').value)/100
  levels($('effects').value/100,$('music').value/100)
  $('perf').hidden=!$('metrics').checked
}
$('config').onclick=()=>$('settings').showModal()
$('settings').oninput=configure
$('settings').onclose=()=>preferences(true)
preferences(false)
configure()
setInterval(()=>{
  const now=performance.now()
  if(!$('perf').hidden&&view&&socket.readyState===WebSocket.OPEN) {
    label('perf',`${Math.round(frames*1000/(now-since))} FPS · ${ping} ms`)
    pingAt=now
    send('ping')
  }
  frames=0
  since=now
},1000)

colors.forEach((color,i)=>{
  const hat=document.createElement('input')
  hat.type='radio'
  hat.name='hat'
  hat.value=i
  hat.checked=i===0
  hat.style.background=color
  hat.title=['Tomate','Basilic','Aubergine','Cheddar'][i]
  hat.setAttribute('aria-label',hat.title)
  $('hats').append(hat)
})
const votes=venues.map(({name,icon},venue)=>{
  $('soloMap').add(new Option(`${icon} ${name}`,venue))
  const button=document.createElement('button')
  const symbol=document.createElement('span'),count=document.createElement('b')
  symbol.textContent=icon
  symbol.append(count)
  button.append(symbol,name)
  button.onclick=()=>send('vote',{venue})
  $('ballot').append(button)
  return {button,count}
})
$('code').value=new URLSearchParams(location.search).get('salle')||''
function join(code,solo=false) {
  const name=$('name').value.trim()||(solo?'Explorateur':'')
  enableAudio()
  send('join',{name,code,solo,venue:Number($('soloMap').value),hat:Number($('join').elements.hat.value)})
}
$('explore').onclick=()=>join('',true)
$('join').onsubmit=e=>{
  e.preventDefault()
  const code=e.submitter===$('create')?'':$('code').value.trim().toUpperCase()
  if((code||e.submitter===$('enter'))&&!/^[A-Z]{4}$/.test(code)) return notify('Entre les quatre lettres de la salle')
  join(code)
}
$('join').onkeydown=e=>{
  if(e.key==='Enter'&&(e.target===$('code')||e.target===$('name')&&$('code').value)) {
    e.preventDefault()
    $('join').requestSubmit($('enter'))
  }
}
$('start').onclick=()=>send('start')
$('mode').onchange=()=>send('mode',{mode:$('mode').value})
$('copy').onclick=async()=>{
  try {
    await navigator.clipboard.writeText(location.href)
    notify('Lien copié !')
  } catch {
    notify('Copie le lien dans la barre d’adresse')
  }
}
function report(ranking) {
  const titles={survived:'Roi du camouflage',taunts:'Grand provocateur',quick:'Cachette express',
    misses:'Besoin de lunettes',still:'Statue de marbre',hits:'Fin limier'}
  $('stats').replaceChildren()
  for(const p of ranking) {
    const s=p.stats
    if(!s) continue
    const row=document.createElement('p'),name=document.createElement('b')
    name.textContent=p.name
    const earned=Object.entries(titles).filter(([key])=>s[key]>0&&ranking.every(q=>s[key]>=(q.stats?.[key]||0)))
    row.append(name,` · ${s.wins} victoires · ${s.hits} trouvés · ${s.misses} erreurs · ${s.taunts} provocations · ${s.survived} survies · record immobile ${clock(Math.floor(s.still/1000))}`)
    if(earned.length) row.append(document.createElement('br'),'🏆 '+earned.map(([,title])=>title).join(' · '))
    $('stats').append(row)
  }
}
function lobby() {
  const {roster,phase,mode,round,seconds}=state
  if(location.search!=='?salle='+state.code) history.replaceState(null,'','/?salle='+state.code)
  const host=roster[0],pause=phase==='break',final=phase==='final'
  const ranking=[...roster].sort((a,b)=>b.total-a.total||Number(!!b.stats)-Number(!!a.stats))
  const podium=final||phase==='scores'
  $('menu').classList.toggle('podium',podium)
  scene.winners(podium?ranking.filter(p=>p.stats).slice(0,3):[])
  label('room',state.code)
  label('result',final?`🏆 ${ranking[0].name} remporte le tournoi !`:state.result||`En cuisine · ${roster.length}/${maxPlayers}`)
  $('modeRow').hidden=pause
  $('mode').disabled=host!==me
  $('mode').value=mode
  label('voteTitle',pause?`Vote · prochaine manche dans ${seconds} s`:'Vote pour la prochaine carte')
  votes.forEach(({button,count},i)=>{
    button.setAttribute('aria-pressed',me.vote===i)
    count.textContent=roster.filter(p=>p.vote===i).length||''
  })
  $('scores').replaceChildren()
  ranking.forEach((p,i)=>{
    const row=$('scores').insertRow()
    const medal=podium&&p.stats?['🥇 ','🥈 ','🥉 '][i]||'':''
    row.insertCell().textContent=medal+(p===host?'★ ':'')+p.name+(p===me?' (toi)':'')
    row.insertCell().textContent=p.points
    row.insertCell().textContent=p.total
  })
  $('report').hidden=phase==='lobby'
  if(phase!=='lobby') report(ranking)
  const waiting=roster.length<minPlayers
  $('start').disabled=host!==me||waiting||pause
  label('start',pause?`Départ automatique · ${seconds} s`:waiting?`En attente · ${roster.length}/${minPlayers}`:
    host!==me?`${host.name} donne le départ`:final?'Revanche':mode==='tournament'?'Lancer le tournoi':`Lancer la manche ${round+1}`)
}

let tone=0,dx=0,dy=0
const slices=sounds.map((name,i)=>{
  const item=document.createElement('span')
  const angle=i*Math.PI/8
  item.style.left=50+40*Math.sin(angle)+'%'
  item.style.top=50-40*Math.cos(angle)+'%'
  item.textContent=name
  $('wheel').append(item)
  return item
})
function selectTone(value) {
  slices[tone].classList.remove('selected')
  tone=(value+16)%16
  slices[tone].classList.add('selected')
  label('tone',`${sounds[tone]}\nRelâche T`)
}
function showPlay() {
  keys.clear()
  $('wheel').hidden=true
  $('play').hidden=!playing()||captured()||!me.hp||!$('blind').hidden
  $('config').hidden=playing()&&captured()
  $('exit').hidden=!playing()||captured()
}
function clock(seconds) {
  return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`
}
let lastBar=''
function abilities() {
  const door=doorNear(view)
  const bar=[['E',me.hunter?'Soin':'Turbo',state.power]]
  if(!me.hunter) {
    const lock=view.kind==='pizza'?(view.served?'Descendre':'Servir / verrou'):state.locked?'Libérer':'Verrou'
    bar.push(['V',lock],['T','Sons',state.sound],['F',state.decoy?'Leurre':'Utilisé',state.decoy?0:'—'],
      ['␣×2','Double',state.boost])
    if(state.previousKind) bar.push(['C',types[state.previousKind][2],state.swap])
  }
  if(door>=0) bar.push(['G',state.sealed.includes(door)?'Condamné':state.closed.includes(door)?'Ouvrir':'Fermer'])
  const key=JSON.stringify(bar)
  if(key===lastBar) return
  lastBar=key
  $('abilities').replaceChildren()
  for(const [key,name,delay] of bar) {
    const item=document.createElement('div'),cap=document.createElement('b')
    cap.textContent=key
    item.append(cap,name,delay&&typeof delay==='number'?` · ${delay}s`:'')
    item.classList.toggle('wait',!!delay)
    $('abilities').append(item)
  }
}
function updateHud(changed) {
  const {seconds,bodies,phase,round,rounds,venue}=state
  const blind=phase==='hide'&&(me.hunter||me.spectator)
  $('blind').hidden=!blind
  $('cross').hidden=blind||!me.hp
  $('abilities').hidden=blind||!me.hp
  if(changed) showPlay()
  const solo=phase==='solo',urgent=phase==='hunt'&&seconds<=30
  const alive=state.roster.filter(p=>!p.hunter&&p.hp).length
  label('timer',solo?'Exploration':`M${round}${rounds?'/'+rounds:''} · ${phase==='hide'?'Cachette':'Chasse'} · ${clock(seconds)}`)
  $('timer').classList.toggle('urgent',urgent)
  label('alive',`${venues[venue].name} · ${state.zones.length} zones`+(solo?'':` · ${alive} objet${alive>1?'s':''}`)+(rounds?` · ⏱ ${clock(state.matchTime)}`:''))
  label('event',urgent?'Dernières secondes !':state.event)
  view=bodies.find(p=>p.id===me.id)
  if(!me.hp) {
    if(captured()) {
      release()
      showPlay()
    }
    view=bodies[watch%bodies.length]
  }
  const zone=view&&zoneAt(view.x,view.z)
  label('zone',zone?zoneName(venue,zone):'')
  ambience(zone?zones.indexOf(zone):null,urgent)
  if(!me.hp) {
    label('info',view?'Spectateur · '+state.roster.find(p=>p.id===view.id).name:'Spectateur')
    label('keys',blind?'Les objets se cachent':'Espace : changer de caméra · prochaine manche en jeu')
    return
  }
  const whistle=phase==='hunt'?` · ♫ ${state.whistle}s`:''
  label('info',me.hunter?`♥ ${me.hp} PV · Chasseur`:`${types[view.kind][2]}${state.locked?' · Verrouillé':''}${whistle}`)
  if(!blind) abilities()
  const prompt=me.hunter?'tirer':'copier · R : tourner · Molette : zoom'
  label('keys',blind?'Tu joues chasseur':`ZQSD / WASD · Espace : saut · ${dragMode?'Clic droit : viser · ':''}Clic : ${prompt} · Échap : menu`)
}
socket.onmessage=e=>{
  const data=JSON.parse(e.data)
  if(data.type==='pong') {ping=Math.round(performance.now()-pingAt);return}
  if(data.type==='notice') return notify(data.text)
  if(data.type==='honk') return honk(data,view,me?.hp?yaw:view?.yaw)
  const changed=state?.phase!==data.phase
  state=data
  me=state.roster.find(p=>p.id===state.id)
  scene.snapshot(state)
  const announcements=(state.found||[]).map(p=>{
    const gag=['Démasqué !','Retour au vestiaire !','Pas assez discret !'][p.pose]
    return `${p.by} a trouvé ${p.name} (${types[p.kind][2]}) · ${gag}`
  }).join('\n')
  label('found',announcements)
  label('recap',state.phase==='final'?[state.result,announcements].filter(Boolean).join('\n'):announcements)
  if(changed) {
    $('join').hidden=true
    $('lobby').hidden=false
    $('menu').hidden=playing()
    $('hud').hidden=!playing()
    label('target','')
    if(playing()) scene.winners([])
  }
  if(!playing()) {
    view=null
    ambience(null)
    release()
    showPlay()
    return lobby()
  }
  if(changed&&(state.phase==='hide'||state.phase==='solo')) {
    yaw=watch=0
    pitch=me.hunter?0:-.24
  }
  updateHud(changed)
}
function fallback() {
  if(dragMode||!playing()||!me.hp) return
  dragMode=true
  showPlay()
  notify('Capture refusée : maintiens le clic droit pour viser')
}
$('play').onclick=async()=>{
  enableAudio()
  try { await document.body.requestPointerLock() }
  catch(error) {
    console.warn('Capture souris indisponible',error)
    fallback()
  }
}
document.addEventListener('pointerlockchange',showPlay)
document.addEventListener('pointerlockerror',fallback)
document.addEventListener('contextmenu',e=>{if(captured()) e.preventDefault()})
document.addEventListener('mousemove',e=>{
  if(!captured()) return
  if(!$('wheel').hidden) {
    dx+=e.movementX
    dy+=e.movementY
    if(Math.hypot(dx,dy)>10) selectTone(Math.round(Math.atan2(dx,-dy)*8/Math.PI))
    return
  }
  if(dragMode&&!(e.buttons&2)) return
  yaw-=e.movementX*sensitivity
  pitch=Math.max(-1.54,Math.min(1.54,pitch-e.movementY*sensitivity))
})
document.addEventListener('wheel',e=>{
  if(!captured()||me.hunter) return
  e.preventDefault()
  if($('wheel').hidden) scene.dolly(e.deltaY)
  else selectTone(tone+Math.sign(e.deltaY))
},{passive:false})
document.addEventListener('mousedown',e=>{
  if(captured()&&e.button===0&&$('wheel').hidden) send('click',{yaw,pitch})
})
document.addEventListener('keydown',e=>{
  if(!playing()||e.repeat||$('settings').open) return
  if(dragMode&&e.code==='Escape') {
    release()
    showPlay()
    return
  }
  if(e.code==='Space'&&(!me.hp||captured())) {
    e.preventDefault()
    if(me.hp) send('jump')
    else watch++
    return
  }
  if(!captured()) return
  keys.add(e.code)
  if(e.code==='KeyT'&&!me.hunter) {
    if(state.phase==='hide') return notify('Sons disponibles pendant la chasse')
    if(state.sound) return notify(`Recharge · ${state.sound} s`)
    dx=dy=0
    $('wheel').hidden=false
    selectTone(tone)
  }
  const action={KeyV:'lock',KeyE:'power',KeyF:'decoy',KeyG:'door',KeyC:'swap'}[e.code]
  if(action) send(action)
})
document.addEventListener('keyup',e=>{
  keys.delete(e.code)
  if(e.code==='KeyT'&&!$('wheel').hidden) {
    $('wheel').hidden=true
    send('sound',{tone})
  }
})
window.addEventListener('blur',()=>{keys.clear();$('wheel').hidden=true})
setInterval(()=>{
  if(captured()&&me.hp) send('move',{yaw,pitch,spin:keys.has('KeyR'),
    forward:keys.has('KeyW')-keys.has('KeyS'),right:keys.has('KeyD')-keys.has('KeyA')})
},50)
function draw(time) {
  frames++
  const kind=view&&me.hp&&!me.hunter&&scene.highlight(view,yaw,pitch,time)
  label('target',kind?`Copier · ${types[kind][2]}`:'')
  if(!playing()||view) scene.render(time,view,me?.hp?yaw:view?.yaw,me?.hp?pitch:view?.pitch,state?.event)
  requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
