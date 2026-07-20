import assert from 'node:assert/strict'
import test from 'node:test'
import { processMcpMessage, PROTOCOL_VERSION } from './mcp.js'

test('initialises the Transition Companion MCP server', async () => {
  const response = await processMcpMessage({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} })
  assert.equal(response.status, 200)
  assert.equal(response.body.result.protocolVersion, PROTOCOL_VERSION)
  assert.equal(response.body.result.serverInfo.name, 'transition-companion-tools')
})

test('lists deterministic read-only tools', async () => {
  const response = await processMcpMessage({ jsonrpc: '2.0', id: 2, method: 'tools/list' })
  assert.deepEqual(response.body.result.tools.map((tool) => tool.name), [
    'navigate_app',
    'find_official_service',
    'start_support_conversation',
  ])
})

test('finds a verified official service and requires confirmation', async () => {
  const response = await processMcpMessage({
    jsonrpc: '2.0',
    id: 3,
    method: 'tools/call',
    params: { name: 'find_official_service', arguments: { query: 'my timetable', reason: 'The student needs a class schedule.' } },
  })
  const output = response.body.result.structuredContent
  assert.equal(output.kind, 'service')
  assert.equal(output.serviceName, 'Timetable Plus')
  assert.equal(output.requiresConfirmation, true)
  assert.match(output.url, /^https:\/\/ehall\.xjtlu\.edu\.cn\//)
})
