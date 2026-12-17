// Les sept secteurs gardent les mêmes raccords pour le tirage des passages.
export const venues=[
  {name:'Trattoria',icon:'🍕',accent:'#ae3924',
    small:['soda','cup','bottle','tin','salt','tomato','lemon','mushroom']},
  {name:'Open Space',icon:'💻',accent:'#175878',floor:'#7496a5',wall:'#dfedf2',
    small:['cup','soda','bottle'],
    rooms:['Sanitaires','Archives','Terrasse','Cafétéria','Accueil','Plateau','Réunion'],
    stock:['toilet bin sink','printer box shelf','plant bench cup','coffee vending stool','desk printer plant','desk chair desk laptop','desk chair board']},
  {name:'Supermarché',icon:'🛒',accent:'#bb382c',floor:'#d3e3d2',wall:'#fef4cb',
    small:['tin','bottle','soda','tomato','lemon','mushroom'],
    rooms:['Surgelés','Stock','Livraisons','Primeur','Caisses','Épicerie','Boissons'],
    stock:['fridge fridge box','crate pallet shelf','pallet cart box','fruit crate tomato lemon','register cart counter','shelf cart fruit','vending bottle shelf']},
  {name:'Camping',icon:'⛺',accent:'#206546',floor:'#99b661',wall:'#c9a776',
    small:['bottle','tin','soda','mushroom','lemon'],
    rooms:['Douches','Chalets','Piscine','Grillades','Réception','Prairie','Bungalows'],
    stock:['sink toilet bench','tent tree crate','pool bench tree','grill bench barrel','counter tree box','tent tree grill camper','camper tent plant']},
  {name:'Hôtel',icon:'🛎️',accent:'#70436a',floor:'#95566d',wall:'#ffe4b9',
    small:['bell','cup','bottle','soda'],
    rooms:['Buanderie','Lingerie','Patio','Buffet','Conciergerie','Grand hall','Suites'],
    stock:['washer bin box','shelf suitcase washer','fountain bench plant','coffee counter stool','register suitcase counter','sofa suitcase plant bell','bed suitcase plant']},
  {name:'Garage',icon:'🔧',accent:'#27516b',floor:'#878e99',wall:'#b8c5cd',
    small:['tin','soda','bottle','cup'],
    rooms:['Peinture','Pièces','Parking','Carrosserie','Bureau','Atelier','Pneus'],
    stock:['drum bin cabinet','shelf box tire','car scooter cone','cabinet car drum','desk stool register','car tire cabinet cone','tire pallet tire drum']}
]

export const extraTypes={
  desk:[.96,1.56,'Bureau'],laptop:[.41,.55,'Ordinateur'],printer:[.55,.97,'Imprimante'],
  board:[.88,1.9,'Tableau'],sink:[.54,1.2,'Lavabo'],toilet:[.49,1.02,'WC'],
  bench:[.96,1.03,'Banc'],pallet:[.81,.35,'Palette'],fruit:[.77,1.03,'Étal'],
  cart:[.67,1.18,'Caddie'],tent:[1.32,1.94,'Tente'],camper:[1.47,2.34,'Caravane'],
  pool:[1.46,.55,'Piscine'],grill:[.62,1.18,'Barbecue'],washer:[.61,1.32,'Lave-linge'],
  suitcase:[.48,1.19,'Valise'],sofa:[1.14,1.19,'Canapé'],bed:[1.36,1.23,'Lit'],
  bell:[.35,.46,'Sonnette'],car:[1.46,1.55,'Voiture'],tire:[.58,.86,'Pneus'],
  drum:[.54,1.35,'Bidon'],cone:[.4,.94,'Plot'],cabinet:[.76,1.31,'Servante']
}

export function furnish(venue,zones,random) {
  const props=[]
  const put=(kind,x,z,angle=0)=>props.push({kind,x,z,y:0,angle})
  const theme=venues[venue]
  const streets=[
    [], [[-3,-3],[3,-3],[-3,3],[3,3]],
    [[-5,-3],[-2,-3],[2,-3],[5,-3],[-5,3],[-2,3],[2,3],[5,3]],
    [[-5,-3],[2,-3],[-2,3],[5,3]],
    [[-4,-3],[4,-3],[-4,3],[4,3]],
    [[-5,-3],[0,-3],[5,-3],[-3,3],[3,3]]
  ]
  zones.forEach(([,l,t,r,b],i)=>{
    const stock=theme.stock[i].split(' ')
    const angle=i===6?Math.PI/2:0
    const offset=Math.floor(random()*stock.length)
    // Les allées centrales et les deux zones de départ restent dégagées.
    const centers=i===5?[-16,0]:[(l+r)/2]
    for(const cx of centers) {
      const cz=(t+b)/2
      let spots=streets[venue]
      if(i===4) spots=[[-5,-3.6],[0,-4],[5,-3.6],[-5,3.6],[5,3.6]]
      if(i===5) spots=[[-5,-3.4],[5,-3.4],[-5,3.4],[5,3.4]]
      if(i===2||i===6) spots=[[-5,-6],[0,-6],[5,-6],[-4,-1],[4,1],[-5,6],[0,6],[5,6]]
      spots.forEach(([dx,dz],j)=>{
        const kind=stock[(j+offset)%stock.length]
        put(kind,cx+dx,cz+dz,angle+(dz>0?Math.PI:0))
      })
      for(const s of [-1,1]) {
        put('crate',cx+s*7.12,cz+1.58)
        const dz=(i===2&&s===-1)||(i===4&&s===1)?-.45:-1.58
        put(['cup','box','soda','plant','bin'][Math.floor(random()*5)],cx+s*7.12,cz+dz)
      }
      if(i===5||i===4) {
        for(const s of [-1,1]) {
          put('stool',cx+s*3,cz-2.6)
          put('box',cx+s*3,cz+2.6)
        }
      }
    }
  })
  return props
}

export function buildProp(kind,add,round,ball) {
  const ink='#263349', snow='#fff9e9', metal='#a6bbca', teal='#148b88', wood='#bc7549'
  const red='#dc473e',sun='#ffbb34',blue='#58cfde',green='#70b745'
  function wheels(x,z,y,d) {
    for(const a of [-x,x]) for(const b of [-z,z]) {
      add(ink,a,y,b,d,.14,d,round).rotation.x=Math.PI/2
      add(metal,a,y,b,d*.49,.16,d*.49,round).rotation.x=Math.PI/2
    }
  }
  function feet(w,d,h) {
    for(const x of [-w,w]) for(const z of [-d,d]) add(ink,x,h/2,z,.09,h,.09)
  }
  switch(kind) {
    case 'desk':
    case 'laptop': {
      const y=kind==='desk'?.86:0
      if(y) {
        feet(.81,.4,.8)
        add(wood,0,.8,0,1.9,.12,1)
        add(ink,0,1.05,-.2,.13,.39,.1)
        add(teal,.68,1,.21,.21,.28,.21,round)
      }
      add(ink,0,y+.04,.07,.8,.08,.53)
      add(ink,0,y+(y?.42:.28),-.19,y?1.04:.8,y?.57:.52,.08)
      add(blue,0,y+(y?.42:.28),-.14,y?.95:.73,y?.48:.44,.02)
      for(let i=0;i<3;i++) add(snow,0,y+.085,.01+i*.1,.69,.014,.043)
      break
    }
    case 'printer':
      add(snow,0,.37,0,1,.74,.8)
      add(ink,0,.75,0,1.05,.13,.87)
      add(metal,0,.88,-.1,.71,.14,.56)
      add(ink,0,.47,.41,.84,.24,.04)
      add(snow,0,.4,.47,.62,.03,.16)
      add(green,.37,.65,.414,.12,.06,.02)
      break
    case 'board':
      feet(.68,.16,1)
      add(ink,0,1.22,0,1.73,1.36,.15)
      add(snow,0,1.22,.08,1.61,1.24,.03)
      for(let i=0;i<4;i++) add([teal,red,sun,teal][i],i*.32-.49,.88+i*.08,.1,.21,.3+i*.16,.02)
      break
    case 'sink':
    case 'toilet': {
      const sink=kind==='sink',y=sink?.83:.51
      add(snow,0,y/2,0,.44,y,.45,round)
      add(snow,0,y-.08,0,.91,.33,.93,ball)
      add(blue,0,y+.06,0,.58,.049,.56,round)
      add(sink?metal:snow,0,y+.16,-.33,sink?.1:.69,sink?.41:.67,.23)
      if(sink) add(metal,0,1.16,-.22,.1,.08,.32)
      break
    }
    case 'sofa':
    case 'bench':
    case 'bed': {
      const bed=kind==='bed',c=kind==='bench'?wood:'#3b797f'
      feet(.75,bed?1:.31,.5)
      add(c,0,.5,0,1.91,.27,bed?2.66:.89)
      add(c,0,.84,bed?-1.25:-.38,1.91,bed?.76:.37,.16)
      if(bed) {
        add(snow,0,.71,0,1.88,.21,2.41)
        add(red,0,.84,.35,1.91,.11,1.79)
        for(const x of [-.46,.46]) add(snow,x,.92,-.83,.77,.21,.41)
      }
      if(kind==='sofa') for(const x of [-1,1]) {
        add(c,x,.74,0,.27,.55,.9)
        add(sun,x*.66,.85,.01,.43,.48,.19).rotation.z=.24*x
      }
      break
    }
    case 'pallet':
    case 'fruit':
      for(const x of [-.57,0,.57]) add(wood,x,.125,0,.17,.25,1.39)
      for(let j=0;j<5;j++) add('#eba364',0,.29,j*.31-.62,1.51,.1,.26)
      if(kind==='fruit') {
        add(wood,0,.54,0,1.47,.53,1.26)
        for(let i=0;i<5;i++) for(let j=0;j<4;j++)
          add([sun,green,red][j%3],i*.27-.54,.89,j*.29-.42,.27,.27,.27,ball)
      }
      break
    case 'cart':
      wheels(.45,.32,.14,.27)
      add(metal,0,.43,0,1.16,.33,.71)
      for(const z of [-.36,.36]) {
        for(let i=0;i<6;i++) add(metal,i*.2-.5,.74,z,.05,.52,.05)
        add(teal,0,.99,z,1.18,.07,.07)
      }
      add(red,-.57,1.02,0,.13,.13,.89)
      add(sun,0,.73,0,.55,.39,.55)
      break
    case 'tent':
      for(const s of [-1,1]) add(teal,.6*s,.94,0,.12,2.24,2.37).rotation.z=.57*s
      add(ink,0,.59,0,.84,1.18,2.19)
      add(sun,0,1.88,0,.16,.12,2.5)
      break
    case 'car':
    case 'camper': {
      const van=kind==='camper'
      wheels(.91,.74,.36,.72)
      add(van?teal:red,0,.71,0,2.88,.65,1.44)
      add(van?snow:ink,0,van?1.62:1.27,0,van?2.85:1.68,van?1.38:.5,1.37)
      for(const s of [-1,1]) {
        add(blue,-.35,van?1.7:1.26,s*.69,van?1.18:.81,van?.61:.39,.036)
        add(van?wood:blue,van?.83:.44,van?1.58:1.26,s*.69,.67,van?1.23:.39,.036)
        add(sun,1.45,.78,.47*s,.04,.19,.33)
      }
      break
    }
    case 'pool':
      add(snow,0,.26,0,2.88,.52,2.88,round)
      add(blue,0,.53,0,2.57,.04,2.57,round)
      add(sun,.36,.58,.32,.54,.11,.54,round)
      break
    case 'grill':
      feet(.31,.31,.79)
      add(red,0,.83,0,1.19,.52,1.19,ball)
      for(let i=-3;i<=3;i++) add(ink,i*.14,1.02,0,.06,.05,.86)
      add(wood,0,1.12,.12,.54,.12,.21)
      break
    case 'washer':
      add(snow,0,.65,0,1.19,1.3,1)
      for(const [d,z,c] of [[.89,.51,metal],[.68,.54,ink],[.48,.57,blue]])
        add(c,0,.59,z,d,.04,d,round).rotation.x=Math.PI/2
      add(teal,.29,1.16,.51,.4,.11,.05)
      break
    case 'suitcase':
      add(ink,0,1,0,.38,.36,.11)
      add(red,0,.49,0,.9,.98,.53)
      for(const x of [-.31,.31]) add(wood,x,.49,0,.079,1,.55)
      add(sun,0,.72,.28,.29,.18,.02).rotation.z=.32
      break
    case 'bell':
      add(ink,0,.05,0,.69,.1,.69,round)
      add(sun,0,.19,0,.58,.43,.58,ball)
      add(metal,0,.42,0,.14,.09,.14,round)
      break
    case 'tire':
    case 'drum':
      if(kind==='drum') add(red,0,.65,0,1,1.3,1,round)
      for(let i=0;i<3;i++) {
        const tire=kind==='tire'
        add(tire?ink:metal,0,tire?.14+i*.29:.08+i*.6,0,1.08,tire?.27:.1,1.08,round)
      }
      if(kind==='tire') add(metal,0,.855,0,.63,.03,.63,round)
      break
    case 'cone':
      add(ink,0,.06,0,.78,.12,.78)
      for(let i=0;i<6;i++) add(i%2?'#ff7721':snow,0,.18+i*.135,0,.63-.093*i,.14,.63-.093*i,round)
      break
    case 'cabinet':
      add(red,0,.64,0,1.45,1.24,.82)
      add(ink,0,1.26,0,1.49,.09,.92)
      for(let i=0;i<4;i++) add(metal,0,.28+i*.26,.42,1.18,.08,.05)
      break
    default: throw new Error(`Objet inconnu : ${kind}`)
  }
}
