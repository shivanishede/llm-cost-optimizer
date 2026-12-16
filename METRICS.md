# Metrics

## North Star Metric
**Qualified Leads Captured per Week** (users who save a report with >$1,000/mo in identified savings).
- *Why*: This is a lead-generation tool used a few times a year when teams audit their AI spend—Daily Active Users (DAU) is the wrong metric.

## 3 Input Metrics That Drive It
1. **Calculation Completion Rate**: % of visitors who click *Calculate My Savings* (target: ≥ 40%).
2. **AI Intake Success Rate**: % of plain-English descriptions that pass Zod validation without fallback (target: ≥ 90%).
3. **Report Save Rate**: % of high-savings users who enter their email to save/share the report (target: ≥ 20%).

## What We'd Instrument First
1. `intake_submitted` (manual vs. AI)
2. `calculation_completed` (with `totalMonthlySavings` bucket)
3. `report_saved` (lead captured)

## Pivot / Change-Direction Threshold
If **Calculation Completion Rate < 20%** or **Report Save Rate < 5%** after 500 visitors, the form is too complex or users don't trust the savings—we would simplify to a 2-field quick estimator and add live benchmark citations inline.
