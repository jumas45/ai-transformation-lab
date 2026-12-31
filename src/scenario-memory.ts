import type {
  DecisionOption,
  MemoryTheme,
  MetricEffect,
  PlayableScenario,
  ScenarioRound,
} from "./scenario";

/**
 * What the executives remember in every scenario except Agents in Production,
 * which has its own in scenario-agentic-memory.ts. One row per stage from the
 * second on: the theme, what is said about a good record, and about a poor one.
 * Themes: O ownership, C controls, P staff trust, E evidence, T groundwork.
 * A line speaks of a pattern, because several earlier choices can lead to it.
 */
type Row = [theme: MemoryTheme, strength: string, gap: string];

const MEMORY: Record<string, Row[]> = {
  "saas-ai-scale": [
    ["E", "You committed small and said how we would know. I can fund the first workflows on that basis.", "You have asked for commitment before showing me a paying customer. The next one needs a name on it."],
    ["C", "Your limits held so far, so customers' security teams are asking easier questions.", "Two enterprise customers asked how we test releases. After the last few decisions I did not have a good answer."],
    ["P", "Support and sales think you will tell them the truth about their jobs. Use that.", "The support team found out about the last change from a customer. They have not forgotten."],
    ["O", "Each feature has someone who answers for it. The board will like that more than the forecast.", "I asked who owns the margin on the AI plan and got three names. The board will ask the same thing."],
    ["T", "The shared pieces you paid for early mean one platform is a realistic promise.", "Every product team built its own version while we hurried. You are asking me to merge five of them."],
  ],
  "financial-services-governance": [
    ["E", "You proved one thing before promising the next. I will take that record to the risk committee.", "So far I have been given ambition and no baseline. The dispute team will want to see one."],
    ["C", "The examiner read our file and asked for nothing more. That is because of how you started.", "The examiner has a list of models we never told them about. It is getting longer."],
    ["P", "Bankers say they were asked before they were changed. They will help you with this.", "Bankers think the redesign is a headcount exercise with better slides."],
    ["O", "Business lines sign for their own models now. That is the strongest page in the case.", "Compliance, risk and the business each believe one of the others approved this. I cannot present that."],
  ],
  "healthcare-clinical-adoption": [
    ["E", "You asked for proof on a small scale first. The clinical chiefs noticed, and so did I.", "I have paid for tools that nobody has measured on our own wards."],
    ["C", "Clinicians know who to call when an alert looks wrong. Keep building on that.", "A near miss last month had no clear route to report it. We were lucky."],
    ["P", "Nurses are bringing you ideas. That took years to earn at my last hospital.", "The nurses' council says it hears about AI only when it is already on the ward."],
    ["O", "Every pilot has a clinician who will stand up and defend it. That is how you ask for expansion.", "I asked which physician sponsors this and the room went quiet."],
  ],
  "manufacturing-intelligent-operations": [
    ["E", "One plant, one number, and it held. I can see the case for the next bet.", "Seven plants have sent me seven different savings. I do not believe any of them yet."],
    ["C", "You kept the plant network separate when it was tempting not to. That gives us room now.", "There are vendor connections into the plants that I learned about from an invoice."],
    ["P", "The night shift helped fix the last tool. They will help with this one.", "Technicians are switching the system off and writing the reason in pencil on the panel."],
    ["T", "The sensors and records you cleaned up are why a second plant is even possible.", "What works in plant two depends on one engineer's spreadsheet. I cannot copy that six times."],
  ],
  "government-responsible-services": [
    ["E", "You showed the committee staff a small result and what it cost. They remember that.", "We have announced improvements we cannot yet show in the wait times."],
    ["C", "Residents can ask why, and someone can answer. That is the standard I hoped for.", "A resident asked for the reason behind a decision and we could not give one."],
    ["P", "Caseworkers trust you enough to tell us when the tool is wrong.", "The union has asked for a meeting. Its first question is why it had to ask."],
    ["O", "Each service has a named official who will testify for it. That will matter in the hearing.", "If the committee asks who approved this, three departments will point at each other."],
    ["T", "Because the groundwork is ours, we can change suppliers and keep the service running.", "Our supplier knows the system better than we do. That is a weak place to negotiate from."],
  ],
  "retail-margin-growth": [
    ["E", "You tested in a few stores before asking for all of them. Do the same here and I will sign.", "Marketing and supply chain both claim the same margin point. You let them."],
    ["C", "We can explain our prices to a regulator today. Not every competitor can say so.", "A reporter compared two neighborhoods' prices. I would like to know what we would say."],
    ["P", "Store managers call you the one who took tasks away. They will try the next thing.", "Stores are ignoring the task list again. They were not asked last time either."],
    ["O", "Merchandising, stores and logistics have each signed for their part of the season.", "I asked who can stop the rollout in peak week. Nobody was sure."],
  ],
  "energy-resilient-operations": [
    ["E", "You backed one forecast and measured it against a bad week. That is a case I can file.", "Customers pay for this through their bills. I still cannot show them what they received."],
    ["C", "The dispatcher still has the last word, and it is written down. Protect that.", "We have software near the grid that no one formally approved. I found it, not you."],
    ["P", "Crews are teaching the tool what the manuals leave out. They offered.", "Field crews say the office trusts the screen more than the person at the pole."],
    ["T", "The asset records you repaired are the best evidence in the filing.", "The plan promises analytics on records we know are incomplete. The regulator knows it too."],
  ],
  "startup-ai-native-growth": [
    ["E", "You picked one promise and tested whether people would pay. Do that with the partners too.", "We keep saying yes before we know what yes costs. I have the bank statement open."],
    ["C", "A buyer's security review took two days. A year ago it would have ended the deal.", "The buyer sent 140 security questions. I can answer about 50."],
    ["O", "Investors asked who runs what, and everyone gave the same answer.", "The founders told an investor two different plans in the same week."],
    ["T", "We can roll back a bad release before most customers wake up. That is worth money.", "Our margin is thin because we rebuilt the same thing for every customer."],
  ],
  "shadow-ai-crisis": [
    ["E", "You have told us what we know and what we do not. That makes the next step easier to pay for.", "We made statements before we counted. Now I am asked to fund a cleanup of unknown size."],
    ["C", "People are bringing tools to us instead of hiding them. Give them somewhere safe to land.", "Usage went back underground after the last decision. I can see less than I could a month ago."],
    ["P", "Employees say the rules feel fair. That is the only reason they still talk to me.", "People are afraid to admit what they used. I would be too."],
    ["O", "Every department has someone who answers for its tools. That turns a crisis into a program.", "Everyone wants this fixed and nobody wants their name on it."],
  ],
  "cost-cutting-mandate": [
    ["E", "Your savings are in the ledger and not only on a slide. Bring me the next ones the same way.", "Two departments have counted the same people as savings. You accepted both numbers."],
    ["C", "When the automation slips, someone catches it. Keep that check while you cut.", "We removed the second pair of eyes and called it efficiency. Customers are finding the errors."],
    ["P", "People do not like the target, but they believe what you say about it.", "Our best claims handler resigned on Friday. She said she would rather leave than wait to be told."],
    ["O", "Each saving has an owner who will still be here next year. I can put that in front of investors.", "I promised investors a number. I need to know which of you is delivering it."],
  ],
  "innovation-first": [
    ["E", "You said what would make us stop, before we started. That is why I am still listening.", "I have funded ideas with no question attached. I would like to know what we learned."],
    ["C", "Teams know which tests need me and which do not. They move faster for it.", "A test reached real customers before anyone told me it existed."],
    ["P", "People believe discovery time is real, because you defended it.", "Teams were promised time to explore and got more meetings."],
    ["O", "Each experiment has one person who can say stop. Choosing between them will be cleaner.", "Every team thinks its idea already won. You will disappoint most of them."],
  ],
  "legacy-transformation": [
    ["E", "You started with a result people could check. The last program never did.", "The last program also began with a large promise. People here have long memories."],
    ["C", "The regions know what is shared and what is theirs. That line will save us later.", "Three regions have built around the boundary because nobody told them where it was."],
    ["P", "Staff who lived through the last three reorganizations are giving you a chance.", "People have seen this film. They are waiting for it to end."],
    ["O", "Owners have agreed to let go of systems they built. You earned that.", "Everyone supports retiring applications, except the ones they own."],
    ["T", "The shared services hold up under load. Units are choosing them without being told.", "We have a standard and nine exceptions. I maintain all ten."],
    ["E", "I can trace what we turned off to what we stopped paying. That is the proof.", "The report says 140 milestones. The invoice says nothing changed."],
  ],
  "silicon-horizon": [
    ["E", "Your first bet has a baseline the fab managers accept. I can fund from there.", "The pilots cannot tell me what they changed. I need that before the next tranche."],
    ["C", "Engineers reported the last problem within the hour. That is because the rules made sense.", "The first I heard of the last problem was from a supplier."],
    ["P", "Operators are asking when their line is next. That is not how these programs usually go.", "Engineers have started a list of what the tool gets wrong. They have not shown it to us."],
    ["O", "Each fab has someone who will answer for the plan. The board can see it is real.", "The business units each presented their own AI strategy last month. The board has noticed."],
  ],
  "professional-services-billable-hour": [
    ["E", "You told the partners what we would measure. Some of them have started measuring it.", "Partners have told clients things the numbers do not support yet."],
    ["C", "Client letters now say what we do with their documents. I wrote fewer of them this month.", "I have had to correct what we told clients about AI. Twice."],
    ["P", "Associates believe using the tools will not cost them their bonus. Do not make that untrue.", "Associates are hiding how quickly they finish. They think we will punish them for it."],
    ["O", "The practice heads will say the same thing if a client calls all of them.", "Two practice heads have quoted the same client different prices."],
    ["E", "The figure you gave me in spring still holds. Partners can vote on that.", "The number has changed each time I have seen it. Partners will ask which one is real."],
  ],
};

/** How a record changes what each kind of move does, whatever the stage. */
type Kind = "speed" | "foundation" | "balanced";
type Reactions = Record<"strength" | "gap", Partial<Record<Kind, MetricEffect[]>>>;

const REACTIONS: Record<MemoryTheme, Reactions> = {
  O: {
    strength: {
      speed: [{ metric: "leadershipAlignment", delta: 2 }],
      balanced: [{ metric: "deliveryMomentum", delta: 2 }],
    },
    gap: {
      speed: [{ metric: "leadershipAlignment", delta: -2 }, { metric: "transformationDebt", delta: 3 }],
      balanced: [{ metric: "leadershipAlignment", delta: -2 }],
      foundation: [{ metric: "leadershipAlignment", delta: 2 }, { metric: "deliveryMomentum", delta: -3 }],
    },
  },
  C: {
    strength: {
      speed: [{ metric: "riskExposure", delta: -4 }],
      balanced: [{ metric: "riskExposure", delta: -2 }],
    },
    gap: {
      speed: [{ metric: "riskExposure", delta: 4 }],
      balanced: [{ metric: "riskExposure", delta: 2 }],
      foundation: [{ metric: "governanceMaturity", delta: 3 }],
    },
  },
  P: {
    strength: {
      speed: [{ metric: "workforceTrust", delta: 2 }],
      balanced: [{ metric: "workforceTrust", delta: 2 }],
    },
    gap: {
      speed: [{ metric: "workforceTrust", delta: -3 }],
      balanced: [{ metric: "workforceTrust", delta: -2 }],
      foundation: [{ metric: "workforceTrust", delta: 2 }],
    },
  },
  E: {
    strength: {
      speed: [{ metric: "leadershipAlignment", delta: 2 }],
      balanced: [{ metric: "valueOutlook", delta: 3 }],
    },
    gap: {
      speed: [{ metric: "leadershipAlignment", delta: -3 }],
      balanced: [{ metric: "valueOutlook", delta: 2 }],
      foundation: [{ metric: "valueOutlook", delta: -2 }, { metric: "governanceMaturity", delta: 2 }],
    },
  },
  T: {
    strength: {
      speed: [{ metric: "transformationDebt", delta: -3 }],
      balanced: [{ metric: "deliveryMomentum", delta: 3 }],
      foundation: [{ metric: "technicalResilience", delta: 2 }],
    },
    gap: {
      speed: [{ metric: "technicalResilience", delta: -3 }],
      balanced: [{ metric: "transformationDebt", delta: 2 }],
      foundation: [{ metric: "technicalResilience", delta: 3 }, { metric: "deliveryMomentum", delta: -2 }],
    },
  },
};

type Marks = NonNullable<DecisionOption["marks"]>;

/** What each generated move leaves behind, by the last word of its option id. */
const MOVE_MARKS: Record<string, Marks> = {
  bounded: { E: 1, P: 1 },
  foundation: { C: 1, O: 1, T: 1 },
  scale: { C: -1, E: -1, P: -1, T: -1 },
  recalibrate: { E: 1, C: -1 },
  pause: { C: 1, T: 1 },
  push: { C: -1, E: -1, P: -1, O: -1 },
  accelerate: { C: -1, E: -1, O: -1, P: -1 },
  partner: { O: -1, T: -1, P: -1 },
  redirect: { O: 1, P: 1 },
  // The team saw somebody go and ask for the time they needed.
  ask: { P: 1 },
};

/** The hand-written options, read one by one. */
const AUTHORED_MARKS: Record<string, Marks> = {
  "focused-fab-pilot": { E: 1, P: 1 },
  "enterprise-ai-office": { O: 1, C: 1 },
  "rapid-portfolio-launch": { E: -1, O: -1, C: -1 },
  "fund-data-foundation": { C: 1, E: 1 },
  "scale-predictive-maintenance": { E: 1, P: 1 },
  "broad-copilot-rollout": { E: -1, C: -1 },
  "transparent-root-cause": { C: 1, P: 1 },
  "contain-and-continue": { C: -1, P: -1, O: -1 },
  "pause-all-ai": { C: 1, P: -1 },
  "role-redesign": { P: 1, O: 1 },
  "automate-through-resistance": { P: -1, O: -1 },
  "voluntary-champions": { P: 1 },
  "balanced-scale-plan": { E: 1, O: 1 },
  "growth-first-plan": { E: -1, C: -1 },
  "governance-first-plan": { C: 1 },
  "capacity-value-squad": { E: 1 },
  "capacity-platform-team": { O: 1, C: 1 },
  "capacity-distributed-pilots": { E: -1, O: -1 },
  "supplier-guardrailed-partnership": { C: 1, E: 1 },
  "supplier-build-internal": { O: 1, P: 1 },
  "supplier-rapid-enterprise-deal": { C: -1, O: -1 },
  "ip-transparent-containment": { C: 1, P: 1 },
  "ip-quiet-remediation": { C: -1, P: -1, O: -1 },
  "ip-ban-external-tools": { C: 1, P: -1 },
  "manager-operating-model": { P: 1, O: 1 },
  "manager-bypass-layer": { P: -1, O: -1 },
  "manager-coaching-network": { P: 1 },
  "downturn-protect-value-core": { E: 1, O: 1 },
  "downturn-automation-sprint": { P: -1, C: -1 },
  "downturn-freeze-investment": { E: -1 },
  "bh-purpose-margin": { E: 1, P: -1 },
  "bh-purpose-newwork": { O: 1, P: 1 },
  "bh-purpose-defer": { O: -1, E: -1, C: -1 },
  "bh-practice-willing": { P: 1, E: 1 },
  "bh-practice-corporate-deal": { E: -1, C: -1, O: -1 },
  "bh-practice-platform": { C: 1, O: 1 },
  "bh-conf-disclose": { C: 1, P: 1 },
  "bh-conf-contain": { C: -1, P: -1, O: -1 },
  "bh-conf-freeze": { C: 1, P: -1 },
  "bh-comp-outcome": { P: 1, E: 1, O: 1 },
  "bh-comp-credit": { P: 1, E: -1 },
  "bh-comp-hold": { P: -1, O: -1 },
  "bh-price-match-all": { E: -1, O: -1 },
  "bh-price-where-ready": { E: 1, O: 1 },
  "bh-price-refuse": { O: 1 },
  "bh-vote-audited": { E: 1 },
  "bh-vote-extrapolate": { E: -1 },
  "bh-vote-conditional": { E: 1 },
  "bh-purpose-var-position": { O: 1, C: 1, E: 1 },
  "bh-purpose-var-reassure": { E: -1, C: -1, O: -1 },
  "bh-purpose-var-narrow": { E: 1, C: 1 },
  "bh-practice-dep-promote": { P: 1, O: 1 },
  "bh-practice-dep-hire": { P: -1, O: -1 },
  "bh-practice-dep-pause": { P: 1, C: 1 },
  "bh-conf-var-enterprise": { C: 1, P: 1 },
  "bh-conf-var-switch": { C: -1, P: -1, O: -1 },
  "bh-conf-var-negotiate": { C: 1, O: 1 },
  "bh-comp-letter-meet": { P: 1, O: 1 },
  "bh-comp-letter-consult": { P: 1 },
  "bh-comp-letter-firm": { P: -1, O: -1 },
  "bh-price-var-accept": { E: -1, O: -1 },
  "bh-price-var-counter": { E: 1, O: 1 },
  "bh-price-var-decline": { O: 1 },
  "bh-vote-press-audited": { E: 1 },
  "bh-vote-press-match": { E: -1 },
  "bh-vote-press-decline": { O: 1 },
};

const AUTHORED_FAST = /speed/;
export function kindOf(option: DecisionOption): Kind {
  if (option.tags.some((tag) => AUTHORED_FAST.test(tag))) return "speed";
  return option.tags.includes("foundation") ? "foundation" : "balanced";
}

function marksFor(option: DecisionOption): Marks {
  const marks =
    AUTHORED_MARKS[option.id] ?? MOVE_MARKS[option.id.split("-").pop() ?? ""];
  if (!marks) throw new Error(`No memory marks for option ${option.id}.`);
  return marks;
}

function remember(round: ScenarioRound, row: Row | undefined): ScenarioRound {
  const marked = {
    ...round,
    options: round.options.map((option) => ({
      ...option,
      marks: marksFor(option),
    })),
  };
  return row ? withRecall(marked, row) : marked;
}

/** Makes a question whose options are already marked react to earlier ones. */
export function withRecall(
  round: ScenarioRound,
  [theme, strength, gap]: Row,
): ScenarioRound {
  const reaction = (note: string, kind: "strength" | "gap") => ({
    note,
    changes: Object.fromEntries(
      round.options.map((option) => [option.id, REACTIONS[theme][kind][kindOf(option)] ?? []]),
    ),
  });
  return {
    ...round,
    recall: {
      theme,
      strength: reaction(strength, "strength"),
      gap: reaction(gap, "gap"),
    },
  };
}

/** Adds marks to every option and a memory to every stage after the first. */
export function withMemory(scenario: PlayableScenario): PlayableScenario {
  const rows = MEMORY[scenario.id];
  return {
    ...scenario,
    rounds: scenario.rounds.map((round, i) => remember(round, rows[i - 1])),
    roundVariants: Object.fromEntries(
      scenario.stages.map((stage, i) => [
        stage.id,
        (scenario.roundVariants[stage.id] ?? []).map((round) => remember(round, rows[i - 1])),
      ]),
    ),
  };
}
