const MAX_FILE_BYTES = 8 * 1024 * 1024
const MAX_FILE_TEXT = 9000
const MAX_TOTAL_TEXT = 18000

const supportedExtensions = new Set(['pdf', 'docx', 'pptx', 'txt', 'md', 'csv'])

function extensionOf(name) {
  return String(name || '').split('.').pop()?.toLowerCase() || ''
}

function cleanExtractedText(value) {
  return String(value || '')
    .replaceAll(String.fromCharCode(0), ' ')
    .replace(/[\t\f\v]+/g, ' ')
    .replace(/\r\n?/g, '\n')
    .replace(/[ ]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

async function extractPdf(file) {
  const [{ getDocument, GlobalWorkerOptions }, workerModule] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ])
  GlobalWorkerOptions.workerSrc = workerModule.default
  const document = await getDocument({ data: await file.arrayBuffer() }).promise
  const pages = []
  for (let pageNumber = 1; pageNumber <= Math.min(document.numPages, 40); pageNumber += 1) {
    const page = await document.getPage(pageNumber)
    const content = await page.getTextContent()
    pages.push(content.items.map((item) => item.str).join(' '))
    if (pages.join('\n').length >= MAX_FILE_TEXT) break
  }
  return pages.join('\n')
}

async function extractDocx(file) {
  const mammothModule = await import('mammoth/mammoth.browser.js')
  const mammoth = mammothModule.default || mammothModule
  const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })
  return result.value
}

async function extractPptx(file) {
  const jsZipModule = await import('jszip')
  const JSZip = jsZipModule.default || jsZipModule
  const archive = await JSZip.loadAsync(await file.arrayBuffer())
  const slideNames = Object.keys(archive.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => Number(a.match(/slide(\d+)/i)?.[1]) - Number(b.match(/slide(\d+)/i)?.[1]))
  const slides = []
  for (const slideName of slideNames.slice(0, 50)) {
    const xml = await archive.file(slideName)?.async('text')
    if (!xml) continue
    const document = new DOMParser().parseFromString(xml, 'application/xml')
    slides.push(Array.from(document.getElementsByTagNameNS('*', 't')).map((node) => node.textContent).join(' '))
    if (slides.join('\n').length >= MAX_FILE_TEXT) break
  }
  return slides.join('\n')
}

async function extractOne(file) {
  const extension = extensionOf(file.name)
  const base = {
    id: `${file.name}-${file.size}-${file.lastModified}`,
    name: file.name,
    size: file.size,
    type: file.type,
  }

  if (!supportedExtensions.has(extension)) {
    return { ...base, status: 'error', text: '', error: 'Use PDF, DOCX, PPTX, TXT, MD or CSV.' }
  }
  if (file.size > MAX_FILE_BYTES) {
    return { ...base, status: 'error', text: '', error: 'This file is larger than 8 MB.' }
  }

  try {
    const rawText = extension === 'pdf'
      ? await extractPdf(file)
      : extension === 'docx'
        ? await extractDocx(file)
        : extension === 'pptx'
          ? await extractPptx(file)
          : await file.text()
    const text = cleanExtractedText(rawText).slice(0, MAX_FILE_TEXT)
    if (!text) return { ...base, status: 'error', text: '', error: 'No readable text was found.' }
    return { ...base, status: 'ready', text }
  } catch {
    return { ...base, status: 'error', text: '', error: 'The text could not be read from this file.' }
  }
}

export async function extractLearningFiles(fileList) {
  const extracted = await Promise.all(Array.from(fileList || []).slice(0, 4).map(extractOne))
  let remaining = MAX_TOTAL_TEXT
  return extracted.map((file) => {
    if (file.status !== 'ready') return file
    const text = file.text.slice(0, remaining)
    remaining -= text.length
    return text ? { ...file, text } : { ...file, status: 'error', text: '', error: 'The session material limit has been reached.' }
  })
}

export function learningMaterialPayload(files) {
  return Array.from(files || [])
    .filter((file) => file.status === 'ready' && file.text)
    .slice(0, 4)
    .map((file) => ({ name: file.name, text: file.text }))
}
