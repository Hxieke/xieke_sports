const plansFor = dateKey => db.plans[dateKey] || []
const planHasWeight = exercise => !usesTime(exercise) || exercise.metrics?.includes('weight')
const copyPlan = entries => entries.map(entry => ({...entry}))
let planDraft = []
let templateInView = ''
let planAtConfirmation = ''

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
  const templatesLink = btn('templateList', '训练模板', 'more planLink')
  if (!plan.length) {
    return `<div class="heading"><h2>每日计划</h2>${templatesLink}</div>
      ${btn('plan', icon('plus',18)+'制定计划', 'new planCreate')}`
  }
  const completed = plan.filter(entry => planProgress(entry, records) >= (entry.seconds || entry.groups)).length
  return `<div class="heading"><h2>每日计划 <span class="planCount">${completed}/${plan.length}</span></h2>
      <div class="planLinks">${templatesLink}${btn('plan', '编辑计划', 'more planLink')}</div></div>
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
  planDraft = copyPlan(plansFor(day))
  showPlanEditor()
}

function showPlanEditor() {
  dialog('plan', '编辑每日计划', `
    <p class="planDate">${day.slice(0,4)} 年 ${short(day)}</p>
    <form id="planForm">${planDraft.map(planEditorRow).join('')}</form>
    ${btn('planPick', icon('plus',18)+'添加动作', 'new')}
    ${planDraft.length ? btn('templateSave', '保存为模板', 'new') : ''}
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
  return Object.entries(plans).every(([dateKey, entries]) =>
    /^\d{4}-\d{2}-\d{2}$/.test(dateKey) && dateKey >= '1900-01-01' && iso(date(dateKey)) === dateKey &&
    validPlanEntries(entries, exercisesById))
}

function validPlanEntries(entries, exercisesById) {
  if (!Array.isArray(entries) || entries.length < 1 || entries.length > 100) return false
  const within = (n, min, max) => Number.isInteger(n) && n >= min && n <= max
  const seen = new Set()
  return entries.every(entry => {
    const exercise = exercisesById.get(entry?.ex)
    if (!exercise || seen.has(entry.ex) || !Number.isFinite(entry.kg) || entry.kg < 0 || entry.kg > 9999) return false
    seen.add(entry.ex)
    return usesTime(exercise)
      ? within(entry.seconds,1,86400) && entry.groups === 0 && entry.reps === 0
      : entry.seconds === 0 && within(entry.groups,1,100) && within(entry.reps,1,99999)
  })
}

const validTemplateName = name => typeof name === 'string' && name.length > 0 && name === name.trim() && [...name].length <= 24
const findPlanTemplate = id => db.planTemplates.find(template => template.id === id)
const focusPlanAction = action => $(`[data-do="${action}"]`)?.focus()

function validBackupTemplates(templates, exercisesById, validId) {
  if (!Array.isArray(templates)) return false
  const ids = new Set(), names = new Set()
  return templates.every(template => {
    if (!validId(template?.id) || ids.has(template.id) || !validTemplateName(template.name) ||
        !validPlanEntries(template.entries, exercisesById)) return false
    const name = template.name.toLowerCase()
    if (names.has(name)) return false
    ids.add(template.id)
    names.add(name)
    return true
  })
}

function templateDialog(kind, title, body, focus = '.sheetTitle button') {
  dialog(kind, title, body)
  sheet.querySelector(focus).focus()
}

function showPlanTemplates(returnTo = '') {
  const rows = db.planTemplates.map(({id, name, entries}) =>
    btn('templateDetail:'+id, `<span class="planName"><b>${escapeText(name)}</b><small>${entries.length} 个动作</small></span>${icon('right',16)}`, 'planRow'))
  templateDialog('templateList', '训练模板', rows.length ? `<div class="planRows">${rows.join('')}</div>` :
    '<p class="empty">还没有训练模板</p>')
  if (returnTo) focusPlanAction('templateDetail:'+returnTo)
}

function showPlanTemplate(id, focus) {
  const template = findPlanTemplate(id)
  if (!template) return showPlanTemplates()
  templateInView = id
  const rows = template.entries.map(entry =>
    `<div class="planRow"><span class="planName"><b>${label(get(entry.ex))}</b><small>${planTarget(entry)}</small></span></div>`)
  templateDialog('templateDetail', escapeText(template.name), `
    <div class="planRows">${rows.join('')}</div>
    <div class="actions templateManage">
      ${btn('templateRename', '改名', 'more planLink')}${btn('templateDelete', icon('trash',18), 'drop', '删除模板')}
    </div>
    <div class="save"><div class="templateApply">
      <p class="planDate">${day.slice(0,4)} 年 ${short(day)}</p>
      ${btn('templateApply', '套用到所选日期', 'primary wide')}
    </div></div>`, focus)
}

function templateNameForm(action, caption, name = '') {
  return `<form class="templateForm" data-template-form="${action}">
    <label for="templateName">模板名称</label>
    <input id="templateName" class="note" name="name" value="${escapeText(name)}" required aria-describedby="templateNameError">
    <p id="templateNameError" role="alert"></p>
    <button class="primary wide" type="submit">${caption}</button>
  </form>`
}

function showSavePlanTemplate() {
  if (!readPlanRows() || !planDraft.length) return
  const options = db.planTemplates.map(({id, name}) => `<option value="${id}">${escapeText(name)}</option>`).join('')
  templateDialog('templateSave', '保存为模板', templateNameForm('create', '新建模板') + (options ? `
    <form class="templateForm" data-template-form="update">
      <label for="templateUpdate">已有模板</label>
      <select id="templateUpdate" name="template" required><option value="">选择要更新的模板</option>${options}</select>
      <button type="submit" class="new">确认更新模板</button>
    </form>` : ''), '#templateName')
}

function showRenamePlanTemplate() {
  const template = findPlanTemplate(templateInView)
  templateDialog('templateRename', '改名', templateNameForm('rename', '保存名称', template.name), '#templateName')
}

function savePlanTemplate(form) {
  const action = form.dataset.templateForm
  const template = findPlanTemplate(action === 'rename' ? templateInView : form.elements.template?.value)
  if (action !== 'create' && !template) return
  const field = form.elements.name
  const name = field ? field.value.trim() : template.name
  if (field) {
    const error = !validTemplateName(name) ? '请输入 1–24 个字符的模板名称' :
      db.planTemplates.some(item => item.id !== template?.id && item.name.toLowerCase() === name.toLowerCase()) ?
        '已有同名模板' : ''
    $('#templateNameError').textContent = error
    if (error) field.setAttribute('aria-invalid', 'true')
    else field.removeAttribute('aria-invalid')
    if (error) return field.focus()
  }
  const next = {id: template?.id || uid(), name, entries: action === 'rename' ? template.entries : copyPlan(planDraft)}
  const planTemplates = template ? db.planTemplates.map(item => item.id === next.id ? next : item) : [next, ...db.planTemplates]
  if (!commit({...db, planTemplates})) return
  if (action === 'rename') showPlanTemplate(next.id, '[data-do="templateRename"]')
  else returnToPlanEditor()
  notify(action === 'create' ? '模板已保存' : action === 'rename' ? '名称已保存' : '模板已更新')
}

function returnToPlanEditor() {
  showPlanEditor()
  focusPlanAction('templateSave')
}

function confirmPlanTemplate(kind, title, message, action, caption) {
  templateDialog(kind, title, `<p class="hint">${message}</p>
    <div class="templateConfirm">${btn('back', '取消', 'new')}${btn(action, caption, 'primary wide')}</div>`,
    '.templateConfirm [data-do="back"]')
}

function applyPlanTemplate(confirmed = false) {
  const previewed = findPlanTemplate(templateInView)
  if (!previewed) return
  let latest
  try {
    latest = readDatabase()
  } catch {
    return notify('无法读取最新计划，请重试')
  }
  const template = latest.planTemplates.find(item => item.id === templateInView)
  if (JSON.stringify(template) !== JSON.stringify(previewed)) {
    db = latest
    render()
    showPlanTemplate(templateInView)
    return notify(template ? '模板已更新，请核对后重新套用' : '模板已删除')
  }
  const currentPlan = latest.plans[day] || []
  const snapshot = JSON.stringify(currentPlan)
  const changed = confirmed && snapshot !== planAtConfirmation
  if (changed || (!confirmed && currentPlan.length)) {
    planAtConfirmation = snapshot
    db = latest
    render()
    const title = changed ? '每日计划已变更，请重新确认' : '替换每日计划？'
    const message = currentPlan.length ? `将替换 ${day} 的每日计划，已有训练记录不变。` :
      `将把模板套用到 ${day}，已有训练记录不变。`
    return confirmPlanTemplate('templateReplace', title, message, 'templateReplace',
      currentPlan.length ? '确认替换' : '确认套用')
  }
  if (!commit({...latest, plans: {...latest.plans, [day]: copyPlan(template.entries)}})) return
  close()
  render()
  focusPlanAction('templateList')
  notify('已套用模板')
}

function deletePlanTemplate(confirmed = false) {
  if (!confirmed) {
    return confirmPlanTemplate('templateDelete', '删除模板？',
      `将删除「${escapeText(findPlanTemplate(templateInView).name)}」，已套用的计划不变。`, 'templateDeleteConfirm', '确认删除')
  }
  if (!commit({...db, planTemplates: db.planTemplates.filter(template => template.id !== templateInView)})) return
  showPlanTemplates()
  notify('模板已删除')
}

function backFromPlanTemplate() {
  switch (modal) {
    case 'templateSave': return returnToPlanEditor()
    case 'templateRename': return showPlanTemplate(templateInView, '[data-do="templateRename"]')
    case 'templateDelete': return showPlanTemplate(templateInView, '[data-do="templateDelete"]')
    case 'templateReplace': return showPlanTemplate(templateInView, '[data-do="templateApply"]')
    case 'templateDetail': return showPlanTemplates(templateInView)
    case 'templateList':
      close()
      focusPlanAction('templateList')
  }
}

function keepTemplateFocus(event) {
  const controls = sheet.querySelectorAll('button:not([disabled]), input, select')
  const first = controls[0], last = controls[controls.length - 1]
  if (!sheet.contains(document.activeElement) || document.activeElement === (event.shiftKey ? first : last)) {
    event.preventDefault()
    ;(event.shiftKey ? last : first).focus()
  }
}

