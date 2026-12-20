// src/findings.ts
export interface Finding {
  tool: 'trivy' | 'checkov' | 'gitleaks' | 'snyk';
  id: string;                    // CVE-..., CKV_AWS_..., gitleaks rule
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  resource: string;              // package@version, file:line, Terraform resource
  title: string;
  fix?: string;                  // fixed version, when one exists
}

export function fromTrivy(json: any): Finding[] {
  const out: Finding[] = [];
  for (const r of json.Results ?? []) {
    for (const v of r.Vulnerabilities ?? [])
      out.push({ tool: 'trivy', id: v.VulnerabilityID, severity: v.Severity, resource: `${v.PkgName}@${v.InstalledVersion} (${r.Target})`, title: v.Title ?? v.VulnerabilityID, fix: v.FixedVersion });
    for (const m of r.Misconfigurations ?? [])
      out.push({ tool: 'trivy', id: m.ID, severity: m.Severity, resource: r.Target, title: m.Title, fix: m.Resolution });
    for (const s of r.Secrets ?? [])
      out.push({ tool: 'trivy', id: s.RuleID, severity: s.Severity, resource: `${r.Target}:${s.StartLine}`, title: s.Title });
  }
  return out;
}

export function fromCheckov(json: any): Finding[] {
  const blocks = Array.isArray(json) ? json : [json];
  return blocks.flatMap(b => (b.results?.failed_checks ?? []).map((c: any) => ({
    tool: 'checkov' as const, id: c.check_id, severity: (c.severity ?? 'MEDIUM').toUpperCase() as Finding['severity'],
    resource: `${c.resource} (${c.file_path}:${c.file_line_range?.[0]})`, title: c.check_name, fix: c.guideline
  })));
}
