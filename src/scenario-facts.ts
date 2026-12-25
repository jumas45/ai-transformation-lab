/**
 * Simulated evidence for the generated questions. Every figure is invented for
 * the exercise; none describes a real organization. Stage rows hold the upside
 * and the exposure, in stage order. Pressure rows line up with the four
 * additional question profiles: evidence, external shift, capacity, ownership.
 */
export const STAGE_FACTS: Record<string, [string, string][]> = {
  "saas-ai-scale": [
    ["38 of the last 60 lost deals cited a missing AI capability, but only 2 workflows drew repeat requests.", "The roadmap lists 14 AI features; 3 have a named customer willing to pay."],
    ["Ticket summarization saved design partners 6 minutes per case across 4,100 weekly cases.", "Inference already takes 9 points of gross margin on the heaviest 10% of accounts."],
    ["An offline test of 500 real prompts passes 91% of the time against a 97% release bar.", "Two test runs returned one tenant's field names inside another tenant's answer."],
    ["Support handles 2,300 tickets a week and agents already accept AI drafts on 40% of them.", "Sales is paid on seats while the AI plan is priced on usage, and 7 of 30 reps have sold it."],
    ["The plan projects $11M new annual revenue with 22% of current customers adopting.", "At measured usage, 1 in 5 adopting accounts would cost more to serve than they pay."],
    ["Three product teams have built 3 separate evaluation harnesses and 2 prompt stores.", "A model upgrade last quarter broke 1 product silently for 9 days."],
  ],
  "financial-services-governance": [
    ["Service teams estimate AI could cut 18% of 1.2 million annual call minutes.", "The model inventory lists 64 models; an internal sweep found 23 more in use."],
    ["Dispute intake takes 11 days and 60% of the delay is manual document matching.", "Past manual decisions show a 7-point approval gap between two customer segments."],
    ["Independent validation clears 4 models a month and 19 are waiting.", "A sample of 200 adverse-action notices found 31 reasons that could not be traced to the model."],
    ["Bankers spend 9 hours a week on file notes that a drafting tool cut to 4 in trial.", "In the same trial, 1 in 6 staff pasted customer data into an unapproved tool."],
    ["The value case shows $27M over 3 years, with $9M already measured.", "A regulator review is due in 5 months and 12 findings from the last one remain open."],
  ],
  "healthcare-clinical-adoption": [
    ["Nurses spend 2.5 hours per shift on documentation and vacancy stands at 14%.", "No written rule says which AI outputs need clinician sign-off."],
    ["A note-drafting trial with 22 physicians cut after-hours charting by 31%.", "Reviewers found a clinically relevant omission in 3% of 900 drafted notes."],
    ["A sepsis alert caught 8 cases earlier in 6 months on 2 wards.", "It fired 410 times, and staff dismissed 72% of alerts without opening them."],
    ["46 clinicians volunteered to co-design workflows.", "In a survey of 600, 58% doubt they can override a tool without being blamed."],
    ["Modeled capacity gain is 4,200 clinic visits a year.", "Performance has been checked at 1 of 5 sites, which serves a younger population."],
  ],
  "manufacturing-intelligent-operations": [
    ["Unplanned downtime costs $19M a year across 7 plants.", "The plants define downtime 4 different ways."],
    ["2 bottleneck lines cause 41% of lost hours and have 3 years of sensor history.", "23% of those sensor readings are missing or stuck at one value."],
    ["A vision model cut escaped defects by 26% on one line.", "Its server sits on the plant control network with a vendor remote login always open."],
    ["Technicians with 25 or more years close faults 40% faster than newer staff.", "31% of them retire within 4 years and most fixes are not written down."],
    ["The first plant returned $2.1M against a $1.4M cost.", "Only 2 of the other 6 plants meet the same data and staffing conditions."],
  ],
  "government-responsible-services": [
    ["The permit backlog stands at 48,000 cases with a 74-day average wait.", "3 departments already use AI to rank cases and none has published how."],
    ["Benefit renewal questions make up 35% of 900,000 yearly calls.", "19% of the affected residents have no reliable internet access."],
    ["A pilot triage tool agreed with caseworkers on 93% of 2,000 files.", "Of the 7% that differed, no resident was told or offered an appeal."],
    ["Caseworkers could shift 12,000 hours a year to complex cases.", "New staff approve the suggested outcome in under 40 seconds on average."],
    ["The oversight committee will review a claimed $14M saving.", "Only $3M is traceable to closed positions or cancelled contracts."],
    ["5 AI contracts renew within 18 months, worth $22M.", "2 give the vendor ownership of the evaluation data."],
  ],
  "retail-margin-growth": [
    ["A 1-point margin gain is worth $31M.", "17 AI experiments are running and 4 have a finance-approved baseline."],
    ["Demand forecasting could cut $40M of seasonal markdowns.", "Forecast error doubles for new items, which are 30% of peak sales."],
    ["Automated pricing lifted margin 1.8% in 50 test stores.", "Prices for the same basket differed by up to 12% between nearby neighborhoods."],
    ["Store managers spend 11 hours a week building task lists.", "Associates ignored 46% of system recommendations in the last trial."],
    ["Peak season starts in 14 weeks and carries 38% of annual profit.", "The replenishment system has never been load-tested above 60% of peak volume."],
  ],
  "energy-resilient-operations": [
    ["Better load forecasting could avoid $16M of reserve purchases a year.", "No policy says whether a model may act on the grid without a dispatcher."],
    ["Asset-health scoring flagged 9 of the last 11 transformer failures in backtest.", "Inspection records are incomplete for 34% of field assets."],
    ["A switching assistant shortened restoration planning from 45 to 12 minutes in drills.", "A red team reached its data feed through a contractor laptop."],
    ["28% of dispatchers are eligible to retire within 3 years.", "In a drill with the tool offline, 4 of 10 crews missed a manual step."],
    ["The rate filing asks for $85M for reliability and analytics.", "The regulator disallowed $20M last cycle for unproven customer benefit."],
  ],
  "startup-ai-native-growth": [
    ["Cash covers 16 months at current burn and 3 segments show interest.", "Each segment needs a different integration costing 2 engineer-quarters."],
    ["6 design partners renewed pilots and 2 use the product daily.", "55% of last quarter's engineering time went to one partner's custom requests."],
    ["An enterprise buyer worth $600K a year requires an audit trail and evaluation report.", "The product has no rollback for a bad model release, and 1 incident reached customers."],
    ["A term sheet offers $18M if revenue triples in a year.", "Gross margin is 41% and falls as usage grows."],
    ["Revenue reached $3.4M annualized, up 2.6 times.", "Cost to serve the largest customer exceeds its contract by 15%."],
  ],
  "shadow-ai-crisis": [
    ["A network scan found 212 AI tools in use by 3,900 of 8,000 employees.", "A client's contract data appeared in a consumer chatbot history, and the story may leak."],
    ["12 workflows account for 70% of the usage, many in proposal and support work.", "31 of the tools keep submitted data for training by default."],
    ["An approved gateway could be live in 6 weeks for the 12 main workflows.", "The current approval process takes 90 days, which is why people went around it."],
    ["Only 40 employees have self-reported since the discovery.", "2 managers were disciplined publicly last month and reporting fell by half."],
    ["The CEO will fund a program while the board is paying attention.", "A similar push 2 years ago lost its budget after 3 quarters."],
  ],
  "cost-cutting-mandate": [
    ["The target is $60M of savings in 18 months.", "Departments have proposed headcount cuts for 800 roles with no process analysis."],
    ["Invoice and claims handling cost $24M a year and are 65% rules-based.", "Two proposals count the same 110 people as savings."],
    ["Automation handled 72% of trial cases without a person.", "Errors in the other 28% reached customers twice as often as before."],
    ["Affected teams hold 15 years average tenure and most of the exception knowledge.", "Voluntary attrition rose from 9% to 17% after the target was announced."],
    ["$21M of savings is visible in the ledger so far.", "A further $26M rests on hours saved that have not left any budget."],
  ],
  "innovation-first": [
    ["Leadership has set aside $25M to build a customer advantage.", "Of 31 ideas submitted, 6 name a customer problem."],
    ["9 prototypes are running and 2 drew unprompted repeat use.", "None has a written stop date or success measure."],
    ["A sandbox let teams ship a test in 4 days instead of 30.", "One test emailed real customers from unreviewed generated text."],
    ["Teams promised 20% of their time for discovery.", "Actual time averaged 6% once operational escalations are counted."],
    ["3 experiments are asking for scale funding totaling $14M.", "The strongest has 400 users and no one has paid for it."],
  ],
  "legacy-transformation": [
    ["The estate has 640 applications and $90M of yearly run cost.", "The last modernization program spent $48M and retired 11 systems."],
    ["Order-to-cash touches 23 systems and causes 30% of customer complaints.", "3 regions have each started their own AI assistant for it."],
    ["A shared customer data layer would serve 14 planned use cases.", "The central platform team's request queue is already 7 months long."],
    ["Regional leads agree on the goal in 2 of 5 regions.", "Staff have been through 3 reorganizations in 4 years."],
    ["Retiring 60 applications would free $12M a year.", "Business owners have funded migration for only 9 of them."],
    ["Shared identity and evaluation services now serve 5 units.", "4 of 9 units still approve their own exceptions with no record."],
    ["The program reports 140 milestones complete.", "Run cost has fallen only $3M against a $15M commitment."],
  ],
};

export const PRESSURE_FACTS: Record<string, string[]> = {
  "saas-ai-scale": ["Inference cost per active account rose 34% in 2 quarters.", "4 of the last 10 renewals asked for audit logs and data-isolation evidence.", "The model provider gave 90 days' notice on a version used by 3 features.", "Customers use 2 of 11 released AI features weekly."],
  "financial-services-governance": ["Vendor-embedded models grew from 8 to 37 in a year.", "Synthetic-identity losses rose 52% over 2 quarters.", "A sample of 50 declines could explain only 36 at the individual level.", "3 core systems disagree on 6% of customer records."],
  "healthcare-clinical-adoption": ["Model accuracy at a second site fell from 0.86 to 0.74.", "Clinicians already receive 90 alerts per shift.", "2 vendors process patient data through subcontractors not named in contracts.", "Error rates were 1.8 times higher for patients needing an interpreter."],
  "manufacturing-intelligent-operations": ["Security logged 14 attempts to reach plant systems through vendor links.", "Recalibrated sensors changed readings by up to 9% on 2 lines.", "Lead time for a critical bearing moved from 3 weeks to 19.", "12 of 36 night-shift technician posts are vacant."],
  "government-responsible-services": ["New procurement rules require disclosure of models and subcontractors within 6 months.", "An ombudsman received 240 complaints with no appeal route.", "Accessibility testing failed on 11 of 25 service screens.", "A records request now covers 70,000 chatbot conversations."],
  "retail-margin-growth": ["A privacy regulator opened an inquiry into 2 competitors' pricing.", "Store staff turnover reached 68% a year.", "A top supplier stopped sharing inventory data for 40% of its items.", "Online returns driven by recommendations are up 8 points."],
  "energy-resilient-operations": ["Attackers probed a vendor's remote access 3 times last month.", "Two storms produced load patterns outside 10 years of training data.", "12 senior field specialists leave this year.", "A forecast missed peak demand by 11% during a heat wave."],
  "startup-ai-native-growth": ["Model prices fell 30% while contracted customer prices stayed fixed for 12 months.", "A 7-hour provider outage stopped the whole product.", "3 prospects paused contracts pending a security review.", "Custom requests now fill 60% of the roadmap."],
  "shadow-ai-crisis": ["38 new AI tools appeared on the network in 30 days.", "Legal found 3 services that claim rights over submitted data.", "Weekly usage rose 25% after the warning email.", "5 departments have written 5 different rules."],
  "cost-cutting-mandate": ["Finance could verify a baseline for 3 of 17 business cases.", "Exception queues grew 40% after the first automation.", "Shared workaround notes fell from 60 a month to 8.", "Usage charges ran 2.3 times the pilot estimate."],
  "innovation-first": ["Active pilots rose from 9 to 21 in a quarter.", "Trial sign-ups are up but only 4% return after 2 weeks.", "A low-risk copy test waited 6 weeks in the same queue as a credit decision model.", "5 specialists are split across 13 demos."],
  "legacy-transformation": ["Procurement found 3 overlapping identity and data platforms on order.", "The same address-quality fault was repaired by 4 teams.", "2 regions built incompatible integration patterns this quarter.", "Only 9 retirement dates have a funded owner."],
  "silicon-horizon": ["New export rules could cover 2 of 5 engineering sites within 90 days.", "A memory supplier cut the next quarter's allocation by 30%.", "A tool vendor integration exposed 140 process recipes to its support staff.", "6 of 9 production-AI roles have been open for over 5 months."],
  "professional-services-billable-hour": ["3 of the 10 largest clients asked for AI-related fee reductions of 10 to 20%.", "A client audit found draft work in a public tool on 2 engagements.", "Junior billable hours fell 14% on engagements using drafting tools.", "A competitor announced fixed-fee pricing for 2 core services."],
};
