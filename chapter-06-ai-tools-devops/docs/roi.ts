// docs/roi.ts
export interface ROIAssumptions {
  incidentsPerMonth: number; avgInvestigationMinutesBefore: number; avgInvestigationMinutesAfter: number; peoplePerIncident: number;
  engineeringHourlyCost: number;            // total cost per hour (salary + overhead)
  monthlyCloudSavings: number;
  monthlyCopilotCost: number;             // infra + LLM + licenses
  buildCost: number;                      // hours × cost/hour (one time)
  months: number;                          // horizon
}

export function calculateROI(p: ROIAssumptions) {
  const hoursSavedPerMonth = (p.incidentsPerMonth * (p.avgInvestigationMinutesBefore - p.avgInvestigationMinutesAfter) * p.peoplePerIncident) / 60;
  const monthlyBenefit = hoursSavedPerMonth * p.engineeringHourlyCost + p.monthlyCloudSavings;
  const monthlyNet = monthlyBenefit - p.monthlyCopilotCost;
  const totalBenefit = monthlyBenefit * p.months, totalCost = p.buildCost + p.monthlyCopilotCost * p.months;
  return {
    hoursSavedPerMonth: +hoursSavedPerMonth.toFixed(1), monthlyBenefit: +monthlyBenefit.toFixed(0), monthlyNet: +monthlyNet.toFixed(0),
    roiPct: +(100 * (totalBenefit - totalCost) / totalCost).toFixed(0),
    paybackMonths: monthlyNet > 0 ? +(p.buildCost / monthlyNet).toFixed(1) : null
  };
}
