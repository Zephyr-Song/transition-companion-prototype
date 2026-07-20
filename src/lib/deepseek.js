export async function requestDeepSeek({ task, message, clarification = '', mode = 'support', context = {}, signal }) {
  const response = await fetch('/api/deepseek', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ task, message, clarification, mode, context }),
    signal,
  })

  let data
  try {
    data = await response.json()
  } catch {
    throw new Error('The AI service returned an unreadable response.')
  }

  if (!response.ok) throw new Error(data.error || 'The AI service could not complete this request.')
  return data.result
}
