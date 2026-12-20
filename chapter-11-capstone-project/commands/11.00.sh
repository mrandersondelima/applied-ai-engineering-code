# Example commands from the book (section 11.0).
# Run step by step, adapting to your environment; this is not a ready-made script to run all at once.

# --- 11.0.4 Repository structure (monorepo)
mkdir livebase && cd livebase
git init
npm init -y            # then edit package.json as above
mkdir -p packages/core/src packages/cli/src packages/api/src packages/mcp/src packages/agent/src docs/adr
npm install            # installs and links the workspaces

# --- 11.0.7 Containers and a local database
docker compose up -d db        # starts the database in the background
docker compose ps              # checks
docker compose logs db         # logs
docker compose down            # shuts down (the data stays in the volume)
