import { handleMcpRequest } from '../../server/mcp.js'

export function onRequest(context) {
  return handleMcpRequest(context.request)
}
