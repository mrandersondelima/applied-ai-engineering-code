// src/legal/vendor.ts
export interface VendorAssessment {
  name: string;
  noTrainingOnYourData: boolean;
  maxRetentionDays?: number;
  processingRegion?: string;
  subprocessorList: boolean;
  dataProcessingAgreement: boolean;
  incidentNotificationHours?: number;
  certifications: string[];
  ipIndemnity: boolean;
  deprecationNoticeDays?: number;
  auditRight: boolean;
}

export interface VendorResult { blocking: string[]; attention: string[] }

export function assessVendor(a: VendorAssessment, criteria = { incidentMaxHours: 72, deprecationMinDays: 180 }): VendorResult {
  const blocking: string[] = [], attention: string[] = [];
  if (!a.noTrainingOnYourData) blocking.push('Vendor may train on your data');
  if (!a.dataProcessingAgreement) blocking.push('No data processing agreement');
  if (a.maxRetentionDays === undefined) attention.push('Retention not specified');
  if (!a.processingRegion) attention.push('Processing region not stated (international transfer?)');
  if (!a.subprocessorList) attention.push('No subprocessor list');
  if (a.incidentNotificationHours === undefined) attention.push('Incident notification deadline not defined');
  else if (a.incidentNotificationHours > criteria.incidentMaxHours) attention.push(`Incident notification in ${a.incidentNotificationHours}h (desired maximum ${criteria.incidentMaxHours}h)`);
  if (a.certifications.length === 0) attention.push('No declared security certifications');
  if (!a.ipIndemnity) attention.push('No IP indemnification');
  if (a.deprecationNoticeDays === undefined || a.deprecationNoticeDays < criteria.deprecationMinDays) attention.push(`Deprecation notice shorter than ${criteria.deprecationMinDays} days or not defined`);
  if (!a.auditRight) attention.push('No audit right');
  return { blocking, attention };
}
