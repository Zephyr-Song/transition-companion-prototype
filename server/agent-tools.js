const appDestinations = [
  { id: 'dashboard', label: 'Dashboard', description: 'Main student overview.' },
  { id: 'home', label: 'Ask AI', description: 'Start a student support conversation.' },
  { id: 'guided', label: 'Guided Learning', description: 'Learn through questions, hints and checks.' },
  { id: 'tasks', label: 'Student task planner', description: 'Organise coursework and next actions.' },
  { id: 'checkin', label: 'AI check-in', description: 'Complete a short transition check-in.' },
  { id: 'wellbeing', label: 'Wellbeing check', description: 'Choose a manageable wellbeing support action.' },
  { id: 'risk', label: 'Support review', description: 'Review pressure signals and support options.' },
  { id: 'routes', label: 'Service directory', description: 'Find official university services.' },
]

const officialServices = [
  { name: 'Learning Mall Core', aliases: ['learning mall', 'lms', 'moodle', 'coursework', 'submission'], wid: '1243208737341087744' },
  { name: 'e-Bridge', aliases: ['ebridge', 'records', 'registration', 'marks', 'grades', 'transcript'], wid: '1098206260905418752' },
  { name: 'Timetable Plus', aliases: ['timetable', 'class schedule', 'room'], wid: '1250810424714862592' },
  { name: 'XJTLU Knowledge Base', aliases: ['knowledge base', 'guide', 'instructions', 'how to'], wid: '1243214680097918976' },
  { name: 'E-Support', aliases: ['it support', 'technical support', 'service ticket'], wid: '1243217232121081856' },
  { name: 'Library Website', aliases: ['library', 'sources', 'databases', 'referencing'], wid: '1098213481248759808' },
  { name: 'Student One-Stop Service', aliases: ['student hub', 'one stop', 'administration'], wid: '1239526549032415232' },
  { name: 'Student Counselling', aliases: ['counselling', 'mental health', 'anxiety', 'wellbeing'], wid: '1229390202560847872' },
  { name: 'Health Consultation', aliases: ['health', 'medical', 'clinic'], wid: '1239524386663047168' },
  { name: 'XJTLU Career Centre', aliases: ['career', 'internship', 'job', 'cv'], wid: '1098270839783825408' },
  { name: 'Student Accommodation', aliases: ['accommodation', 'dorm', 'residence'], wid: '1237409158839963648' },
  { name: 'Campus Map', aliases: ['map', 'building', 'location'], wid: '1304399313721401344' },
].map((item) => ({ ...item, url: `https://ehall.xjtlu.edu.cn/default/index.html#/ServiceShow?isMobile=2&wid=${item.wid}` }))

export const agentToolDefinitions = [
  {
    name: 'navigate_app',
    description: 'Choose a safe destination inside Transition Companion. This does not open an external system or change university data.',
    inputSchema: {
      type: 'object',
      properties: {
        destination: { type: 'string', enum: appDestinations.map((item) => item.id) },
        reason: { type: 'string', description: 'A short explanation of why this destination helps.' },
      },
      required: ['destination', 'reason'],
      additionalProperties: false,
    },
  },
  {
    name: 'find_official_service',
    description: 'Find a verified XJTLU service from a read-only directory. The app must ask for confirmation before opening it.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'The service or student need to search for.' },
        reason: { type: 'string', description: 'A short explanation of why this service may help.' },
      },
      required: ['query', 'reason'],
      additionalProperties: false,
    },
  },
  {
    name: 'start_support_conversation',
    description: 'Send a general student question into the guided support conversation. This does not contact staff or submit a request.',
    inputSchema: {
      type: 'object',
      properties: {
        question: { type: 'string', description: 'A privacy-safe version of the student question.' },
        reason: { type: 'string', description: 'A short explanation of why clarification is needed.' },
      },
      required: ['question', 'reason'],
      additionalProperties: false,
    },
  },
]

function normalise(value) {
  return String(value ?? '').trim().toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ')
}

function findService(query) {
  const value = normalise(query)
  if (!value) return null
  const tokens = value.split(' ').filter((token) => token.length > 2)
  return officialServices
    .map((item) => {
      const haystack = normalise([item.name, ...item.aliases].join(' '))
      const exact = haystack.includes(value) || value.includes(normalise(item.name))
      const score = (exact ? 20 : 0) + tokens.reduce((total, token) => total + (haystack.includes(token) ? 3 : 0), 0)
      return { ...item, score }
    })
    .sort((a, b) => b.score - a.score)[0]
}

export function executeAgentTool(name, args = {}) {
  if (name === 'navigate_app') {
    const destination = appDestinations.find((item) => item.id === args.destination)
    if (!destination) return { isError: true, message: 'Unknown app destination.' }
    return { kind: 'internal', target: destination.id, label: destination.label, reason: String(args.reason || destination.description).slice(0, 240), requiresConfirmation: false }
  }

  if (name === 'find_official_service') {
    const service = findService(args.query)
    if (!service || service.score === 0) return { isError: true, message: 'No matching service was found in the verified directory.' }
    return { kind: 'service', serviceName: service.name, url: service.url, reason: String(args.reason || '').slice(0, 240), requiresConfirmation: true }
  }

  if (name === 'start_support_conversation') {
    const question = String(args.question || '').trim().slice(0, 1200)
    if (!question) return { isError: true, message: 'A student question is required.' }
    return { kind: 'question', query: question, reason: String(args.reason || '').slice(0, 240), requiresConfirmation: false }
  }

  return { isError: true, message: 'Unknown tool.' }
}

export function listAgentCapabilities() {
  return {
    appDestinations,
    officialServiceCount: officialServices.length,
    privacy: 'Read-only tools. No passwords, session links, grades or personal records are available.',
  }
}

export { appDestinations, officialServices }
