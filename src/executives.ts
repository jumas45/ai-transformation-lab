import type { DecisionRecord, GameMetrics } from "./engine";
import type { MemoryTheme, MetricKey } from "./scenario";

/**
 * Five invented people who sit across the table for a whole run. They are a
 * reading of the eight scores, never a score of their own (ADR-0041).
 */
export interface Executive {
  id: "chief" | "finance" | "security" | "people" | "technology";
  name: string;
  initials: string;
  title: string;
  cares: MetricKey[];
}

export const EXECUTIVES: Executive[] = [
  { id: "chief", name: "Maren Oduya", initials: "MO", title: "CEO", cares: ["leadershipAlignment", "deliveryMomentum"] },
  { id: "finance", name: "Tomas Reinholt", initials: "TR", title: "CFO", cares: ["valueOutlook"] },
  { id: "security", name: "Anika Sorrell", initials: "AS", title: "CISO", cares: ["riskExposure", "governanceMaturity"] },
  { id: "people", name: "Luis Farrow", initials: "LF", title: "CHRO", cares: ["workforceTrust"] },
  { id: "technology", name: "Wen Halloran", initials: "WH", title: "CIO", cares: ["technicalResilience", "transformationDebt"] },
];

type Titles = Partial<Record<Executive["id"], string>>;
const LOCAL_TITLES: Record<string, Titles> = {
  "professional-services-billable-hour": {
    chief: "Managing Partner",
    finance: "Finance Director",
    security: "General Counsel",
    people: "Head of People",
    technology: "IT Director",
  },
  "government-responsible-services": {
    chief: "Agency Director",
    finance: "Budget Director",
    security: "Chief Privacy Officer",
    people: "Head of Workforce",
  },
  "startup-ai-native-growth": {
    finance: "Head of Finance",
    security: "Head of Security",
    people: "Head of People",
    technology: "CTO",
  },
};

export const titleIn = (executive: Executive, scenarioId: string): string =>
  LOCAL_TITLES[scenarioId]?.[executive.id] ?? executive.title;

const SPEAKER: Record<MemoryTheme, Executive["id"]> = {
  O: "chief",
  E: "finance",
  C: "security",
  P: "people",
  T: "technology",
};

/** Whoever would remember a track record on this theme. */
export const speakerFor = (theme: MemoryTheme): Executive =>
  EXECUTIVES.find((executive) => executive.id === SPEAKER[theme])!;

const INVERSE: MetricKey[] = ["riskExposure", "transformationDebt"];
const health = (key: MetricKey, value: number) =>
  INVERSE.includes(key) ? 100 - value : value;

/** 0 to 100: the average health of the scores this person cares about. */
export function supportFrom(executive: Executive, metrics: GameMetrics): number {
  const total = executive.cares.reduce(
    (sum, key) => sum + health(key, metrics[key]),
    0,
  );
  return Math.round(total / executive.cares.length);
}

export function stanceFor(support: number): string {
  if (support >= 60) return "Backs you";
  if (support >= 45) return "Undecided";
  return "Has doubts";
}

/** Lines by score: when it got better, then when it got worse. */
const LINES: Record<MetricKey, [better: string[], worse: string[]]> = {
  leadershipAlignment: [
    [
      "The top team left that meeting wanting the same thing. That is rarer than you think.",
      "I can repeat that decision to the board in one sentence.",
      "Two people who usually argue both called to say they agree.",
    ],
    [
      "I spent an hour today explaining your decision to people who should have heard it first.",
      "Half my team thinks we agreed to something else.",
      "You are asking for support from people who feel overruled.",
    ],
  ],
  deliveryMomentum: [
    [
      "Good. I can finally point at something that is moving.",
      "The teams know what they are doing on Monday. Keep it that way.",
      "We have pace now. Tell me early if you need something cleared.",
    ],
    [
      "I understand the reasons. I still have to explain why nothing shipped.",
      "Every month like this one makes the next request harder to approve.",
      "Teams are waiting on us, and they have noticed.",
    ],
  ],
  valueOutlook: [
    [
      "I can see where that money comes back. Write the number down and we will both be held to it.",
      "This is the first line in the case I would defend in front of auditors.",
      "That helps. Now show me it stays in the budget.",
    ],
    [
      "I cannot find the return in this one, and I looked.",
      "You have moved the payoff further away. I need to know how far.",
      "That is a cost until you show me otherwise.",
    ],
  ],
  riskExposure: [
    [
      "That closes a door I have been worried about.",
      "I will sleep better, and I can say why if anyone asks.",
      "Less exposed than last month. I will take it.",
    ],
    [
      "You accepted that exposure for all of us. I want it in writing.",
      "If this goes wrong, the first question will be who knew. Now we all do.",
      "I am not blocking it. I am telling you what I expect to be called about.",
    ],
  ],
  governanceMaturity: [
    [
      "Now I know who approves, and so do they.",
      "That is a control people can follow without calling me.",
      "When someone asks how we decide, we have an answer.",
    ],
    [
      "We just made a rule optional. People will notice which one.",
      "I can no longer tell you who signed off on what.",
      "The exception you made will be quoted back to us.",
    ],
  ],
  workforceTrust: [
    [
      "People are talking about this in the open. That is a good sign.",
      "A team lead thanked me for asking first. It was your decision to ask.",
      "They still have questions, but they are asking us and not each other.",
    ],
    [
      "People heard this secondhand, and they filled in the rest themselves.",
      "The best ones update their résumés first. I am watching for that.",
      "They will do what you asked. They will not tell you when it fails.",
    ],
  ],
  technicalResilience: [
    [
      "If this breaks now, we can recover. Last month I would not have promised that.",
      "My team can support this without heroics.",
      "That fixes something we have been stepping around for years.",
    ],
    [
      "It works today. I cannot promise it works when someone is on vacation.",
      "We now depend on something I cannot repair.",
      "You are building on the part of the floor I asked you to avoid.",
    ],
  ],
  transformationDebt: [
    [
      "One less workaround to explain to new hires. Thank you.",
      "That cleanup will not make a headline, but every later project gets easier.",
      "We took something away for once. Do that again.",
    ],
    [
      "That is another temporary fix, and I am still running the last ten.",
      "Fine for now. Put a date on when we do it properly.",
      "Someone will have to untangle this, and it will be my team.",
    ],
  ],
};

export interface Reaction {
  executive: Executive;
  line: string;
  favorable: boolean;
}

/** The person most pleased by a decision and the person most troubled by it. */
export function reactionsTo(decision: DecisionRecord): Reaction[] {
  const change = (key: MetricKey) =>
    health(key, decision.afterMetrics[key]) - health(key, decision.beforeMetrics[key]);
  const felt = EXECUTIVES.map((executive) => {
    const key = [...executive.cares].sort(
      (a, b) => Math.abs(change(b)) - Math.abs(change(a)),
    )[0];
    return { executive, key, change: change(key) };
  }).sort((a, b) => b.change - a.change);

  const say = ({ executive, key, change: moved }: (typeof felt)[number]): Reaction => {
    const lines = LINES[key][moved > 0 ? 0 : 1];
    return {
      executive,
      favorable: moved > 0,
      line: lines[(decision.roundSequence - 1) % lines.length],
    };
  };

  return [felt[0], felt[felt.length - 1]]
    .filter((item, index) => (index === 0 ? item.change > 0 : item.change < 0))
    .map(say);
}
