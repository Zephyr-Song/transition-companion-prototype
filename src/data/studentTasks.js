const DAY_MS = 24 * 60 * 60 * 1000

const toIsoDate = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const addDays = (date, amount) => {
  const next = new Date(date)
  next.setHours(12, 0, 0, 0)
  next.setDate(next.getDate() + amount)
  return next
}

export const studentSourceMap = {
  'Learning Mall Core': '西浦学习超市Core',
  'Timetable Plus': 'Timetable Plus',
  'e-Bridge': 'e-Bridge',
  'Library Website': '图书馆网站',
  'XJTLU Low-Code Platform': '西浦低代码平台',
  'Student One-Stop Service': '学生一站式办事服务系统',
}

export const importExample = [
  'Building Transition Companion | Week 5 Progress Update | 2026-07-20 | Learning Mall Core',
  'Building Transition Companion | Consultation Reflection | 2026-07-22 | Learning Mall Core',
  'Academic Skills | Find two academic sources | 2026-07-25 | Library Website',
].join('\n')

export function createDemoStudentTasks(baseDate = new Date()) {
  return [
    {
      id: 'demo-progress-update',
      course: 'Building Transition Companion',
      title: 'Complete the group progress update',
      dueDate: toIsoDate(addDays(baseDate, 1)),
      source: 'Learning Mall Core',
      type: 'Group task',
      completed: false,
      demo: true,
    },
    {
      id: 'demo-consultation-reflection',
      course: 'Building Transition Companion',
      title: 'Prepare the consultation reflection',
      dueDate: toIsoDate(addDays(baseDate, 3)),
      source: 'Learning Mall Core',
      type: 'Group task',
      completed: false,
      demo: true,
    },
    {
      id: 'demo-prototype-flow',
      course: 'Building Transition Companion',
      title: 'Build the first clickable AI agent flow',
      dueDate: toIsoDate(addDays(baseDate, 5)),
      source: 'XJTLU Low-Code Platform',
      type: 'Individual task',
      completed: false,
      demo: true,
    },
    {
      id: 'demo-sources',
      course: 'Academic Skills',
      title: 'Collect two strong sources and write short notes',
      dueDate: toIsoDate(addDays(baseDate, 7)),
      source: 'Library Website',
      type: 'Individual task',
      completed: false,
      demo: true,
    },
  ]
}

export function parseStudentTasks(text) {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  const tasks = []
  const errors = []

  lines.forEach((line, index) => {
    const parts = line.split(/\s*[|\t]\s*/).map((part) => part.trim())
    if (parts.length < 2) {
      errors.push(index + 1)
      return
    }

    const [course, title, rawDate = '', source = 'Learning Mall Core'] = parts
    const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : ''
    tasks.push({
      id: `import-${Date.now()}-${index}`,
      course: course || 'Imported course',
      title,
      dueDate,
      source: studentSourceMap[source] ? source : 'Learning Mall Core',
      type: 'Imported task',
      completed: false,
      demo: false,
    })
  })

  return { tasks, errors }
}

export function analyseStudentTask(task, now = new Date()) {
  const today = new Date(now)
  today.setHours(12, 0, 0, 0)
  const due = task.dueDate ? new Date(`${task.dueDate}T12:00:00`) : null
  const daysRemaining = due ? Math.round((due.getTime() - today.getTime()) / DAY_MS) : null
  const title = task.title.toLowerCase()
  const substantial = ['report', 'presentation', 'prototype', 'progress update', 'survey', 'reflection'].some((word) => title.includes(word))

  let priority = 'Review'
  let score = 1
  if (daysRemaining !== null && daysRemaining < 0) {
    priority = 'Overdue'
    score = 100
  } else if (daysRemaining !== null && daysRemaining <= 2) {
    priority = 'Urgent'
    score = 85
  } else if (daysRemaining !== null && daysRemaining <= 5) {
    priority = 'High'
    score = 65
  } else if (daysRemaining !== null) {
    priority = 'Planned'
    score = 40
  }

  if (substantial) score += 8

  const focusMinutes = priority === 'Overdue' || priority === 'Urgent' ? 50 : priority === 'High' ? 40 : 30
  const firstAction = task.source === 'Learning Mall Core'
    ? 'Open the official activity page and confirm the submission requirement.'
    : task.source === 'Timetable Plus'
      ? 'Confirm the date, time and location in the official timetable.'
      : task.source === 'Library Website'
        ? 'Open the library search and save the first relevant source.'
        : 'Open the official service and confirm the expected outcome.'

  return { ...task, daysRemaining, priority, score, focusMinutes, firstAction }
}

export function buildAiStudyPlan(tasks) {
  const active = tasks.filter((task) => !task.completed).sort((a, b) => b.score - a.score)
  const periods = [
    { id: 'today', label: 'Today', tasks: [] },
    { id: 'tomorrow', label: 'Tomorrow', tasks: [] },
    { id: 'later', label: 'Later this week', tasks: [] },
  ]

  active.slice(0, 6).forEach((task, index) => {
    const periodIndex = index < 2 ? 0 : index < 4 ? 1 : 2
    periods[periodIndex].tasks.push(task)
  })

  return periods
}
