import { agentToolDefinitions, executeAgentTool } from './agent-tools.js'

const PROTOCOL_VERSION = '2025-11-25'

function jsonRpcResult(id, result) {
  return { jsonrpc: '2.0', id, result }
}

function jsonRpcError(id, code, message) {
  return { jsonrpc: '2.0', id: id ?? null, error: { code, message } }
}

export async function processMcpMessage(message) {
  if (!message || message.jsonrpc !== '2.0' || typeof message.method !== 'string') {
    return { status: 400, body: jsonRpcError(message?.id, -32600, 'Invalid Request') }
  }

  if (message.method === 'notifications/initialized') return { status: 202, body: null }

  if (message.method === 'initialize') {
    return {
      status: 200,
      body: jsonRpcResult(message.id, {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'transition-companion-tools', version: '1.0.0' },
        instructions: 'Read-only transition support tools. External university services require user confirmation in the app.',
      }),
    }
  }

  if (message.method === 'tools/list') {
    return { status: 200, body: jsonRpcResult(message.id, { tools: agentToolDefinitions }) }
  }

  if (message.method === 'tools/call') {
    const name = message.params?.name
    const output = executeAgentTool(name, message.params?.arguments)
    const result = {
      content: [{ type: 'text', text: JSON.stringify(output) }],
      structuredContent: output,
      isError: Boolean(output.isError),
    }
    return { status: 200, body: jsonRpcResult(message.id, result) }
  }

  return { status: 200, body: jsonRpcError(message.id, -32601, 'Method not found') }
}

export async function handleMcpRequest(request) {
  const requestUrl = new URL(request.url)
  const origin = request.headers.get('Origin')
  if (origin && origin !== requestUrl.origin) {
    return new Response(JSON.stringify(jsonRpcError(null, -32000, 'Origin not allowed')), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  if (request.method === 'GET') {
    return new Response(null, { status: 405, headers: { Allow: 'POST' } })
  }
  if (request.method !== 'POST') {
    return new Response(JSON.stringify(jsonRpcError(null, -32600, 'Method not allowed')), {
      status: 405,
      headers: { 'Content-Type': 'application/json', Allow: 'POST' },
    })
  }

  let message
  try {
    message = await request.json()
  } catch {
    return new Response(JSON.stringify(jsonRpcError(null, -32700, 'Parse error')), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const result = await processMcpMessage(message)
  return new Response(result.body ? JSON.stringify(result.body) : null, {
    status: result.status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      'Mcp-Protocol-Version': PROTOCOL_VERSION,
    },
  })
}

export { PROTOCOL_VERSION }
