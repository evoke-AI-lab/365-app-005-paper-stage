import { $, $$, btn, panel, tell } from './dom.js'
import { stageFrame } from './playhouse.js'
import { movement, pauseScene } from './stage-pause.js'
import { pickup } from '../../first-five/src/timeline.js'

export function addScreenTest(api) {
  const trigger=btn('pExperiment','猜心情','Drama','ghost')
  $('.pSwitch').insertAdjacentHTML('afterbegin',trigger)
  $('[data-w=pExperiment]').onclick=()=>screenTest(api)
  // A caption is committed on blur so that one undo removes a whole line.
  // Cmd-R while typing must protect that line too.
  window.addEventListener('beforeunload',e=>{
    const field=$('#pCaption')
    if(field&&field.value!==api.here().shot.line){e.preventDefault();e.returnValue=''}
  })
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-w=pWatchTest]'))screenTest(api)
  })
}
function screenTest(api) {
  const {ready,busy,index,shot}=api.here()
  if(!ready||busy){tell('請先等這一幕播放完畢。');return}
  const a=structuredClone(shot)
  let at=movement(a)
  if(at===null){tell('角色還沒有動作。請先畫一條路線，或選一個動作。');return}
  let hold=1, b=pauseScene(a,at,hold), position=0, frame=0, choice='', reveal=false, applied=false, restart=false
  const version=Math.random()<.5?'A':'B'
  const pane=x=>`<figure><canvas aria-label="演出 ${x}" width="768" height="432"></canvas><figcaption><b>${x}</b><span></span></figcaption></figure>`
  const d=panel('猜心情',
    `<div class="ptLead"><strong>第 ${index+1} 幕</strong><span>同一條路線，哪一次看起來較猶豫？</span></div>
     <div class="ptStage">${pane('A')}${pane('B')}</div>
     <div class="ptRail"><button data-w="pTestPlay" type="button">一起播放</button>
     <div><input type="range" min="0" step="0.01" value="0" aria-label="兩幕一起慢看"><output></output></div></div>
     <div class="ptVote"><strong>請觀眾選一個答案</strong>
     <div><button data-vote="A">演出 A</button><button data-vote="B">演出 B</button><button data-vote="都一樣">都一樣</button></div>
     <small>先看動作。兩段都不播放聲音和對白。</small></div>
     <div class="ptEdit" hidden><p aria-live="polite"><strong class="ptFirst">首次觀看</strong><span></span></p>
       <div class="ptChoices"><label>何時停下？ <output></output><input type="range" min="0.1" step="0.1" max="${a.duration-0.1}" value="${at}" aria-label="停頓開始時間"></label>
       <div><span>停多久？</span><div>${[.5,1,1.5].map(n=>`<button data-hold="${n}" aria-pressed="${n===1}">${n} 秒</button>`).join('')}</div></div></div>
       <small class="ptHint"></small>
       <div class="ptActions"><button data-w="pUseTake">把停頓加入故事</button><button data-w="pNote">放入我的回答</button></div>
     </div>`,'ptTheatre','',()=>{stop();document.removeEventListener('visibilitychange',onVisibility)})
  const play=$('[data-w=pTestPlay]',d), seek=$('.ptRail input',d), when=$('.ptEdit input',d)
  const cast=$$('canvas',d)
  const apply=$('[data-w=pUseTake]',d)
  const second=n=>n.toFixed(1)+' 秒'
  function draw(t) {
    position=Math.max(0,Math.min(b.duration,t))
    seek.max=String(b.duration)
    seek.value=String(position)
    $('.ptRail output',d).textContent=position.toFixed(1)+' / '+second(b.duration)
    for(let i=0;i<cast.length;i++){
      const isPause='AB'[i]===version
      const take=isPause?b:a, time=Math.min(take.duration,position)
      stageFrame(cast[i],take,pickup(take,time),-1,1,false,time)
      if(reveal)$('figcaption span',cast[i].parentElement).textContent=isPause?'停頓 '+second(hold):'原來的動作'
    }
  }
  function stop(){
    cancelAnimationFrame(frame)
    frame=0
    play.textContent=position>=b.duration?'再看一次':position?'繼續播放':'一起播放'
  }
  function onVisibility(){if(document.hidden)stop()}
  document.addEventListener('visibilitychange',onVisibility)
  function run() {
    if(frame){stop();return}
    if(restart||position>=b.duration)draw(0)
    restart=false
    const start=performance.now()-position*1000
    play.textContent='暫停'
    let last=0
    function tick(now){
      if(!d.open)return stop()
      if(now-last>=1000/30){draw((now-start)/1000);last=now}
      if(position>=b.duration)stop()
      else frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
  }
  play.onclick=run
  seek.oninput=()=>{restart=false;draw(+seek.value);stop()}
  function change() {
    stop()
    at=+when.value
    b=pauseScene(a,at,hold)
    $('label output',d).textContent=second(at)
    for(const btn of $$('[data-hold]',d))btn.setAttribute('aria-pressed',String(+btn.dataset.hold===hold))
    const ok=b.duration<=12&&b.tracks.every(x=>x.frames.length<=1500)
    apply.disabled=!ok||applied
    $('.ptHint',d).textContent=applied?'已加入原來的故事。可用「復原」還原。':ok?'新增停頓會延長本幕。原有錄音按原速播放，請再核對對白。':'可以在這裏比較。要加入故事，請先縮短本幕或簡化動作。'
    draw(at+hold*.75)
    stop()
    play.textContent='從頭播放'
    restart=true
  }
  let originalVote=''
  for(const btn of $$('[data-vote]',d))btn.onclick=()=>{
    if(reveal)return
    stop()
    choice=btn.dataset.vote
    originalVote=choice==='都一樣'?'兩次看起來一樣':'演出 '+choice+' 較猶豫'
    reveal=true
    $('.ptVote',d).hidden=true
    $('.ptEdit',d).hidden=false
    $('.ptEdit p span',d).textContent='觀眾認為'+originalVote+'。當時演出 '+version+' 在第 '+at.toFixed(1)+' 秒停頓了 1 秒。試試改變停頓，再看一次。'
    change()
    when.focus({preventScroll:true})
    $('.ptEdit',d).scrollIntoView({block:'nearest'})
  }
  when.oninput=change
  for(const btn of $$('[data-hold]',d))btn.onclick=()=>{hold=+btn.dataset.hold;change()}
  apply.onclick=()=>{
    if(applied||index!==api.here().index||!api.exchange(b,index))return tell('無法更改這一幕，請返回故事再試。')
    applied=true
    when.disabled=true
    for(const el of $$('[data-hold]',d))el.disabled=true
    apply.textContent='已加入故事'
    change()
  }
  $('[data-w=pNote]',d).onclick=()=>{
    const text='第 '+(index+1)+' 幕・初次觀看時，演出 '+version+' 停頓 1 秒，觀眾認為'+originalVote+'。'+
      '目前設定為第 '+at.toFixed(1)+' 秒停頓 '+second(hold)+'。'
    stop()
    d.close()
    window.dispatchEvent(new CustomEvent('dd365:add-evidence',{detail:{code:'P0'+Math.min(3,index+1),text}}))
  }
  draw(0)
}
