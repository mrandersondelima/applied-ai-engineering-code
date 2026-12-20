# Example commands from the book (section 1.12).
# Run step by step, adapting to your environment; this is not a ready-made script to run all at once.

# --- 1.12.4 Project: your first RAG with JavaScript and Postgres
docker run -d --name pg-rag -e POSTGRES_PASSWORD=password -p 5432:5432 pgvector/pgvector:pg16
mkdir rag-js && cd rag-js && npm init -y
npm install pg openai dotenv
