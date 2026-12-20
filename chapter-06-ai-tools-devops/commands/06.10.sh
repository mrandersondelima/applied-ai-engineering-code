# Example commands from the book (section 6.10).
# Run step by step, adapting to your environment; this is not a ready-made script to run all at once.

# --- 6.10.3 Infracost: cost at the moment of the change
infracost breakdown --path infra/ --format json --out-file base.json         # current state (main)
infracost diff --path infra/ --compare-to base.json --format json --out-file diff.json
infracost comment github --path diff.json --repo $REPO --pull-request $PR --github-token $TOKEN --behavior update
