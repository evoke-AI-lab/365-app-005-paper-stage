// The original performance stays intact. Insert time instead of speeding up
// the rest of the route. Both the preview and the final film use these frames.
import { frameAt } from '../../first-five/src/timeline.js'
export function pauseScene(shot, at, seconds) {
  if (!Number.isFinite(at) || !Number.isFinite(seconds) || at <= 0 || at >= shot.duration || seconds <= 0 || seconds > 2)
    throw new RangeError('Pause outside the take')
  const b=structuredClone(shot)
  b.duration=+(shot.duration+seconds).toFixed(6)
  for(const track of b.tracks) {
    const hold=frameAt(track,at)
    const before=track.frames.filter(f=>f.at<at-1e-7)
    const after=track.frames.filter(f=>f.at>at+1e-7).map(f=>({...f,at:f.at+seconds}))
    track.frames=[...before,{...hold, at},{...hold,at:at+seconds},...after]
  }
  return b
}
export function movement(shot) {
  const spans=[]
  for(const {frames} of shot.tracks) for(let i=1;i<frames.length;i++){
    const a=frames[i-1], b=frames[i]
    const travel=Math.hypot(a.x-b.x,a.y-b.y)+Math.abs(a.rot-b.rot)*60+Math.abs(a.z-b.z)*150+
      a.angles.reduce((v,n,k)=>v+Math.abs(n-b.angles[k])*20,0)+(a.flip===b.flip?0:100)
    if(travel>0.02)spans.push([a.at,b.at,travel])
  }
  if(!spans.length)return null
  spans.sort((a,b)=>a[0]-b[0])
  let remaining=spans.reduce((n,s)=>n+s[2],0)*0.38
  for(const [start,end,d] of spans){
    if(remaining<=d)return Math.min(shot.duration-0.1,Math.max(0.1,+(start+(end-start)*remaining/d).toFixed(1)))
    remaining-=d
  }
  return shot.duration/2
}
