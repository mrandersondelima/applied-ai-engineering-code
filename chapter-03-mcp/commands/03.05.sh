# Example commands from the book (section 3.5).
# Run step by step, adapting to your environment; this is not a ready-made script to run all at once.

# --- 3.5.2 First server (stdio)
mkdir calc && cd calc
npm init -y
npm pkg set type=module
npm install @modelcontextprotocol/server zod tsx
mkdir src

# --- 3.5.2 First server (stdio)
npx @modelcontextprotocol/inspector npx tsx src/index.ts

# --- 3.5.3 Serving over HTTP with Express
npm install @modelcontextprotocol/server @modelcontextprotocol/express @modelcontextprotocol/node express

# --- 3.5.3 Serving over HTTP with Express
curl -s -X POST http://127.0.0.1:3000/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
