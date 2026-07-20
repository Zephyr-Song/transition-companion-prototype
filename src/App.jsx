import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  CalendarCheck2,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock3,
  Copy,
  Database,
  Download,
  ExternalLink,
  FileText,
  FileUp,
  GraduationCap,
  HeartHandshake,
  Home,
  Landmark,
  Layers3,
  Library,
  LockKeyhole,
  LoaderCircle,
  MapPin,
  MessageCircle,
  Monitor,
  PenLine,
  Plus,
  Route,
  RotateCcw,
  Save,
  Search,
  Send,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  Target,
  Trash2,
  UserRound,
  UserCheck,
  UsersRound,
  WandSparkles,
  X,
} from 'lucide-react'
import './App.css'
import { eHallCategories, eHallDirectoryUrl, eHallServices, getEHallService } from './data/ehallServices'
import { analyseStudentTask, buildAiStudyPlan, createDemoStudentTasks, importExample, parseStudentTasks, studentSourceMap } from './data/studentTasks'
import { requestDeepSeek } from './lib/deepseek'
import { extractLearningFiles, learningMaterialPayload } from './lib/learningMaterials'

const officialLinks = {
  eHall: eHallDirectoryUrl,
}

const service = (name) => getEHallService(name)

const compactDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
})

const studentDataSources = [
  { name: 'Learning Mall Core', detail: 'Course activities and deadlines', service: '西浦学习超市Core' },
  { name: 'Timetable Plus', detail: 'Classes and consultation times', service: 'Timetable Plus' },
  { name: 'e-Bridge', detail: 'Registration and formal records', service: 'e-Bridge' },
  { name: 'XJTLU eHall', detail: 'University services and requests', url: eHallDirectoryUrl },
]

const supportRoutes = [
  {
    title: 'Coursework and deadlines',
    detail: 'Module pages, assignment briefs, submission points, recordings and announcements.',
    platform: service('西浦学习超市Core').name,
    human: 'Lecturer or tutor',
    icon: ClipboardList,
    url: service('西浦学习超市Core').url,
  },
  {
    title: 'Timetable and student record',
    detail: 'Class schedule, registration, marks and formal student record information.',
    platform: 'Timetable Plus / e-Bridge',
    human: 'Registry or academic advisor',
    icon: CalendarDays,
    url: service('Timetable Plus').url,
  },
  {
    title: 'System or login problem',
    detail: 'Official self-service instructions, faults and technical support requests.',
    platform: `${service('西浦知识库').name} / E-Support`,
    human: 'IT or relevant service desk',
    icon: Monitor,
    url: service('西浦知识库').url,
  },
  {
    title: 'Writing and research',
    detail: 'Referencing, databases, academic sources, papers and study spaces.',
    platform: service('图书馆网站').name,
    human: 'Library staff or module lecturer',
    icon: Library,
    url: service('图书馆网站').url,
  },
  {
    title: 'Wellbeing and support',
    detail: 'Stress, anxiety, isolation, health concerns or uncertainty about asking for help.',
    platform: service('学生心理咨询系统').name,
    human: 'Counselling, health support or a trusted person',
    icon: HeartHandshake,
    url: service('学生心理咨询系统').url,
  },
  {
    title: 'Campus life and accommodation',
    detail: 'Accommodation, student requests, transport, campus facilities and locations.',
    platform: service('学生一站式办事服务系统').name,
    human: 'Student services or accommodation team',
    icon: MapPin,
    url: service('学生一站式办事服务系统').url,
  },
  {
    title: 'Careers and internships',
    detail: 'Career planning, employability, internships, CVs and opportunities.',
    platform: service('XJTLU就业中心').name,
    human: 'Career consultant or academic advisor',
    icon: GraduationCap,
    url: service('XJTLU就业中心').url,
  },
]

const topics = [
  {
    label: 'Coursework and deadlines',
    detail: 'Assignments, priorities and extensions',
    icon: CalendarDays,
    prompt: 'I have several deadlines and I do not know where to start.',
  },
  {
    label: 'University systems',
    detail: 'Timetable, records, login or service requests',
    icon: Monitor,
    prompt: 'I do not know which university system I should use.',
  },
  {
    label: 'Writing and research',
    detail: 'Referencing and academic sources',
    icon: PenLine,
    prompt: 'I need help with referencing or finding academic sources.',
  },
  {
    label: 'Wellbeing and support',
    detail: 'A calm first step when things feel heavy',
    icon: HeartHandshake,
    prompt: 'I am feeling overwhelmed and I need to know where to get support.',
  },
]

const issueRoutes = [
  {
    id: 'deadlines',
    label: 'Deadline overload',
    match: ['deadline', 'deadlines', 'due', 'Friday', 'Sunday', 'Tuesday', 'overwhelmed', 'priority', 'priorities', 'assignment'],
    route: 'Learning Mall Core -> Lecturer or tutor',
    platform: service('西浦学习超市Core').name,
    url: service('西浦学习超市Core').url,
    human: 'Lecturer, tutor or academic advisor',
    confidence: 'High',
    question: 'What are the tasks, due dates, and which one feels most urgent?',
    steps: [
      'Put every task and due date into one short list.',
      'Open the official module brief in Learning Mall Core for the nearest deadline.',
      'Do one 30-minute starter task before asking for help.',
    ],
    template: 'Hello [Name],\n\nI am trying to manage several deadlines and I want to make sure I understand the priority correctly. Could you advise which requirement I should check first for this module?\n\nThank you.',
  },
  {
    id: 'records',
    label: 'Timetable or student record',
    match: ['timetable', 'schedule', 'classroom', 'class room', 'registration', 'marks', 'grade', 'grades', 'e-bridge', 'ebridge'],
    route: 'Timetable Plus or e-Bridge -> Registry or programme team',
    platform: 'Timetable Plus or e-Bridge',
    url: service('Timetable Plus').url,
    human: 'Registry, programme team or academic advisor',
    confidence: 'High',
    question: 'Are you looking for a class schedule, registration information, marks, or another student record?',
    steps: [
      'Choose Timetable Plus for scheduled classes or e-Bridge for formal student records.',
      'Write down the module, date or record you expected to see.',
      'Contact Registry or your programme team if the official information looks incorrect.',
    ],
    template: 'Hello,\n\nI am checking [timetable / registration / record] information for [module or programme]. I expected to see [brief detail], but the official system shows [brief detail]. Could you advise the correct next step?\n\nThank you.',
  },
  {
    id: 'platform',
    label: 'System or login problem',
    match: ['platform', 'system', 'portal', 'e-hall', 'ehall', 'login', 'password', 'error', 'not working', 'cannot open', 'where', 'which'],
    route: 'XJTLU Knowledge Base -> E-Support',
    platform: `${service('西浦知识库').name} or E-Support`,
    url: service('西浦知识库').url,
    human: 'IT Helpdesk or relevant service desk',
    confidence: 'Medium',
    question: 'Which platform have you already checked, and what were you trying to find?',
    steps: [
      'Name the platform and the exact information you need.',
      'Check the XJTLU Knowledge Base for an official self-service guide.',
      'Use E-Support if the guide does not resolve the issue. Never include your password.',
    ],
    template: 'Hello,\n\nI am trying to find the correct university platform for this issue: [briefly describe issue]. I have already checked [platform]. Could you advise the correct route?\n\nThank you.',
  },
  {
    id: 'writing',
    label: 'Academic writing and research',
    match: ['reference', 'referencing', 'citation', 'sources', 'essay', 'report', 'writing', 'library', 'research'],
    route: 'Library website -> Lecturer for module-specific rules',
    platform: service('图书馆网站').name,
    url: service('图书馆网站').url,
    human: 'Library help or module lecturer',
    confidence: 'High',
    question: 'Is your difficulty about finding sources, referencing style, or understanding the assignment question?',
    steps: [
      'Separate the writing problem from the content problem.',
      'Use the Library website for databases, research and referencing support.',
      'Ask the lecturer only for module-specific expectations.',
    ],
    template: 'Hello [Name],\n\nI am working on my report and I want to check the academic writing expectation. My question is: [specific question]. Could you confirm the module-specific requirement?\n\nThank you.',
  },
  {
    id: 'wellbeing',
    label: 'Stress and wellbeing',
    match: ['anxious', 'anxiety', 'stress', 'stressed', 'panic', 'lonely', 'cannot focus', 'overwhelmed', 'burnout', 'unsafe'],
    route: 'Student Counselling or Health Consultation -> trusted human support',
    platform: service('学生心理咨询系统').name,
    url: service('学生心理咨询系统').url,
    human: 'Wellbeing support, advisor or trusted person',
    confidence: 'Careful',
    question: 'Is this mainly about study planning, emotional pressure, or feeling unsafe right now?',
    steps: [
      'Pause and write down the immediate pressure in one sentence.',
      'Choose one safe human contact if stress is affecting daily life.',
      'Use the study plan only after the immediate pressure is manageable.',
    ],
    template: 'Hello [Name],\n\nI am feeling under a lot of pressure and it is affecting my ability to study. Could you advise which support route I should use first?\n\nThank you.',
  },
  {
    id: 'campus',
    label: 'Campus life or accommodation',
    match: ['accommodation', 'dorm', 'residence', 'shuttle', 'bus', 'campus map', 'building', 'locker', 'campus life'],
    route: 'Student One-stop Service -> relevant campus team',
    platform: service('学生一站式办事服务系统').name,
    url: service('学生一站式办事服务系统').url,
    human: 'Student services, accommodation or campus operations',
    confidence: 'High',
    question: 'Is this about accommodation, transport, a campus location, or another student service?',
    steps: [
      'Choose the closest campus service in the eHall application centre.',
      'Record the location, date and specific request without adding sensitive documents.',
      'Use Student One-stop Service when you are unsure which campus team owns the issue.',
    ],
    template: 'Hello,\n\nI need help with a campus service related to [accommodation / transport / location / other]. The specific issue is [brief detail]. Could you advise the correct service route?\n\nThank you.',
  },
  {
    id: 'career',
    label: 'Careers or internships',
    match: ['career', 'internship', 'job', 'cv', 'resume', 'employability', 'interview'],
    route: 'XJTLU Career Centre -> career consultant',
    platform: service('XJTLU就业中心').name,
    url: service('XJTLU就业中心').url,
    human: 'Career consultant or academic advisor',
    confidence: 'High',
    question: 'Are you looking for career planning, an internship, CV feedback, or interview preparation?',
    steps: [
      'Define the immediate outcome you need: explore, apply, improve a CV, or prepare for interview.',
      'Open the XJTLU Career Centre entry in eHall.',
      'Prepare one specific question before contacting a career consultant.',
    ],
    template: 'Hello,\n\nI would like support with [career planning / internship / CV / interview]. My current goal is [brief goal]. Could you advise the most relevant resource or appointment route?\n\nThank you.',
  },
  {
    id: 'integrity',
    label: 'AI and academic integrity',
    match: ['ChatGPT', 'AI', 'write my assignment', 'copy', 'plagiarism', 'integrity', 'allowed'],
    route: 'Academic Policy / module guidance -> Lecturer clarification',
    platform: service('学术政策信息平台').name,
    url: service('学术政策信息平台').url,
    human: 'Module lecturer',
    confidence: 'Boundary',
    question: 'Are you asking for learning support, checking what is allowed, or trying to submit generated work?',
    steps: [
      'Do not submit AI-generated final work as your own.',
      'Check the module or university AI-use guidance.',
      'Ask the lecturer what kind of AI support is allowed.',
    ],
    template: 'Hello [Name],\n\nI want to use AI responsibly for this assignment. Could you clarify what type of AI support is allowed for this module?\n\nThank you.',
  },
]

const fallbackRoute = {
  id: 'unclear',
  label: 'Unclear student question',
  route: 'Clarify first -> choose official route',
  platform: 'Transition Companion intake',
  human: 'Relevant XJTLU staff after clarification',
  confidence: 'Needs detail',
  question: 'Is this question about coursework, a university system, writing, wellbeing, group work, or AI use?',
  steps: [
    'Describe the problem in one sentence.',
    'Choose the closest issue area.',
    'Verify the final route in the official XJTLU platform.',
  ],
  template: 'Hello,\n\nI am not sure which support route fits my problem. My issue is: [brief description]. Could you advise where I should go first?\n\nThank you.',
}

const demoQuestions = [
  'I have three deadlines this week and I keep jumping between them.',
  'I cannot find where to check a timetable or official service request.',
  'Can you write my assignment for me using AI?',
]

const guidedLearningQuestions = [
  'Help me understand the main idea in this reading without giving me the final answer.',
  'Explain this concept with a simple example, then check my understanding.',
  'I am stuck on a lecture slide. Ask what I understand before giving me a hint.',
]

const transitionFeatures = [
  {
    id: 'home',
    label: 'Ask AI',
    detail: 'Describe anything in your own words.',
    icon: MessageCircle,
    color: 'yellow',
    pose: 'wave',
  },
  {
    id: 'tasks',
    label: 'Plan my week',
    detail: 'Let AI organise tasks and deadlines.',
    icon: CalendarCheck2,
    color: 'teal',
    pose: 'checklist',
  },
  {
    id: 'checkin',
    label: 'AI check-in',
    detail: 'Answer one question and get one next step.',
    icon: WandSparkles,
    color: 'coral',
    pose: 'question',
  },
  {
    id: 'routes',
    label: 'Find a service',
    detail: 'Open the right official XJTLU route.',
    icon: Landmark,
    color: 'navy',
    pose: 'signpost',
  },
]

const checkInOptions = [
  {
    id: 'workload',
    label: 'I have too much to do',
    detail: 'Deadlines, workload or not knowing where to start.',
    route: 'tasks',
    action: 'Build a focused study plan',
    result: 'I will help you sort the workload, find the first task and build a realistic plan.',
    pose: 'checklist',
    icon: CalendarCheck2,
  },
  {
    id: 'service',
    label: 'I do not know where to go',
    detail: 'A university process, platform or support contact is unclear.',
    route: 'routes',
    action: 'Find the official service',
    result: 'I will match your situation to an official XJTLU service and show the safest route.',
    pose: 'signpost',
    icon: Landmark,
  },
  {
    id: 'pressure',
    label: 'I feel under pressure',
    detail: 'Study is becoming difficult to manage or emotionally heavy.',
    route: 'risk',
    action: 'Review support options',
    result: 'I will check what needs attention first and show when human support is the better next step.',
    pose: 'forest',
    icon: HeartHandshake,
  },
  {
    id: 'unclear',
    label: 'I am not sure yet',
    detail: 'Start with a short conversation instead of choosing a category.',
    route: 'home',
    action: 'Talk it through with AI',
    result: 'Tell me what happened in your own words. I will ask one clarifying question at a time.',
    pose: 'question',
    icon: MessageCircle,
  },
]

const onboardingFocusOptions = [
  'Managing coursework and deadlines',
  'Understanding university systems',
  'Building confidence and study habits',
  'Finding wellbeing or social support',
]

const entryMoods = [
  {
    id: 'overwhelmed',
    shortLabel: 'Overwhelmed',
    label: 'Feeling overwhelmed',
    message: 'That is okay. Take a breath and we will make the next step small.',
    supportPrompt: 'What feels most urgent today? Tell me the deadline or pressure, and we will choose one small first step.',
    guidedPrompt: 'Which single idea feels hardest right now? Show me where you got stuck.',
    supportPlaceholder: 'Start with the one thing taking up the most space in your mind.',
    guidedPlaceholder: 'Name one concept or slide that feels difficult right now.',
    pose: 'study',
    action: 'breathe',
    accent: '#ff8f78',
  },
  {
    id: 'unsure',
    shortLabel: 'Unsure',
    label: 'Finding my feet',
    message: 'No rush. We can work out where to begin together.',
    supportPrompt: 'What feels unclear today: the task, the university system, or who to ask?',
    guidedPrompt: 'What do you understand so far, and where does it stop making sense?',
    supportPlaceholder: 'Tell me what you expected to happen and where you got stuck.',
    guidedPlaceholder: 'Share what you understand so far, even if it is incomplete.',
    pose: 'question',
    action: 'tilt',
    accent: '#ffd84d',
  },
  {
    id: 'calm',
    shortLabel: 'Calm',
    label: 'Feeling calm',
    message: 'Good to hear. Let’s keep your next step clear and manageable.',
    supportPrompt: 'What would make today feel usefully complete?',
    guidedPrompt: 'Which topic would you like to understand more deeply today?',
    supportPlaceholder: 'Describe the goal you want to make steady progress on.',
    guidedPlaceholder: 'Choose a topic you would like to explore in more depth.',
    pose: 'cardigan',
    action: 'sway',
    accent: '#57c7ad',
  },
  {
    id: 'energised',
    shortLabel: 'Energised',
    label: 'Feeling energised',
    message: 'Nice energy. Pick a starting point and let’s go.',
    supportPrompt: 'What would you like to move forward while your energy is high?',
    guidedPrompt: 'What challenging topic are you ready to practise or apply?',
    supportPlaceholder: 'Tell me the result you want and any deadline that matters.',
    guidedPlaceholder: 'Choose a challenging idea you are ready to practise.',
    pose: 'wave',
    action: 'bounce',
    accent: '#7ed6ff',
  },
]

const defaultDailyMoodId = 'unsure'

function getLocalDayKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getEntryMood(moodId) {
  return entryMoods.find((mood) => mood.id === moodId) || entryMoods.find((mood) => mood.id === defaultDailyMoodId)
}

function submitTextareaOnEnter(event) {
  if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
  event.preventDefault()
  event.currentTarget.form?.requestSubmit()
}

const entryEncouragements = [
  'Hi! You do not have to figure everything out today.',
  'Small steps still count. Pick one and I will stay with you.',
  'Questions are welcome here. That is what I am for.',
]

const gapQuestions = [
  { id: 'planning', label: 'I can turn a large assignment into smaller actions.', route: 'tasks' },
  { id: 'systems', label: 'I know which official platform to check first.', route: 'routes' },
  { id: 'help', label: 'I feel comfortable asking for help before a crisis.', route: 'home' },
  { id: 'balance', label: 'My current study routine feels manageable.', route: 'wellbeing' },
]

function classifyIssue(text) {
  const value = text.toLowerCase()
  const scored = issueRoutes
    .map((route) => ({
      route,
      score: route.match.filter((keyword) => value.includes(keyword.toLowerCase())).length,
    }))
    .sort((a, b) => b.score - a.score)

  return scored[0]?.score > 0 ? scored[0].route : fallbackRoute
}

const aiNavigationTargets = [
  { id: 'dashboard', label: 'Dashboard', description: 'Return to your main overview.', view: 'dashboard', icon: Home, keywords: ['dashboard', 'overview', 'main page', '主页', '首页'] },
  { id: 'support', label: 'Ask AI', description: 'Describe a student question and get a guided next step.', view: 'home', mode: 'support', icon: MessageCircle, keywords: ['ask ai', 'chat', 'question', 'support', 'help me', '问ai', '提问'] },
  { id: 'guided', label: 'Guided Learning', description: 'Learn through questions, hints and a short understanding check.', view: 'home', mode: 'guided', icon: GraduationCap, keywords: ['guided learning', 'academic tutor', 'study with ai', 'explain a concept', 'learn', '学习', '辅导'] },
  { id: 'tasks', label: 'Student task planner', description: 'Organise coursework, deadlines and next actions.', view: 'tasks', icon: CalendarCheck2, keywords: ['planner', 'plan my week', 'tasks', 'deadlines', 'schedule my work', '任务', '计划'] },
  { id: 'checkin', label: 'AI check-in', description: 'Answer one question and get one practical next step.', view: 'checkin', icon: WandSparkles, keywords: ['check in', 'check-in', 'ai check', 'how am i doing', '状态检查'] },
  { id: 'wellbeing', label: 'Wellbeing check', description: 'Pause, reflect and choose a manageable support action.', view: 'wellbeing', icon: HeartHandshake, keywords: ['wellbeing', 'stressed', 'anxious', 'overwhelmed', 'lonely', 'mental health', '压力', '焦虑'] },
  { id: 'gap', label: 'Starting-point review', description: 'Review confidence across planning, systems and support.', view: 'gap', icon: BarChart3, keywords: ['starting point', 'gap analysis', 'confidence review', '能力检查'] },
  { id: 'risk', label: 'Support review', description: 'Review pressure signals and available support options.', view: 'risk', icon: ShieldAlert, keywords: ['risk', 'support review', 'warning signs', 'need help now', '风险'] },
  { id: 'routes', label: 'Service directory', description: 'Browse official university services and human support routes.', view: 'routes', icon: Landmark, keywords: ['services', 'service directory', 'ehall', 'e-hall', 'official route', '学校服务'] },
]

const aiCommandSuggestions = [
  'Plan my week',
  'Start guided learning',
  'Find my timetable',
  'Open Learning Mall',
  'Get wellbeing support',
]

function normaliseCommand(value) {
  return value.trim().toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ')
}

function redactSensitivePortalLinks(value) {
  const original = String(value ?? '')
  const redacted = original
    .replace(/(?:https?:\/\/)?ebridge\.xjtlu\.edu\.cn\/urd\/[^\s]*/gi, '[Sensitive university session link removed]')
    .replace(/(?:https?:\/\/)?uim\.xjtlu\.edu\.cn\/[^\s#]*#[^\s]*/gi, '[Sensitive university session link removed]')
    .replace(/https?:\/\/[^\s]+[?&](?:token|sesskey|session|ticket|auth|code)=[^\s]*/gi, '[Sensitive university session link removed]')
  return { text: redacted, removed: redacted !== original }
}

function sanitiseStoredValue(value) {
  if (typeof value === 'string') return redactSensitivePortalLinks(value).text
  if (Array.isArray(value)) return value.map((item) => sanitiseStoredValue(item))
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, sanitiseStoredValue(item)]))
  }
  return value
}

function hasMeaningfulSafeText(value) {
  return String(value ?? '').replaceAll('[Sensitive university session link removed]', '').trim().length > 0
}

function scoreNavigationTarget(target, value) {
  return target.keywords.reduce((score, keyword) => {
    const normalisedKeyword = normaliseCommand(keyword)
    if (!value.includes(normalisedKeyword)) return score
    const wordSpecificity = normalisedKeyword.split(' ').length * 3
    const phraseSpecificity = Math.min(9, Math.ceil(normalisedKeyword.length / 2))
    return score + Math.max(3, wordSpecificity, phraseSpecificity)
  }, 0)
}

function scoreServiceTarget(item, value) {
  const name = normaliseCommand(item.name)
  const sourceName = normaliseCommand(item.sourceName)
  const metadata = normaliseCommand([item.description, ...item.keywords].join(' '))
  const tokens = value.split(' ').filter((token) => token.length > 2 && !['open', 'find', 'show', 'take', 'please', 'want', 'need'].includes(token))
  let score = 0
  if (name && value.includes(name)) score += 12
  if (sourceName && value.includes(sourceName)) score += 12
  tokens.forEach((token) => {
    if (name.includes(token) || sourceName.includes(token)) score += 6
    else if (metadata.includes(token)) score += 2
  })
  return score
}

function resolveAiCommand(command) {
  const value = normaliseCommand(command)
  if (!value) return null
  const hasServiceIntent = /\b(open|find|show|check|visit|launch|go to|take me|where is|which system|which service|portal|platform|website)\b/.test(value)

  const internal = aiNavigationTargets
    .map((target) => ({ ...target, kind: 'internal', score: scoreNavigationTarget(target, value) }))
    .sort((a, b) => b.score - a.score)[0]
  const official = eHallServices
    .map((item) => ({ ...item, kind: 'service', label: item.name, score: scoreServiceTarget(item, value) }))
    .sort((a, b) => b.score - a.score)[0]

  if ((official?.score >= 12 || (hasServiceIntent && official?.score >= 2)) && (!internal || official.score > internal.score)) {
    return official
  }
  if (internal?.score > 0) return internal
  if (official?.score >= 12 || (hasServiceIntent && official?.score >= 2)) return official
  return { kind: 'question', label: 'Ask Transition Companion', description: 'Continue with this as a student support question.', icon: MessageCircle, query: command }
}

function resolveAgentAction(action, fallback, command) {
  if (action?.kind === 'internal') {
    const destination = aiNavigationTargets.find((target) => target.id === action.target)
    return destination ? { ...destination, kind: 'internal', description: action.reason || destination.description } : fallback
  }
  if (action?.kind === 'service') {
    const official = eHallServices.find((item) => item.name === action.serviceName || item.sourceName === action.serviceName || item.url === action.url)
    return official ? { ...official, kind: 'service', label: official.name, description: action.reason || official.description } : fallback
  }
  if (action?.kind === 'question') {
    return { kind: 'question', label: 'Ask Transition Companion', description: action.reason || 'Continue with this as a student support question.', icon: MessageCircle, query: action.query || command }
  }
  return fallback
}

function Bird({ pose = 'welcome', className = '', label }) {
  return <span className={`bird-sprite bird-${pose} ${className}`} role={label ? 'img' : undefined} aria-label={label} />
}

const aiLoaderSequences = {
  'support-intake': [
    { pose: 'question', icon: Search, short: 'Read', title: 'Reading between the lines', detail: 'Captain Bird is finding the part that needs attention first.' },
    { pose: 'study', icon: Target, short: 'Focus', title: 'Spotting the real priority', detail: 'Separating the urgent detail from the background noise.' },
    { pose: 'wave', icon: MessageCircle, short: 'Ask', title: 'Shaping one useful question', detail: 'Preparing a small follow-up that moves you forward.' },
  ],
  'guided-intake': [
    { pose: 'study', icon: BookOpen, short: 'Read', title: 'Opening your study notes', detail: 'Captain Bird is checking the topic and your current starting point.' },
    { pose: 'question', icon: Search, short: 'Notice', title: 'Looking for the tricky bit', detail: 'Finding the concept that needs a clearer explanation.' },
    { pose: 'wave', icon: Sparkles, short: 'Guide', title: 'Preparing a gentle first hint', detail: 'Choosing a clue that helps without giving the answer away.' },
  ],
  'support-plan': [
    { pose: 'study', icon: ClipboardList, short: 'Sort', title: 'Sorting the moving pieces', detail: 'Captain Bird is lining up tasks, dates and priorities.' },
    { pose: 'signpost', icon: Route, short: 'Route', title: 'Choosing the clearest route', detail: 'Matching the issue with a practical university support path.' },
    { pose: 'checklist', icon: CheckCircle2, short: 'Pack', title: 'Packing three doable steps', detail: 'Turning the plan into actions you can start without feeling buried.' },
  ],
  'guided-plan': [
    { pose: 'study', icon: BookOpen, short: 'Review', title: 'Reviewing what you already know', detail: 'Captain Bird is keeping the lesson at the right level for you.' },
    { pose: 'question', icon: Sparkles, short: 'Hint', title: 'Building a helpful hint', detail: 'Connecting your starting point to the next idea.' },
    { pose: 'checklist', icon: CheckCircle2, short: 'Check', title: 'Making a tiny practice check', detail: 'Preparing one short activity so you can test the idea yourself.' },
  ],
}

function AiBirdLoader({ phase = 'intake', guided = false, compact = false }) {
  const sequenceKey = `${guided ? 'guided' : 'support'}-${phase}`
  const sequence = aiLoaderSequences[sequenceKey] || aiLoaderSequences['support-intake']
  const [activeStep, setActiveStep] = useState(0)
  const stage = sequence[activeStep]
  const StageIcon = stage.icon

  useEffect(() => {
    setActiveStep(0)
    const timer = window.setInterval(() => {
      setActiveStep((current) => (current + 1) % sequence.length)
    }, 1450)
    return () => window.clearInterval(timer)
  }, [sequenceKey, sequence.length])

  return (
    <div className={`ai-bird-loader is-${phase} ${compact ? 'is-compact' : ''}`} role="status" aria-live="polite" aria-atomic="true">
      <div className="ai-loader-scene" aria-hidden="true">
        <span className="ai-loader-cloud cloud-one" />
        <span className="ai-loader-cloud cloud-two" />
        <span className="ai-loader-orbit orbit-one"><StageIcon size={17} /></span>
        <span className="ai-loader-orbit orbit-two"><Sparkles size={15} /></span>
        <span className="ai-thinking-bird-sprite" role="img" aria-label="Captain Bird thinking" />
        <span className="ai-loader-ground" />
      </div>
      <div className="ai-loader-copy">
        <span className="ai-loader-kicker"><WandSparkles size={16} /> Captain Bird is on it</span>
        <strong key={`${sequenceKey}-${stage.title}`}>{stage.title}</strong>
        <small>{stage.detail}</small>
        <ol className="ai-loader-steps" aria-label="AI progress">
          {sequence.map((item, index) => (
            <li className={index === activeStep ? 'is-active' : index < activeStep ? 'is-complete' : ''} key={item.short}>
              <span>{index < activeStep ? <Check size={13} /> : index + 1}</span>
              <small>{item.short}</small>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

function AiNavigator({ open, academicDataEnabled, dailyMoodId, sessionMode, onClose, onNavigateTarget, onAsk, onNotify }) {
  const [command, setCommand] = useState('')
  const [pendingService, setPendingService] = useState(null)
  const [sensitiveInputRemoved, setSensitiveInputRemoved] = useState(false)
  const [isResolving, setIsResolving] = useState(false)
  const inputRef = useRef(null)
  const result = useMemo(() => {
    if (!sensitiveInputRemoved) return resolveAiCommand(command)
    const eBridge = service('e-Bridge')
    return { ...eBridge, kind: 'service', label: eBridge.name, description: 'The personal session link was removed. Continue through the official e-Bridge entry.' }
  }, [command, sensitiveInputRemoved])

  useEffect(() => {
    if (!open) return undefined
    setCommand('')
    setPendingService(null)
    setSensitiveInputRemoved(false)
    setIsResolving(false)
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 80)
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      window.clearTimeout(focusTimer)
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [open, onClose])

  if (!open) return null

  const runResolvedCommand = (resolved) => {
    if (!resolved) return
    if (resolved.kind === 'service') {
      setPendingService(resolved)
      return
    }
    if (resolved.kind === 'question') onAsk(resolved.query || command)
    else onNavigateTarget(resolved)
  }

  const runCommand = async () => {
    if (!result) return
    if (sensitiveInputRemoved) {
      runResolvedCommand(result)
      return
    }
    if (result.kind === 'internal' || result.kind === 'service') {
      runResolvedCommand(result)
      return
    }
    setIsResolving(true)
    try {
      const action = await requestDeepSeek({ task: 'orchestrate', message: command, context: { academicContextEnabled: academicDataEnabled, dailyMood: dailyMoodId } })
      runResolvedCommand(resolveAgentAction(action, result, command))
    } catch {
      runResolvedCommand(result)
      onNotify('Local navigation used while AI tools are unavailable')
    } finally {
      setIsResolving(false)
    }
  }

  const openOfficialService = () => {
    if (!pendingService) return
    window.open(pendingService.url, '_blank', 'noopener,noreferrer')
    onNotify(`Opened ${pendingService.name}`)
    setPendingService(null)
    onClose()
  }

  const ResultIcon = result?.icon || (result?.kind === 'service' ? Landmark : Route)

  return (
    <div className="ai-navigator-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="ai-navigator-dialog" role="dialog" aria-modal="true" aria-labelledby="ai-navigator-title">
        <aside className="ai-navigator-aside">
          <Bird pose="signpost" className="ai-navigator-bird" label="AI navigation companion" />
          <div className="ai-access-status"><ShieldCheck size={18} /><span><strong>Full app navigation</strong><small>Session links stay private</small></span></div>
          <p>{sessionMode === 'anonymous' ? 'Anonymous mode keeps profile and academic context unavailable.' : academicDataEnabled ? 'Academic context is available for personalised guidance.' : 'Academic context is off. Navigation remains available.'}</p>
        </aside>

        <div className="ai-navigator-main">
          <div className="ai-navigator-heading">
            <span><WandSparkles size={22} /></span>
            <div><small>AI Navigator</small><h2 id="ai-navigator-title">Where would you like to go?</h2></div>
            <button type="button" onClick={onClose} aria-label="Close AI Navigator"><X size={21} /></button>
          </div>

          <form onSubmit={(event) => { event.preventDefault(); runCommand() }}>
            <label htmlFor="ai-navigation-command">Ask for a page, university service or next action</label>
            <div className="ai-command-input">
              <Search size={20} />
              <input
                ref={inputRef}
                id="ai-navigation-command"
                value={command}
                onChange={(event) => {
                  const nextValue = event.target.value
                  if (redactSensitivePortalLinks(nextValue).removed) {
                    setCommand('Open e-Bridge safely')
                    setSensitiveInputRemoved(true)
                  } else {
                    setCommand(nextValue)
                    setSensitiveInputRemoved(false)
                  }
                  setPendingService(null)
                }}
                placeholder="Try: open my planner or find Timetable Plus"
                autoComplete="off"
              />
              <button type="submit" disabled={!result || isResolving} aria-label="Run AI navigation command">{isResolving ? <LoaderCircle className="spin" size={20} /> : <ArrowRight size={20} />}</button>
            </div>
          </form>

          {sensitiveInputRemoved && (
            <div className="ai-sensitive-alert" role="status">
              <ShieldAlert size={18} />
              <span><strong>Sensitive e-Bridge link removed</strong><small>Personal session links are not retained. Use the official entry below.</small></span>
            </div>
          )}

          <div className="ai-command-suggestions" aria-label="Suggested destinations">
            {aiCommandSuggestions.map((suggestion) => <button type="button" key={suggestion} onClick={() => { setCommand(suggestion); setSensitiveInputRemoved(false); setPendingService(null) }}>{suggestion}</button>)}
          </div>

          {isResolving && (
            <div className="ai-navigator-working" aria-live="polite">
              <Bird pose="signpost" className="ai-navigator-working-bird" />
              <span><strong>Captain Bird is finding the quickest route</strong><small>Checking app pages and official university services...</small></span>
              <span className="typing-dots" aria-hidden="true"><i /><i /><i /></span>
            </div>
          )}

          {!isResolving && result ? (
            <div className="ai-command-result" aria-live="polite">
              <span><ResultIcon size={23} /></span>
              <div><small>{result.kind === 'service' ? 'Official university service' : result.kind === 'question' ? 'AI support' : 'App destination'}</small><strong>{result.label}</strong><p>{result.description}</p></div>
              <button className="yellow-button" type="button" onClick={runCommand} disabled={isResolving}>{isResolving ? <><LoaderCircle className="spin" size={17} /> Directing</> : <>{result.kind === 'service' ? 'Review' : result.kind === 'question' ? 'Ask AI' : 'Go now'} <ArrowRight size={17} /></>}</button>
            </div>
          ) : !isResolving ? (
            <div className="ai-command-empty"><Sparkles size={21} /><span>AI can navigate every app area and locate official university services.</span></div>
          ) : null}

          {pendingService && (
            <div className="ai-external-confirm" role="alert">
              <ExternalLink size={20} />
              <div><strong>Open {pendingService.name}?</strong><p>This official service will open in a new tab.</p></div>
              <button className="yellow-button" type="button" onClick={openOfficialService}>Open service</button>
              <button className="text-action" type="button" onClick={() => setPendingService(null)}>Cancel</button>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

function AppHeader({ view, onNavigate, onOpenNavigator, onClearSession, motionEnabled, onMotionChange, profile, sessionMode, onSignOut, onRestartOnboarding }) {
  const [profileOpen, setProfileOpen] = useState(false)
  const fullNavigation = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'home', label: 'Ask AI', icon: MessageCircle },
    { id: 'tasks', label: 'Plan', icon: CalendarCheck2 },
    { id: 'checkin', label: 'AI check', icon: WandSparkles },
    { id: 'routes', label: 'Services', icon: Landmark },
  ]
  const navigation = sessionMode === 'anonymous'
    ? [
        { id: 'home', label: 'Ask AI', icon: MessageCircle },
        { id: 'routes', label: 'Services', icon: Landmark },
      ]
    : fullNavigation

  return (
    <header className="brand-header">
      <button className="wordmark-button" onClick={() => onNavigate(sessionMode === 'anonymous' ? 'home' : 'dashboard')} aria-label={sessionMode === 'anonymous' ? 'Anonymous navigator home' : 'Transition Companion dashboard'}>
        <img src="/assets/brand/xjtlu-wordmark-white.png" alt="Xi'an Jiaotong-Liverpool University" />
      </button>

      <nav className="header-nav" aria-label="Primary navigation">
        {navigation.map(({ id, label, icon: Icon }) => (
          <button
            className={`header-nav-button ${view === id || (id === 'home' && view === 'chat') ? 'is-active' : ''}`}
            key={id}
            onClick={() => onNavigate(id)}
            aria-label={label}
            title={label}
          >
            <Icon size={20} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <div className="header-actions">
        <button className="ai-navigator-button" type="button" onClick={onOpenNavigator}>
          <WandSparkles size={17} />
          <span>AI Navigate</span>
        </button>
        <a className="ehall-link" href={officialLinks.eHall} target="_blank" rel="noreferrer">
          <span>Open E-hall</span>
          <ExternalLink size={15} />
        </a>
        <button
          className="profile-button"
          aria-label="Open student menu"
          aria-expanded={profileOpen}
          onClick={() => setProfileOpen((current) => !current)}
        >
          {sessionMode === 'anonymous' ? <LockKeyhole size={20} /> : <UserRound size={20} />}
          <span>{sessionMode === 'anonymous' ? 'Anonymous' : 'Student'}</span>
          <ChevronDown className={`profile-chevron ${profileOpen ? 'is-open' : ''}`} size={15} />
        </button>
        {profileOpen && (
          <div className="profile-menu" role="menu">
            <div className="profile-summary">
              <span>{sessionMode === 'anonymous' ? <LockKeyhole size={20} /> : <UserRound size={20} />}</span>
              <div>
                <strong>{sessionMode === 'anonymous' ? 'Anonymous navigator' : profile?.stage || 'XJTLU student'}</strong>
                <small>{sessionMode === 'anonymous' ? 'No profile or connected data' : profile?.academicDataEnabled ? 'Academic context on' : 'Academic context off'}</small>
              </div>
            </div>
            <label className="motion-setting">
              <span><Sparkles size={19} /><span><strong>Interface motion</strong><small>Page and companion animations</small></span></span>
              <input
                type="checkbox"
                checked={motionEnabled}
                onChange={(event) => onMotionChange(event.target.checked)}
              />
            </label>
            <button
              className="profile-menu-button"
              type="button"
              role="menuitem"
              onClick={() => {
                onClearSession()
                setProfileOpen(false)
              }}
            >
              <RotateCcw size={18} />
              <span><strong>Clear current session</strong><small>Remove the question and action plan</small></span>
            </button>
            {sessionMode !== 'anonymous' && (
              <button
                className="profile-menu-button"
                type="button"
                role="menuitem"
                onClick={() => {
                  onRestartOnboarding()
                  setProfileOpen(false)
                }}
              >
                <UserCheck size={18} />
                <span><strong>Review onboarding</strong><small>Change consent and dashboard preferences</small></span>
              </button>
            )}
            <button
              className="profile-menu-button"
              type="button"
              role="menuitem"
              onClick={() => {
                onSignOut()
                setProfileOpen(false)
              }}
            >
              <LockKeyhole size={18} />
              <span><strong>Leave this session</strong><small>Return to the welcome screen</small></span>
            </button>
          </div>
        )}
      </div>
    </header>
  )
}

function WelcomePage({ hasProfile, dailyMoodId, onMoodChange, onSso, onAnonymous }) {
  const [birdTapCount, setBirdTapCount] = useState(0)
  const moodIndex = Math.max(0, entryMoods.findIndex((option) => option.id === dailyMoodId))
  const mood = entryMoods[moodIndex]
  const moodProgress = `${(moodIndex / (entryMoods.length - 1)) * 100}%`
  const companionLine = birdTapCount === 0
    ? mood.message
    : entryEncouragements[(birdTapCount - 1) % entryEncouragements.length]

  const chooseMood = (index) => {
    onMoodChange(entryMoods[index].id)
    setBirdTapCount(0)
  }

  return (
    <main className="entry-screen">
      <header className="entry-header">
        <img src="/assets/brand/xjtlu-wordmark-white.png" alt="Xi'an Jiaotong-Liverpool University" />
        <span>Transition Companion</span>
      </header>
      <section className="entry-layout">
        <div className="entry-copy">
          <span className="entry-kicker"><Sparkles size={16} /> Hi, I’m your campus companion</span>
          <h1>University can be a lot. Let’s take it one step at a time.</h1>
          <p>No perfect plan needed. Tell us where you are today, then explore study help, campus services or someone to talk to.</p>

          <div className="mood-checkin" style={{ '--mood-accent': mood.accent, '--mood-progress': moodProgress }}>
            <div className="mood-heading">
              <span><HeartHandshake size={20} /></span>
              <div>
                <small>Quick check-in</small>
                <strong id="mood-label">How are you arriving today?</strong>
              </div>
              <em>{mood.label}</em>
            </div>
            <input
              className="mood-slider"
              type="range"
              min="0"
              max={entryMoods.length - 1}
              step="1"
              value={moodIndex}
              aria-labelledby="mood-label"
              aria-valuetext={mood.label}
              onChange={(event) => chooseMood(Number(event.target.value))}
            />
            <div className="mood-scale" aria-label="Choose your check-in">
              {entryMoods.map((option, index) => (
                <button
                  type="button"
                  className={index === moodIndex ? 'is-active' : ''}
                  aria-pressed={index === moodIndex}
                  key={option.label}
                  onClick={() => chooseMood(index)}
                >
                  {option.shortLabel}
                </button>
              ))}
            </div>
            <p id="mood-response">{mood.message}</p>
            <small className="mood-privacy"><LockKeyhole size={13} /> Saved for today to adapt prompts and response pace.</small>
          </div>

          <div className="entry-actions">
            <button className="yellow-button entry-primary" onClick={onSso}>
              <ShieldCheck size={19} /> {hasProfile ? 'Back to my space' : 'Start with XJTLU'}
            </button>
            <button className="entry-anonymous" onClick={onAnonymous}>
              <LockKeyhole size={18} /> Just look around anonymously
            </button>
          </div>
          <p className="entry-boundary"><ShieldAlert size={17} /> Privacy reminder: never enter your XJTLU password here.</p>
        </div>
        <div className="entry-mascot" aria-live="polite">
          <span className="entry-doodle entry-doodle-one"><CalendarCheck2 size={20} /> Small plans</span>
          <span className="entry-doodle entry-doodle-two"><HeartHandshake size={20} /> No judgement</span>
          <span className="entry-doodle entry-doodle-three"><Route size={20} /> Clear routes</span>
          <div className="entry-speech" key={`${mood.message}-${birdTapCount}`}>{companionLine}</div>
          <button
            type="button"
            className={`entry-bird-button mood-${mood.action}`}
            aria-label="Say hello to Captain Bird"
            onClick={() => setBirdTapCount((count) => count + 1)}
          >
            <Bird key={`${mood.pose}-${birdTapCount}`} pose={mood.pose} className="entry-bird" label={`Companion is ${mood.label.toLowerCase()}`} />
            {birdTapCount > 0 && (
              <span className="entry-burst" key={`burst-${birdTapCount}`} aria-hidden="true">
                <Sparkles size={26} />
                <Sparkles size={18} />
                <Sparkles size={21} />
              </span>
            )}
            <span className="entry-tap-hint">Tap to say hi</span>
          </button>
          <div className="entry-ground" aria-hidden="true" />
        </div>
      </section>
    </main>
  )
}

function OnboardingPage({ initialProfile, onComplete, onBack }) {
  const [consent, setConsent] = useState(Boolean(initialProfile))
  const [focus, setFocus] = useState(initialProfile?.focus || onboardingFocusOptions[0])
  const [academicSources, setAcademicSources] = useState(() => initialProfile?.academicSources || {
    learningMall: Boolean(initialProfile?.academicDataEnabled),
    eBridge: Boolean(initialProfile?.academicDataEnabled),
  })
  const academicDataEnabled = academicSources.learningMall || academicSources.eBridge
  const enabledSourceNames = [academicSources.learningMall && 'Learning Mall', academicSources.eBridge && 'e-Bridge'].filter(Boolean)

  const finish = (event) => {
    event.preventDefault()
    if (!consent) return
    onComplete({ stage: 'XJTLU student', focus, academicDataEnabled, academicSources, consentedAt: new Date().toISOString() })
  }

  return (
    <main className="onboarding-screen">
      <header className="onboarding-header">
        <button onClick={onBack} aria-label="Back to sign in"><ArrowRight size={20} /></button>
        <img src="/assets/brand/xjtlu-wordmark-white.png" alt="Xi'an Jiaotong-Liverpool University" />
        <span>First-time setup</span>
      </header>
      <div className="onboarding-shell">
        <form className="onboarding-panel onboarding-quick" onSubmit={finish}>
          <div className="onboarding-main">
            <span className="onboarding-icon"><WandSparkles size={29} /></span>
            <h1>One quick setup, then AI can guide the rest.</h1>
            <p>Choose your main focus. The companion will ask only what it needs and recommend one next step at a time.</p>
            <div className="onboarding-fields">
              <label>
                <span>Main transition focus</span>
                <select value={focus} onChange={(event) => setFocus(event.target.value)}>
                  {onboardingFocusOptions.map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
            </div>
            <section className={`academic-data-card ${academicDataEnabled ? 'is-enabled' : ''}`} aria-labelledby="academic-data-heading">
              <div className="academic-data-heading">
                <span><Database size={23} /></span>
                <div><h2 id="academic-data-heading">Optional academic context</h2><p>Let the tutor personalise study guidance using university-held academic progress data.</p></div>
              </div>
              <div className="academic-data-sources">
                <label className="academic-source-option">
                  <BookOpen size={19} />
                  <span><strong>Learning Mall</strong><small>Module marks and learning progress</small></span>
                  <input type="checkbox" role="switch" aria-label="Allow Learning Mall academic context" checked={academicSources.learningMall} onChange={(event) => setAcademicSources((current) => ({ ...current, learningMall: event.target.checked }))} />
                </label>
                <label className="academic-source-option">
                  <GraduationCap size={19} />
                  <span><strong>e-Bridge</strong><small>Confirmed grades and transcript progress</small></span>
                  <input type="checkbox" role="switch" aria-label="Allow e-Bridge academic context" checked={academicSources.eBridge} onChange={(event) => setAcademicSources((current) => ({ ...current, eBridge: event.target.checked }))} />
                </label>
              </div>
              <div className="academic-data-privacy">
                <ShieldCheck size={19} />
                <p><strong>Private by design:</strong> In a university deployment, authorised records are encrypted in transit and at rest, and accessible only to you and authorised university services. You can turn either source off at any time.</p>
              </div>
              <p className="data-access-boundary"><LockKeyhole size={15} /> This prototype saves only your choices. It does not connect to live grades or transcripts.</p>
            </section>
            <label className={`consent-choice ${consent ? 'is-selected' : ''}`}>
              <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
              <span><strong>I understand and accept these data settings.</strong><small>Never enter passwords, medical records or private messages. I can change academic-data access at any time.</small></span>
            </label>
            <div className="onboarding-actions">
              <button type="submit" className="yellow-button" disabled={!consent}>Start my dashboard <ArrowRight size={18} /></button>
            </div>
          </div>
          <aside className="onboarding-aside preference-preview">
            <Bird pose="cardigan" className="onboarding-bird" />
            <span><Sparkles size={26} /></span>
            <h2>AI does the sorting</h2>
            <strong>{focus}</strong>
            <p>{academicDataEnabled ? `${enabledSourceNames.join(' and ')} context selected. Guidance can adapt after university authorisation.` : 'Academic context is off. The tutor will use only what you choose to share.'}</p>
          </aside>
        </form>
      </div>
    </main>
  )
}

function DashboardPage({ profile, sessionMode, savedPlan, onNavigate }) {
  const taskSnapshot = useMemo(() => {
    try {
      const stored = JSON.parse(window.localStorage.getItem('transition-student-tasks'))
      const tasks = Array.isArray(stored) && stored.length ? stored : createDemoStudentTasks()
      const analysed = tasks.map((task) => analyseStudentTask(task))
      return analysed.filter((task) => !task.completed).length
    } catch {
      return 4
    }
  }, [])

  const statusFor = (id) => ({
    home: sessionMode === 'anonymous' ? 'Anonymous mode' : savedPlan ? 'Continue or ask again' : 'Start in your own words',
    tasks: `${taskSnapshot} active tasks`,
    checkin: 'About 30 seconds',
    routes: 'Official support',
  })[id]

  return (
    <main className="dashboard-page">
      <section className="dashboard-hero">
        <div>
          <h1>What do you need right now?</h1>
          <p>{sessionMode === 'anonymous' ? 'Ask without creating a profile.' : profile?.focus || 'Choose one action. AI will handle the sorting.'}</p>
          <div className="dashboard-hero-actions">
            <button className="yellow-button" onClick={() => onNavigate('home')}><MessageCircle size={18} /> Ask AI now</button>
          </div>
        </div>
        <div className="dashboard-sync">
          <WandSparkles size={21} />
          <div><strong>AI chooses the next route</strong><span>Plan work, find a service or suggest human support.</span></div>
        </div>
        <Sparkles className="dashboard-spark dashboard-spark-one" size={27} aria-hidden="true" />
        <Sparkles className="dashboard-spark dashboard-spark-two" size={18} aria-hidden="true" />
        <Bird pose="wave" className="dashboard-bird" />
      </section>

      <section className="dashboard-workspace">
        <div className="dashboard-features">
          <div className="section-heading">
            <div><h2>Choose one</h2><p>Four simple ways to move forward.</p></div>
          </div>
          <div className="feature-grid">
            {transitionFeatures.map(({ id, label, detail, icon: Icon, color, pose }) => (
              <button className={`feature-tile feature-${color}`} key={id} onClick={() => onNavigate(id)}>
                <span className="feature-icon"><Icon size={24} /></span>
                <span className="feature-copy"><strong>{label}</strong><small>{detail}</small><em>{statusFor(id)}</em></span>
                <Bird pose={pose} className="feature-bird" />
                <ChevronRight size={21} />
              </button>
            ))}
          </div>
        </div>
      </section>
      <section className="dashboard-ai-band">
        <Bird pose="pizza" className="dashboard-ai-bird" />
        <div><span>Not sure which one?</span><h2>Let AI choose for you.</h2><p>One short answer replaces separate gap, risk and wellbeing forms.</p></div>
        <button className="outline-button" onClick={() => onNavigate('checkin')}>Start AI check-in <ArrowRight size={17} /></button>
      </section>
      <Footer />
    </main>
  )
}

function AiCheckInPage({ onNavigate, onNotify }) {
  const [selected, setSelected] = useState(null)
  const [thinking, setThinking] = useState(false)
  const [result, setResult] = useState(null)
  const timer = useRef(null)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const analyse = () => {
    const choice = checkInOptions.find((item) => item.id === selected)
    if (!choice) return
    setThinking(true)
    setResult(null)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      setThinking(false)
      setResult(choice)
      onNotify('AI check-in complete')
    }, 720)
  }

  return (
    <main className="page ai-checkin-page">
      <PageTitle
        title="AI check-in"
        description="Answer one question. The companion will choose one practical next step."
        action={<button className="outline-button" onClick={() => onNavigate('dashboard')}><Home size={17} /> Dashboard</button>}
      />
      <section className="ai-checkin-shell">
        <div className="ai-checkin-main">
          <div className="ai-checkin-heading">
            <span><WandSparkles size={24} /></span>
            <div><small>One question</small><h2>What is getting in your way today?</h2></div>
          </div>
          <div className="ai-checkin-options">
            {checkInOptions.map(({ id, label, detail, icon: Icon }) => (
              <button className={selected === id ? 'is-selected' : ''} key={id} onClick={() => { setSelected(id); setResult(null) }}>
                <span><Icon size={21} /></span>
                <span><strong>{label}</strong><small>{detail}</small></span>
                {selected === id ? <CheckCircle2 size={21} /> : <ChevronRight size={21} />}
              </button>
            ))}
          </div>
          <button className="yellow-button ai-checkin-submit" disabled={!selected || thinking} onClick={analyse}>
            {thinking ? <><LoaderCircle className="spin-icon" size={19} /> AI is choosing the safest route</> : <><Sparkles size={18} /> Ask AI for my next step</>}
          </button>
          <p className="ai-checkin-boundary"><ShieldAlert size={16} /> AI organises support; it does not diagnose, make official decisions or contact staff for you.</p>
        </div>
        <aside className={`ai-checkin-result ${thinking ? 'is-thinking' : ''} ${result ? 'has-result' : ''}`}>
          <Bird pose={result?.pose || 'question'} className="ai-checkin-bird" />
          {!result && <span className="ai-mascot-bubble">{thinking ? 'Checking...' : 'Pick one'}</span>}
          {thinking ? (
            <div className="ai-thinking-copy"><span>Checking your answer</span><i /><i /><i /></div>
          ) : result ? (
            <div className="ai-result-copy">
              <span>Recommended next step</span>
              <h2>{result.action}</h2>
              <p>{result.result}</p>
              <button className="yellow-button" onClick={() => onNavigate(result.route)}>Continue <ArrowRight size={18} /></button>
              <button className="text-action" onClick={() => { setSelected(null); setResult(null) }}>Choose a different answer</button>
            </div>
          ) : (
            <div className="ai-result-copy is-empty">
              <span>Captain Bird is ready</span>
              <h2>No need to understand every feature.</h2>
              <p>Select the closest answer and AI will do the routing.</p>
            </div>
          )}
        </aside>
      </section>
      <Footer />
    </main>
  )
}

function PageTitle({ title, description, action }) {
  return (
    <header className="page-title">
      <div>
        <div className="page-title-heading"><h1>{title}</h1><Sparkles className="title-spark" size={25} aria-hidden="true" /></div>
        {description && <p>{description}</p>}
      </div>
      {action}
    </header>
  )
}

function Footer() {
  return (
    <footer className="app-footer">
      <span>Transition Companion</span>
      <img src="/assets/brand/xjtlu-20th-blue.png" alt="XJTLU 20th anniversary" />
    </footer>
  )
}

function HomePage({ message, setMessage, mode, onModeChange, files, onFilesChange, academicDataEnabled, academicSourceNames, dailyMood, onStart, onNavigate }) {
  const [selectedTopic, setSelectedTopic] = useState(null)
  const [isExtracting, setIsExtracting] = useState(false)
  const [uploadNotice, setUploadNotice] = useState('')
  const fileInput = useRef(null)
  const isGuidedLearning = mode === 'guided'
  const suggestedQuestions = isGuidedLearning ? guidedLearningQuestions : demoQuestions
  const todayPrompt = isGuidedLearning ? dailyMood.guidedPrompt : dailyMood.supportPrompt
  const composerPlaceholder = isGuidedLearning ? dailyMood.guidedPlaceholder : dailyMood.supportPlaceholder

  const addFiles = async (event) => {
    setIsExtracting(true)
    setUploadNotice('Reading the material securely in this browser...')
    const selectedFiles = await extractLearningFiles(event.target.files)
    const uniqueFiles = [...files, ...selectedFiles].filter((file, index, items) => items.findIndex((item) => item.id === file.id) === index).slice(0, 4)
    onFilesChange(uniqueFiles)
    const readyCount = selectedFiles.filter((file) => file.status === 'ready').length
    setUploadNotice(readyCount ? `${readyCount} ${readyCount === 1 ? 'source is' : 'sources are'} ready for Guided Learning.` : selectedFiles[0]?.error || 'No readable material was added.')
    setIsExtracting(false)
    event.target.value = ''
  }

  const submit = (event) => {
    event?.preventDefault()
    const value = message.trim() || selectedTopic?.prompt || (isGuidedLearning && files.some((file) => file.status === 'ready') ? 'Help me understand the main ideas in the uploaded material.' : '')
    if (!hasMeaningfulSafeText(value)) return
    setMessage(value)
    onStart()
  }

  return (
    <main className="home-page">
      <section className="support-hero" aria-labelledby="home-heading">
        <div className="hero-inner">
          <div className="hero-copy">
            <div className="assistant-mode-selector" role="tablist" aria-label="Choose AI mode">
              <button type="button" role="tab" aria-selected={!isGuidedLearning} className={!isGuidedLearning ? 'is-active' : ''} onClick={() => onModeChange('support')}><Route size={17} /> Campus support</button>
              <button type="button" role="tab" aria-selected={isGuidedLearning} className={isGuidedLearning ? 'is-active' : ''} onClick={() => onModeChange('guided')}><GraduationCap size={17} /> Guided learning</button>
            </div>
            <h1 id="home-heading">{isGuidedLearning ? 'What would you like to understand?' : 'What can we help you with today?'}</h1>
            <p>{isGuidedLearning ? 'Upload learning material or describe a concept. The tutor will check what you know, offer hints, explain and ask you to apply the idea.' : 'Describe a course, system or support question in your own words. We will help you find a practical first step.'}</p>
            <button type="button" className="daily-prompt-line" onClick={() => setMessage(todayPrompt)}>
              <span><Sparkles size={17} /></span>
              <span><small>Today’s prompt · {dailyMood.shortLabel}</small><strong>{todayPrompt}</strong></span>
              <ArrowRight size={18} />
            </button>
            <form className="hero-composer" onSubmit={submit}>
              <label className="sr-only" htmlFor="support-message">{isGuidedLearning ? 'Describe what you want to understand' : 'Describe your situation'}</label>
              <textarea
                id="support-message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                onKeyDown={submitTextareaOnEnter}
                placeholder={composerPlaceholder}
              />
              <button type="submit" className="hero-send" disabled={isExtracting || (!hasMeaningfulSafeText(message) && !selectedTopic?.prompt && !(isGuidedLearning && files.some((file) => file.status === 'ready')))} aria-label={isGuidedLearning ? 'Start guided learning' : 'Continue to guided support'}>
                <Send size={22} />
              </button>
            </form>
            {isGuidedLearning && (
              <section className="learning-upload-panel" aria-label="Learning materials">
                <div className="learning-upload-heading">
                  <span><FileUp size={20} /></span>
                  <div><strong>Learning materials</strong><small>PDF, DOCX, PPTX or text · up to 4 files</small></div>
                  <button type="button" className="outline-button compact-button" disabled={isExtracting} onClick={() => fileInput.current?.click()}>{isExtracting ? <LoaderCircle className="spin" size={16} /> : <Plus size={16} />} {isExtracting ? 'Reading' : 'Add material'}</button>
                  <input ref={fileInput} type="file" multiple hidden accept=".pdf,.docx,.pptx,.txt,.md,.csv" onChange={addFiles} />
                </div>
                {files.length > 0 ? (
                  <div className="learning-file-list">
                    {files.map((file) => (
                      <div className={file.status === 'error' ? 'is-error' : 'is-ready'} key={file.id} title={file.error || 'Text ready for Guided Learning'}>{file.status === 'error' ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}<span>{file.name}<small>{file.error || 'Text ready'}</small></span><button type="button" aria-label={`Remove ${file.name}`} onClick={() => onFilesChange(files.filter((item) => item.id !== file.id))}><Trash2 size={15} /></button></div>
                    ))}
                  </div>
                ) : <p><Sparkles size={16} /> Add a source when you want the tutor to ground its questions and explanations in your material.</p>}
                {uploadNotice && <p className="learning-upload-notice" role="status">{uploadNotice}</p>}
              </section>
            )}
            <p className="privacy-line"><ShieldAlert size={17} /> {isGuidedLearning ? 'Uploaded materials are used only for this learning session. Never upload passwords, private messages or medical records.' : academicDataEnabled ? 'Academic context is enabled. Never enter passwords or private messages in chat.' : 'Academic context is off. Never enter passwords or private records in chat.'}</p>
            <div className="demo-question-row" aria-label="Suggested questions">
              {suggestedQuestions.map((question) => (
                <button
                  type="button"
                  key={question}
                  onClick={() => {
                    setMessage(question)
                    onStart()
                  }}
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
          <div className="hero-illustration" aria-hidden="true">
            <span className="hero-book"><BookOpen size={98} /></span>
            <span className="hero-signpost"><Route size={106} /></span>
            <Bird pose="wave" className="hero-bird" />
          </div>
        </div>
      </section>

      {isGuidedLearning ? (
        <section className="guided-protocol-preview" aria-labelledby="guided-protocol-heading">
          <div className="guided-protocol-heading">
            <span><GraduationCap size={25} /></span>
            <div><h2 id="guided-protocol-heading">Guided Learning protocol</h2><p>The tutor supports the thinking process instead of completing assessed work.</p></div>
          </div>
          <ol>
            <li><span>1</span><div><strong>Check your starting point</strong><small>AI asks what you already understand.</small></div></li>
            <li><span>2</span><div><strong>Hint before answer</strong><small>It gives the smallest useful prompt first.</small></div></li>
            <li><span>3</span><div><strong>Explain from your source</strong><small>Uploaded material anchors the explanation.</small></div></li>
            <li><span>4</span><div><strong>Apply and reflect</strong><small>You explain the idea back in your own words.</small></div></li>
          </ol>
          <div className="guided-data-status"><ShieldCheck size={20} /><span><strong>{academicDataEnabled ? 'Academic context enabled' : 'Academic context off'}</strong><small>{academicDataEnabled ? `Selected source${academicSourceNames.length === 1 ? '' : 's'}: ${academicSourceNames.join(' and ')}. Live records require university authorisation.` : 'The tutor uses only the question and material you choose to share.'}</small></span></div>
        </section>
      ) : (
      <section className="application-centre" aria-labelledby="routes-heading">
        <div className="centre-main">
          <div className="section-heading">
            <div>
              <h2 id="routes-heading">Explore support routes</h2>
              <p>Start with a familiar area, then we will narrow the next step.</p>
            </div>
            <button className="text-action" onClick={() => onNavigate('routes')}>View every route <ArrowRight size={17} /></button>
          </div>

          <div className="topic-list">
            {topics.map(({ label, detail, icon: Icon, prompt }) => (
              <button
                className={`topic-row ${selectedTopic?.label === label ? 'is-selected' : ''}`}
                key={label}
                onClick={() => {
                  setSelectedTopic({ label, prompt })
                  setMessage(prompt)
                  onStart()
                }}
              >
                <span className="topic-icon"><Icon size={23} /></span>
                <span className="topic-copy"><strong>{label}</strong><small>{detail}</small></span>
                <ChevronRight size={21} />
              </button>
            ))}
          </div>

        </div>

        <aside className="quick-access" aria-label="Quick access">
          <h2>Official shortcuts</h2>
          <a className="quick-row" href={service('西浦学习超市Core').url} target="_blank" rel="noreferrer"><BookOpen size={22} /><span><strong>Learning Mall Core</strong><small>Course pages and submissions</small></span><ExternalLink size={17} /></a>
          <a className="quick-row" href={officialLinks.eHall} target="_blank" rel="noreferrer"><FileText size={22} /><span><strong>XJTLU eHall</strong><small>University services and requests</small></span><ExternalLink size={17} /></a>
          <a className="quick-row" href={service('西浦知识库').url} target="_blank" rel="noreferrer"><Monitor size={22} /><span><strong>XJTLU Knowledge Base</strong><small>Official guides and self-service help</small></span><ExternalLink size={17} /></a>
          <div className="help-strip"><HeartHandshake size={22} /><div><strong>Need someone to talk to?</strong><p>Choose Wellbeing and support to see a calm next route.</p></div></div>
        </aside>
      </section>
      )}
      <Footer />
    </main>
  )
}

function GapAnalysisPage({ onNavigate, onNotify }) {
  const [answers, setAnswers] = useState(() => {
    try {
      return JSON.parse(window.localStorage.getItem('transition-gap-check'))?.answers || {}
    } catch {
      return {}
    }
  })
  const [reviewed, setReviewed] = useState(false)
  const completed = Object.keys(answers).length
  const weakest = completed === gapQuestions.length
    ? gapQuestions.reduce((current, item) => Number(answers[item.id]) < Number(answers[current.id]) ? item : current, gapQuestions[0])
    : null
  const average = completed ? Math.round(Object.values(answers).reduce((sum, value) => sum + Number(value), 0) / completed * 20) : 0

  const generateReview = () => {
    if (completed !== gapQuestions.length) return
    window.localStorage.setItem('transition-gap-check', JSON.stringify({ answers, completedAt: new Date().toISOString() }))
    setReviewed(true)
    onNotify('Transition gap review saved on this device')
  }

  return (
    <main className="page gap-page">
      <PageTitle
        title="Transition gap check"
        description="A short self-reflection to identify where one practical step or support route may help."
        action={<button className="outline-button" onClick={() => onNavigate('dashboard')}><Home size={17} /> Dashboard</button>}
      />
      <div className="gap-layout">
        <section className="gap-question-panel">
          <div className="gap-intro"><Target size={24} /><div><h2>Four confidence checks</h2><p>Choose the answer that best reflects this week, not your whole university experience.</p></div><strong>{completed}/4</strong></div>
          <div className="gap-question-list">
            {gapQuestions.map((question, index) => (
              <fieldset key={question.id}>
                <legend><span>{index + 1}</span>{question.label}</legend>
                <div className="gap-scale">
                  {[
                    { value: 1, label: 'Not yet' },
                    { value: 3, label: 'Sometimes' },
                    { value: 5, label: 'Confident' },
                  ].map((option) => (
                    <button
                      type="button"
                      className={Number(answers[question.id]) === option.value ? 'is-selected' : ''}
                      key={option.value}
                      onClick={() => { setAnswers((current) => ({ ...current, [question.id]: option.value })); setReviewed(false) }}
                    >
                      <span>{option.value}</span>{option.label}
                    </button>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
          <button className="yellow-button gap-review-button" disabled={completed !== gapQuestions.length} onClick={generateReview}><BarChart3 size={18} /> Review my starting point</button>
        </section>

        <aside className="gap-result-panel">
          <Bird pose="study" className="gap-bird" />
          <h2>{reviewed ? 'Your starting point' : 'Complete all four checks'}</h2>
          {reviewed && weakest ? (
            <>
              <div className="gap-score"><strong>{average}%</strong><span>current confidence level</span></div>
              <p>The area that may benefit most from one practical next step is:</p>
              <div className="gap-priority"><Target size={21} /><strong>{weakest.label}</strong></div>
              <button className="yellow-button" onClick={() => onNavigate(weakest.route)}>Open the recommended tool <ArrowRight size={17} /></button>
            </>
          ) : (
            <>
              <p>Your answers stay on this device. This is a reflection tool, not an academic or wellbeing assessment.</p>
              <div className="gap-placeholder"><Sparkles size={21} /><span>A recommendation will appear here.</span></div>
            </>
          )}
        </aside>
      </div>
      <Footer />
    </main>
  )
}

function RiskMonitorPage({ onNavigate, onNotify }) {
  const [bookingOpen, setBookingOpen] = useState(false)
  const [booking, setBooking] = useState({ support: 'Academic advisor', slot: 'Thursday, 14:00' })
  const [confirmed, setConfirmed] = useState(() => Boolean(window.localStorage.getItem('transition-prototype-booking')))

  const taskSignals = useMemo(() => {
    try {
      const stored = JSON.parse(window.localStorage.getItem('transition-student-tasks'))
      const tasks = Array.isArray(stored) && stored.length ? stored : createDemoStudentTasks()
      const active = tasks.map((task) => analyseStudentTask(task)).filter((task) => !task.completed)
      return { active: active.length, urgent: active.filter((task) => ['Overdue', 'Urgent'].includes(task.priority)).length }
    } catch {
      return { active: 4, urgent: 1 }
    }
  }, [])

  const checkIn = useMemo(() => {
    try {
      return JSON.parse(window.localStorage.getItem('transition-wellbeing-checkin'))
    } catch {
      return null
    }
  }, [])

  const signals = [
    { label: 'Deadline pressure', value: taskSignals.urgent ? 'Needs review' : 'Steady', detail: `${taskSignals.urgent} urgent of ${taskSignals.active} active tasks`, level: taskSignals.urgent ? 'attention' : 'steady', icon: CalendarCheck2 },
    { label: 'Help-seeking readiness', value: 'Early support recommended', detail: 'A saved support plan or advisor conversation can prevent a crisis-only response.', level: 'review', icon: UsersRound },
    { label: 'Monthly wellbeing', value: checkIn?.label || 'No check-in yet', detail: checkIn ? 'Based on the response saved on this device.' : 'Complete a short check-in before interpreting this signal.', level: checkIn?.value >= 4 ? 'attention' : 'steady', icon: HeartHandshake },
  ]

  const confirmBooking = (event) => {
    event.preventDefault()
    window.localStorage.setItem('transition-prototype-booking', JSON.stringify({ ...booking, createdAt: new Date().toISOString() }))
    setConfirmed(true)
    setBookingOpen(false)
    onNotify('Consultation preference saved')
  }

  return (
    <main className="page risk-page">
      <PageTitle
        title="Early support monitor"
        description="Review simple support signals and choose a useful next step early."
        action={<button className="outline-button" onClick={() => onNavigate('dashboard')}><Home size={17} /> Dashboard</button>}
      />
      <section className="risk-overview">
        <div className="risk-heading"><Activity size={28} /><div><h2>Current support signals</h2><p>Based on tasks and check-ins saved in this browser.</p></div><span>{taskSignals.urgent ? 'Review suggested' : 'No urgent signal'}</span></div>
        <div className="risk-signal-list">
          {signals.map(({ label, value, detail, level, icon: Icon }) => (
            <article className={`risk-signal risk-${level}`} key={label}>
              <span><Icon size={22} /></span>
              <div><strong>{label}</strong><p>{detail}</p></div>
              <em>{value}</em>
            </article>
          ))}
        </div>
      </section>

      <div className="risk-actions-layout">
        <section className="risk-next-step">
          <h2>Choose an early next step</h2>
          <p>The companion does not diagnose risk or contact staff automatically. You decide whether to use a university route or ask a person.</p>
          <div>
            <button className="yellow-button" onClick={() => setBookingOpen(true)}><CalendarPlus size={18} /> Plan a consultation</button>
            <button className="outline-button" onClick={() => onNavigate('home')}><MessageCircle size={18} /> Discuss with the companion</button>
          </div>
          {confirmed && <div className="booking-confirmed"><CheckCircle2 size={20} /><span><strong>Consultation preference saved</strong><small>Use the official support route to confirm an appointment.</small></span></div>}
        </section>
        <aside className="risk-boundary"><ShieldAlert size={25} /><div><h2>Human judgement comes first</h2><p>If you feel unsafe or unable to cope, contact a trusted person or appropriate emergency support now. Do not wait for an online response.</p></div></aside>
      </div>

      {bookingOpen && (
        <div className="booking-backdrop" role="presentation" onMouseDown={(event) => { if (event.currentTarget === event.target) setBookingOpen(false) }}>
          <form className="booking-dialog" onSubmit={confirmBooking} aria-label="Consultation planning">
            <div className="booking-title"><span><CalendarPlus size={23} /></span><div><h2>Plan a consultation</h2><p>Choose a support route and preferred time</p></div><button type="button" onClick={() => setBookingOpen(false)} aria-label="Close booking">&times;</button></div>
            <label><span>Support type</span><select value={booking.support} onChange={(event) => setBooking((current) => ({ ...current, support: event.target.value }))}><option>Academic advisor</option><option>Study skills tutor</option><option>Wellbeing support</option></select></label>
            <label><span>Preferred time</span><select value={booking.slot} onChange={(event) => setBooking((current) => ({ ...current, slot: event.target.value }))}><option>Thursday, 14:00</option><option>Thursday, 16:00</option><option>Friday, 10:00</option></select></label>
            <div className="booking-note"><ShieldCheck size={18} /> This saves your preference on this device. Use the official support route to confirm an appointment.</div>
            <button className="yellow-button" type="submit">Save preference <ArrowRight size={17} /></button>
          </form>
        </div>
      )}
      <Footer />
    </main>
  )
}

function WellbeingPage({ onNavigate, onNotify }) {
  const options = [
    { value: 1, label: 'Steady', detail: 'Most things feel manageable.' },
    { value: 2, label: 'Managing', detail: 'Some pressure, but I can take the next step.' },
    { value: 3, label: 'Strained', detail: 'Pressure is affecting focus or routine.' },
    { value: 4, label: 'Need support', detail: 'I would benefit from speaking with someone.' },
  ]
  const [selected, setSelected] = useState(null)
  const [submitted, setSubmitted] = useState(false)

  const saveCheckIn = () => {
    if (!selected) return
    const choice = options.find((item) => item.value === selected)
    window.localStorage.setItem('transition-wellbeing-checkin', JSON.stringify({ ...choice, createdAt: new Date().toISOString() }))
    setSubmitted(true)
    onNotify('Monthly wellbeing check-in saved on this device')
  }

  return (
    <main className="page wellbeing-page">
      <PageTitle
        title="Monthly wellbeing check-in"
        description="A brief reflection that can lead back to planning, the navigator or human support."
        action={<button className="outline-button" onClick={() => onNavigate('dashboard')}><Home size={17} /> Dashboard</button>}
      />
      <div className="wellbeing-layout">
        <section className="wellbeing-checkin">
          <div className="wellbeing-heading"><HeartHandshake size={28} /><div><h2>How manageable does university life feel right now?</h2><p>Choose one answer. You do not need to explain private details.</p></div></div>
          <div className="wellbeing-options">
            {options.map((option) => (
              <button className={selected === option.value ? 'is-selected' : ''} key={option.value} onClick={() => { setSelected(option.value); setSubmitted(false) }}>
                <span>{option.value}</span><span><strong>{option.label}</strong><small>{option.detail}</small></span>{selected === option.value && <CheckCircle2 size={20} />}
              </button>
            ))}
          </div>
          <button className="yellow-button wellbeing-save" disabled={!selected} onClick={saveCheckIn}>Save this check-in <ArrowRight size={17} /></button>
        </section>
        <aside className="wellbeing-result">
          <Bird pose="plaid" className="wellbeing-bird" />
          <h2>{submitted ? 'Choose your next step' : 'A calm, private reflection'}</h2>
          {submitted ? (
            <>
              <p>{selected >= 3 ? 'Consider reducing the immediate pressure and involving a trusted person or support service.' : 'Keep the next step small and review again next month.'}</p>
              <button className="yellow-button" onClick={() => onNavigate(selected >= 3 ? 'risk' : 'tasks')}>{selected >= 3 ? 'Review support options' : 'Open study planner'} <ArrowRight size={17} /></button>
              <button className="text-action" onClick={() => onNavigate('home')}>Talk to the navigator</button>
            </>
          ) : (
            <p>This check-in is not a diagnosis. It helps you decide whether planning, information or human support is the most useful next step.</p>
          )}
          <div className="wellbeing-urgent"><ShieldAlert size={19} /><span>If you feel at immediate risk, contact emergency support or a trusted person now.</span></div>
        </aside>
      </div>
      <Footer />
    </main>
  )
}

function ChatPage({ message, taskInfo, setTaskInfo, mode, files, academicDataEnabled, academicSourceNames, dailyMoodId, onAiResult, onContinue, onNewQuestion }) {
  const [isReady, setIsReady] = useState(false)
  const [isBuilding, setIsBuilding] = useState(false)
  const [aiIntake, setAiIntake] = useState(null)
  const [aiStatus, setAiStatus] = useState('loading')
  const isGuidedLearning = mode === 'guided'
  const learningMaterials = useMemo(() => learningMaterialPayload(files), [files])
  const studentMessage = message.trim() || 'I have several deadlines this week and I do not know where to start.'
  const recommendation = classifyIssue(`${studentMessage} ${taskInfo}`)
  const fallbackQuestion = isGuidedLearning ? 'Which part feels unclear, and what do you think it means so far?' : recommendation.question
  const focusedQuestion = aiIntake?.clarifyingQuestion || fallbackQuestion
  const companionReply = aiIntake?.reply || (isGuidedLearning
    ? 'I will use Guided Learning: first your current understanding, then a hint, an explanation and a short check.'
    : `This sounds related to ${recommendation.label}. I need one detail before I prepare your action plan.`)

  useEffect(() => {
    const controller = new AbortController()
    setIsReady(false)
    setAiIntake(null)
    setAiStatus('loading')
    requestDeepSeek({
      task: 'intake',
      message: studentMessage,
      mode,
      context: {
        hasLearningMaterials: learningMaterials.length > 0,
        learningMaterials: isGuidedLearning ? learningMaterials : [],
        academicContextEnabled: academicDataEnabled,
        dailyMood: dailyMoodId,
      },
      signal: controller.signal,
    })
      .then((result) => {
        setAiIntake(result)
        setAiStatus('connected')
        setIsReady(true)
      })
      .catch((error) => {
        if (error.name === 'AbortError') return
        setAiStatus('fallback')
        setIsReady(true)
      })
    return () => controller.abort()
  }, [academicDataEnabled, dailyMoodId, isGuidedLearning, learningMaterials, mode, studentMessage])

  const submit = async (event) => {
    event.preventDefault()
    if (!hasMeaningfulSafeText(taskInfo) || !isReady || isBuilding) return
    setIsBuilding(true)
    try {
      const result = await requestDeepSeek({
        task: isGuidedLearning ? 'guided_lesson' : 'action_plan',
        message: studentMessage,
        clarification: taskInfo,
        mode,
        context: {
          hasLearningMaterials: learningMaterials.length > 0,
          learningMaterials: isGuidedLearning ? learningMaterials : [],
          academicContextEnabled: academicDataEnabled,
          dailyMood: dailyMoodId,
        },
      })
      onAiResult(result)
    } catch {
      onAiResult(null)
    }
    onContinue()
  }

  return (
    <main className="page workflow-page">
      <PageTitle
        title={isGuidedLearning ? 'Start with what you know' : "Let's understand the issue"}
        description={isGuidedLearning ? 'The tutor checks your starting point before offering a hint or explanation.' : 'Answer one focused question, then the companion will prepare a practical plan and the correct support route.'}
        action={<button className="outline-button" onClick={onNewQuestion}><MessageCircle size={17} /> Ask a new question</button>}
      />

      <ol className="workflow-progress" aria-label={isGuidedLearning ? 'Guided learning progress' : 'Support progress'}>
        <li className="is-complete"><Check size={16} /><strong>Understand</strong></li>
        <li className="is-active"><span>2</span><strong>{isGuidedLearning ? 'Check knowledge' : 'Clarify'}</strong></li>
        <li><span>3</span><strong>{isGuidedLearning ? 'Learn & apply' : 'Action plan'}</strong></li>
      </ol>

      <div className="workflow-layout">
        <section className="conversation-panel" aria-label="Guided support conversation">
          <div className="chat-message student-chat"><span>You</span><p>{studentMessage}</p></div>
          {isGuidedLearning && files.length > 0 && (
            <div className="chat-attachments" aria-label="Attached learning materials">
              <span><FileUp size={16} /> Materials available to the tutor</span>
              <div>{files.map((file) => <span key={file.id}><FileText size={15} /> {file.name}</span>)}</div>
            </div>
          )}
          {isReady ? (
            <div className="chat-message companion-chat is-ready">
              <span className="companion-avatar"><Bird pose="question" className="chat-bird" /><Sparkles className="avatar-spark" size={22} aria-hidden="true" /></span>
              <div>
                <span>Transition Companion</span>
                <p>{companionReply}</p>
              </div>
            </div>
          ) : (
            <AiBirdLoader phase="intake" guided={isGuidedLearning} />
          )}

          {(isReady || isBuilding) && (
            <form className={`clarify-panel is-ready ${isBuilding ? 'is-building' : ''}`} onSubmit={submit} aria-busy={isBuilding}>
              {isBuilding ? (
                <AiBirdLoader phase="plan" guided={isGuidedLearning} compact />
              ) : (
                <>
                  <Sparkles className="question-spark" size={25} aria-hidden="true" />
                  <p>Answer one question</p>
                  <h2>{focusedQuestion}</h2>
                  <label className="sr-only" htmlFor="task-details">{isGuidedLearning ? 'Your current understanding' : 'Tasks and due dates'}</label>
                  <textarea
                    id="task-details"
                    value={taskInfo}
                    onChange={(event) => setTaskInfo(event.target.value)}
                    onKeyDown={submitTextareaOnEnter}
                    required
                    placeholder={isGuidedLearning ? 'Example: I think correlation means two things change together, but I do not understand why that does not prove one causes the other.' : 'Example: Report - Friday, presentation - Sunday, reflection - Tuesday.'}
                  />
                  <div className="clarify-actions">
                    <span>{isGuidedLearning ? 'A short attempt helps the tutor choose the right level of explanation.' : 'Include only the details needed to understand the issue.'}</span>
                    <button className="yellow-button" type="submit" disabled={!hasMeaningfulSafeText(taskInfo)}>
                      {isGuidedLearning ? 'Start guided explanation' : 'Build my action plan'} <ArrowRight size={18} />
                    </button>
                  </div>
                </>
              )}
            </form>
          )}
        </section>

        <aside className="session-summary">
          <h2><span>Session summary</span><Sparkles size={20} aria-hidden="true" /></h2>
          {aiStatus !== 'loading' && (
            <div className={`ai-provider-status is-${aiStatus}`}>
              {aiStatus === 'connected' ? <WandSparkles size={17} /> : <ShieldCheck size={17} />}
              <span>{aiStatus === 'connected' ? 'DeepSeek connected' : 'Private local guidance active'}</span>
            </div>
          )}
          {isReady && <div className="summary-topic">{isGuidedLearning ? <GraduationCap size={22} /> : <ClipboardList size={22} />}<div><span>{isGuidedLearning ? 'Learning mode' : 'Support area'}</span><strong>{isGuidedLearning ? 'Guided Learning' : recommendation.label}</strong></div></div>}
          <div className="summary-next">
            <h3>What happens next</h3>
            {isGuidedLearning ? (
              <ul>
                <li><MessageCircle size={18} /><span>A question based on your current understanding</span></li>
                <li><Sparkles size={18} /><span>A hint before a fuller explanation</span></li>
                <li><CheckCircle2 size={18} /><span>A short apply-it-yourself check</span></li>
              </ul>
            ) : (
              <ul>
                <li><CheckCircle2 size={18} /><span>A short, manageable action plan</span></li>
                <li><Landmark size={18} /><span>The relevant official XJTLU platform</span></li>
                <li><UsersRound size={18} /><span>A human contact when judgement is needed</span></li>
              </ul>
            )}
          </div>
          <div className="session-privacy"><ShieldAlert size={19} /><p>{isGuidedLearning ? `Readable file excerpts are sent only for this Guided Learning request. Academic context is ${academicDataEnabled ? `selected for ${academicSourceNames.join(' and ')}` : 'off'}.` : `Academic context is ${academicDataEnabled ? `selected for ${academicSourceNames.join(' and ')}` : 'off'}, and no staff member is contacted automatically.`}</p></div>
        </aside>
      </div>
      <Footer />
    </main>
  )
}

function GuidedLearningPage({ message, taskInfo, files, academicDataEnabled, academicSourceNames, aiLesson, onNewQuestion, onNotify }) {
  const [stage, setStage] = useState(0)
  const [reflection, setReflection] = useState('')
  const [feedback, setFeedback] = useState('')
  const topic = message.trim() || 'your selected topic'
  const startingPoint = taskInfo.trim() || 'No starting explanation was provided.'
  const groundedFiles = files.filter((file) => file.status === 'ready' && file.text)
  const learningPoints = aiLesson?.explanationPoints || [
    { title: 'Meaning', detail: 'Find the clearest definition in the material.' },
    { title: 'Relationship', detail: 'Describe how the main ideas affect or differ from each other.' },
    { title: 'Example', detail: 'Connect the explanation to one concrete case.' },
  ]

  const moveToStage = (nextStage) => {
    setStage(nextStage)
    setFeedback('')
  }

  const checkUnderstanding = (type) => {
    if (type === 'ready' && !reflection.trim()) return
    setFeedback(type)
    onNotify(type === 'ready' ? 'Learning check completed' : 'The tutor prepared another explanation path')
  }

  return (
    <main className="page guided-learning-page">
      <PageTitle
        title="Guided learning workspace"
        description="Work from your current understanding to a hint, an explanation and a short application check."
        action={<button className="outline-button" onClick={onNewQuestion}><MessageCircle size={17} /> New learning question</button>}
      />

      <div className="guided-learning-layout">
        <section className="guided-learning-main">
          <div className="guided-learning-topic">
            <GraduationCap size={24} />
            <div><span>Learning goal</span><strong>{topic}</strong></div>
          </div>

          <div className="guided-material-strip">
            <div><FileUp size={20} /><span><strong>{groundedFiles.length ? `${groundedFiles.length} readable ${groundedFiles.length === 1 ? 'source' : 'sources'}` : 'No readable material attached'}</strong><small>{groundedFiles.length ? 'The tutor received extracted text from these sources.' : 'This session will use only your written question.'}</small></span></div>
            {groundedFiles.length > 0 && <div className="guided-material-names">{groundedFiles.map((file) => <span key={file.id}><FileText size={14} /> {file.name}</span>)}</div>}
          </div>

          <ol className="guided-stage-map" aria-label="Guided learning stages">
            {['Starting point', 'Hint & explain', 'Apply the idea'].map((label, index) => (
              <li className={`${stage === index ? 'is-active' : ''} ${stage > index ? 'is-complete' : ''}`} key={label}><span>{stage > index ? <Check size={14} /> : index + 1}</span><strong>{label}</strong></li>
            ))}
          </ol>

          <section className="guided-stage-content" aria-live="polite">
            {stage === 0 && (
              <>
                <span className="guided-stage-label">Start from your thinking</span>
                <h2>Here is what you understand so far</h2>
                <blockquote>{startingPoint}</blockquote>
                <p>The tutor uses this attempt to avoid repeating what you already know and to identify the smallest useful gap.</p>
                <button className="yellow-button" onClick={() => moveToStage(1)}>Give me a hint <ArrowRight size={17} /></button>
              </>
            )}
            {stage === 1 && (
              <>
                <span className="guided-stage-label">Hint before answer</span>
                <h2>{aiLesson?.hintTitle || 'Use a three-part lens'}</h2>
                <p>{aiLesson?.hint || <>For <strong>{topic}</strong>, first identify what the key idea means, then how the parts relate, and finally one example that shows the idea in use.</>}</p>
                <ul className="guided-explanation-points">
                  {learningPoints.map((point, index) => <li key={`${point.title}-${index}`}><span>{index + 1}</span><div><strong>{point.title}</strong><p>{point.detail}</p></div></li>)}
                </ul>
                <div className="guided-stage-actions"><button className="text-action" onClick={() => moveToStage(0)}>Back to my starting point</button><button className="yellow-button" onClick={() => moveToStage(2)}>Apply the idea <ArrowRight size={17} /></button></div>
              </>
            )}
            {stage === 2 && (
              <>
                <span className="guided-stage-label">Check your understanding</span>
                <h2>{aiLesson?.checkQuestion || 'Explain the idea back in your own words'}</h2>
                <p>Write two or three sentences: define the idea, describe the important relationship, and add one example.</p>
                <label className="sr-only" htmlFor="guided-reflection">Explain the idea in your own words</label>
                <textarea id="guided-reflection" value={reflection} onChange={(event) => { setReflection(event.target.value); setFeedback('') }} placeholder="My explanation is..." />
                <div className="guided-understanding-actions">
                  <button className="yellow-button" disabled={!reflection.trim()} onClick={() => checkUnderstanding('ready')}><CheckCircle2 size={17} /> I can explain it</button>
                  <button className="outline-button" onClick={() => checkUnderstanding('example')}><Sparkles size={17} /> I need another example</button>
                </div>
                {feedback === 'ready' && <div className="guided-feedback is-ready"><CheckCircle2 size={20} /><span><strong>Good learning check.</strong><small>Targeted feedback focuses on your explanation rather than replacing it with an answer.</small></span></div>}
                {feedback === 'example' && <div className="guided-feedback"><Sparkles size={20} /><span><strong>Try another route.</strong><small>{aiLesson?.alternateExample || 'Choose one case where the idea applies and one similar case where it does not, then explain the difference.'}</small></span></div>}
              </>
            )}
          </section>
        </section>

        <aside className="guided-tutor-rail">
          <Bird pose="study" className="guided-tutor-bird" label="Academic tutor companion" />
          <h2>Guided Learning only</h2>
          <ul>
            <li><CheckCircle2 size={18} /><span>Asks before explaining</span></li>
            <li><CheckCircle2 size={18} /><span>Uses hints before full answers</span></li>
            <li><CheckCircle2 size={18} /><span>Grounds help in selected material</span></li>
            <li><CheckCircle2 size={18} /><span>Checks understanding through application</span></li>
          </ul>
          <div className="guided-data-note"><LockKeyhole size={19} /><span><strong>{academicDataEnabled ? 'Academic context selected' : 'Academic context off'}</strong><small>{academicDataEnabled ? `${academicSourceNames.join(' and ')} access is represented in this flow; no live grades are connected in the prototype.` : 'Only this session’s question and readable file excerpts are used.'}</small></span></div>
          <p>Readable file excerpts are sent only for this Guided Learning request and are not saved in the profile.</p>
        </aside>
      </div>
      <Footer />
    </main>
  )
}

function PlanPage({ message, taskInfo, savedPlan, aiPlan, onNavigate, onNewQuestion, onSave, onNotify }) {
  const sourceMessage = message.trim() ? message : savedPlan?.message || ''
  const sourceTaskInfo = taskInfo.trim() ? taskInfo : savedPlan?.taskInfo || ''
  const generatedPlan = aiPlan || savedPlan?.aiPlan || null
  const [completed, setCompleted] = useState(() => savedPlan?.completed?.length === 3 ? savedPlan.completed : [false, false, false])
  const [copied, setCopied] = useState(false)
  const hasPlan = Boolean(sourceMessage.trim() || sourceTaskInfo.trim())
  const summary = generatedPlan?.summary || sourceTaskInfo.trim() || sourceMessage.trim()
  const recommendation = classifyIssue(`${sourceMessage} ${sourceTaskInfo}`)
  const supportArea = generatedPlan?.supportArea || recommendation.label
  const template = generatedPlan?.messageTemplate || recommendation.template
  const steps = generatedPlan?.steps?.length === 3 ? generatedPlan.steps : recommendation.steps
  const officialRoute = generatedPlan?.officialRoute || recommendation.route
  const humanSupport = generatedPlan?.humanSupport || recommendation.human
  const completedCount = completed.filter(Boolean).length
  const progress = Math.round((completedCount / steps.length) * 100)

  useEffect(() => {
    if (completed.every(Boolean)) onNotify('All steps completed. Your plan is ready to review.')
  }, [completed, onNotify])

  const copyTemplate = async () => {
    try {
      await navigator.clipboard.writeText(template)
      setCopied(true)
      onNotify('Message template copied')
      window.setTimeout(() => setCopied(false), 1400)
    } catch {
      setCopied(false)
    }
  }

  const savePlan = () => {
    onSave({ message: sourceMessage, taskInfo: sourceTaskInfo, completed, aiPlan: generatedPlan })
  }

  const downloadPlan = () => {
    const content = [
      'TRANSITION COMPANION ACTION PLAN',
      '',
      `Situation: ${summary}`,
      `Support area: ${supportArea}`,
      `Official route: ${officialRoute}`,
      `Human support: ${humanSupport}`,
      '',
      'NEXT STEPS',
      ...steps.map((step, index) => `${completed[index] ? '[x]' : '[ ]'} ${index + 1}. ${step}`),
      '',
      'MESSAGE TEMPLATE',
      template,
    ].join('\n')
    const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'transition-companion-action-plan.txt'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    onNotify('Action plan downloaded')
  }

  if (!hasPlan) {
    return (
      <main className="page plan-page">
        <PageTitle
          title="My action plan"
          description="Your guided next steps will appear here after the companion understands your question."
        />
        <section className="empty-plan" aria-label="No action plan yet">
          <Bird pose="checklist" className="empty-plan-bird" label="Transition Companion with a checklist" />
          <Sparkles size={26} aria-hidden="true" />
          <h2>No action plan yet</h2>
          <p>Describe one course, system or support question. The companion will ask one clarifying question before building your plan.</p>
          <button className="yellow-button" onClick={() => onNavigate('home')}>Ask for support <ArrowRight size={18} /></button>
        </section>
        <Footer />
      </main>
    )
  }

  return (
    <main className="page plan-page">
      <PageTitle
        title="Your next best step"
        description="This suggested plan is based only on the information you entered."
        action={<button className="outline-button" onClick={onNewQuestion}><MessageCircle size={17} /> Ask a new question</button>}
      />

      <div className="plan-layout">
        <section className="plan-main">
          <div className="plan-summary"><ClipboardList size={25} /><div><span>Your situation</span><strong>{summary}</strong><small>{supportArea}{generatedPlan ? ' · DeepSeek plan' : ` · ${recommendation.confidence} match`}</small></div></div>

          <div className="plan-toolbar">
            <div className="plan-progress" aria-label={`${completedCount} of ${steps.length} steps completed`}>
              <div><strong>Plan progress</strong><span>{completedCount} of {steps.length} completed</span></div>
              <span className="progress-track"><span style={{ width: `${progress}%` }} /></span>
            </div>
            <div className="plan-toolbar-actions">
              <button className="outline-button compact-button" onClick={savePlan}><Save size={17} /> Save</button>
              <button className="outline-button compact-button" onClick={downloadPlan}><Download size={17} /> Download</button>
            </div>
          </div>

          <section className="plan-section">
            <h2>Try this now</h2>
            <ol className="step-list">
              {steps.map((step, index) => (
                <li className={completed[index] ? 'is-complete' : ''} key={step}>
                  <button onClick={() => setCompleted((current) => current.map((value, item) => item === index ? !value : value))} aria-label={`Mark step ${index + 1} ${completed[index] ? 'not complete' : 'complete'}`}>
                    {completed[index] ? <Check size={17} /> : index + 1}
                  </button>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="plan-section">
            <h2>Official support route</h2>
            <div className="official-route">
              {recommendation.url
                ? <a href={recommendation.url} target="_blank" rel="noreferrer"><BookOpen size={23} /><span>{recommendation.platform}</span><ExternalLink size={15} /></a>
                : <div><BookOpen size={23} /><span>{recommendation.platform}</span></div>}
              <ArrowRight size={23} />
              <div><UsersRound size={23} /><span>{humanSupport}</span></div>
            </div>
          </section>

          <section className="plan-section message-template">
            <div className="template-heading"><h2>Message template</h2><button className="copy-button" onClick={copyTemplate}>{copied ? <CheckCircle2 size={17} /> : <Copy size={17} />}{copied ? 'Copied' : 'Copy text'}</button></div>
            <blockquote>{template}</blockquote>
          </section>
        </section>

        <aside className="plan-rail">
          <div className="rail-mascot-cue">
            <Bird pose="checklist" className="rail-bird" label="Support companion with a checklist" />
            <div><span>Captain Bird's check</span><strong>Finish one small step, then move to the next.</strong></div>
          </div>
          <h2>Before you continue</h2>
          <div className="rail-item"><ShieldAlert size={23} /><div><strong>Keep personal access private</strong><p>Do not paste passwords, authentication codes or personal university session links into chat.</p></div></div>
          <div className="rail-item"><UsersRound size={23} /><div><strong>Contact a person when needed</strong><p>Use the suggested human contact when the issue needs advice, judgement or wellbeing support.</p></div></div>
        </aside>
      </div>
      <Footer />
    </main>
  )
}

function TaskPlannerPage({ onNotify }) {
  const [tasks, setTasks] = useState(() => {
    try {
      const stored = sanitiseStoredValue(JSON.parse(window.localStorage.getItem('transition-student-tasks')))
      return Array.isArray(stored) && stored.length ? stored : createDemoStudentTasks()
    } catch {
      return createDemoStudentTasks()
    }
  })
  const [importText, setImportText] = useState('')
  const [importError, setImportError] = useState('')
  const [importExpanded, setImportExpanded] = useState(false)
  const [showCompletedTasks, setShowCompletedTasks] = useState(false)
  const [planGenerated, setPlanGenerated] = useState(false)
  const analysedTasks = useMemo(() => tasks.map((task) => analyseStudentTask(task)).sort((a, b) => b.score - a.score), [tasks])
  const activeTasks = analysedTasks.filter((task) => !task.completed)
  const urgentCount = activeTasks.filter((task) => ['Overdue', 'Urgent'].includes(task.priority)).length
  const completedCount = tasks.filter((task) => task.completed).length
  const visibleTasks = showCompletedTasks ? analysedTasks : activeTasks
  const aiPlan = useMemo(() => buildAiStudyPlan(analysedTasks), [analysedTasks])

  useEffect(() => {
    window.localStorage.setItem('transition-student-tasks', JSON.stringify(sanitiseStoredValue(tasks)))
  }, [tasks])

  const importTasks = () => {
    if (importText.includes('[Sensitive university session link removed]')) {
      setImportError('Sensitive portal links cannot be imported. Add only the task details you need.')
      return
    }
    const result = parseStudentTasks(redactSensitivePortalLinks(importText).text)
    if (!result.tasks.length) {
      setImportError('No valid task rows found. Use Course | Task | YYYY-MM-DD | Source.')
      return
    }
    setTasks((current) => [...current, ...result.tasks])
    setImportText('')
    setImportExpanded(false)
    setPlanGenerated(false)
    setImportError(result.errors.length ? `Imported ${result.tasks.length} tasks. Check rows: ${result.errors.join(', ')}.` : '')
    onNotify(`${result.tasks.length} student tasks imported`)
  }

  const loadDemoData = () => {
    setTasks(createDemoStudentTasks())
    setImportText('')
    setImportError('')
    setPlanGenerated(false)
    onNotify('Student tasks restored')
  }

  const formatDueDate = (task) => {
    if (!task.dueDate) return 'Date needs confirmation'
    const date = new Date(`${task.dueDate}T12:00:00`)
    const formatted = compactDateFormatter.format(date)
    if (task.daysRemaining < 0) return `${formatted} · ${Math.abs(task.daysRemaining)}d overdue`
    if (task.daysRemaining === 0) return `${formatted} · Today`
    if (task.daysRemaining === 1) return `${formatted} · Tomorrow`
    return `${formatted} · ${task.daysRemaining} days left`
  }

  return (
    <main className="page task-planner-page">
      <PageTitle
        title="Student task planner"
        description="Turn course activities and official student-system information into a focused study plan."
        action={<button className="outline-button" onClick={loadDemoData}><RotateCcw size={17} /> Reset tasks</button>}
      />

      <section className="planner-source-band" aria-label="Student data sources">
        {studentDataSources.map((item) => {
          const official = item.service ? service(item.service) : null
          return (
            <a key={item.name} href={item.url || official?.url} target="_blank" rel="noreferrer">
              <span><Database size={20} /></span>
              <div><strong>{item.name}</strong><small>{item.detail}</small></div>
              <ExternalLink size={15} />
            </a>
          )
        })}
      </section>

      <div className="planner-grid">
        <section className="task-workspace" aria-labelledby="student-tasks-heading">
          <div className="planner-summary-strip">
            <div><strong>{activeTasks.length}</strong><span>Active tasks</span></div>
            <div><strong>{urgentCount}</strong><span>Need attention</span></div>
            <div><strong>{completedCount}</strong><span>Completed</span></div>
            <div><strong>eHall</strong><span>Official services</span></div>
          </div>

          <div className="task-section-heading">
            <div><h2 id="student-tasks-heading">Student tasks</h2><p>Sorted by deadline, workload and next required action.</p></div>
            <div className="task-heading-actions">
              {completedCount > 0 ? (
                <button className={`completed-task-toggle ${showCompletedTasks ? 'is-open' : ''}`} onClick={() => setShowCompletedTasks((current) => !current)} aria-expanded={showCompletedTasks}>
                  <CheckCircle2 size={17} /> {showCompletedTasks ? 'Hide completed' : `Completed (${completedCount})`} <ChevronDown size={16} />
                </button>
              ) : null}
              <button className="yellow-button" onClick={() => { setPlanGenerated(true); onNotify('AI study plan generated') }} disabled={!activeTasks.length}>
                <WandSparkles size={18} /> Generate study plan
              </button>
            </div>
          </div>

          <div className="student-task-list">
            {visibleTasks.length ? visibleTasks.map((task) => {
              const official = service(studentSourceMap[task.source] || '西浦学习超市Core')
              return (
                <article className={`student-task-row ${task.completed ? 'is-complete' : ''}`} key={task.id}>
                  <button className="task-check" onClick={() => setTasks((current) => current.map((item) => item.id === task.id ? { ...item, completed: !item.completed } : item))} aria-label={`${task.completed ? 'Reopen' : 'Complete'} ${task.title}`}>
                    {task.completed ? <Check size={17} /> : null}
                  </button>
                  <div className="student-task-copy">
                    <div className="task-title-line"><span className={`priority-badge priority-${task.priority.toLowerCase()}`}>{task.priority}</span></div>
                    <h3>{task.title}</h3>
                    <p>{task.course}</p>
                    <div className="task-meta">
                      <span><CalendarDays size={15} /> {formatDueDate(task)}</span>
                      <span><FileText size={15} /> {task.source}</span>
                      <span><Clock3 size={15} /> {task.focusMinutes} min focus</span>
                    </div>
                    <div className="task-next-action"><Sparkles size={16} /><span>{task.firstAction}</span></div>
                  </div>
                  <div className="task-row-actions">
                    <a href={official?.url} target="_blank" rel="noreferrer" aria-label={`Open ${task.source}`}><ExternalLink size={17} /></a>
                    <button onClick={() => { setTasks((current) => current.filter((item) => item.id !== task.id)); setPlanGenerated(false) }} aria-label={`Remove ${task.title}`}><Trash2 size={17} /></button>
                  </div>
                </article>
              )
            }) : analysedTasks.length ? (
              <div className="task-empty task-empty-complete"><CheckCircle2 size={30} /><strong>All active tasks are complete</strong><p>Open completed tasks to review or restore them.</p></div>
            ) : (
              <div className="task-empty"><CalendarCheck2 size={30} /><strong>No tasks in the planner</strong><p>Import student tasks or reset the planner.</p></div>
            )}
          </div>
        </section>

        <aside className={`task-import-panel ${importExpanded ? 'is-open' : 'is-collapsed'}`}>
          <button type="button" className="import-disclosure" aria-expanded={importExpanded} onClick={() => setImportExpanded((current) => !current)}>
            <span className="import-heading"><span><FileUp size={22} /></span><span><strong>Import student tasks</strong><small>Paste task rows only when you need them.</small></span></span>
            <span className="import-disclosure-action">{importExpanded ? 'Close' : 'Add tasks'} <ChevronDown size={18} /></span>
          </button>
          {importExpanded && (
            <div className="task-import-content">
              <label htmlFor="student-task-import">Course | Task | YYYY-MM-DD | Source</label>
              <textarea
                id="student-task-import"
                value={importText}
                onChange={(event) => {
                  const cleaned = redactSensitivePortalLinks(event.target.value)
                  setImportText(cleaned.text)
                  setImportError(cleaned.removed ? 'Sensitive portal link removed. Add task details without private links.' : '')
                }}
                placeholder={importExample}
              />
              {importError && <p className="import-error" role="status">{importError}</p>}
              <div className="import-actions">
                <button className="text-action" onClick={() => setImportText(importExample)}>Load example</button>
                <button className="yellow-button" onClick={importTasks} disabled={!importText.trim()}><Plus size={17} /> Import tasks</button>
              </div>
              <div className="data-boundary"><ShieldAlert size={19} /><p>Do not paste passwords, student IDs, grades, private messages or medical information.</p></div>
            </div>
          )}
        </aside>
      </div>

      <section className="ai-study-plan" aria-labelledby="ai-study-plan-heading">
        <div className="ai-plan-intro">
          <div><WandSparkles size={24} /><div><h2 id="ai-study-plan-heading">AI study plan</h2><p>Priority, focus time and official next action are generated from the task data above.</p></div></div>
          <Bird pose="checklist" className="planner-bird" label="AI planning companion with a checklist" />
        </div>
        {planGenerated ? (
          <div className="ai-day-grid">
            {aiPlan.map((period) => (
              <section key={period.id}>
                <h3>{period.label}<span>{period.tasks.length}</span></h3>
                {period.tasks.length ? period.tasks.map((task) => (
                  <article key={task.id}><span>{task.focusMinutes} min</span><strong>{task.title}</strong><p>{task.firstAction}</p></article>
                )) : <p className="day-empty">No task scheduled.</p>}
              </section>
            ))}
          </div>
        ) : (
          <div className="ai-plan-empty"><Sparkles size={23} /><div><strong>Your study plan is ready to generate</strong><p>Review the imported tasks, then generate a schedule.</p></div></div>
        )}
      </section>
      <Footer />
    </main>
  )
}

function RoutesPage({ onNavigate }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('featured')
  const [routesExpanded, setRoutesExpanded] = useState(false)
  const [visibleServiceCount, setVisibleServiceCount] = useState(4)
  const normalizedQuery = query.trim().toLowerCase()

  const filteredServices = useMemo(() => eHallServices.filter((item) => {
    const categoryMatch = category === 'all' || (category === 'featured' ? item.featured : item.categoryId === category)
    if (!categoryMatch) return false
    if (!normalizedQuery) return true

    const searchable = [
      item.name,
      item.englishName,
      item.description,
      item.category,
      item.officialCategory,
      ...item.keywords,
    ].join(' ').toLowerCase()

    return searchable.includes(normalizedQuery)
  }), [category, normalizedQuery])
  const visibleRoutes = routesExpanded ? supportRoutes : supportRoutes.slice(0, 3)
  const visibleServices = filteredServices.slice(0, visibleServiceCount)

  useEffect(() => {
    setVisibleServiceCount(category === 'featured' ? 4 : 6)
  }, [category, normalizedQuery])

  const categoryIcons = {
    academic: GraduationCap,
    administration: Landmark,
    library: Library,
    campus: MapPin,
    other: Layers3,
  }

  const filters = [
    { id: 'featured', label: 'Recommended' },
    { id: 'all', label: 'All services' },
    ...eHallCategories.map((item) => ({ id: item.id, label: item.label })),
  ]

  return (
    <main className="page directory-page">
      <PageTitle
        title="Service directory"
        description="Find the official XJTLU platform first, then contact the right person when your question needs advice, judgement or a formal decision."
        action={<button className="outline-button" onClick={() => onNavigate('home')}><MessageCircle size={17} /> Describe your issue</button>}
      />

      <section className="directory-guide" aria-label="AI service navigator">
        <Bird pose="signpost" className="directory-guide-bird" label="Transition Companion pointing to official support routes" />
        <div>
          <span>Not sure where to start?</span>
          <h2>Tell AI what happened. It will narrow the official route.</h2>
          <p>You can still browse all services below, but you do not need to know the platform name first.</p>
          <div className="directory-guide-path" aria-label="Support route">
            <span><Landmark size={16} /> Official platform</span>
            <ArrowRight size={17} />
            <span><UsersRound size={16} /> Human support</span>
          </div>
        </div>
        <button className="yellow-button" onClick={() => onNavigate('home')}>Ask the navigator <ArrowRight size={18} /></button>
      </section>

      <section className="recommended-directory" aria-labelledby="recommended-routes-heading">
        <div className="section-heading">
          <div>
            <h2 id="recommended-routes-heading">Start from your situation</h2>
            <p>These routes connect a common student question to an official platform and a human support option.</p>
          </div>
        </div>
        <div className="directory-table support-route-table" aria-label="Recommended support routes">
          <div className="directory-head"><span>Issue area</span><span>First official route</span><span>Human support</span></div>
        {visibleRoutes.map(({ title, detail, platform, human, icon: Icon, url }) => (
          <article className="directory-row" key={title}>
            <div className="directory-issue"><span><Icon size={23} /></span><div><strong>{title}</strong><p>{detail}</p></div></div>
            <div className="directory-platform">{url ? <a href={url} target="_blank" rel="noreferrer">{platform} <ExternalLink size={15} /></a> : <span>{platform}</span>}</div>
            <div className="directory-human"><UsersRound size={20} /><span>{human}</span></div>
          </article>
        ))}
        </div>
        <button type="button" className={`directory-expand ${routesExpanded ? 'is-open' : ''}`} onClick={() => setRoutesExpanded((current) => !current)} aria-expanded={routesExpanded}>
          {routesExpanded ? 'Show common routes only' : `Show ${supportRoutes.length - visibleRoutes.length} more support routes`}
          <ChevronDown size={17} />
        </button>
      </section>

      <section className="service-browser" aria-labelledby="all-services-heading">
        <div className="service-browser-heading">
          <div>
            <h2 id="all-services-heading">Browse official eHall services</h2>
            <p>Search official XJTLU services by task or support need.</p>
          </div>
          <a href={eHallDirectoryUrl} target="_blank" rel="noreferrer">Open eHall <ExternalLink size={16} /></a>
        </div>

        <div className="directory-tools">
          <label className="service-search">
            <Search size={20} />
            <span className="sr-only">Search official services</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search services, e.g. timetable, counselling, library"
            />
          </label>
          <div className="category-tabs" aria-label="Filter services by category">
            {filters.map((filter) => (
              <button
                type="button"
                className={category === filter.id ? 'is-active' : ''}
                key={filter.id}
                onClick={() => setCategory(filter.id)}
              >
                <span>{filter.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="service-results-meta" aria-live="polite">
          <span>{normalizedQuery ? `Results for “${query.trim()}”` : 'Browse by category or search'}</span>
          <strong>{filteredServices.length} {filteredServices.length === 1 ? 'service' : 'services'}</strong>
        </div>

        <div className="service-list" aria-label="Official eHall services">
          <div className="service-list-head"><span>Official service</span><span>eHall category</span><span>Entry</span></div>
          {filteredServices.length > 0 ? visibleServices.map((item) => {
            const CategoryIcon = categoryIcons[item.categoryId]
            return (
              <article className="service-row" key={item.wid}>
                <div className="service-name">
                  <span><CategoryIcon size={20} /></span>
                  <div>
                    <strong>{item.name}</strong>
                    {item.englishName && <small>{item.englishName}</small>}
                    <p>{item.description}</p>
                  </div>
                </div>
                <div className="service-category"><strong>{item.category}</strong><span>{item.officialCategory}</span></div>
                <a className="service-open" href={item.url} target="_blank" rel="noreferrer">Open <ExternalLink size={15} /></a>
              </article>
            )
          }) : (
            <div className="service-empty">
              <Search size={24} />
              <div><strong>No matching service</strong><p>Try a broader word or choose All services.</p></div>
            </div>
          )}
        </div>
        {visibleServices.length < filteredServices.length && (
          <button type="button" className="directory-expand service-load-more" onClick={() => setVisibleServiceCount((current) => current + 8)}>
            Show more services <ChevronDown size={17} />
          </button>
        )}
      </section>

      <section className="boundary-panel" aria-label="Privacy and responsibility">
        <div>
          <AlertTriangle size={23} />
          <h2>Privacy and responsibility</h2>
        </div>
        <p>Transition Companion does not request passwords, student IDs, private grades, medical records, visa documents or private messages. It guides students to official services and human support instead of making official decisions.</p>
      </section>
      <div className="urgent-box"><ShieldAlert size={21} /><p>If you feel at immediate risk or unsafe, contact local emergency support or a trusted person now. Transition Companion cannot monitor your location or contact staff for you.</p></div>
      <Footer />
    </main>
  )
}

function App() {
  const [profile, setProfile] = useState(() => {
    try {
      return JSON.parse(window.localStorage.getItem('transition-companion-profile'))
    } catch {
      return null
    }
  })
  const [entryStage, setEntryStage] = useState(() => profile ? 'app' : 'welcome')
  const [sessionMode, setSessionMode] = useState('sso')
  const [dailyMoodId, setDailyMoodId] = useState(() => {
    try {
      const storedMood = JSON.parse(window.localStorage.getItem('transition-companion-daily-mood'))
      return storedMood?.date === getLocalDayKey() && entryMoods.some((mood) => mood.id === storedMood.moodId)
        ? storedMood.moodId
        : defaultDailyMoodId
    } catch {
      return defaultDailyMoodId
    }
  })
  const [view, setView] = useState('dashboard')
  const [message, setMessage] = useState('')
  const [taskInfo, setTaskInfo] = useState('')
  const [assistantMode, setAssistantMode] = useState('support')
  const [learningFiles, setLearningFiles] = useState([])
  const [aiOutput, setAiOutput] = useState(null)
  const [savedPlan, setSavedPlan] = useState(() => {
    try {
      return sanitiseStoredValue(JSON.parse(window.localStorage.getItem('transition-companion-plan')))
    } catch {
      return null
    }
  })
  const [motionEnabled, setMotionEnabled] = useState(() => window.localStorage.getItem('transition-companion-motion') !== 'off')
  const [toast, setToast] = useState('')
  const [navigatorOpen, setNavigatorOpen] = useState(false)
  const [transitioning, setTransitioning] = useState(false)
  const [transitionTarget, setTransitionTarget] = useState('dashboard')
  const toastTimer = useRef(null)
  const transitionTimer = useRef(null)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [view])

  useEffect(() => {
    const savedDataKeys = [
      'transition-companion-profile',
      'transition-companion-plan',
      'transition-student-tasks',
      'transition-gap-check',
      'transition-wellbeing-checkin',
      'transition-prototype-booking',
    ]
    savedDataKeys.forEach((key) => {
      const stored = window.localStorage.getItem(key)
      if (!stored) return
      try {
        const cleaned = JSON.stringify(sanitiseStoredValue(JSON.parse(stored)))
        if (cleaned !== stored) window.localStorage.setItem(key, cleaned)
      } catch {
        const cleaned = redactSensitivePortalLinks(stored)
        if (cleaned.removed) window.localStorage.setItem(key, cleaned.text)
      }
    })
  }, [])

  useEffect(() => () => {
    window.clearTimeout(toastTimer.current)
    window.clearTimeout(transitionTimer.current)
  }, [])

  useEffect(() => {
    const openNavigator = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setNavigatorOpen(true)
      }
    }
    window.addEventListener('keydown', openNavigator)
    return () => window.removeEventListener('keydown', openNavigator)
  }, [])

  const notify = useCallback((text) => {
    window.clearTimeout(toastTimer.current)
    setToast(text)
    toastTimer.current = window.setTimeout(() => setToast(''), 2400)
  }, [])

  const updateMessageSafely = (value) => {
    const cleaned = redactSensitivePortalLinks(value)
    setMessage(cleaned.text)
    setAiOutput(null)
    if (cleaned.removed) notify('Sensitive portal link removed')
  }

  const updateTaskInfoSafely = (value) => {
    const cleaned = redactSensitivePortalLinks(value)
    setTaskInfo(cleaned.text)
    if (cleaned.removed) notify('Sensitive portal link removed')
  }

  const changeMotion = (enabled) => {
    setMotionEnabled(enabled)
    window.localStorage.setItem('transition-companion-motion', enabled ? 'on' : 'off')
  }

  const changeDailyMood = (moodId) => {
    const nextMood = getEntryMood(moodId)
    setDailyMoodId(nextMood.id)
    window.localStorage.setItem('transition-companion-daily-mood', JSON.stringify({ date: getLocalDayKey(), moodId: nextMood.id }))
  }

  const navigate = useCallback((nextView) => {
    if (!nextView || nextView === view) return
    window.clearTimeout(transitionTimer.current)
    setTransitionTarget(nextView)
    setTransitioning(true)
    transitionTimer.current = window.setTimeout(() => {
      setView(nextView)
      setTransitioning(false)
    }, motionEnabled ? 340 : 0)
  }, [motionEnabled, view])

  const startNewQuestion = () => {
    setMessage('')
    setTaskInfo('')
    setLearningFiles([])
    setAiOutput(null)
    navigate('home')
  }

  const changeAssistantMode = (nextMode) => {
    if (nextMode === assistantMode) return
    setAssistantMode(nextMode)
    setTaskInfo('')
    setAiOutput(null)
  }

  const handleAiDestination = (destination) => {
    if (destination.mode) changeAssistantMode(destination.mode)
    setNavigatorOpen(false)
    navigate(destination.view)
    notify(`AI opened ${destination.label}`)
  }

  const handleAiQuestion = (question) => {
    const cleaned = redactSensitivePortalLinks(question.trim())
    const hasQuestion = hasMeaningfulSafeText(cleaned.text)
    setAssistantMode('support')
    setMessage(cleaned.text)
    setTaskInfo('')
    setAiOutput(null)
    setNavigatorOpen(false)
    navigate(hasQuestion ? 'chat' : 'home')
    notify(cleaned.removed ? 'Sensitive portal link removed' : 'AI support started')
  }

  const clearSession = () => {
    setMessage('')
    setTaskInfo('')
    setLearningFiles([])
    setAiOutput(null)
    setSavedPlan(null)
    window.localStorage.removeItem('transition-companion-plan')
    navigate('dashboard')
    notify('Current session cleared')
  }

  const continueWithSso = () => {
    setSessionMode('sso')
    if (profile) {
      setView('dashboard')
      setEntryStage('app')
    } else {
      setEntryStage('onboarding')
    }
  }

  const continueAnonymously = () => {
    setSessionMode('anonymous')
    setMessage('')
    setTaskInfo('')
    setLearningFiles([])
    setAiOutput(null)
    setView('home')
    setEntryStage('app')
  }

  const completeOnboarding = (nextProfile) => {
    setProfile(nextProfile)
    window.localStorage.setItem('transition-companion-profile', JSON.stringify(nextProfile))
    setSessionMode('sso')
    setView('dashboard')
    setEntryStage('app')
    notify('Your transition dashboard is ready')
  }

  const signOut = () => {
    setMessage('')
    setTaskInfo('')
    setLearningFiles([])
    setAiOutput(null)
    setView('dashboard')
    setEntryStage('welcome')
  }

  const savePlan = (plan) => {
    const safePlan = sanitiseStoredValue(plan)
    setSavedPlan(safePlan)
    window.localStorage.setItem('transition-companion-plan', JSON.stringify(safePlan))
    notify('Action plan saved on this device')
  }

  const selectedAcademicSources = sessionMode === 'anonymous' ? [] : [
    (profile?.academicSources?.learningMall ?? profile?.academicDataEnabled) && 'Learning Mall',
    (profile?.academicSources?.eBridge ?? profile?.academicDataEnabled) && 'e-Bridge',
  ].filter(Boolean)
  const academicContextEnabled = selectedAcademicSources.length > 0

  const activeView = {
    dashboard: <DashboardPage profile={profile} sessionMode={sessionMode} savedPlan={savedPlan} onNavigate={navigate} />,
    gap: <GapAnalysisPage onNavigate={navigate} onNotify={notify} />,
    home: <HomePage message={message} setMessage={updateMessageSafely} mode={assistantMode} onModeChange={changeAssistantMode} files={learningFiles} onFilesChange={setLearningFiles} academicDataEnabled={academicContextEnabled} academicSourceNames={selectedAcademicSources} dailyMood={getEntryMood(dailyMoodId)} onStart={() => navigate('chat')} onNavigate={navigate} />,
    chat: <ChatPage message={message} taskInfo={taskInfo} setTaskInfo={updateTaskInfoSafely} mode={assistantMode} files={learningFiles} academicDataEnabled={academicContextEnabled} academicSourceNames={selectedAcademicSources} dailyMoodId={dailyMoodId} onAiResult={setAiOutput} onContinue={() => navigate('plan')} onNewQuestion={startNewQuestion} />,
    tasks: <TaskPlannerPage onNotify={notify} />,
    checkin: <AiCheckInPage onNavigate={navigate} onNotify={notify} />,
    plan: assistantMode === 'guided'
      ? <GuidedLearningPage message={message} taskInfo={taskInfo} files={learningFiles} academicDataEnabled={academicContextEnabled} academicSourceNames={selectedAcademicSources} aiLesson={aiOutput} onNewQuestion={startNewQuestion} onNotify={notify} />
      : <PlanPage message={message} taskInfo={taskInfo} savedPlan={savedPlan} aiPlan={aiOutput} onNavigate={navigate} onNewQuestion={startNewQuestion} onSave={savePlan} onNotify={notify} />,
    risk: <RiskMonitorPage onNavigate={navigate} onNotify={notify} />,
    wellbeing: <WellbeingPage onNavigate={navigate} onNotify={notify} />,
    routes: <RoutesPage onNavigate={navigate} />,
  }

  const transitionPose = {
    dashboard: 'pizza',
    home: 'wave',
    chat: 'question',
    tasks: 'checklist',
    checkin: 'question',
    plan: 'checklist',
    risk: 'forest',
    routes: 'signpost',
  }[transitionTarget] || 'welcome'

  if (entryStage === 'welcome') {
    return <div className={`app-shell ${motionEnabled ? 'motion-on' : 'motion-off'}`}><WelcomePage hasProfile={Boolean(profile)} dailyMoodId={dailyMoodId} onMoodChange={changeDailyMood} onSso={continueWithSso} onAnonymous={continueAnonymously} /></div>
  }

  if (entryStage === 'onboarding') {
    return <div className={`app-shell ${motionEnabled ? 'motion-on' : 'motion-off'}`}><OnboardingPage initialProfile={profile} onComplete={completeOnboarding} onBack={() => setEntryStage('welcome')} /></div>
  }

  return (
    <div className={`app-shell ${motionEnabled ? 'motion-on' : 'motion-off'}`}>
      <AppHeader
        view={view}
        onNavigate={navigate}
        onOpenNavigator={() => setNavigatorOpen(true)}
        onClearSession={clearSession}
        motionEnabled={motionEnabled}
        onMotionChange={changeMotion}
        profile={profile}
        sessionMode={sessionMode}
        onSignOut={signOut}
        onRestartOnboarding={() => setEntryStage('onboarding')}
      />
      <AiNavigator
        open={navigatorOpen}
        academicDataEnabled={academicContextEnabled}
        dailyMoodId={dailyMoodId}
        sessionMode={sessionMode}
        onClose={() => setNavigatorOpen(false)}
        onNavigateTarget={handleAiDestination}
        onAsk={handleAiQuestion}
        onNotify={notify}
      />
      {transitioning && (
        <div className="route-transition" aria-hidden="true">
          <span className="route-transition-line" />
          <Bird pose={transitionPose} className="route-transition-bird" />
          <Sparkles className="route-transition-spark route-transition-spark-one" size={23} />
          <Sparkles className="route-transition-spark route-transition-spark-two" size={17} />
        </div>
      )}
      <div className="view-stage" key={view}>{activeView[view]}</div>
      <div className={`app-toast ${toast ? 'is-visible' : ''}`} role="status" aria-live="polite">
        <CheckCircle2 size={19} />
        <span>{toast}</span>
      </div>
    </div>
  )
}

export default App
