# Example commands from the book (section 5.4).
# Run step by step, adapting to your environment; this is not a ready-made script to run all at once.

# --- 5.4.2 Installing and using the Antigravity CLI
# download the installer at antigravity.google/download (check the current command for your system)
cd my-project && agy   # opens interactive mode in the current folder

# --- 5.4.5 From idea to testable component: the complete flow
mkdir coffee-shop && cd coffee-shop && git init && npm init -y
npm i -D typescript vite vitest jsdom
mkdir -p src/components src/styles && git add -A && git commit -m "base"
git checkout -b feat/product-card

# --- 5.4.8 CLI in automation and CI
# illustrative example (check the options in your version)
git diff origin/main... | agy -p "Review this front-end diff: accessibility, security, and missing tests. Answer in a short list."
