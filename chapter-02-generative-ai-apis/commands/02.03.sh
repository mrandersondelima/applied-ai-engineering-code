# Example commands from the book (section 2.3).
# Run step by step, adapting to your environment; this is not a ready-made script to run all at once.

# --- 2.3.2 Setting up the project
mkdir ai-apis && cd ai-apis
npm init -y && npm pkg set type=module
npm install openai @anthropic-ai/sdk @google/genai @huggingface/inference dotenv
