# Example commands from the book (section 6.8).
# Run step by step, adapting to your environment; this is not a ready-made script to run all at once.

# --- 6.8.2 Running the scanners and reading the output
# Trivy: image, file system, and IaC configuration
trivy image --severity HIGH,CRITICAL --ignore-unfixed --format json -o trivy-img.json my-api:1.4.2
trivy fs --scanners vuln,secret,misconfig --format json -o trivy-fs.json .
trivy config --format json -o trivy-iac.json infra/

# Checkov: Terraform, Kubernetes, Dockerfile
checkov -d infra/ --framework terraform,kubernetes,dockerfile -o json > checkov.json

# Gitleaks: secrets in the code and in the history
gitleaks detect --source . --report-format json --report-path gitleaks.json

# Snyk (requires an account and a token in SNYK_TOKEN)
snyk test --json > snyk.json
snyk container test my-api:1.4.2 --json > snyk-container.json
