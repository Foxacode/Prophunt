import {Raycaster,Vector3,Euler,Box3} from 'three'
import {walls,doors,types,model,pose,eye} from './world.js'

const models=new Map()
const barriers=[...walls,...doors].map(({x,z,w,d,base,height})=>
  new Box3(new Vector3(x-w/2,base,z-d/2),new Vector3(x+w/2,base+height,z+d/2)))
export const panels=doors.map(({x,z,w,d})=>
  new Box3(new Vector3(x-w/2,0,z-d/2),new Vector3(x+w/2,3.8,z+d/2)))

// Même visée sur le serveur et pour le contour de copie côté navigateur.
export function aim(p,props,players,closed,decoys) {
  const dir=new Vector3(0,0,-1).applyEuler(new Euler(p.pitch,p.yaw,0,'YXZ'))
  const ray=new Raycaster(new Vector3(p.x,p.y+eye(p),p.z),dir)
  const point=new Vector3()
  function block(box) {
    if(ray.ray.intersectBox(box,point)) ray.far=Math.min(ray.far,ray.ray.origin.distanceTo(point))
  }
  for(const barrier of barriers) block(barrier)
  for(const i of closed) block(panels[i])
  const bounds=new Box3()
  let hit
  for(const group of [props,players,decoys]) for(const q of group) {
    if(q.id===p.id||q.hp===0) continue
    const [r,h]=types[q.kind]
    bounds.min.set(q.x-1.5*r,q.y-.1,q.z-1.5*r)
    bounds.max.set(q.x+1.5*r,q.y+h+.15,q.z+1.5*r)
    if(!bounds.containsPoint(ray.ray.origin) &&
      (!ray.ray.intersectBox(bounds,point)||point.distanceTo(ray.ray.origin)>ray.far)) continue
    if(!models.has(q.kind)) models.set(q.kind,model(q.kind))
    const mesh=models.get(q.kind)
    pose(mesh,q)
    mesh.updateMatrixWorld()
    const contact=ray.intersectObject(mesh)[0]
    if(contact) {
      hit=q
      ray.far=contact.distance
    }
  }
  return hit
}
