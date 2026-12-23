const $ = s=>document.querySelector(s)
const page=$('#page'), overlay=$('#overlay'), sheet=$('section'), nav=$('nav')
const paths={
  star:'M12 2.7l2.91 6 6.59.91-4.79 4.65 1.15 6.55L12 17.7l-5.86 3.11 1.15-6.55L2.5 9.61l6.59-.91Z',
  home:'M3 10 12 3l9 7v9q0 2-2 2h-5v-7h-4v7H5q-2 0-2-2Z',
  lift:'M2 8v8m3-11v14m14-14v14m3-11v8M5 12h14',
  chart:'M4 20v-7h3v7zm7 0V4h3v16zm7 0V9h3v11z',
  history:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l4 2',
  time:'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M10 2h4m-2 0v3m6 3 2-2m-8 8 3-4',
  plus:'M12 5v14M5 12h14', minus:'M5 12h14', right:'m9 5 7 7-7 7',down:'m5 9 7 7 7-7',
  left:'m15 5-7 7 7 7',x:'M6 6l12 12M6 18 18 6',
  pause:'M8 5v14m8-14v14',play:'M6 4v16l13-8Z',check:'m4 13 5 5L20 6',
  cal:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2Zm2-2v4m10-4v4M3 10h18',
  trash:'M3 6h18M9 3h6M6 6l1 15h10l1-15m-8 5v5m4-5v5',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
  settings:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm6 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  flash:'m14 2-11 12h8l-1 8L21 9h-8Z'
}
const icon=(n,w=22)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[n]}"/></svg>`
const btn=(action,body,cls='',label='')=>`<button type="button" data-do="${action}" class="${cls}" ${label?'aria-label="'+label+'"':''}>${body}</button>`
const round=(a,i,title)=>btn(a,icon(i),'round',title)
const escapeText=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const pad=n=>String(n).padStart(2,'0')
const iso=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
const date=s=>new Date(s+'T12:00:00')
const shift=(s,n)=>{let d=date(s);d.setDate(d.getDate()+n);return iso(d)}
const today=()=>iso(new Date())
const weekStart=s=>shift(s,-((date(s).getDay()+6)%7))
const short=s=>Number(s.slice(5,7))+'月'+Number(s.slice(8))+'日'
const clock=n=>(n>=3600?pad(Math.floor(n/3600))+':':'')+pad(Math.floor(n/60)%60)+':'+pad(n%60)
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,9)
const key='yuelian.v1'
const android=window.Diary
const initial=()=>({version:1,records:[],custom:[],motion:true,favorites:[],plans:{},planTemplates:[]})
let db=readDatabase(), day=today(), tab=0, modal='', category='全部', query='', month, draft, pending, period=7
function readDatabase() {
  const raw=android?android.read():localStorage.getItem(key)
  return raw?{...initial(),...JSON.parse(raw)}:initial()
}
function commit(next) {
  try {
    const json=JSON.stringify(next)
    if(android){if(!android.write(json))throw Error()} else localStorage.setItem(key,json)
    db=next;return true
  }catch{notify('保存失败，请检查剩余空间');return false}
}
let toastTimer
function notify(message) {
  const toast=$('#toast')
  toast.textContent=message; toast.classList.add('show');clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>toast.classList.remove('show'),2000)
}
const all=()=>[...exercises,...db.custom]
const get=id=>byId.get(id)||db.custom.find(x=>x.id===id)
const items=d=>db.records.filter(r=>r.day===d)
const sum=(list,fn)=>list.reduce((s,x)=>s+fn(x),0)
const usesTime=ex=>ex.metrics?ex.metrics.includes('duration'):!!ex.seconds
const total=list=>sum(list,r=>usesTime(get(r.ex))?r.seconds:0)
const repCount=list=>sum(list,r=>usesTime(get(r.ex))?0:sum(r.sets,s=>s.reps))
const sets=list=>sum(list,r=>r.sets.length)
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
const figure=(ex,playing=false)=>ex.slug?
  `<img alt="${playing?'动作演示':''}" ${playing?'':'loading="lazy"'} width="144" height="108" src="media/${ex.slug}${playing?'':'-preview'}.webp">`:icon('lift',27)
const label=ex=>escapeText(ex.name)
const names=['训练','动作库','历史','统计']
const norm=s=>s.toLowerCase().replace(/[\s·\-()/]+/g,'')
const byId=new Map(exercises.map(e=>[e.id,e]))
const lookup=new Map(exercises.map(e=>[e.id,norm([e.name,...e.gear,...e.zones,...e.muscles,e.keywords].join(' '))]))
const liked=id=>db.favorites.includes(id)
const star=id=>btn('star:'+id,icon('star',21),'star'+(liked(id)?' liked':''),liked(id)?'取消收藏':'收藏动作')
const meta=e=>e.slug?[e.muscles.slice(0,2).join('、')||e.type,e.gear[0]].join(' · '):'自定义动作'
let watch=JSON.parse(localStorage.getItem('watch')||'null')||{start:0,elapsed:0}
const elapsed=()=>Math.max(0,Math.floor((watch.elapsed+(watch.start?Date.now()-watch.start:0))/1000))
function topbar() {
  const brand='<div class="brand"><b></b><b></b><b></b></div>跃练'
  const dateTitle=day.slice(0,4)===today().slice(0,4)?short(day):day
  return `<header><h1>${tab===0?brand:names[tab]}</h1><div class="actions">
    ${tab===0?btn('calendar',dateTitle+icon('down',14),'date'):''}
    ${btn('timer',icon('time')+'<span class="tick"></span>','round timer','秒表')}
    ${tab===1?round('custom','plus','自定义动作'):round('settings','settings','设置与备份')}
    </div></header>`
}
const days=['一','二','三','四','五','六','日']
function suggestions(){
  const logged=new Set(items(day).map(r=>r.ex))
  return [...new Set([...db.favorites,...db.records.map(r=>r.ex),...exercises.slice(0,logged.size+4).map(e=>e.id)])]
    .filter(id=>!logged.has(id)).slice(0,4).map(get)
}
function home(){
  const list=items(day)
  const future=day>today()
  return `<div class="week">${days.map((name,i)=>{
    const d=shift(weekStart(day),i)
    return `<button data-do="day:${d}" class="${d===day?'active':''} ${items(d).length||plansFor(d).length?'marked':''}"><small>${name}</small><b>${Number(d.slice(-2))}</b></button>`
  }).join('')}</div>
  ${future?'':`<article class="hero">
    <h3>${day===today()?'今日训练':short(day)+'的训练'}</h3>
    <strong>${sets(list)} <span>组</span></strong>
    <p>${new Set(list.map(r=>r.ex)).size} 个动作 <i></i> ${repCount(list)} 次${total(list)?' <i></i> '+clock(total(list)):''}</p>
    ${btn('choose',icon('plus',18)+'记录动作','primary')}
  </article>`}
  ${dailyPlan(list)}
  ${future?'':`
  ${list.length?`<div class="heading"><h2>训练明细</h2><small>共 ${list.length} 条</small></div>${records(list,true)}`:''}
  <div class="heading"><h2>快速记录</h2>${btn('tab:1','全部动作'+icon('right',15),'more')}</div>
  <div id="quick">${suggestions().map(e=>card(e,true)).join('')}</div>`}`
}
function card(ex,quick=false) {
  const previous=quick&&db.records.find(r=>r.ex===ex.id)
  const hint=previous?'上次 · '+summary(previous):meta(ex)
  return `<div class="item">${btn('log:'+ex.id,`<span class="thumb">${figure(ex)}</span>
   <div><b>${label(ex)}</b><small>${hint}</small></div>${quick?'<span class="add">'+icon('plus',19)+'</span>':''}`,'card')}${quick?'':star(ex.id)}</div>`
}
function summary(r) {
  if(usesTime(get(r.ex))){
    const weight=r.sets[r.sets.length-1].kg
    return (weight?weight+' kg · ':'')+clock(r.seconds)
  }
  const unique=[...new Set(r.sets.map(s=>(s.kg?s.kg+' kg':'')+(s.kg&&s.reps?' × ':'')+(s.reps?s.reps+' 次':'')))].filter(Boolean)
  return r.sets.length+' 组 · '+(unique.length?unique[unique.length-1]:'未填次数')
}
function records(list,quick=false) {
  return '<div class="records">'+list.map(r=>{
    const ex=get(r.ex)
    const extra=quick&&!usesTime(ex)&&r.sets.some(s=>s.reps)&&r.sets.length<100
    return '<div class="item">'+btn('edit:'+r.id,`<span class="thumb">${figure(ex)}</span>
    <div><b>${label(ex)}</b><small>${summary(r)}</small></div>
    ${extra?'':icon('right',16)}`,'row')+
     (extra?btn('repeat:'+r.id,'+1 组','again','再记一组'):'')+'</div>'
  }).join('')+'</div>'
}
let equipment='', onlyLiked=false, pageSize=32
function clearFilters(){
  category='全部';equipment='';query='';onlyLiked=false;pageSize=32
}
const zones=['全部','胸部','背部','肩部','手臂','核心','腿部','臀部','颈部','有氧','拉伸','灵活性','跳跃爆发','自定义']
const equipmentList=[...new Set(['徒手','哑铃','杠铃','固定器械','绳索器械','弹力带','壶铃','史密斯机',...[].concat(...exercises.map(e=>e.gear))])]
function selectFilter(id,values,active,placeholder){
  return `<label class="select ${active?'chosen':''}"><span>${active||placeholder}</span>${icon('down',13)}
    <select aria-label="${placeholder}" id="${id}"><option value="">${placeholder}</option>${values.map(v=>`<option ${active===v?'selected':''}>${v}</option>`).join('')}</select></label>`
}
function filters(){
  return selectFilter('zone',zones.slice(1),category==='全部'?'':category,'全部部位')+
    selectFilter('gear',equipmentList,equipment,'全部器械')+btn('liked',icon('star',16)+'收藏','likedOnly'+(onlyLiked?' chosen':''))
}
function library(planning=false){
  return `<div class="tools"><div class="search">${icon('search',19)}<input id="search" type="search" autocomplete="off" placeholder="搜索动作、器械或肌肉" value="${escapeText(query)}"></div>
   <div class="filters" id="filterBar">${filters()}</div></div>
   <div id="results">${results(planning)}</div>`
}
function matches(){
  const terms=query.toLowerCase().trim().split(/\s+/).map(norm).filter(Boolean)
    .map(t=>({rdl:'罗马尼亚硬拉',ohp:'过头推举'}[t]||t))
  const list=[...db.custom,...exercises].filter(e=>{
    if(timed&&!usesTime(e))return false
    if(onlyLiked&&!liked(e.id))return false
    if(category!=='全部'&&!(e.zones||[e.type]).includes(category))return false
    if(equipment&&!(e.gear||[]).includes(equipment))return false
    return !terms.length||terms.every(t=>(lookup.get(e.id)||norm(e.name)).includes(t))
  })
  if(terms.length){
    const q=terms.join('')
    const score=e=>norm(e.name)===q?0:norm(e.name).startsWith(q)?1:norm(e.name).includes(q)?2:3
    list.sort((a,b)=>score(a)-score(b)||a.name.length-b.name.length)
  }else if(onlyLiked)list.sort((a,b)=>db.favorites.indexOf(a.id)-db.favorites.indexOf(b.id))
  return list
}
function results(planning=modal==='planPick'){
  const found=matches()
  const active=equipment||query||onlyLiked||category!=='全部'
  const reset=btn('clear','清空筛选','more')
  const picked=new Set(planning?planDraft.map(entry=>entry.ex):[])
  const list=found.slice(0,pageSize).map(ex=>{
    if(!planning)return card(ex)
    const already=picked.has(ex.id)
    const content=`<span class="thumb">${figure(ex)}</span>
      <span class="planName"><b>${label(ex)}</b><small>${meta(ex)}</small></span>
      <span class="add">${icon(already?'check':'plus',18)}</span>`
    return already?`<div class="item"><div class="planRow planPicked">${content}</div></div>`:
      '<div class="item">'+btn('planAdd:'+ex.id,content,'planRow')+'</div>'
  }).join('')
  return `<div class="resultCount"><small>${found.length.toLocaleString('zh-CN')} 个动作</small>
    ${active?reset:planning?'':btn('custom',icon('plus',16)+'自定义','more')}</div>
    ${list||'<p class="empty">'+(onlyLiked?'没有匹配的收藏动作':'没有匹配的动作')+'</p>'}
    ${found.length>pageSize?btn('more','显示更多'+icon('down',16),'new'):planning?'':btn('custom',icon('plus',16)+'自定义动作','new')}`
}
function updateResults(reset=true){
  if(reset)pageSize=32
  $('#filterBar').innerHTML=filters()
  $('#results').innerHTML=results()
  if(reset){
    if(modal==='choose'||modal==='planPick')sheet.scrollTop=0
    else window.scrollTo(0,0)
  }
}
function toggleStar(id){
  const favorites=liked(id)?db.favorites.filter(f=>f!==id):[id,...db.favorites]
  if(!commit({...db,favorites}))return
  document.querySelectorAll('[data-do="star:'+id+'"]').forEach(el=>el.outerHTML=star(id))
  if(onlyLiked&&$('#results'))updateResults(false)
  if($('#quick'))$('#quick').innerHTML=suggestions().map(e=>card(e,true)).join('')
}
function repeat(id){
  const row=db.records.find(r=>r.id===id)
  if(!row||row.sets.length>=100)return
  const changed={...row,sets:[...row.sets,{...row.sets[row.sets.length-1]}]}
  if(!commit({...db,records:db.records.map(r=>r.id===id?changed:r)}))return
  const pos=window.scrollY
  render();window.scrollTo(0,pos)
  notify('已记第 '+changed.sets.length+' 组')
  $('#toast').insertAdjacentHTML('beforeend',btn('undo:'+id,'撤销','undo'))
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),4000)
}
function historyPage() {
  const dates=[...new Set(db.records.map(r=>r.day))].sort().reverse()
  return btn('calendar',icon('cal',18)+'按日期查找或补记'+icon('right',16),'new')+
    (dates.map(d=>`<div class="heading"><h3>${d.replace(/-/g,'.')}　周${days[(date(d).getDay()+6)%7]}</h3>
     ${btn('day:'+d,'查看当天'+icon('right',15),'more')}</div>${records(items(d))}`).join('')||
     '<div class="empty">还没有训练记录</div>'+btn('choose','记录第一次训练','primary wide'))
}
function stats(){
  const start=shift(today(),1-period)
  const list=db.records.filter(r=>r.day>=start && r.day<=today())
  const counts=Array.from({length:period},(_,i)=>sets(list.filter(r=>r.day===shift(start,i))))
  const max=Math.max(...counts,1)
  const volume=sum(list,r=>sum(r.sets,s=>s.reps*s.kg))
  const data=[['训练天数',counts.filter(Boolean).length,'天'],total(list)?['计时动作时长',clock(total(list)),'']:['总次数',repCount(list),'次'],['完成组数',sets(list),'组'],['总训练量',+volume.toFixed(2),'kg']]
  const byExercise=new Map()
  for(const r of list)byExercise.set(r.ex,(byExercise.get(r.ex)||0)+r.sets.length)
  const ranked=Array.from(byExercise,([id,count])=>[get(id),count]).sort((a,b)=>b[1]-a[1])
  return `<div class="filters">${[7,30,90].map(n=>btn('period:'+n,'近 '+n+' 天',n===period?'on':'')).join('')}</div>
   <div class="grid">${data.map(([title,num,unit],i)=>`<div class="metric"><small>${title}</small><b>${num} <small>${unit}</small></b></div>`).join('')}</div>
   <div class="heading"><h2>每日组数</h2><small>单日最高 ${Math.max(...counts)} 组</small></div>
   <div class="bars">${counts.map((n,i)=>`<button data-do="day:${shift(start,i)}" style="height:${n?Math.max(4,n/max*100):2}%" aria-label="${shift(start,i)} ${n}组">${period===7?`<span>${n}</span>`:''}</button>`).join('')}</div>
   <div class="heading axis"><small>${short(start)}</small><small>今天</small></div>
   <div class="heading"><h2>常练动作</h2></div>
   <div class="records">${ranked.map(([e,n])=>btn('log:'+e.id,`<span class="thumb">${figure(e)}</span><div>${label(e)}</div>${n} 组${icon('plus',18)}`,'row')).join('')||'<p class="empty">这段时间还没有训练记录</p>'}</div>`
}
function render(reset=false){
  page.innerHTML=topbar()+[home,library,historyPage,stats][tab]()
  nav.innerHTML=names.map((n,i)=>btn('tab:'+i,icon(['home','lift','history','chart'][i],24)+n,i===tab?'selected':'')).join('')
  tick()
  if(reset)window.scrollTo(0,0)
}
function dialog(kind,title,body){
  if(kind.startsWith('template')||modal.startsWith('template')){
    page.toggleAttribute('inert',kind.startsWith('template'))
    nav.toggleAttribute('inert',kind.startsWith('template'))
  }
  modal=kind;sheet.dataset.view=kind;overlay.hidden=false;document.body.classList.add('locked')
  sheet.innerHTML=`<div class="heading sheetTitle"><h2 id="sheetHeading">${title}</h2>${round('back','x','关闭')}</div>${body}`
  sheet.scrollTop=0;tick()
}
function close(){
  if(modal.startsWith('template')){page.removeAttribute('inert');nav.removeAttribute('inert')}
  modal='';pickerState=null;overlay.hidden=true;sheet.innerHTML='';document.body.classList.remove('locked')
}
function calendar(){
  let first=month+'-01', offset=(date(first).getDay()+6)%7
  let daysInMonth=new Date(+month.slice(0,4),+month.slice(5),0).getDate()
  dialog('calendar','训练日历',`<div class="heading">${round('prev','left','上个月')}<b>${month.replace('-',' 年 ')} 月</b>${round('next','right','下个月')}</div>
    <div class="calendar">${days.map(d=>'<small>'+d+'</small>').join('')}
    ${'<span></span>'.repeat(offset)}${Array.from({length:daysInMonth},(_,i)=>{
      const d=shift(first,i)
      return `<button class="${d===day?'active':''} ${items(d).length||plansFor(d).length?'marked':''}" data-do="day:${d}">${i+1}</button>`
    }).join('')}</div>${btn('day:'+today(),'回到今天','new')}`)
}
function edit(ex,r,plan){
  const prev=r||db.records.find(row=>row.ex===ex.id)
  const duration=usesTime(ex)
  const weighted=duration&&ex.metrics?.includes('weight')
  draft={id:r?r.id:uid(),ex:ex.id,day:r?r.day:day>today()?today():day,seconds:duration?(prev?.seconds||ex.seconds||60):(r?.seconds||0),
    sets:prev?prev.sets.map(s=>({...s})):[{kg:0,reps:ex.seconds?0:10}],note:r?r.note:'',editing:!!r}
  if(plan){
    draft.seconds=plan.seconds
    draft.sets=Array.from({length:plan.groups||1},()=>({kg:plan.kg,reps:plan.reps}))
  }
  if(!duration&&!r)for(const s of draft.sets)if(!s.reps)s.reps=10
  const playing=db.motion&&!reducedMotion.matches
  dialog('log',r?'编辑记录':'记录动作',`
    <div class="detail">
      <div class="identity"><h2>${label(ex)}</h2><small>${meta(ex)}</small>
        ${ex.slug?btn('guide','动作详解'+icon('right',14),'more'):''}</div>
      ${ex.slug?btn('guide',figure(ex,playing),'demo','放大演示'):''}${star(ex.id)}
    </div>
    <div class="heading"><label for="date">训练日期</label><input id="date" type="date" min="1900-01-01" max="${today()}" value="${draft.day}"></div>
    ${duration?`<div class="duration"><b>总时长</b>
      <input aria-label="分钟" id="min" type="number" min="0" max="1440" inputmode="numeric" value="${Math.floor(draft.seconds/60)}"> 分
      <input aria-label="秒" id="sec" type="number" min="0" max="59" inputmode="numeric" value="${draft.seconds%60}"> 秒
      ${btn('use',icon('time',18)+'<span class="tick"></span>','use','填入秒表时间')}</div>`:''}
    ${!duration||weighted?`<div class="heading setTitle"><h3>训练组</h3>
      <small>${plan?'已带入计划目标':prev&&!r?'已带入上次数据':''}</small>
      ${btn('manual','手动输入','more')}</div>
      <div id="sets"></div>`:''}
    <input id="note" class="note" maxlength="160" placeholder="备注（可选）" value="${escapeText(draft.note)}">
    <div class="save">${r?round('delete','trash','删除记录'):''}${btn('save',icon('check',19)+'保存记录','primary wide')}</div>`)
  activeSet=0;manual=false;readWheels=[]
  if($('#sets'))renderSets()
}
function guide(){
  const ex=get(draft.ex)
  savedEditor={nodes:[...sheet.children],scroll:sheet.scrollTop}
  sheet.replaceChildren()
  const playing=db.motion&&!reducedMotion.matches
  dialog('guide',label(ex),`<div class="guidePic">${figure(ex,playing)}
    ${btn('pause',icon(playing?'pause':'play',18),'round','切换演示')}</div>
    <p class="info">主要肌群　${ex.muscles.join('、')}<br>所需器械　${ex.gear.join('、')}</p>
    <h3>动作步骤</h3><ol>${ex.steps.map(s=>'<li>'+escapeText(s)+'</li>').join('')}</ol>
    <h3>动作要点</h3><ul>${ex.tips.map(s=>'<li>'+escapeText(s)+'</li>').join('')}</ul>
    <div class="save">${btn('back','返回记录','primary wide')}</div>`)
}
let activeSet=0, manual=false, readWheels=[]
function syncSets(){
  if(!$('#sets'))return true
  if(!manual){readWheels.forEach(read=>read());return true}
  const fields=[...document.querySelectorAll('#sets input')]
  for(const input of fields){
    if(input.value===''||!input.validity.valid){
      notify(input.dataset.field==='kg'?'重量请填 0–9999 kg，最多两位小数':'次数请填 1–99999 之间的整数')
      input.focus();return false
    }
  }
  for(const input of fields)draft.sets[activeSet][input.dataset.field]=+input.value
  return true
}
function renderSets(){
  const ex=get(draft.ex)
  const weightOnly=usesTime(ex)
  const current=draft.sets[activeSet]
  const fields=weightOnly?['kg']:['kg','reps']
  const title=k=>k==='kg'?'重量 (kg)':'次数'
  const control=k=>manual?
    `<input type="number" required min="${k==='kg'?0:1}" max="${k==='kg'?9999:99999}" step="${k==='kg'?'0.01':'1'}"
       aria-label="${title(k)}" data-field="${k}" inputmode="${k==='kg'?'decimal':'numeric'}" value="${current[k]}">`:
    `<div class="wheel" role="spinbutton" tabindex="0" data-field="${k}" aria-label="${title(k)}"></div>`
  $('#sets').innerHTML=`<div class="groupHead"><div class="groupList">
      ${draft.sets.map((s,i)=>btn('group:'+i,'第 '+(i+1)+' 组',i===activeSet?'on':'')).join('')}
    </div>${draft.sets.length>1?btn('remove:'+activeSet,icon('trash',17),'drop','删除当前组'):''}</div>
    <div class="pickers">${fields.map(k=>`<div><small>${title(k)}</small>${control(k)}</div>`).join('')}</div>
    ${btn('addset',icon('plus',17)+'添加一组','new')}`
  const list=$('.groupList')
  const selected=$('.groupList .on')
  list.scrollLeft=selected.offsetLeft-(list.clientWidth-selected.offsetWidth)/2
  $('[data-do="manual"]').textContent=manual?'滚轮选择':'手动输入'
  readWheels=[]
  if(!manual){
    for(const field of fields){
      const el=$('#sets [data-field="'+field+'"]')
      const value=field==='reps'?Math.max(1,current.reps):current.kg
      readWheels.push(mountWheel(el,field,value,n=>current[field]=n,!ex.metrics?.includes('weight')))
    }
  }
}
function save(){
  if(!syncSets())return
  const d=$('#date').value
  if(!d||d>today()||d<'1900-01-01'||!$('#date').validity.valid)return notify('请选择有效日期，不能晚于今天')
  // Retain duration on legacy records, but never copy it into a new strength log.
  let duration=draft.seconds
  if($('#min')){
    const minutes=+$('#min').value,seconds=+$('#sec').value
    duration=minutes*60+seconds
    if(!$('#min').validity.valid||!$('#sec').validity.valid||duration>86400||duration<=0)
      return notify('请填写有效时长，秒数为 0–59，总计不超过 24 小时')
  }else if(draft.sets.some(s=>!Number.isInteger(s.reps)||s.reps<1)){
    return notify('每组至少需要 1 次')
  }
  const record={id:draft.id,ex:draft.ex,sets:draft.sets,day:d,seconds:duration,note:$('#note').value.trim()}
  const rest=db.records.filter(r=>r.id!==record.id)
  if(!commit({...db,records:[record,...rest]}))return
  if(draft.usedTimer)resetWatch()
  timed=false;close();day=d;tab=0;render(true)
  notify('已保存 '+get(record.ex).name+' · '+(usesTime(get(record.ex))?clock(duration):record.sets.length+' 组'))
}
function custom(){
  dialog('custom','自定义动作',`<input id="custom" class="note" maxlength="16" placeholder="输入动作名称" value="${escapeText(query.slice(0,16))}">
    <label class="mode"><input id="customTimed" type="checkbox" ${timed?'checked disabled':''}> 按时长记录</label>
    <div class="filters">${btn('create','创建并记录','primary wide')}</div>`)
}
function create(){
  const name=$('#custom').value.trim()
  if(!name)return notify('请输入动作名称')
  const existing=all().find(e=>e.name===name)
  if(existing&&timed&&!usesTime(existing))return notify('该动作为计次动作，请选择计时动作')
  if(existing)return edit(existing)
  const ex={name,type:'自定义',i:-1,seconds:$('#customTimed').checked?60:0,id:uid()}
  if(commit({...db,custom:[ex,...db.custom]})){render();edit(ex)}
}
function tick(){
  const n=elapsed()
  document.querySelectorAll('.tick').forEach(el=>el.textContent=n||watch.start?clock(n):'')
  if($('#digits'))$('#digits').textContent=clock(n)
}
function persistWatch(){
  localStorage.setItem('watch',JSON.stringify(watch));tick()
}
function resetWatch(){watch={start:0,elapsed:0};persistWatch()}
function timer(){
  dialog('timer','训练秒表',`<div id="digits"></div>
  <div class="actions">${btn('reset','重置','new')}${btn('toggle',watch.start?'暂停':elapsed()?'继续':'开始','primary wide')}</div>
  ${btn('timed',timerReturn?'填入总时长':'选择计时动作','new')}`)
}
function useTime(){
  if(!elapsed())return notify('请先启动秒表')
  if(elapsed()>86400)return notify('计时超过 24 小时，请重置')
  $('#min').value=Math.floor(elapsed()/60);$('#sec').value=elapsed()%60
  draft.usedTimer=true
}
let timerReturn=false, timed=false, savedEditor
function openTimer(fromEditor){
  timerReturn=fromEditor
  if(fromEditor){
    savedEditor={nodes:[...sheet.children],scroll:sheet.scrollTop}
    sheet.replaceChildren()
  }
  timer()
}
function returnEditor(){
  modal='log';sheet.dataset.view='log';sheet.replaceChildren(...savedEditor.nodes);sheet.scrollTop=savedEditor.scroll
  timerReturn=false;savedEditor=null;tick()
  if($('#sets')&&!manual)renderSets()
}
function settings(){
  dialog('settings','设置与备份',`
    ${btn('motion','动作动画　'+(db.motion?'已开启':'已关闭'),'new')}
    <p class="hint">记录仅保存在本机。卸载或清除应用数据前，请先导出备份。</p>
    ${android?btn('export','导出备份','primary wide')+btn('import','从备份恢复','new'):'<p>在 APK 中可使用系统文件选择器备份。</p>'}
    <details><summary>关于跃练 2.0 · 动作资料来源</summary>
      <p>Open Exercises Dataset v0.2.0 by Laurent Wu<br>https://github.com/laurentwu/open-exercises-dataset</p>
      <p>CC BY 4.0<br>https://creativecommons.org/licenses/by/4.0/</p>
      <p>已合并中英文索引、补充别名和分类，压缩动画并制作静态预览。动作示意仅供参考。</p>
    </details>`)
}
window.restoreBackup=raw=>{
  try {
    const data=JSON.parse(raw)
    const ids=new Set(exercises.map(x=>x.id)), rows=new Set()
    const validId=id=>typeof id==='string'&&/^[a-z0-9]{1,40}$/.test(id)
    const num=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max
    if(data.version!==1||!Array.isArray(data.custom)||!Array.isArray(data.records)||typeof data.motion!=='boolean')throw Error()
    for(const ex of data.custom){
      if(!validId(ex.id)||ids.has(ex.id)||typeof ex.name!=='string'||!ex.name.trim()||ex.name.length>16||
        ex.i!==-1||![0,60].includes(ex.seconds)||ex.type!=='自定义')throw Error()
      ids.add(ex.id)
    }
    for(const r of data.records){
      if(!validId(r.id)||rows.has(r.id)||!ids.has(r.ex)||typeof r.day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(r.day)||
        iso(date(r.day))!==r.day||r.day>today()||r.day<'1900-01-01'||!num(r.seconds,86400)||typeof r.note!=='string'||r.note.length>160||
        !Array.isArray(r.sets)||!r.sets.length||r.sets.length>100||r.sets.some(s=>!num(s.reps,99999)||!Number.isFinite(s.kg)||s.kg<0||s.kg>9999))throw Error()
      rows.add(r.id)
    }
    if(data.favorites===undefined)data.favorites=[]
    if(!Array.isArray(data.favorites)||data.favorites.some(id=>!ids.has(id)))throw Error()
    data.custom=data.custom.map(({id,name,seconds})=>({id,name,type:'自定义',i:-1,seconds}))
    data.favorites=[...new Set(data.favorites)]
    if(data.plans===undefined)data.plans={}
    if(data.planTemplates===undefined)data.planTemplates=[]
    const exercisesById=new Map([...byId,...data.custom.map(ex=>[ex.id,ex])])
    if(!validBackupPlans(data.plans,exercisesById)||!validBackupTemplates(data.planTemplates,exercisesById,validId))throw Error()
    pending=data
    dialog('restore','恢复备份？',`<p class="hint">将用备份的 ${data.records.length} 条记录替换当前全部数据，无法撤销。</p>`+btn('restore','确认替换','primary wide'))
  }catch{notify('不是有效的跃练备份')}
}
function choose(){
  // The timer can be opened from the library; keep only one search panel mounted.
  if(tab===1){tab=0;render(true)}
  if(day>today()){day=today();render(true)}
  clearFilters()
  dialog('choose',timed?'计时动作 · '+clock(elapsed()):'选择动作',library())
}
function goBack(){
  if(modal.startsWith('template'))return backFromPlanTemplate()
  if(modal==='planPick'){showPlanEditor();return}
  if(modal==='timer'&&timerReturn)return returnEditor()
  if(modal==='delete'||modal==='guide'){returnEditor();return}
  if(modal==='log'&&pickerState){
    const state=pickerState;pickerState=null
    dialog('choose',state.title,library());sheet.scrollTop=state.scroll
    return
  }
  if(modal){timed=false;close();return}
  if(tab){tab=0;clearFilters();render(true);return}
  if(android)android.leave()
}
let pickerState=null
document.addEventListener('change',e=>{
  if(e.target.id==='zone'){category=e.target.value||'全部';updateResults()}
  if(e.target.id==='gear'){equipment=e.target.value;updateResults()}
})
document.addEventListener('input',e=>{
  const el=e.target
  if(el.id==='search'){query=el.value;updateResults()}
  
})
document.addEventListener('submit',e=>{
  if(e.target.id==='planForm'){e.preventDefault();savePlan()}
  if(e.target.dataset.templateForm){e.preventDefault();savePlanTemplate(e.target)}
})
document.addEventListener('focusin',e=>{if(e.target.type==='number')e.target.select()})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')goBack()
  if(e.key==='Tab'&&modal.startsWith('template'))keepTemplateFocus(e)
})
document.addEventListener('click',e=>{
  if(e.target===overlay)return goBack()
  if(modal.startsWith('template')&&!sheet.contains(e.target))return
  const button=e.target.closest('button')
  if(!button||!button.dataset.do)return
  const [a,b]=button.dataset.do.split(':')
  if(a!=='undo')$('#toast').classList.remove('show')
  switch(a){
    case 'back':return goBack()
    case 'tab':tab=+b;clearFilters();if(tab===0)day=today();render(true);break
    case 'day':close();tab=0;day=b;render(true);break
    case 'choose':choose();break
    case 'plan':editPlan();break
    case 'planPick':pickPlanExercise();break
    case 'planAdd':addPlanExercise(b);break
    case 'planRemove':if(readPlanRows(+b))showPlanEditor();break
    case 'planSave':savePlan();break
    case 'planLog':logFromPlan(b);break
    case 'templateList':showPlanTemplates();break
    case 'templateSave':showSavePlanTemplate();break
    case 'templateDetail':showPlanTemplate(b);break
    case 'templateRename':showRenamePlanTemplate();break
    case 'templateApply':applyPlanTemplate();break
    case 'templateReplace':applyPlanTemplate(true);break
    case 'templateDelete':deletePlanTemplate();break
    case 'templateDeleteConfirm':deletePlanTemplate(true);break
    case 'calendar':month=day.slice(0,7);calendar();break
    case 'prev':if(month>'1900-01'){month=shift(month+'-01',-1).slice(0,7);calendar()}break
    case 'next':if(month<'9999-12'){month=shift(month+'-01',32).slice(0,7);calendar()}break
    case 'clear':clearFilters();$('#search').value='';updateResults();break
    case 'more':pageSize+=40;updateResults(false);break
    case 'liked':onlyLiked=!onlyLiked;updateResults();break
    case 'star':toggleStar(b);break
    case 'guide':if(!manual)syncSets();guide();break
    case 'repeat':repeat(b);break
    case 'undo':{
      const row=db.records.find(r=>r.id===b)
      if(row&&row.sets.length>1&&commit({...db,records:db.records.map(r=>r.id!==b?r:{...r,sets:r.sets.slice(0,-1)})})){
        render();notify('已撤销')
      }
      break
    }
    case 'period':period=+b;render();break
    case 'log':
      if(modal==='choose')pickerState={scroll:sheet.scrollTop,title:$('.sheetTitle h2').textContent}
      edit(get(b));if(timed)useTime();break
    case 'edit':{const r=db.records.find(x=>x.id===b);edit(get(r.ex),r);break}
    case 'pause':{
      const el=$('.guidePic img')
      const play=el.src.endsWith('-preview.webp')
      el.outerHTML=figure(get(draft.ex),play)
      button.innerHTML=icon(play?'pause':'play',18);break
    }
    case 'manual':
      if(!syncSets())break
      manual=!manual;renderSets()
      if(manual)$('#sets input').focus()
      break
    case 'group':
      if(syncSets()){activeSet=+b;renderSets()}
      break
    case 'addset':
      if(!syncSets())break
      if(draft.sets.length>=100)return notify('每条记录最多 100 组')
      draft.sets.push({...draft.sets[activeSet]})
      activeSet=draft.sets.length-1
      renderSets()
      break
    case 'remove':
      if(draft.sets.length<=1)return
      draft.sets.splice(activeSet,1)
      activeSet=Math.min(activeSet,draft.sets.length-1)
      renderSets()
      break
    case 'save':save();break
    case 'delete':
      savedEditor={nodes:[...sheet.children],scroll:sheet.scrollTop};sheet.replaceChildren()
      dialog('delete','删除这条记录？',btn('confirm','确认删除','primary wide')+btn('back','取消','new'));break
    case 'confirm':
      if(commit({...db,records:db.records.filter(r=>r.id!==draft.id)})){savedEditor=null;close();render();notify('记录已删除')}break
    case 'custom':custom();break
    case 'create':create();if(timed&&modal==='log'){useTime();timed=false}break
    case 'timer':openTimer(false);break
    case 'use':openTimer(true);break
    case 'reset':resetWatch();timer();break
    case 'toggle':
      if(watch.start){watch.elapsed+=Date.now()-watch.start;watch.start=0}else watch.start=Date.now()
      persistWatch();timer();break
    case 'timed':
      if(!elapsed()||elapsed()>86400)return notify('请先计时，最长 24 小时')
      watch={start:0,elapsed:elapsed()*1000};persistWatch()
      if(timerReturn){returnEditor();useTime()}else{timed=true;choose()}break
    case 'settings':settings();break
    case 'motion':if(commit({...db,motion:!db.motion}))settings();break
    case 'export':android.backup(JSON.stringify(db));break
    case 'import':android.restore();break
    case 'restore':if(commit(pending)){pending=null;close();day=today();tab=0;render(true);notify('已恢复备份')}break
  }
})
setInterval(tick,500)
let lastDate=today()
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&lastDate!==today()&&!modal){
    if(day===lastDate)day=today()
    lastDate=today();render()
  }
})
render()

