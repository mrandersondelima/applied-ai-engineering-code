# Example commands from the book (section 6.3).
# Run step by step, adapting to your environment; this is not a ready-made script to run all at once.

# --- 6.3.3 Pulumi and Helm: the same method in other tools
helm lint ./chart && helm template api ./chart -f values-prod.yaml | kubectl apply --dry-run=server -f -

# --- 6.3.4 plan and validate: what each one guarantees
terraform plan -out=plan.bin
terraform show -json plan.bin > plan.json
// src/planSummary.ts: deterministic summary of the plan

# --- 6.3.7 Drift: when reality diverges from the code
terraform plan -refresh-only -detailed-exitcode -input=false   # exit code: 0 no change, 1 error, 2 changes detected
