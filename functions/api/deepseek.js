import { handleDeepSeekRequest } from '../../server/deepseek.js'

export function onRequest(context) {
  return handleDeepSeekRequest(context.request, context.env.DEEPSEEK_API_KEY)
}
