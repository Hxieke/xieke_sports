// One native scroll track per metric. Only render the values near the viewport.
function mountWheel(el, field, value, onChange, bodyWeight) {
  const kg = field === 'kg'
  const step = kg ? 0.5 : 1
  const low = kg ? 0 : 1
  const high = kg ? 9999 : 99999
  const height = 42
  const track = document.createElement('div')
  const clamp = n => Math.min(last, Math.max(0, n))
  // Insert a precise hand-entered value (e.g. 1.25 kg) between the usual stops.
  const start = (value-low)/step
  const extra = !Number.isInteger(start)
  const inserted = Math.ceil(start)
  const last = (high-low)/step + Number(extra)
  const at = i => extra && i===inserted ? value : low+(i-Number(extra&&i>inserted))*step
  const label = n => kg && bodyWeight && n===0 ? '自重' : String(n)
  let current = -1, settle, drag, dragged=false, touching=false
  track.className='track'
  track.style.height=(last+5)*height+'px'
  track.setAttribute('aria-hidden','true')
  el.replaceChildren(track)
  el.setAttribute('aria-valuemin',low)
  el.setAttribute('aria-valuemax',high)
  function draw(){
    if(!el.isConnected)return
    const index=clamp(Math.round(el.scrollTop/height))
    if(current===index)return
    current=index
    const n=at(current)
    onChange(n)
    el.setAttribute('aria-valuenow',n)
    el.setAttribute('aria-valuetext',bodyWeight&&n===0?'自重':n+(kg?' 千克':' 次'))
    const begin=Math.max(0,index-5), end=Math.min(last,index+5)
    let html=''
    for(let i=begin;i<=end;i++){
      html+='<span data-stop="'+i+'" class="'+(i===index?'picked':'')+'" style="top:'+((i+2)*height)+'px">'+label(at(i))+'</span>'
    }
    track.innerHTML=html
  }
  function go(index){
    clearTimeout(settle)
    el.scrollTop=clamp(index)*height
    draw()
  }
  function snap(){
    if(el.isConnected&&!drag&&!touching)go(Math.round(el.scrollTop/height))
  }
  el.addEventListener('scroll',()=>{
    draw()
    clearTimeout(settle)
    settle=setTimeout(snap,110)
  },{passive:true})
  el.addEventListener('touchstart',()=>{touching=true;dragged=false},{passive:true})
  const endTouch=()=>{touching=false;clearTimeout(settle);settle=setTimeout(snap,110)}
  el.addEventListener('touchend',endTouch,{passive:true})
  el.addEventListener('touchcancel',endTouch,{passive:true})
  el.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='mouse'||e.button!==0)return
    dragged=false
    drag={y:e.clientY,top:el.scrollTop}
  })
  el.addEventListener('pointermove',e=>{
    if(!drag||!(e.buttons&1))return
    const delta=drag.y-e.clientY
    if(Math.abs(delta)>3){
      dragged=true
      el.setPointerCapture(e.pointerId)
      el.scrollTop=drag.top+delta
    }
  })
  const release=()=>{drag=null;if(dragged)snap()}
  el.addEventListener('pointerup',release)
  el.addEventListener('pointercancel',release)
  el.addEventListener('pointerleave',()=>{if(!dragged)drag=null})
  el.addEventListener('click',e=>{
    if(!dragged&&e.target.dataset.stop!==undefined)go(+e.target.dataset.stop)
  })
  el.addEventListener('keydown',e=>{
    const to={ArrowUp:current+1,ArrowDown:current-1,PageUp:current+10,PageDown:current-10,Home:0,End:last}
    if(Object.hasOwnProperty.call(to,e.key)){e.preventDefault();go(to[e.key])}
  })
  go(inserted)
  // Read the actual position even if a save follows a flick before the next frame.
  return draw
}
