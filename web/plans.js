const plansFor = dateKey => db.plans[dateKey] || []
const planHasWeight = exercise => !usesTime(exercise) || exercise.metrics?.includes('weight')
let planDraft = []

function planProgress(entry, records) {
  const actual = records.filter(record => record.ex === entry.ex)
  return entry.seconds ? total(actual) : sets(actual)
}

function planTarget(entry) {
  if (entry.seconds) {
    return (entry.kg ? entry.kg + ' kg · ' : '') + clock(entry.seconds)
  }
  const exercise = get(entry.ex)
  const load = entry.kg || exercise.metrics?.includes('weight') ? entry.kg + ' kg · ' : '自重 · '
  return load + entry.groups + ' 组 × ' + entry.reps + ' 次'
}

function dailyPlan(records) {
  const plan = plansFor(day)
  const future = day > today()
  if (!plan.length) {
    return `<div class="heading"><h2>每日计划</h2></div>
      ${btn('plan', icon('plus',18)+'制定计划', 'new planCreate')}`
  }
  const completed = plan.filter(entry => planProgress(entry, records) >= (entry.seconds || entry.groups)).length
  return `<div class="heading"><h2>每日计划 <span class="planCount">${completed}/${plan.length}</span></h2>
      ${btn('plan', '编辑计划', 'more planLink')}</div>
    <div class="planRows">${plan.map(entry => {
      const exercise = get(entry.ex)
      const actual = planProgress(entry, records)
      const done = actual >= (entry.seconds || entry.groups)
      const progress = entry.seconds ? clock(actual) : actual + '/' + entry.groups + ' 组'
      const content = `<span class="thumb">${figure(exercise)}</span>
        <span class="planName"><b>${label(exercise)}</b><small>${planTarget(entry)}</small></span>`
      if (future || done) {
        const status = done ? '<span class="planDone">' + icon('check',16) + '已完成</span>' : ''
        return `<div class="planRow">${content}${status}</div>`
      }
      return btn('planLog:'+entry.ex, content + '<span class="planStatus">'+progress+icon('right',15)+'</span>', 'planRow')
    }).join('')}</div>`
}

function editPlan() {
  planDraft = plansFor(day).map(entry => ({...entry}))
  showPlanEditor()
}

function showPlanEditor() {
  dialog('plan', '编辑每日计划', `
    <p class="planDate">${day.slice(0,4)} 年 ${short(day)}</p>
    <form id="planForm">${planDraft.map(planEditorRow).join('')}</form>
    ${btn('planPick', icon('plus',18)+'添加动作', 'new')}
    <div class="save">${btn('planSave', icon('check',18)+'保存计划', 'primary wide')}</div>`)
}

function planEditorRow(entry, index) {
  const exercise = get(entry.ex)
  const field = (key, title, value, min, max, step=1) =>
    `<label>${title}<input name="${key}" value="${value}" type="number" inputmode="${step===1?'numeric':'decimal'}"
      min="${min}" max="${max}" step="${step}" required></label>`
  return `<div class="planEditRow">
    <div class="planEditHead"><h3>${label(exercise)}</h3>${btn('planRemove:'+index,icon('trash',18),'drop','移除'+label(exercise))}</div>
    <div class="planFields">
      ${planHasWeight(exercise)?field('kg','重量 (kg)',entry.kg,0,9999,0.01):''}
      ${usesTime(exercise)?
        field('minutes','分钟',Math.floor(entry.seconds/60),0,1440)+field('seconds','秒',entry.seconds%60,0,59):
        field('groups','组数',entry.groups,1,100)+field('reps','每组次数',entry.reps,1,99999)}
    </div></div>`
}

function readPlanRows(skipIndex = -1) {
  const rows = [...$('#planForm').children]
  const next = []
  for (const [index, row] of rows.entries()) {
    if (index === skipIndex) continue
    const entry = {...planDraft[index]}
    const fields = [...row.querySelectorAll('input')]
    const invalid = fields.find(input => !input.validity.valid)
    if (invalid) {
      invalid.reportValidity()
      return false
    }
    for (const input of fields) entry[input.name] = +input.value
    if (usesTime(get(entry.ex))) {
      entry.seconds += entry.minutes * 60
      delete entry.minutes
      if (entry.seconds <= 0 || entry.seconds > 86400) {
        notify('目标时长须大于 0 秒，且不超过 24 小时')
        row.querySelector('[name=minutes]').focus()
        return false
      }
    }
    next.push(entry)
  }
  planDraft = next
  return true
}

function pickPlanExercise() {
  if (!readPlanRows()) return
  if (planDraft.length >= 100) return notify('每天最多安排 100 个动作')
  clearFilters()
  dialog('planPick', '添加到计划', library(true))
}

function addPlanExercise(id) {
  const exercise = get(id)
  if (!exercise || planDraft.some(entry => entry.ex === id)) return
  const previous = db.records.find(record => record.ex === id)
  const lastSet = previous?.sets[previous.sets.length - 1]
  const timedExercise = usesTime(exercise)
  planDraft.push({
    ex: id,
    kg: planHasWeight(exercise) ? lastSet?.kg || 0 : 0,
    groups: timedExercise ? 0 : previous?.sets.length || 3,
    reps: timedExercise ? 0 : lastSet?.reps || 10,
    seconds: timedExercise ? previous?.seconds || exercise.seconds || 60 : 0
  })
  showPlanEditor()
  $('#planForm').lastElementChild?.scrollIntoView({block:'nearest'})
}

function savePlan() {
  if (!readPlanRows()) return
  const plans = {...db.plans}
  if (planDraft.length) plans[day] = planDraft
  else delete plans[day]
  if (!commit({...db, plans})) return
  close()
  render()
  notify('计划已保存')
}

function logFromPlan(id) {
  const entry = plansFor(day).find(row => row.ex === id)
  if (!entry || day > today()) return
  const remaining = (entry.seconds || entry.groups) - planProgress(entry, items(day))
  if (remaining <= 0) return
  edit(get(id), null, entry.seconds ? {...entry, seconds:remaining} : {...entry, groups:remaining})
}

function validBackupPlans(plans, exercisesById) {
  if (!plans || typeof plans !== 'object' || Array.isArray(plans)) return false
  const within = (n, min, max) => Number.isInteger(n) && n >= min && n <= max
  return Object.entries(plans).every(([dateKey, entries]) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || dateKey < '1900-01-01' || iso(date(dateKey)) !== dateKey ||
        !Array.isArray(entries) || entries.length < 1 || entries.length > 100) return false
    const seen = new Set()
    return entries.every(entry => {
      const exercise = exercisesById.get(entry?.ex)
      if (!exercise || seen.has(entry.ex) || !Number.isFinite(entry.kg) || entry.kg < 0 || entry.kg > 9999) return false
      seen.add(entry.ex)
      return usesTime(exercise)
        ? within(entry.seconds,1,86400) && entry.groups === 0 && entry.reps === 0
        : entry.seconds === 0 && within(entry.groups,1,100) && within(entry.reps,1,99999)
    })
  })
}

