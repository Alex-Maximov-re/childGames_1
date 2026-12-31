import { useEffect, useRef } from 'react'
import { context, isSound } from '../sound'
import type { Mark } from './sea'

// Filtered noise, slowly pulsing like waves, wind or an engine.
export function useAmbience(world:number,enabled:boolean) {
  useEffect(()=>{
    if(!enabled || !isSound()) return
    const ctx=context()
    if(!ctx) return
    const texture=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
    const samples=texture.getChannelData(0)
    for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain()
    const lfo=ctx.createOscillator(),depth=ctx.createGain()
    source.buffer=texture
    source.loop=true
    filter.type=world===2?'bandpass':'lowpass'
    filter.frequency.value=[630,450,970,165][world]
    amp.gain.value=.028
    depth.gain.value=.019
    lfo.frequency.value=[.21,.16,.12,.32][world]
    source.connect(filter).connect(amp).connect(ctx.destination)
    lfo.connect(depth).connect(amp.gain)
    source.start()
    lfo.start()
    return ()=>{source.stop();lfo.stop();amp.disconnect()}
  },[world,enabled])
}

export function cue(world:number,kind:'launch'|'miss'|'hit'|'sunk') {
  if(!isSound()) return
  const ctx=context()
  if(!ctx) return
  const now=ctx.currentTime
  const pitch=[1,.72,1.3,1.65][world]
  const launch=kind==='launch'
  const miss=kind==='miss'
  const duration=launch ? .28 : miss ? .32 : kind==='hit' ? .19 : .45
  const osc=ctx.createOscillator()
  const amp=ctx.createGain()
  osc.type=world===3?'triangle':world===1&&!miss?'triangle':'sine'
  osc.frequency.setValueAtTime((launch?780:miss?250:480)*pitch,now)
  osc.frequency.exponentialRampToValueAtTime((launch?140:miss?880:92)*pitch,now+duration)
  amp.gain.setValueAtTime(.065,now)
  amp.gain.exponentialRampToValueAtTime(.001,now+duration)
  osc.connect(amp).connect(ctx.destination)
  osc.start(now)
  osc.stop(now+duration)
  if(world===3) return
  const noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*duration),ctx.sampleRate)
  const samples=noise.getChannelData(0)
  for(let i=0;i<samples.length;i++) samples[i]=(Math.random()*2-1)*(1-i/samples.length)**3*.18
  const src=ctx.createBufferSource(), filter=ctx.createBiquadFilter()
  filter.frequency.value=(miss?3900:1300)*pitch
  src.buffer=noise
  src.connect(filter).connect(ctx.destination)
  src.start()
}

export type Flash={i:number;mark:Mark}
export function Splash({world,n,flash}:{world:number;n:number;flash:Flash}) {
  const ref=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const canvas=ref.current
    if(!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const start=performance.now()
    const k=!flash.mark?0:flash.mark==='miss'?1:flash.mark==='hit'?2:3
    let frame=0
    function tick(now:number){
      const p=Math.max(0,Math.min(1,(now-start)/(k===0?295:540)))
      if(canvas) render(canvas,world,k,p)
      if(p<1) frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(frame)
  },[flash,world])
  return <canvas ref={ref} width="540" height="360" style={{width:300/n+'%',height:200/n+'%',
    left:(flash.i%n-1)*100/n+'%',top:(Math.floor(flash.i/n)-.5)*100/n+'%'}}/>
}

const tau=2*Math.PI
function render(cv:HTMLCanvasElement,t:number,k:number,phase:number) {
 const context=cv.getContext('2d')
 if(!context) return
 const ctx=context
 const space=t===3
 const R=180
 ctx.setTransform(1,0,0,1,0,0)
 ctx.clearRect(0,0,cv.width,cv.height)
 ctx.translate(cv.width/2,cv.height/2)
 ctx.scale(R/100,R/100);if(k===3)ctx.scale(.6,.6)
 const cold=['#3cdaff','#38f0e2','#89caff','#b17dff'][t],hot=['#ff7000','#ff450b','#ff9823','#ff37dd'][t]
 function dot(x:number,y:number,r:number,c:string|CanvasGradient,sy=1) {
 ctx.beginPath();ctx.ellipse(x,y,Math.max(0,r),Math.max(0,r*sy),0,0,tau);ctx.fillStyle=c;ctx.fill()
 }
 function ring(x:number,y:number,r:number,c:string,w:number,sy=1){
 ctx.beginPath();ctx.ellipse(x,y,r,r*sy,0,0,tau);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()
 }
 function flare(x:number,y:number,r:number,c:string){
 let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#ffffff');g.addColorStop(.21,'#fffdae');g.addColorStop(.51,c);g.addColorStop(1,c+'00');dot(x,y,r,g)
 }
 const p=phase
 if(k===0){
 ring(0,0,35,'#fff229',5)
 for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);ctx.fillStyle='#fffd9a';ctx.fillRect(-2,20,4,29)}
 let x=(p-1)*180,y=-64*Math.sin(p*3.14)+25*(1-p)
 ctx.translate(x,y);ctx.rotate(Math.atan2(-201*Math.cos(p*3.14)-25,180))
 let g=ctx.createLinearGradient(-115,0,0,0);g.addColorStop(0,hot+'00');g.addColorStop(.78,space?'#77faff':'#ffb300');g.addColorStop(1,'white')
 ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-145,0);ctx.lineTo(0,-11);ctx.lineTo(0,11);ctx.fill()
 flare(0,0,26,space?'#32dbff':hot)
 if(!space){dot(0,0,13,t===1?'#201732':'#31437b');dot(-4,-5,4,'#e1faff')}
 return
 }
 if(k===3){
 for(let i=0;i<15;i++){
 let x=i*113%420-210,y=78-((p*180+i*43)%174)
 ring(x,y,3+i%5,space?'#b9b1ff':'#bdfbff',1.8);dot(x-2,y-2,1.6,'white')
 }
 ctx.globalAlpha=1-p
 for(let x of [-152,0,152]){ring(x,0,32+p*66,'white',4,.54);flare(x,0,36*(1-p)+1,space?'#e56aff':'#2ce4ff')}
 return
 }
 ctx.globalAlpha=1-p
 if(k===1){
 for(let i=0;i<3;i++)ring(0,12,15+p*(80+i*40),i===1?cold:'white',5-i,space ? .5 : .23)
 for(let i=0;i<36;i++){
 let dx=(i%2?1:-1)*(i*41%135+12),dy=-55-i*23%79
 let x=dx*p,y=12+dy*p*2+211*p*p
 if(space)y=Math.sin(i*2.3)*p*115
 dot(x,y,3+i%4,i%3?cold:'white',1.6)
 }
 } else {
 ring(0,0,18+p*102,'#fff2a1',4)
 for(let i=0;i<30;i++){
 ctx.rotate(tau/30)
 let r=15+p*(69+(i*37)%120)
 ctx.fillStyle=i%2?'#fff488':hot
 ctx.fillRect(r,0,5+i%6*4,3+i%4)
 }
 flare(0,0,Math.max(1,100*(1-p)),hot)
 }
 ctx.globalAlpha=Math.min(1,p*1.6)
 if(k===1)dot(0,0,12,'white')
 else{dot(0,0,24,hot);ring(0,0,24,'#fff195',3);ctx.fillStyle='white';ctx.rotate(.7854);ctx.fillRect(-15,-3,30,6);ctx.fillRect(-3,-15,6,30)}
}
