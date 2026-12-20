# Example commands from the book (section 3.9).
# Run step by step, adapting to your environment; this is not a ready-made script to run all at once.

# --- 3.9.1 Environment prerequisites
mkdir helpdesk-mcp && cd helpdesk-mcp
npm init -y
npm pkg set type=module
npm install @modelcontextprotocol/server @modelcontextprotocol/client @modelcontextprotocol/express @modelcontextprotocol/node express zod tsx
mkdir -p src/tools src/services test web

# --- 3.9.5 Step 4: serve over HTTP with authentication and rate limiting
npx tsx src/http.ts &
curl -i -X POST http://127.0.0.1:3000/mcp -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
curl -s -X POST http://127.0.0.1:3000/mcp -H 'Authorization: Bearer token-ana' -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'

# --- 3.9.6 Step 5: automated tests
node --import tsx --test test/helpdesk.test.ts
