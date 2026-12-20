# Example commands from the book (section 4.1).
# Run step by step, adapting to your environment; this is not a ready-made script to run all at once.

# --- 4.1.7 Setting up the project
mkdir agents && cd agents
npm init -y && npm pkg set type=module
npm install zod tsx @anthropic-ai/sdk
mkdir src test
