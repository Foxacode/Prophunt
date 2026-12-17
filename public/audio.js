// Effets synthétisés localement : aucun fichier audio à télécharger.
const motifs=[
  ['Klaxon','triangle',370,540,210,210,415,540,370,294],
  ['Canard','sawtooth',420,390,0,520,440,0,0,0],
  ['Rire','triangle',760,540,690,510,620,430,0,0],
  ['Atchoum','sawtooth',190,270,400,720,110,75,0,0],
  ['Chasse d’eau','sine',510,400,350,180,320,210,160,80],
  ['Chèvre','square',270,330,290,340,290,290,180,0],
  ['Robot','square',320,640,810,400,200,800,360,180],
  ['Chouette','sine',480,420,0,0,430,390,0,0],
  ['Fanfare','triangle',392,392,523,659,784,659,784,0],
  ['Cloche','sine',830,0,615,0,830,0,615,0],
  ['Grenouille','sawtooth',120,150,0,0,126,160,0,0],
  ['Téléphone','square',690,790,690,790,0,0,0,0],
  ['Sifflet','sine',890,1020,1100,950,0,0,900,750],
  ['Sous-marin','sine',320,0,0,0,680,0,0,0],
  ['Poule','triangle',540,550,460,0,540,550,830,410],
  ['Game over','triangle',523,494,440,392,330,262,131,0]
]
export const sounds=motifs.map(m=>m[0])
let context,fx,music,volume,filter,zone,beat
let effectsLevel=.65,musicLevel=.45
export function levels(effects,background) {
  effectsLevel=effects
  musicLevel=background
  if(context) {
    fx.gain.value=effects
    music.gain.value=background
  }
}
export function enableAudio() {
  if(context) return context.resume()
  context=new AudioContext()
  fx=context.createGain()
  music=context.createGain()
  fx.connect(context.destination)
  music.connect(context.destination)
  levels(effectsLevel,musicLevel)
  const buffer=context.createBuffer(1,context.sampleRate*3,context.sampleRate)
  const samples=buffer.getChannelData(0)
  for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1
  const noise=context.createBufferSource()
  noise.buffer=buffer
  noise.loop=true
  filter=context.createBiquadFilter()
  volume=context.createGain()
  volume.gain.value=0
  noise.connect(filter).connect(volume).connect(music)
  noise.start()
  return context.resume()
}
function note(f,duration,level,destination,type='triangle',delay=0,end=f) {
  const start=context.currentTime+delay
  const osc=context.createOscillator(),gain=context.createGain()
  osc.type=type
  osc.frequency.setValueAtTime(f,start)
  osc.frequency.exponentialRampToValueAtTime(end,start+duration)
  gain.gain.setValueAtTime(0,start)
  gain.gain.linearRampToValueAtTime(level,start+.015)
  gain.gain.exponentialRampToValueAtTime(.0001,start+duration)
  osc.connect(gain).connect(destination)
  osc.start(start)
  osc.stop(start+duration)
}
export function ambience(index,urgent=false) {
  if(!context) return
  if(index!==zone) {
    zone=index
    const [freq,strength]=[[105,.21],[240,.055],[2500,.05],[920,.09],[450,.06],[310,.075],[170,.1]][index]||[120,0]
    const t=context.currentTime
    volume.gain.setTargetAtTime(strength,t,.18)
    filter.frequency.setTargetAtTime(freq,t,.16)
    filter.Q.setTargetAtTime(index===0?8:1,t,.2)
    if(index===6) [392,494,587,784,659,587,494,784].forEach((f,i)=>note(f,.3,.035,music,'square',i*.17))
  }
  if(urgent&&!beat) {
    let i=0
    beat=setInterval(()=>{
      note([110,220,165,220,110,233,165,196][i++%8],.21,.22,music)
    },185)
  } else if(!urgent&&beat) {
    clearInterval(beat)
    beat=null
  }
}
export function honk({x,z,tone,auto},view,yaw) {
  if(!view||!context) return
  const dx=x-view.x,dz=z-view.z,d=Math.hypot(dx,dz)
  const pan=context.createStereoPanner()
  pan.pan.value=(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(1,d)
  pan.connect(fx)
  const [,type,...notes]=motifs[tone]
  const step=auto?.21:5/16
  for(let i=0;i<(auto?8:16);i++) {
    const f=notes[i%8]
    if(!f) continue
    const level=(type==='square'||type==='sawtooth'?.18:.43)/(1+d*.18)
    note(f,step,level,pan,type,i*step,f*(tone===12?1.14:.64))
  }
  setTimeout(()=>pan.disconnect(),auto?1800:5150)
}
