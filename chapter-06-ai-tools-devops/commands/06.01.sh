# Example commands from the book (section 6.1).
# Run step by step, adapting to your environment; this is not a ready-made script to run all at once.

# --- 6.1.2 Essential Linux command line
pwd; ls -la; cd /var/log            # where am I, list, navigate
grep -i "error" app.log | tail -n 20 # filter and see the last lines
journalctl -u my-service -n 100     # logs of a systemd service
curl -s -o /dev/null -w "%{http_code}\n" https://example.com/health
ps aux | grep node; top             # processes and usage
df -h; free -m                      # disk and memory
chmod 600 key.pem                   # permissions (owner reads and writes)

# --- 6.1.4 Containers and Docker
docker build -t my-api:1.0 .
docker run --rm -p 3000:3000 my-api:1.0

# --- 6.1.6 Infrastructure as Code (IaC) and Terraform
terraform init       # downloads providers
terraform fmt        # formats
terraform validate   # checks syntax and consistency
terraform plan       # shows what would change (changes nothing)
terraform apply      # applies
