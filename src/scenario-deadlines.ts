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

/** How a scenario lets a player ask for a later date, and what comes back. */
export interface DateRequest {
  title: string;
  summary: string;
  /** What is said when the date can move, in stage order. */
  movable: string[];
  /** What is said when it cannot, in stage order. */
  real: string[];
  /**
   * Extra goodwill from a yes. What a scenario's board counts changes what the
   * other choices are worth, and asking has to beat missing a date in silence.
   */
  yesGain?: number;
  /**
   * Extra staff trust lost to a no, because the team now has to rush. Used where
   * asking would be too safe. Below zero where a no would otherwise be worse
   * than missing the date in silence.
   */
  rushCost?: number;
}

/**
 * Asking whoever set a date to move it (ADR-0046). The title and
 * summary never say which kind of date it is. Only the evidence does. A
 * scenario without an entry does not offer the choice.
 */
export const DATE_REQUESTS: Record<string, DateRequest> = {
  "saas-ai-scale": {
    title: "Ask to move the date",
    summary:
      "Go back to whoever set the date, explain what more time would buy, and plan around the answer.",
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
  "financial-services-governance": {
    title: "Request an extension",
    summary:
      "Put the request in writing to whoever set the date, with what the extra time would fix, and plan around the reply.",
    rushCost: 8,
    movable: [
      "Communications agreed. The annual report can go out without the statement.",
      "The call center agreed. It had planned nothing around the promise.",
      "Internal audit agreed to wait for the complete version.",
      "The training team agreed to rebook. It had only picked the day the room was free.",
      "The chair agreed to move the case to the next meeting.",
    ],
    real: [
      "The supervisor said no. Without a reply in 30 days, it records a finding.",
      "The supplier said no. Its staff have already been released.",
      "The regulator said no. It samples the notices in 6 weeks, ready or not.",
      "There was nobody to ask. The competitor is already talking to your bankers.",
      "The board said no. The funding freeze follows this meeting.",
    ],
  },
  "healthcare-clinical-adoption": {
    title: "Ask whether the date can wait",
    summary:
      "Speak to whoever set the date, explain what more preparation means for patients and staff, and plan around the answer.",
    yesGain: 1,
    rushCost: 8,
    movable: [
      "The magazine agreed and will run one of its other stories.",
      "The vendor agreed to extend the discount, for the third time this year.",
      "The project board agreed to change the milestone.",
      "The forum organizers agreed. They had wanted a discussion, not an announcement.",
      "The finance director agreed to waive the rule.",
    ],
    real: [
      "There was nobody to ask. Winter starts in 6 weeks and the agencies are full.",
      "The physicians said no. They will cut clinic hours in 60 days.",
      "The answer was no. The overnight specialists leave both wards in 5 weeks.",
      "The union said no. The contract vote is in 4 weeks.",
      "The state said no. It decides in 30 days and accepts one submission.",
    ],
  },
  "manufacturing-intelligent-operations": {
    title: "Ask to reschedule",
    summary:
      "Go to whoever set the date with what the plants need to be ready, and set the work to the answer.",
    rushCost: 4,
    yesGain: 2,
    movable: [
      "Headquarters agreed. The quarterly review can go ahead without that slide.",
      "The supplier accepted a later order. The framework contract fixes its prices for a year.",
      "The project sponsor agreed to a new plan. Nobody had updated the old one since spring.",
      "The visitors agreed. They had asked to see the current process anyway.",
      "The program office agreed to set the date from what each plant needs.",
    ],
    real: [
      "The customer said no. Its review is in 6 weeks and the second source is ready.",
      "The plant manager said no. After this shutdown, the next is 11 months later.",
      "The insurer said no. Cover ends in 45 days unless vendor access changes.",
      "The 9 technicians said no. They leave at the end of next month.",
      "The tax office said no. The credit closes in 8 weeks.",
    ],
  },
  "government-responsible-services": {
    title: "Ask for a revised date",
    summary:
      "Write to whoever set the date, state what the public gains from more time, and plan around the reply.",
    rushCost: 2,
    movable: [
      "The minister's office agreed, as its letter had said it would.",
      "Communications agreed. The new logo can launch without the chatbot.",
      "The department agreed to move its own target.",
      "The consultant agreed to redraw the plan, and the union welcomed it.",
      "The clerk agreed and booked the slot in 9 weeks.",
      "The manager agreed. The template can follow when it is ready.",
    ],
    real: [
      "The court said no. The plan is due within 45 days.",
      "The mailing team said no. The 310,000 letters go out in 6 weeks.",
      "The legal team said no. The pilot's authority ends in 60 days.",
      "The federal office said no. Money not committed in 7 weeks is lost.",
      "The committee said no. It has already postponed the hearing once.",
      "The suppliers said no. Both contracts renew in 30 days on the old terms.",
    ],
  },
  "retail-margin-growth": {
    title: "Push back on the date",
    summary:
      "Ask whoever set the date for more time, show what it would save in stores, and plan around the answer.",
    yesGain: 2,
    movable: [
      "The organizers agreed. The offsite can open the discussion, and the decision can come later.",
      "The agency agreed to provide the team in spring instead.",
      "The pricing team agreed. Its date came from a demo, not from a customer.",
      "Head office agreed, which is what 6 of the 9 regional managers had asked for.",
      "The launch team agreed. No store or supplier was waiting for the date.",
    ],
    real: [
      "The suppliers said no. Next season's terms are fixed in 4 weeks.",
      "The buying team said no. It commits the $180M in 6 weeks.",
      "There was nobody to ask. The competitor starts matching prices next month.",
      "Store operations said no. Holiday hiring closes in 5 weeks.",
      "The systems team said no. After 7 weeks, nothing changes until the season ends.",
    ],
  },
  "energy-resilient-operations": {
    title: "Ask for more lead time",
    summary:
      "Take the reliability case to whoever set the date, and plan the crews around the answer.",
    yesGain: 4,
    movable: [
      "The innovation team agreed. The showcase accepts work in progress.",
      "The vendor agreed to wait. The date suited its own sales quarter.",
      "The scorecard owner agreed to move the date, as the security lead had wanted.",
      "The training team agreed. Dispatchers will train after storm season.",
      "The planning team agreed. Two rounds of review still follow the first draft.",
    ],
    real: [
      "There was nobody to ask. Storm season opens in 8 weeks.",
      "Grid control said no. The outage window closes in 6 weeks.",
      "The security agency said no. Every utility has the same 45 days.",
      "The 6 dispatchers said no. They retire in 10 weeks.",
      "The rate commission said no. The next cycle is 2 years away.",
    ],
  },
  "startup-ai-native-growth": {
    title: "Ask for a few more weeks",
    summary:
      "Be open with whoever set the date about what is not ready, and plan the runway around the answer.",
    yesGain: 2,
    movable: [
      "The launch site agreed. It posts new products every week.",
      "The adviser agreed. The target was the founders' own.",
      "The team agreed to wait. It only wanted the page because a competitor had one.",
      "The investor agreed to keep talking after the audit.",
      "The team agreed. The new website can launch before the new prices.",
    ],
    real: [
      "There was nobody to ask. The rival opens sales in 6 weeks.",
      "Both users said no. They decide when their pilots end in 5 weeks.",
      "The buyer said no. Its budget closes in 30 days and does not carry over.",
      "The investor said no. The term sheet expires in 3 weeks.",
      "The bank said no. It reviews the credit line in 6 weeks.",
    ],
  },
  "shadow-ai-crisis": {
    title: "Ask for time to check first",
    summary:
      "Contact whoever set the date, say what is still being checked, and plan around the answer.",
    yesGain: 1,
    rushCost: 8,
    movable: [
      "The communications lead agreed. No outlet had asked for a statement.",
      "The department head agreed to report progress instead.",
      "The supplier agreed to a later slot. It offers them every week.",
      "The CEO agreed. The party can go ahead without a promise about trust.",
      "The print team agreed to hold the posters.",
    ],
    real: [
      "The reporter said no. The story runs in 48 hours.",
      "The client said no. It wants confirmation in 10 days.",
      "Both business units said no. They will sign their own contracts in 3 weeks.",
      "The survey team said no. Every employee gets the results in 2 weeks.",
      "The CEO said no. Her budget closes in 4 weeks, and she leaves the role in 5.",
    ],
  },
  "cost-cutting-mandate": {
    title: "Challenge the date",
    summary:
      "Ask whoever set the date what it rests on, show what more time would save, and plan around the answer.",
    yesGain: 1,
    rushCost: 8,
    movable: [
      "Finance agreed. The CEO had said the principles matter more than the day.",
      "The reseller agreed. It had offered the same price last quarter.",
      "The automation team agreed. Only its own record was at stake.",
      "HR agreed to take the full quarter it was allowed.",
      "Finance agreed to keep the interim version short. The final report is 3 months later.",
    ],
    real: [
      "The CEO said no. Investors hear the plan in 3 weeks.",
      "The supplier said no. The contract renews for 3 years in 5 weeks.",
      "The landlord said no. The lease ends in 60 days.",
      "Finance said no. Final headcount is due in 4 weeks, with or without role designs.",
      "The CFO said no. Savings not booked by quarter end come out of next year's budgets.",
    ],
  },
  "innovation-first": {
    title: "Negotiate the date",
    summary:
      "Ask whoever set the date for room to finish the test, and plan the portfolio around the answer.",
    yesGain: 1,
    movable: [
      "The retreat organizers agreed. Last year's thesis was rewritten a month later anyway.",
      "The hackathon team agreed to take sketches instead of experiments.",
      "Legal agreed to a later date. The first one only filled a gap in the project plan.",
      "The program team agreed to a later start. The date had been picked by lottery.",
      "The directors agreed. They would rather have fewer, better options late.",
    ],
    real: [
      "The parent company said no. Uncommitted money goes back in 6 weeks.",
      "The university said no. It will offer its team to the competitor in 30 days.",
      "The customer said no. It has no later date for the test.",
      "Operations said no. The 5 specialists move in 5 weeks unless they are placed.",
      "The patent office said no. The response period ends in 60 days.",
    ],
  },
  "legacy-transformation": {
    title: "Renegotiate the date",
    summary:
      "Go back to whoever set the date with what the migration still needs, and plan around the answer.",
    yesGain: 3,
    rushCost: -3,
    movable: [
      "The program office agreed to start its reporting cycle later.",
      "The regional lead agreed. The date was about a promotion review, not the migration.",
      "The platform team agreed. No unit had scheduled work that needed it.",
      "The program office agreed. 4 of the 5 regions had already asked for longer.",
      "The partner agreed and will honor the discount later.",
      "The brand team agreed. The handbook can follow the new name.",
      "Finance agreed to wait for real savings.",
    ],
    real: [
      "The supplier said no. The support contract renews for 5 years in 8 weeks.",
      "The region said no. It launches its own order system in 6 weeks.",
      "The data center landlord said no. The lease ends in 90 days and cannot be extended.",
      "The new COO said no. The decision comes in 30 days.",
      "The license vendor said no. The price goes up 40% in 7 weeks.",
      "The acquired unit said no. It joins in 10 weeks and needs a platform then.",
      "Finance said no. The $15M comes out of budgets in 4 weeks.",
    ],
  },
  "silicon-horizon": {
    title: "Ask for a later date",
    summary:
      "Take the engineering case to whoever set the date, show what the extra weeks would protect, and plan around the answer.",
    yesGain: 3,
    movable: [
      "The CEO agreed. She will open the keynote with one of her other themes.",
      "The vendor accepted a later order. The date was about its year-end number, not yours.",
      "The safety lead agreed at once and moved the review to 60 days.",
      "The newsletter editor agreed. The roles can run in a later issue, once they are ready.",
      "The board secretary moved you to the following meeting, which has more room.",
    ],
    real: [
      "The customer said no. It reviews every supplier's technology plan in 5 weeks.",
      "The line manager said no. Tool time is allocated once and then fixed for 2 quarters.",
      "The inspector said no. The visit is in 30 days.",
      "Both sides of the contract said no. It is signed in 6 weeks.",
      "The board said no. It wants to approve capital before the forecast arrives.",
    ],
  },
  "professional-services-billable-hour": {
    title: "Ask for more time",
    summary:
      "Call whoever set the date, say what a better answer needs, and staff the work around what they tell you.",
    movable: [
      "The website team agreed. The AI page can be added after launch.",
      "The supplier agreed and extended the trial, as it had offered.",
      "The risk partner agreed to leave the file open, and the client was glad to hear it.",
      "The pay committee agreed to decide at its meeting in 10 weeks.",
      "The magazine agreed to leave you out of this issue. No client was waiting for it.",
      "The partner running the vote agreed. Only the layout was due, and the numbers can follow.",
    ],
    real: [
      "The 3 clients said no. They expect to hear the firm's position at the conference.",
      "The review team said no. The work starts in 5 weeks and is already staffed.",
      "The general counsel said no. The full account is due in 10 days.",
      "Payroll said no. The letters go out in 6 weeks and cannot be changed afterwards.",
      "Both clients said no. They choose a firm at the end of the quarter.",
      "The managing partner said no. The papers go out in 3 weeks and cannot be amended.",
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
