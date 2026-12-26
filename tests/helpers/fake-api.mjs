// A stand-in for the Messages API, so that `claude plugin eval` can be tried without a model and without cost.
// It checks what the harness does: which plugins load, whether scaffolds, sandbox and graders work.
//
//   node tests/helpers/fake-api.mjs [port] [steps.json]     prints the variables to export, runs until stopped
import fs from 'node:fs';
import http from 'node:http';
import { pathToFileURL } from 'node:url';

/** `steps` are tool calls ({ name, input }) for the main session, one per turn; then it answers `reply`. */
export function startFakeApi({ steps = [], reply = 'FAKE REPLY', port = 0 } = {}) {
  const requests = [];
  let id = 0;
  const server = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => { raw += c; }).on('end', () => {
      const json = (o) => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(o)); };
      if (!req.url.startsWith('/v1/messages')) return json({});
      if (req.url.includes('count_tokens')) return json({ input_tokens: 1 });
      const body = JSON.parse(raw || '{}');
      requests.push(body);
      const turn = JSON.stringify(body.messages ?? []).split('"tool_result"').length - 1;
      const step = (body.tools ?? []).some((t) => t.name === 'Agent') ? steps[turn] : undefined;
      const message = { id: `msg_${id += 1}`, type: 'message', role: 'assistant', model: body.model, stop_reason: step ? 'tool_use' : 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } };
      const block = step ? { type: 'tool_use', id: `toolu_${id}`, name: step.name, input: step.input } : { type: 'text', text: reply };
      if (!body.stream) return json({ ...message, content: [block] });
      res.setHeader('content-type', 'text/event-stream');
      const send = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
      send('message_start', { message: { ...message, content: [], stop_reason: null } });
      send('content_block_start', { index: 0, content_block: step ? { ...block, input: {} } : { type: 'text', text: '' } });
      send('content_block_delta', { index: 0, delta: step ? { type: 'input_json_delta', partial_json: JSON.stringify(step.input) } : { type: 'text_delta', text: reply } });
      send('content_block_stop', { index: 0 });
      send('message_delta', { delta: { stop_reason: message.stop_reason }, usage: { output_tokens: 1 } });
      send('message_stop', {});
      return res.end();
    });
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => {
    const url = `http://127.0.0.1:${server.address().port}`;
    resolve({ url, requests, env: { ANTHROPIC_BASE_URL: url, ANTHROPIC_API_KEY: 'fake' }, close: () => new Promise((r) => { server.closeAllConnections(); server.close(r); }) });
  }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const api = await startFakeApi({
    port: Number(process.argv[2] ?? 43180),
    steps: process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3], 'utf8')) : [],
  });
  for (const [k, v] of Object.entries(api.env)) console.log(`export ${k}=${v}`);
}
