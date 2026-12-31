/**
 * One dated window per generated stage, in stage order. The date is real: miss
 * it and something is lost, so careful options arrive too late to be free.
 * Every date and figure is invented for the exercise.
 */
export const STAGE_DEADLINES: Record<string, string[]> = {
  "saas-ai-scale": [
    "A rival announces its AI plan at a customer event in 5 weeks, and 9 large accounts will be in the room.",
    "2 design partners choose a supplier in 6 weeks and will not extend the trial.",
    "A customer worth $2.4M a year needs proof of tenant isolation in 30 days or it opens a new tender.",
    "The renewal season starts in 7 weeks and covers 44% of annual revenue.",
    "The board sets next year's budget in 4 weeks and will not reopen it until the following year.",
    "The current model version is switched off in 60 days, with or without a shared process.",
  ],
  "financial-services-governance": [
    "The supervisor wants a written AI position in 30 days, and silence will be recorded as a finding.",
    "The dispute-handling contract ends in 8 weeks and the supplier has already released its staff.",
    "The regulator samples adverse-action notices in 6 weeks, whatever state the inventory is in.",
    "2 branches lose a third of their bankers to a competitor in 60 days unless the work changes.",
    "The value case goes to the board in 3 weeks, ahead of a funding freeze.",
  ],
  "healthcare-clinical-adoption": [
    "The winter surge begins in 6 weeks and staffing agencies are already fully booked.",
    "22 physicians have given notice that they will cut clinic hours in 60 days over charting load.",
    "2 wards lose their overnight specialist cover in 5 weeks, which leaves the alert as the main safeguard.",
    "The nurse contract vote is in 4 weeks and documentation time is the first demand.",
    "The state decides on extra clinic funding in 30 days and accepts one submission.",
  ],
  "manufacturing-intelligent-operations": [
    "The largest customer reviews supplier performance in 6 weeks and has a second source ready.",
    "The next planned shutdown is in 5 weeks, and the following one is 11 months later.",
    "An insurer withdraws cyber cover for the plants in 45 days unless vendor access changes.",
    "9 senior technicians leave at the end of next month.",
    "A tax credit covering 30% of rollout cost closes in 8 weeks.",
  ],
  "government-responsible-services": [
    "A court has ordered a plan for the permit backlog within 45 days.",
    "Renewal letters go to 310,000 residents in 6 weeks, and last year's jammed the phones for a month.",
    "The triage pilot's legal authority ends in 60 days.",
    "Federal money for caseworker training lapses in 7 weeks if it is not committed.",
    "The oversight hearing is in 3 weeks and has been postponed once already.",
    "2 of the contracts renew automatically in 30 days on the old terms.",
  ],
  "retail-margin-growth": [
    "Next season's supplier terms are fixed in 4 weeks.",
    "The buying team commits $180M of seasonal stock in 6 weeks, with or without a better forecast.",
    "A competitor matches prices daily from next month and has named your top 200 items.",
    "Holiday hiring closes in 5 weeks and sets store hours for the season.",
    "Changes to store systems are frozen in 7 weeks until the season ends.",
  ],
  "energy-resilient-operations": [
    "Storm season opens in 8 weeks and forecasters expect it to be severe.",
    "The outage window for replacing 40 transformers closes in 6 weeks.",
    "The security agency has given utilities 45 days to close the exposure it published.",
    "6 dispatchers retire in 10 weeks and training a replacement takes 8.",
    "The rate case filing is due in 30 days and the next cycle is 2 years away.",
  ],
  "startup-ai-native-growth": [
    "A funded rival opens sales in the same segment in 6 weeks.",
    "The 2 daily users sign or leave when their pilots end in 5 weeks.",
    "The enterprise buyer closes its budget in 30 days and will not carry it over.",
    "The term sheet expires in 3 weeks.",
    "The bank reviews the credit line in 6 weeks using this quarter's margin.",
  ],
  "shadow-ai-crisis": [
    "A reporter has asked for comment and publishes in 48 hours.",
    "A client has given 10 days to confirm which tools have touched its data.",
    "2 business units will sign their own AI contracts in 3 weeks if nothing approved exists.",
    "Results of the staff survey go to every employee in 2 weeks.",
    "The CEO's sponsor budget closes in 4 weeks and she leaves the role in 5.",
  ],
  "cost-cutting-mandate": [
    "The CEO gives investors the savings plan in 3 weeks.",
    "The claims outsourcing contract renews for 3 years in 5 weeks.",
    "The call center lease ends in 60 days and the team has nowhere else to work.",
    "Department heads submit final headcount in 4 weeks, with or without role designs.",
    "Any savings not booked by quarter end, 5 weeks away, will be taken from next year's budgets.",
  ],
  "innovation-first": [
    "The $25M is returned to the parent company if it is uncommitted in 6 weeks.",
    "A university partner offers its team to a competitor in 30 days.",
    "A customer will host the first live test in 4 weeks and has no later date.",
    "The 5 specialists are reassigned to operations in 5 weeks unless they are placed.",
    "A competitor has filed for a patent close to the strongest experiment, and the response period ends in 60 days.",
  ],
  "legacy-transformation": [
    "The mainframe support contract renews for 5 years in 8 weeks.",
    "The biggest region launches its own order system in 6 weeks.",
    "A data center lease ends in 90 days and cannot be extended.",
    "The new COO decides in 30 days whether to keep the program.",
    "Licenses for 60 old applications renew in 7 weeks at a 40% increase.",
    "An acquired unit joins in 10 weeks and will bring its own platform unless one is offered.",
    "Finance removes the $15M commitment from budgets in 4 weeks, whether or not it has been saved.",
  ],
  "silicon-horizon": [
    "The largest chip customer reviews supplier technology plans in 5 weeks.",
    "Tool time on the busiest line is allocated in 4 weeks and fixed for the next 2 quarters.",
    "An export-control inspector arrives in 30 days and will ask how models reach process data.",
    "The next shift contract is signed in 6 weeks and sets job descriptions for 3 years.",
    "The board approves capital in 3 weeks, before a market forecast that is expected to be poor.",
  ],
  "professional-services-billable-hour": [
    "The firm's client conference is in 4 weeks and 3 managing clients have asked for its AI position.",
    "The next large document review starts in 5 weeks and is already staffed the old way.",
    "The client's general counsel wants a full account in 10 days.",
    "Bonus letters go out in 6 weeks and cannot be changed afterwards.",
    "Both clients choose a firm at the end of the quarter, 5 weeks away.",
    "Voting papers go to partners in 3 weeks and cannot be amended.",
  ],
};

/**
 * A second date per stage that sounds as pressing and is not. Each says, to a
 * player who reads it, who chose the date or what happens if it slips. Rushing
 * to meet one costs more than asking to move it.
 */
export const MOVABLE_DATES: Record<string, string[]> = {
  "saas-ai-scale": [
    "Marketing has booked an AI announcement in 5 weeks, and the same event runs again next quarter.",
    "Sales wants 2 workflows demonstrated in 4 weeks, though neither customer has set a buying date.",
    "The release calendar says 30 days. The team chose that date before the test results came in.",
    "The CEO asked for new job designs in 6 weeks to match an all-hands meeting.",
    "The investor deck is due in 4 weeks, and last year's AI slide was added a month later without comment.",
    "The platform group set a 60-day target to look decisive, and no product depends on it.",
  ],
  "financial-services-governance": [
    "The communications team wants an AI statement in 30 days for the annual report's back pages.",
    "An executive promised the call center a tool in 8 weeks, and the center says it has not planned around it.",
    "The project plan shows monitoring finished in 6 weeks. Internal audit has offered to wait for a complete version.",
    "Training is booked in 5 weeks because the room was free.",
    "The value case is on the agenda in 3 weeks, and the chair has said it can move to the next meeting.",
  ],
  "healthcare-clinical-adoption": [
    "The hospital magazine plans an AI feature in 6 weeks and has other stories ready.",
    "A vendor's discount ends in 30 days. It has been extended twice this year.",
    "The project board wants alerts live in 5 weeks so the milestone turns green.",
    "The staff forum is in 4 weeks, and organizers have asked for a discussion, not an announcement.",
    "The expansion plan is due in 30 days under an internal rule the finance director wrote and can waive.",
  ],
  "manufacturing-intelligent-operations": [
    "Headquarters wants all 7 plants signed up in 6 weeks to fit a slide in the quarterly review.",
    "A sensor supplier says prices rise in 5 weeks, but the framework contract fixes them for a year.",
    "The remote-access project is due in 45 days on a plan nobody has updated since spring.",
    "A works tour in 4 weeks prompted the request, and the visitors have asked to see the current process.",
    "The rollout date in 8 weeks came from dividing the plants by the quarters left in the year.",
  ],
  "government-responsible-services": [
    "The minister's office suggested 45 days, and its letter says a later date with a better plan is welcome.",
    "The chatbot launch is set for 6 weeks from now to match a logo change.",
    "The transparency page is due in 60 days by the department's own target, which has slipped before without penalty.",
    "A consultant's plan shows training complete in 7 weeks. The union has asked for longer.",
    "The committee clerk has offered a slot in 3 weeks or another in 9.",
    "The procurement template is due in 30 days so a manager can close an objective.",
  ],
  "retail-margin-growth": [
    "The strategy offsite is in 4 weeks, and the agenda still has 3 open sessions.",
    "The personalization agency wants a decision in 6 weeks to hold a team it says it can also provide in spring.",
    "The pricing team set a go-live in 30 days after seeing a demo.",
    "Regional managers were told 5 weeks, and 6 of 9 have asked for more time to prepare stores.",
    "A bonus target rewards launching in 7 weeks. No supplier or store depends on the date.",
  ],
  "energy-resilient-operations": [
    "The innovation team's showcase is in 8 weeks and accepts work in progress.",
    "The forecasting vendor asks for a signature in 6 weeks to meet its own sales quarter.",
    "An internal scorecard wants controls marked complete in 45 days. The security lead objects to the date.",
    "A press visit in 5 weeks prompted the training date, and dispatchers have asked to move it past storm season.",
    "The first draft of the investment plan is due in 30 days, two rounds of review before the filing.",
  ],
  "startup-ai-native-growth": [
    "A launch site promises more attention to products posted in 6 weeks, and posts them every week.",
    "The founders told an adviser they would sign 5 customers in 5 weeks.",
    "The team wants a safety page live in 30 days because a competitor has one.",
    "An investor asked for an answer in 3 weeks, then offered to keep talking after the audit.",
    "The pricing change is set for 6 weeks from now to line up with a new website.",
  ],
  "shadow-ai-crisis": [
    "The communications lead wants a statement in 48 hours, though no outlet has asked for one.",
    "A department head wants every tool sorted in 10 days so she can report it finished.",
    "The gateway supplier says onboarding slots close in 3 weeks. Its sales page offers slots every week.",
    "The CEO wants trust restored within 2 weeks, in time for a company party.",
    "The program name must be chosen in 4 weeks for printed posters.",
  ],
  "cost-cutting-mandate": [
    "The finance team chose a date 3 weeks out, and the CEO has said the principles matter more than the day.",
    "A software reseller's offer ends in 5 weeks. The same price was offered last quarter.",
    "The automation team wants to finish in 60 days to beat its own record.",
    "A steering group asked for new roles in 4 weeks, and HR has permission to take a quarter.",
    "The savings report is due in 5 weeks as an interim version, with the final one 3 months later.",
  ],
  "innovation-first": [
    "The leadership retreat is in 6 weeks, and last year's thesis was rewritten a month after it.",
    "A hackathon in 30 days wants experiments to show, and it accepts sketches.",
    "Legal was asked to sign off in 4 weeks because the project plan had a gap there.",
    "The discovery program starts in 5 weeks on a date picked by lottery between teams.",
    "The board pack closes in 60 days, and directors have asked to see fewer, better options even if late.",
  ],
  "legacy-transformation": [
    "The program office set 8 weeks for the thesis so it could start its reporting cycle.",
    "A regional lead wants to show progress in 6 weeks before a promotion review.",
    "The platform launch is planned in 90 days, and no unit has scheduled work that needs it.",
    "Decision rights are due in 30 days on a plan 4 of 5 regions have asked to extend.",
    "A migration partner offers a discount for signing in 7 weeks and confirmed it will honor it later.",
    "The standards handbook is due in 10 weeks to match a rebranding.",
    "The milestone report closes in 4 weeks, and finance has said it will wait for real savings.",
  ],
  "silicon-horizon": [
    "The CEO's keynote is in 5 weeks, and her team has two other themes prepared.",
    "The analytics vendor wants an order in 4 weeks to hit its year-end number.",
    "The incident review is due in 30 days by habit. The safety lead has asked for 60.",
    "The new roles are to be announced in 6 weeks so they fit the next newsletter.",
    "The board secretary has reserved 20 minutes in 3 weeks and says the following meeting has more room.",
  ],
  "professional-services-billable-hour": [
    "The new website goes live in 4 weeks and has space for an AI page that can be added later.",
    "A software trial ends in 5 weeks, and the supplier has already offered to extend it.",
    "The risk partner wants the file closed in 10 days before a vacation. The client has asked for care over speed.",
    "The pay committee meets in 6 weeks and again in 10, and either meeting can decide.",
    "A trade magazine is collecting fixed-fee examples for 5 weeks from now. No client has asked for one.",
    "The slides are due in 3 weeks for formatting, and numbers can change until the day of the vote.",
  ],
};

/**
 * What the person who set the date says when a player asks to move it, in stage
 * order. A scenario without rows does not offer the choice. On trial in one.
 */
export const DATE_REPLIES: Record<string, { movable: string[]; real: string[] }> = {
  "saas-ai-scale": {
    movable: [
      "Marketing agreed. The announcement moves to next quarter's event.",
      "Sales agreed. Neither customer had asked for a date, so the demonstrations can wait.",
      "The team agreed to set a new release date, now that the test results are in.",
      "The CEO agreed. The all-hands will cover how the new jobs are being designed instead.",
      "Investor relations agreed. The AI slide can follow a month later, as it did last year.",
      "The platform group agreed. No product was waiting on its 60-day target.",
    ],
    real: [
      "There was nobody to ask. The rival sets its own event date, and the 9 accounts will be there.",
      "Both design partners said no. They choose a supplier in 6 weeks.",
      "The customer said no. It wants proof in 30 days or the contract goes to tender.",
      "There was nobody to ask. Customers renew in 7 weeks whatever the plan says.",
      "The board said no. Next year's budget is set in 4 weeks.",
      "The model provider said no. The version is switched off in 60 days for every customer.",
    ],
  },
};

export interface StageDate {
  text: string;
  /** Nothing is lost if this date slips. */
  movable: boolean;
}

/**
 * Which kind of date a question carries. It turns with the scenario, stage and
 * question, so neither the question type nor its place gives it away.
 */
export function stageDate(
  scenarioId: string,
  stageIndex: number,
  questionIndex: number,
): StageDate {
  const offset = [...scenarioId].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const movable = (offset + stageIndex + questionIndex) % 2 === 0;
  const rows = movable ? MOVABLE_DATES : STAGE_DEADLINES;
  return { text: rows[scenarioId][stageIndex], movable };
}
