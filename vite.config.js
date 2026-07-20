import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { processDeepSeekRequest } from './server/deepseek.js'
import { processMcpMessage } from './server/mcp.js'

async function readJsonBody(request) {
  const chunks = []
  for await (const chunk of request) chunks.push(chunk)
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

function deepSeekLocalApi(apiKey) {
  return {
    name: 'deepseek-local-api',
    configureServer(server) {
      server.middlewares.use('/api/deepseek', async (request, response) => {
        if (request.method !== 'POST') {
          response.statusCode = 405
          response.setHeader('Allow', 'POST')
          response.setHeader('Content-Type', 'application/json')
          response.end(JSON.stringify({ error: 'Method not allowed.' }))
          return
        }

        try {
          const payload = await readJsonBody(request)
          const result = await processDeepSeekRequest(payload, apiKey)
          response.statusCode = result.status
          response.setHeader('Content-Type', 'application/json')
          response.setHeader('Cache-Control', 'no-store')
          response.end(JSON.stringify(result.body))
        } catch {
          response.statusCode = 400
          response.setHeader('Content-Type', 'application/json')
          response.end(JSON.stringify({ error: 'A valid JSON request is required.' }))
        }
      })
    },
  }
}

function mcpLocalApi() {
  return {
    name: 'transition-companion-mcp-local-api',
    configureServer(server) {
      server.middlewares.use('/api/mcp', async (request, response) => {
        if (request.method !== 'POST') {
          response.statusCode = 405
          response.setHeader('Allow', 'POST')
          response.end()
          return
        }

        try {
          const result = await processMcpMessage(await readJsonBody(request))
          response.statusCode = result.status
          response.setHeader('Content-Type', 'application/json')
          response.setHeader('Cache-Control', 'no-store')
          response.setHeader('Mcp-Protocol-Version', '2025-11-25')
          response.end(result.body ? JSON.stringify(result.body) : '')
        } catch {
          response.statusCode = 400
          response.setHeader('Content-Type', 'application/json')
          response.end(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }))
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), deepSeekLocalApi(env.DEEPSEEK_API_KEY), mcpLocalApi()],
  }
})
