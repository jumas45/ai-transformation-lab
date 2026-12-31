import { DEFAULT_SCORING_WEIGHTS } from "./engine";
import type {
  GameMetrics,
  ScenarioDefinition,
  ScoringWeights,
  ThresholdGuidance,
} from "./engine";

export type MetricKey = keyof GameMetrics;

export interface MetricEffect {
  metric: MetricKey;
  delta: number;
}

export interface EvidenceItem {
  id: string;
  type: "brief" | "financial" | "risk" | "people" | "operations";
  title: string;
  summary: string;
  detail: string;
}

export interface DelayedEffect {
  afterRounds: number;
  label: string;
  effects: MetricEffect[];
}

export interface DecisionOption {
  id: string;
  title: string;
  summary: string;
  tradeoff: string;
  budgetCost: number;
  effects: MetricEffect[];
  delayedEffects?: DelayedEffect[];
  tags: string[];
  framework: string;
  coaching: string;
  action: string;
  /** What somebody says back. Shown only after the option is chosen. */
  reply?: string;
  /** What choosing this builds (+1) or weakens (-1), for later questions. */
  marks?: Partial<Record<MemoryTheme, 1 | -1>>;
}

/** Ownership, controls, people's trust, evidence, technical groundwork. */
export type MemoryTheme = "O" | "C" | "P" | "E" | "T";

export interface MemoryReaction {
  note: string;
  /** Extra effects keyed by option id. */
  changes: Record<string, MetricEffect[]>;
}

export interface ScenarioRound {
  id: string;
  sequence: number;
  title: string;
  decision: string;
  tension: string;
  stakeholder: string;
  briefing: string;
  evidence: EvidenceItem[];
  options: DecisionOption[];
  /**
   * An author's note on whether this question's date is real. Used to check the
   * scenario and never shown to a player.
   */
  deadline?: "real" | "movable";
  /** An author's note: the option id the evidence supports. Also never shown. */
  evidenceFavors?: string;
  /** How this question reacts to earlier choices, where a scenario opts in. */
  recall?: {
    theme: MemoryTheme;
    strength: MemoryReaction;
    gap: MemoryReaction;
    /** Set when the notes describe what others say, not the speaker's words. */
    reported?: true;
  };
  /** Set on the round as shown when an earlier choice changed it. */
  memory?: {
    kind: "strength" | "gap";
    theme: MemoryTheme;
    lead: string;
    note: string;
    cause: string;
    reported?: true;
  };
}

export interface ScenarioStage {
  id: string;
  title: string;
}

export interface PlayableScenario extends ScenarioDefinition {
  industry: string;
  summary: string;
  mandate: string;
  constraints: string[];
  stages: ScenarioStage[];
  rounds: ScenarioRound[];
  roundVariants: Record<string, ScenarioRound[]>;
  scoringWeights?: ScoringWeights;
  thresholdGuidance?: ThresholdGuidance;
}

const initialMetrics: GameMetrics = {
  valueOutlook: 48,
  deliveryMomentum: 42,
  workforceTrust: 50,
  riskExposure: 38,
  governanceMaturity: 34,
  technicalResilience: 46,
  leadershipAlignment: 52,
  transformationDebt: 28,
};

export const BLANK_BASE_SCENARIO_ID = "blank-canvas";

const neutralMetrics: GameMetrics = {
  valueOutlook: 50,
  deliveryMomentum: 50,
  workforceTrust: 50,
  riskExposure: 50,
  governanceMaturity: 50,
  technicalResilience: 50,
  leadershipAlignment: 50,
  transformationDebt: 50,
};

// The parent for scenarios authored from scratch. It exists so a blank design
// has something to inherit from without inheriting any authored content: every
// narrative field is empty and every number is a neutral platform default.
// Deliberately absent from `builtInScenarios` — it is not playable on its own.
export const blankBaseScenario: PlayableScenario = {
  id: BLANK_BASE_SCENARIO_ID,
  version: "1.0.0",
  title: "Blank canvas",
  industry: "",
  summary: "",
  mandate: "",
  constraints: [],
  maxTurns: 0,
  apPerTurn: 1,
  startingCapital: 25_000_000,
  startingMetrics: neutralMetrics,
  stages: [],
  rounds: [],
  roundVariants: {},
  scoringWeights: { ...DEFAULT_SCORING_WEIGHTS },
};

export const siliconHorizonScenario: PlayableScenario = {
  id: "silicon-horizon",
  version: "1.0.0",
  title: "Silicon Horizon",
  industry: "Semiconductor Manufacturing",
  summary:
    "A global semiconductor manufacturer must scale AI across fabs, engineering, and supply planning without compromising intellectual property or production resilience.",
  mandate:
    "Produce measurable value within 12 months while protecting operational continuity, export-controlled data, and workforce confidence.",
  constraints: [
    "Fragmented manufacturing data",
    "Specialized legacy systems",
    "Scarce AI and process-engineering talent",
    "Export-control sensitivity",
    "High cost of production disruption",
  ],
  stages: [
    { id: "ambition", title: "Set the transformation ambition" },
    { id: "scale", title: "Scale the first wins" },
    { id: "incident", title: "Respond to a model incident" },
    { id: "workforce", title: "Redesign work" },
    { id: "board-plan", title: "Defend the scale plan" },
  ],
  maxTurns: 5,
  apPerTurn: 1,
  startingCapital: 18_000_000,
  startingMetrics: initialMetrics,
  // What a fab's board counts. Production continuity and the platform it runs
  // on are the business; export-controlled data is the thing that can end it.
  // Executive consensus is a means and is discounted four points. Delivery
  // speed counts at par: discounting it left a repeated habit within a tenth of
  // a point of best play (ADR-0037).
  scoringWeights: {
    valueOutlook: 12.5,
    deliveryMomentum: 12.5,
    workforceTrust: 10.5,
    riskExposure: 18.5,
    governanceMaturity: 12.5,
    technicalResilience: 12.5,
    leadershipAlignment: 8.5,
    transformationDebt: 12.5,
  },
  rounds: [
    {
      id: "ambition",
      sequence: 1,
      title: "Set the transformation ambition",
      decision: "Choose the first portfolio and operating model.",
      tension: "Visible value versus foundational readiness",
      stakeholder: "CEO",
      briefing:
        "The board wants proof that AI can improve yield and engineering speed this year. Business units are already launching disconnected pilots.",
      evidence: [
        {
          id: "board-mandate",
          type: "brief",
          title: "Board mandate",
          summary: "Show measurable value inside 12 months.",
          detail:
            "The board supports a $18M envelope but expects clear ownership, quarterly value evidence, and no material increase in IP or production risk.",
        },
        {
          id: "portfolio-audit",
          type: "financial",
          title: "Pilot portfolio audit",
          summary: "Twenty-three pilots compete for the same specialists.",
          detail:
            "Only four pilots have named business owners. Duplicate vendor contracts and inconsistent data access reviews are slowing delivery.",
        },
      ],
      options: [
        {
          id: "focused-fab-pilot",
          title: "Focus on two fab value streams",
          summary:
            "Fund predictive maintenance and yield optimization with joint business and technology ownership.",
          tradeoff: "Faster evidence, but other functions wait.",
          budgetCost: 7_000_000,
          effects: [
            { metric: "valueOutlook", delta: 8 },
            { metric: "deliveryMomentum", delta: 7 },
            { metric: "leadershipAlignment", delta: 4 },
            { metric: "riskExposure", delta: 2 },
          ],
          delayedEffects: [
            {
              afterRounds: 1,
              label:
                "The two value streams publish a verified yield baseline.",
              effects: [
                { metric: "valueOutlook", delta: 4 },
                { metric: "leadershipAlignment", delta: 3 },
              ],
            },
          ],
          tags: ["balanced", "value", "focus"],
          framework: "Value realization and portfolio discipline",
          coaching:
            "Focused portfolios improve learning speed when business owners and outcome measures are explicit.",
          action: "Name value-stream owners and baseline yield and downtime measures.",
        },
        {
          id: "enterprise-ai-office",
          title: "Establish an enterprise AI office",
          summary:
            "Create shared governance, architecture, and intake before scaling the portfolio.",
          tradeoff: "Stronger control, with slower visible value.",
          budgetCost: 6_000_000,
          effects: [
            { metric: "governanceMaturity", delta: 10 },
            { metric: "leadershipAlignment", delta: 8 },
            { metric: "technicalResilience", delta: 4 },
            { metric: "deliveryMomentum", delta: -3 },
          ],
          delayedEffects: [
            {
              afterRounds: 2,
              label: "Shared standards reduce delivery friction.",
              effects: [
                { metric: "deliveryMomentum", delta: 5 },
                { metric: "transformationDebt", delta: -4 },
              ],
            },
          ],
          tags: ["foundation", "governance", "centralize"],
          framework: "AI governance and operating model",
          coaching:
            "Governance creates leverage when it enables delivery; an intake bottleneck can erase that value.",
          action: "Publish a lightweight intake path with decision rights and service levels.",
        },
        {
          id: "rapid-portfolio-launch",
          title: "Launch a broad enterprise portfolio",
          summary:
            "Fund ten visible pilots across manufacturing, engineering, sales, and corporate functions.",
          tradeoff: "High momentum and visibility, with execution and control debt.",
          budgetCost: 12_000_000,
          effects: [
            { metric: "valueOutlook", delta: 11 },
            { metric: "deliveryMomentum", delta: 10 },
            { metric: "riskExposure", delta: 11 },
            { metric: "transformationDebt", delta: 9 },
            { metric: "leadershipAlignment", delta: -4 },
          ],
          delayedEffects: [
            {
              afterRounds: 1,
              label:
                "Several of the ten pilots produce numbers worth showing.",
              effects: [
                { metric: "valueOutlook", delta: 9 },
                { metric: "deliveryMomentum", delta: 5 },
              ],
            },
            {
              afterRounds: 2,
              label:
                "Ten pilots' worth of duplicated tooling comes due at once.",
              effects: [
                { metric: "transformationDebt", delta: 5 },
                { metric: "technicalResilience", delta: -3 },
              ],
            },
          ],
          tags: ["speed", "growth", "risk"],
          framework: "Portfolio prioritization",
          coaching:
            "A broad portfolio can create enthusiasm, but scarce specialists and unclear ownership make value fragile.",
          action: "Stop or consolidate pilots that lack an owner, baseline, or data path.",
        },
      ],
    },
    {
      id: "scale",
      sequence: 2,
      title: "Scale the first wins",
      decision: "Allocate the next tranche of funding.",
      tension: "Portfolio breadth versus execution focus",
      stakeholder: "CFO",
      briefing:
        "Early demonstrations are promising. The CFO wants a defensible funding choice while manufacturing leaders demand faster deployment.",
      evidence: [
        {
          id: "data-readiness",
          type: "operations",
          title: "Fab data readiness review",
          summary: "Critical equipment data is inconsistent across sites.",
          detail:
            "Three fabs use different asset identifiers, maintenance taxonomies, and historian retention policies. Model portability is currently low.",
        },
        {
          id: "business-case",
          type: "financial",
          title: "Value office estimate",
          summary: "One avoided hour of critical-tool downtime is worth up to $1.8M.",
          detail:
            "Predictive maintenance has the clearest near-term value, but confidence depends on harmonized maintenance history and operator adoption.",
        },
      ],
      options: [
        {
          id: "fund-data-foundation",
          title: "Fund the manufacturing data foundation",
          summary:
            "Standardize asset data, access controls, and quality monitoring across three fabs.",
          tradeoff: "Near-term delivery slows before scale becomes repeatable.",
          budgetCost: 10_000_000,
          effects: [
            { metric: "technicalResilience", delta: 11 },
            { metric: "governanceMaturity", delta: 6 },
            { metric: "deliveryMomentum", delta: -3 },
            { metric: "transformationDebt", delta: -6 },
          ],
          delayedEffects: [
            {
              afterRounds: 2,
              label: "Reusable fab data products accelerate new use cases.",
              effects: [
                { metric: "valueOutlook", delta: 9 },
                { metric: "deliveryMomentum", delta: 8 },
              ],
            },
          ],
          tags: ["foundation", "data", "resilience"],
          framework: "Data and technical readiness",
          coaching:
            "Data foundations create option value when they are tied to specific high-value use cases.",
          action: "Create an asset-data product with a named owner and adoption measures.",
        },
        {
          id: "scale-predictive-maintenance",
          title: "Scale predictive maintenance",
          summary:
            "Deploy the strongest pilot to critical tools in two additional fabs.",
          tradeoff: "Strong value signal, but portability risk remains.",
          budgetCost: 11_000_000,
          effects: [
            { metric: "valueOutlook", delta: 12 },
            { metric: "deliveryMomentum", delta: 8 },
            { metric: "riskExposure", delta: 7 },
            { metric: "transformationDebt", delta: 5 },
          ],
          delayedEffects: [
            {
              afterRounds: 1,
              label:
                "Two more fabs report reduced unplanned downtime.",
              effects: [
                { metric: "valueOutlook", delta: 8 },
                { metric: "deliveryMomentum", delta: 4 },
              ],
            },
            {
              afterRounds: 2,
              label:
                "Each tool family needs its model rebuilt to transfer.",
              effects: [
                { metric: "transformationDebt", delta: 5 },
                { metric: "technicalResilience", delta: -2 },
              ],
            },
          ],
          tags: ["value", "speed", "operations"],
          framework: "Value realization",
          coaching:
            "Scaling a proven use case is attractive, but local data differences can turn replication into custom integration.",
          action: "Gate each fab launch on data quality, operator readiness, and rollback tests.",
        },
        {
          id: "broad-copilot-rollout",
          title: "Roll out engineering copilots",
          summary:
            "Give design and process engineers approved assistants with curated knowledge access.",
          tradeoff: "Broad productivity reach, with IP and adoption exposure.",
          budgetCost: 8_000_000,
          effects: [
            { metric: "deliveryMomentum", delta: 9 },
            { metric: "workforceTrust", delta: 5 },
            { metric: "valueOutlook", delta: 6 },
            { metric: "riskExposure", delta: 9 },
            { metric: "governanceMaturity", delta: -2 },
          ],
          delayedEffects: [
            {
              afterRounds: 1,
              label:
                "Design and process engineers iterate measurably faster.",
              effects: [
                { metric: "valueOutlook", delta: 6 },
                { metric: "deliveryMomentum", delta: 5 },
                { metric: "workforceTrust", delta: 3 },
              ],
            },
            {
              afterRounds: 2,
              label:
                "Curated knowledge access drifts past the scope it was approved for.",
              effects: [
                { metric: "riskExposure", delta: 5 },
                { metric: "transformationDebt", delta: 3 },
              ],
            },
          ],
          tags: ["adoption", "speed", "risk"],
          framework: "Workforce enablement and responsible AI",
          coaching:
            "Copilots scale reach quickly, but sensitive design context requires clear data boundaries and evaluation.",
          action: "Define approved use cases, protected-data rules, and outcome telemetry.",
        },
      ],
    },
    {
      id: "incident",
      sequence: 3,
      title: "Respond to a model incident",
      decision: "Choose how the company responds to a production deviation.",
      tension: "Transparency, speed, accountability, and operational trust",
      stakeholder: "CISO",
      briefing:
        "An AI maintenance recommendation contributed to a tool calibration deviation. No safety event occurred, but production lost six hours.",
      evidence: [
        {
          id: "incident-report",
          type: "risk",
          title: "Incident report",
          summary: "The model recommendation bypassed a local confidence threshold.",
          detail:
            "The recommendation was advisory, but the operating procedure did not require a second review for low-confidence outputs. Monitoring detected the issue after drift had started.",
        },
        {
          id: "operator-note",
          type: "people",
          title: "Operator council note",
          summary: "Teams want clarity, not blame.",
          detail:
            "Operators report inconsistent training and are concerned leadership will either hide the issue or halt useful tools without addressing process gaps.",
        },
      ],
      options: [
        {
          id: "transparent-root-cause",
          title: "Disclose, investigate, and redesign controls",
          summary:
            "Share the facts, pause the affected workflow, and run a cross-functional root-cause review.",
          tradeoff: "Short-term scrutiny in exchange for durable trust.",
          budgetCost: 3_000_000,
          effects: [
            { metric: "governanceMaturity", delta: 12 },
            { metric: "workforceTrust", delta: 9 },
            { metric: "technicalResilience", delta: 8 },
            { metric: "leadershipAlignment", delta: 5 },
            { metric: "deliveryMomentum", delta: -4 },
            { metric: "riskExposure", delta: -10 },
          ],
          delayedEffects: [
            {
              afterRounds: 2,
              label:
                "The redesigned controls hold the next time a model fails.",
              effects: [
                { metric: "technicalResilience", delta: 6 },
                { metric: "workforceTrust", delta: 4 },
                { metric: "governanceMaturity", delta: 3 },
              ],
            },
          ],
          tags: ["governance", "trust", "resilience"],
          framework: "Incident response and accountable AI",
          coaching:
            "Transparent response strengthens trust when accountability covers process, technology, and decision rights.",
          action: "Adopt confidence gates, human review rules, monitoring, and rollback ownership.",
        },
        {
          id: "contain-and-continue",
          title: "Contain locally and continue",
          summary:
            "Patch the affected model and limit communication to the immediate operations team.",
          tradeoff: "Protects momentum, but leaves enterprise learning incomplete.",
          budgetCost: 1_000_000,
          effects: [
            { metric: "deliveryMomentum", delta: 3 },
            { metric: "riskExposure", delta: 6 },
            { metric: "workforceTrust", delta: -8 },
            { metric: "governanceMaturity", delta: -4 },
            { metric: "transformationDebt", delta: 6 },
          ],
          delayedEffects: [
            {
              afterRounds: 1,
              label:
                "The unpaused line keeps its schedule.",
              effects: [
                { metric: "deliveryMomentum", delta: 4 },
                { metric: "valueOutlook", delta: 4 },
              ],
            },
            {
              afterRounds: 2,
              label:
                "The same failure mode surfaces in another fab.",
              effects: [
                { metric: "riskExposure", delta: 6 },
                { metric: "workforceTrust", delta: -4 },
              ],
            },
          ],
          tags: ["speed", "reactive", "risk"],
          framework: "Operational risk management",
          coaching:
            "Local containment can restore service, but hidden systemic causes tend to recur elsewhere.",
          action: "Escalate the pattern to an enterprise control review before the next launch.",
        },
        {
          id: "pause-all-ai",
          title: "Pause production AI company-wide",
          summary:
            "Suspend all operational AI until a formal safety review is complete.",
          tradeoff: "Maximum caution with major value and credibility cost.",
          budgetCost: 2_000_000,
          effects: [
            { metric: "riskExposure", delta: -13 },
            { metric: "governanceMaturity", delta: 6 },
            { metric: "deliveryMomentum", delta: -13 },
            { metric: "valueOutlook", delta: -9 },
            { metric: "leadershipAlignment", delta: -5 },
          ],
          delayedEffects: [
            {
              afterRounds: 2,
              label:
                "Production AI restarts on a footprint the review understands.",
              effects: [
                { metric: "deliveryMomentum", delta: 5 },
                { metric: "technicalResilience", delta: 4 },
                { metric: "workforceTrust", delta: 3 },
              ],
            },
          ],
          tags: ["control", "caution", "delay"],
          framework: "Risk response proportionality",
          coaching:
            "A broad stop may be appropriate for systemic danger, but proportional controls preserve learning and value.",
          action: "Define risk tiers so future responses match the scope and severity of incidents.",
        },
      ],
    },
    {
      id: "workforce",
      sequence: 4,
      title: "Redesign work",
      decision: "Respond to workforce resistance and role uncertainty.",
      tension: "Automation value versus trust and capability building",
      stakeholder: "CHRO",
      briefing:
        "Employee sentiment has weakened as teams hear ambitious automation targets without clear role or skill pathways.",
      evidence: [
        {
          id: "sentiment-pulse",
          type: "people",
          title: "Employee sentiment pulse",
          summary: "Only 37% believe AI plans will improve their work.",
          detail:
            "Trust is lowest where managers announced productivity targets before involving employees in workflow redesign.",
        },
        {
          id: "skills-map",
          type: "operations",
          title: "Critical skills map",
          summary: "Process expertise is the main constraint, not model engineering.",
          detail:
            "The company has strong domain experts but limited time, incentives, and training for them to redesign workflows with AI teams.",
        },
      ],
      options: [
        {
          id: "role-redesign",
          title: "Co-design roles and capability pathways",
          summary:
            "Fund employee-led workflow redesign, manager training, and protected learning time.",
          tradeoff: "Higher adoption and durability, with slower near-term savings.",
          budgetCost: 6_000_000,
          effects: [
            { metric: "workforceTrust", delta: 14 },
            { metric: "deliveryMomentum", delta: 5 },
            { metric: "leadershipAlignment", delta: 5 },
            { metric: "transformationDebt", delta: -7 },
            { metric: "valueOutlook", delta: 4 },
          ],
          delayedEffects: [
            {
              afterRounds: 2,
              label:
                "Redesigned roles start producing the savings the case assumed.",
              effects: [
                { metric: "valueOutlook", delta: 6 },
                { metric: "deliveryMomentum", delta: 5 },
                { metric: "transformationDebt", delta: -3 },
              ],
            },
          ],
          tags: ["people", "change", "balanced"],
          framework: "Change management and workforce transformation",
          coaching:
            "Participation turns domain expertise into better workflows and gives employees agency in the transition.",
          action: "Launch role-based learning and two employee-led workflow redesign labs.",
        },
        {
          id: "automate-through-resistance",
          title: "Mandate adoption and savings targets",
          summary:
            "Tie leadership objectives to rapid automation and headcount productivity.",
          tradeoff: "Near-term efficiency, with significant trust and execution risk.",
          budgetCost: 2_000_000,
          effects: [
            { metric: "valueOutlook", delta: 9 },
            { metric: "deliveryMomentum", delta: 6 },
            { metric: "workforceTrust", delta: -16 },
            { metric: "riskExposure", delta: 6 },
            { metric: "transformationDebt", delta: 8 },
          ],
          delayedEffects: [
            {
              afterRounds: 1,
              label:
                "The adoption targets are met on paper.",
              effects: [
                { metric: "valueOutlook", delta: 7 },
                { metric: "deliveryMomentum", delta: 4 },
              ],
            },
            {
              afterRounds: 2,
              label:
                "Experienced operators leave with the knowledge the models needed.",
              effects: [
                { metric: "technicalResilience", delta: -5 },
                { metric: "workforceTrust", delta: -5 },
                { metric: "transformationDebt", delta: 5 },
              ],
            },
          ],
          tags: ["speed", "cost", "workforce-risk"],
          framework: "Change adoption",
          coaching:
            "Mandates can create activity, but fear suppresses issue reporting and local ownership.",
          action: "Pair adoption targets with role clarity, feedback loops, and manager enablement.",
        },
        {
          id: "voluntary-champions",
          title: "Expand the volunteer champion network",
          summary:
            "Support motivated teams and let adoption spread through peer examples.",
          tradeoff: "Builds goodwill, but may not change core operating work.",
          budgetCost: 3_000_000,
          effects: [
            { metric: "workforceTrust", delta: 9 },
            { metric: "deliveryMomentum", delta: 3 },
            { metric: "valueOutlook", delta: 2 },
            { metric: "leadershipAlignment", delta: -2 },
          ],
          delayedEffects: [
            {
              afterRounds: 2,
              label:
                "Peer examples reach teams no mandate could have moved.",
              effects: [
                { metric: "workforceTrust", delta: 6 },
                { metric: "technicalResilience", delta: 3 },
                { metric: "valueOutlook", delta: 2 },
              ],
            },
          ],
          tags: ["people", "bottom-up", "pilot"],
          framework: "Change networks",
          coaching:
            "Champions create social proof, but they need executive sponsorship and workflow authority to scale.",
          action: "Connect champions to funded value streams and accountable business owners.",
        },
      ],
    },
    {
      id: "board-plan",
      sequence: 5,
      title: "Defend the scale plan",
      decision: "Present a 24-month investment and governance plan to the board.",
      tension: "Growth, resilience, capital discipline, and enterprise ownership",
      stakeholder: "Board",
      briefing:
        "The board will approve the next phase only if the plan connects investment, value, risk, and organizational capability.",
      evidence: [
        {
          id: "portfolio-forecast",
          type: "financial",
          title: "Portfolio forecast",
          summary: "Value is promising but depends on reuse and adoption.",
          detail:
            "The strongest forecast assumes shared data products, two scaled manufacturing use cases, and explicit workforce adoption measures.",
        },
        {
          id: "risk-committee",
          type: "risk",
          title: "Risk committee position",
          summary: "Autonomous decisions require stronger operational controls.",
          detail:
            "The committee supports expansion if high-impact workflows have accountable owners, testing, monitoring, incident response, and human override.",
        },
      ],
      options: [
        {
          id: "balanced-scale-plan",
          title: "Approve a balanced scale plan",
          summary:
            "Fund reusable platforms, three value streams, workforce redesign, and risk-tiered governance.",
          tradeoff: "Disciplined growth without maximizing any single dimension.",
          budgetCost: 0,
          effects: [
            { metric: "valueOutlook", delta: 9 },
            { metric: "leadershipAlignment", delta: 11 },
            { metric: "governanceMaturity", delta: 7 },
            { metric: "technicalResilience", delta: 6 },
            { metric: "riskExposure", delta: -5 },
          ],
          delayedEffects: [
            {
              afterRounds: 2,
              label:
                "The reusable platforms carry the next three value streams.",
              effects: [
                { metric: "valueOutlook", delta: 6 },
                { metric: "deliveryMomentum", delta: 5 },
                { metric: "transformationDebt", delta: -4 },
              ],
            },
          ],
          tags: ["balanced", "scale", "governance"],
          framework: "Enterprise AI transformation",
          coaching:
            "Balanced plans connect value streams to enabling capabilities, guardrails, and accountable owners.",
          action: "Create a quarterly value-and-risk review with stop, scale, and redesign decisions.",
        },
        {
          id: "growth-first-plan",
          title: "Approve an aggressive growth plan",
          summary:
            "Double the portfolio and prioritize speed, market position, and visible productivity.",
          tradeoff: "Maximum upside with fragile execution and risk capacity.",
          budgetCost: 0,
          effects: [
            { metric: "valueOutlook", delta: 14 },
            { metric: "deliveryMomentum", delta: 10 },
            { metric: "riskExposure", delta: 10 },
            { metric: "transformationDebt", delta: 9 },
            { metric: "leadershipAlignment", delta: -3 },
          ],
          delayedEffects: [
            {
              afterRounds: 1,
              label:
                "The doubled portfolio produces its first visible wins.",
              effects: [
                { metric: "valueOutlook", delta: 9 },
                { metric: "deliveryMomentum", delta: 6 },
              ],
            },
            {
              afterRounds: 2,
              label:
                "Execution capacity runs out before the portfolio does.",
              effects: [
                { metric: "transformationDebt", delta: 6 },
                { metric: "technicalResilience", delta: -4 },
                { metric: "workforceTrust", delta: -3 },
              ],
            },
          ],
          tags: ["growth", "speed", "risk"],
          framework: "Growth strategy and risk appetite",
          coaching:
            "Aggressive growth works only when delivery, data, governance, and change capacity can absorb the portfolio.",
          action: "Set explicit capacity gates and stop-work triggers before releasing funds.",
        },
        {
          id: "governance-first-plan",
          title: "Approve a control-first plan",
          summary:
            "Centralize all AI decisions and complete enterprise controls before new scaling.",
          tradeoff: "Strong assurance with a material delay to value.",
          budgetCost: 0,
          effects: [
            { metric: "governanceMaturity", delta: 13 },
            { metric: "riskExposure", delta: -10 },
            { metric: "technicalResilience", delta: 5 },
            { metric: "deliveryMomentum", delta: -10 },
            { metric: "valueOutlook", delta: -5 },
          ],
          delayedEffects: [
            {
              afterRounds: 2,
              label:
                "Completed controls unblock scaling everywhere at once.",
              effects: [
                { metric: "deliveryMomentum", delta: 8 },
                { metric: "valueOutlook", delta: 5 },
                { metric: "technicalResilience", delta: 4 },
              ],
            },
          ],
          tags: ["control", "governance", "delay"],
          framework: "Governance proportionality",
          coaching:
            "Central control can reduce risk, but governance must be proportional and responsive to avoid suppressing business ownership.",
          action: "Define risk tiers and delegate low-risk decisions within clear boundaries.",
        },
      ],
    },
  ],
  roundVariants: {
    ambition: [
      {
        id: "ambition-capacity-crunch",
        sequence: 1,
        title: "Break the AI capacity deadlock",
        decision: "Choose how to deploy a scarce team of AI specialists.",
        tension: "Enterprise leverage versus immediate fab value",
        stakeholder: "CEO",
        briefing:
          "Every function wants AI support, but the company has only twelve specialists who can move production-grade work forward this year.",
        evidence: [
          {
            id: "capacity-demand-map",
            type: "operations",
            title: "Demand and capacity map",
            summary: "Forty-one requests compete for twelve specialists.",
            detail:
              "Manufacturing use cases offer the clearest measured value, while engineering and supply planning argue that shared capabilities will unlock broader returns.",
          },
          {
            id: "executive-priority-note",
            type: "brief",
            title: "Executive priority note",
            summary: "The CEO wants a visible result without creating another silo.",
            detail:
              "The leadership team expects a decision model that can explain why some functions receive support now and others wait.",
          },
        ],
        options: [
          {
            id: "capacity-value-squad",
            title: "Create a focused fab value squad",
            summary:
              "Assign most specialists to yield and predictive-maintenance outcomes with named manufacturing owners.",
            tradeoff: "Strong near-term proof, but enterprise demand remains unmet.",
            budgetCost: 7_000_000,
            effects: [
              { metric: "valueOutlook", delta: 9 },
              { metric: "deliveryMomentum", delta: 7 },
              { metric: "leadershipAlignment", delta: 3 },
              { metric: "riskExposure", delta: 2 },
            ],
            delayedEffects: [
              {
                afterRounds: 1,
                label:
                  "The squad's yield result becomes the reference case.",
                effects: [
                  { metric: "valueOutlook", delta: 4 },
                  { metric: "leadershipAlignment", delta: 3 },
                ],
              },
            ],
            tags: ["balanced", "value", "focus"],
            framework: "Value realization and capacity allocation",
            coaching:
              "Concentrating scarce talent can produce credible evidence when business ownership and outcome baselines are explicit.",
            action: "Publish squad outcomes, owners, and exit criteria for the first two value streams.",
          },
          {
            id: "capacity-platform-team",
            title: "Build a shared AI enablement team",
            summary:
              "Use specialists to establish reusable data access, evaluation, and delivery patterns for business teams.",
            tradeoff: "Creates leverage, but delays the first visible production result.",
            budgetCost: 6_000_000,
            effects: [
              { metric: "governanceMaturity", delta: 8 },
              { metric: "technicalResilience", delta: 8 },
              { metric: "leadershipAlignment", delta: 5 },
              { metric: "deliveryMomentum", delta: -3 },
            ],
            delayedEffects: [
              {
                afterRounds: 2,
                label: "Reusable delivery patterns increase team throughput.",
                effects: [
                  { metric: "deliveryMomentum", delta: 6 },
                  { metric: "transformationDebt", delta: -4 },
                ],
              },
            ],
            tags: ["foundation", "platform", "governance"],
            framework: "AI operating model and platform enablement",
            coaching:
              "A platform team earns trust when its services shorten delivery time rather than becoming a central approval queue.",
            action: "Define service-level targets for data access, evaluation, and deployment support.",
          },
          {
            id: "capacity-distributed-pilots",
            title: "Distribute specialists across six pilots",
            summary:
              "Give each major function a small team and let local leaders demonstrate demand.",
            tradeoff: "Broad engagement with fragmented execution and weak reuse.",
            budgetCost: 11_000_000,
            effects: [
              { metric: "deliveryMomentum", delta: 10 },
              { metric: "valueOutlook", delta: 7 },
              { metric: "riskExposure", delta: 9 },
              { metric: "transformationDebt", delta: 10 },
              { metric: "leadershipAlignment", delta: -4 },
            ],
            delayedEffects: [
              {
                afterRounds: 1,
                label:
                  "Six functions each demonstrate something of their own.",
                effects: [
                  { metric: "valueOutlook", delta: 8 },
                  { metric: "deliveryMomentum", delta: 5 },
                ],
              },
              {
                afterRounds: 2,
                label:
                  "Six local stacks have to be reconciled before anything scales.",
                effects: [
                  { metric: "transformationDebt", delta: 5 },
                  { metric: "technicalResilience", delta: -3 },
                ],
              },
            ],
            tags: ["speed", "breadth", "risk"],
            framework: "Portfolio prioritization",
            coaching:
              "Distributed pilots create activity quickly, but scarce expertise and inconsistent standards make outcomes difficult to scale.",
            action: "Introduce common stop, scale, and reuse criteria before extending pilot funding.",
          },
        ],
      },
    ],
    scale: [
      {
        id: "scale-supplier-platform",
        sequence: 2,
        title: "Respond to a supplier platform proposal",
        decision: "Choose the next scaling path after a promising pilot.",
        tension: "Speed to scale versus control of strategic capability",
        stakeholder: "CFO",
        briefing:
          "A major equipment supplier offers a packaged AI platform that could accelerate deployment, but requires broader access to fab telemetry.",
        evidence: [
          {
            id: "supplier-commercials",
            type: "financial",
            title: "Supplier commercial proposal",
            summary: "The platform could reduce deployment time by nine months.",
            detail:
              "The five-year contract starts at $9M and increases with connected tools. Exit costs and data-portability terms remain unresolved.",
          },
          {
            id: "telemetry-boundary-review",
            type: "risk",
            title: "Telemetry boundary review",
            summary: "Some requested signals may reveal proprietary process behavior.",
            detail:
              "Security can create a filtered data boundary, but the work will reduce the supplier's speed advantage and requires ongoing monitoring.",
          },
        ],
        options: [
          {
            id: "supplier-guardrailed-partnership",
            title: "Approve a guardrailed supplier partnership",
            summary:
              "Use filtered telemetry, contractual controls, and a limited two-fab deployment.",
            tradeoff: "Captures speed while accepting managed dependency.",
            budgetCost: 9_000_000,
            effects: [
              { metric: "valueOutlook", delta: 9 },
              { metric: "deliveryMomentum", delta: 8 },
              { metric: "governanceMaturity", delta: 5 },
              { metric: "riskExposure", delta: 4 },
              { metric: "technicalResilience", delta: 2 },
            ],
            delayedEffects: [
              {
                afterRounds: 1,
                label:
                  "Two fabs run on the partnership without an incident.",
                effects: [
                  { metric: "valueOutlook", delta: 5 },
                  { metric: "deliveryMomentum", delta: 3 },
                  { metric: "leadershipAlignment", delta: 2 },
                ],
              },
            ],
            tags: ["balanced", "vendor", "scale"],
            framework: "Third-party AI risk and value realization",
            coaching:
              "A bounded partnership can accelerate value when data, exit, monitoring, and accountability terms are explicit.",
            action: "Negotiate data boundaries, portability, audit rights, and exit tests before connection.",
          },
          {
            id: "supplier-build-internal",
            title: "Build the capability internally",
            summary:
              "Fund reusable telemetry products and an internal model operations team.",
            tradeoff: "Greater control and reuse with a slower value curve.",
            budgetCost: 11_000_000,
            effects: [
              { metric: "technicalResilience", delta: 11 },
              { metric: "governanceMaturity", delta: 6 },
              { metric: "transformationDebt", delta: -6 },
              { metric: "deliveryMomentum", delta: -4 },
            ],
            delayedEffects: [
              {
                afterRounds: 2,
                label: "Internal telemetry products accelerate later deployments.",
                effects: [
                  { metric: "deliveryMomentum", delta: 8 },
                  { metric: "valueOutlook", delta: 8 },
                ],
              },
            ],
            tags: ["foundation", "build", "resilience"],
            framework: "Technical readiness and strategic control",
            coaching:
              "Internal capability is valuable when its ownership and reuse economics justify the slower initial delivery.",
            action: "Baseline build-versus-buy economics and assign an owner for reusable telemetry products.",
          },
          {
            id: "supplier-rapid-enterprise-deal",
            title: "Sign the enterprise platform deal",
            summary:
              "Connect all major fabs and use the supplier's standard deployment model.",
            tradeoff: "Fastest reach with high IP, concentration, and lock-in exposure.",
            budgetCost: 13_000_000,
            effects: [
              { metric: "deliveryMomentum", delta: 12 },
              { metric: "valueOutlook", delta: 10 },
              { metric: "riskExposure", delta: 11 },
              { metric: "transformationDebt", delta: 7 },
              { metric: "technicalResilience", delta: -4 },
            ],
            delayedEffects: [
              {
                afterRounds: 1,
                label:
                  "Every major fab is live on the supplier's platform.",
                effects: [
                  { metric: "valueOutlook", delta: 9 },
                  { metric: "deliveryMomentum", delta: 6 },
                ],
              },
              {
                afterRounds: 2,
                label:
                  "Moving off the platform stops being a realistic option.",
                effects: [
                  { metric: "transformationDebt", delta: 6 },
                  { metric: "technicalResilience", delta: -4 },
                  { metric: "riskExposure", delta: 3 },
                ],
              },
            ],
            tags: ["speed", "vendor", "risk"],
            framework: "Technology sourcing and concentration risk",
            coaching:
              "Enterprise commitments can create rapid reach, but weak portability and sensitive-data boundaries concentrate strategic risk.",
            action: "Create a contingency plan for supplier failure, contract exit, and model portability.",
          },
        ],
      },
    ],
    incident: [
      {
        id: "incident-ip-exposure",
        sequence: 3,
        title: "Contain an intellectual-property exposure",
        decision: "Respond after restricted engineering context reaches an external model.",
        tension: "Transparency, accountability, and continuity",
        stakeholder: "CISO",
        briefing:
          "An engineer used an approved assistant with an unapproved plug-in, sending fragments of protected process documentation to a vendor endpoint.",
        evidence: [
          {
            id: "exposure-forensics",
            type: "risk",
            title: "Forensic assessment",
            summary: "The exposed fragments are sensitive but incomplete.",
            detail:
              "Logs show no public disclosure. The vendor has quarantined the data, but retention and model-training status require independent confirmation.",
          },
          {
            id: "tooling-adoption-gap",
            type: "people",
            title: "Adoption review",
            summary: "Employees bypass controls when approved tools cannot complete key tasks.",
            detail:
              "Engineering teams understood the policy but lacked a secure workflow for the specialized document analysis they needed.",
          },
        ],
        options: [
          {
            id: "ip-transparent-containment",
            title: "Contain, disclose, and repair the workflow",
            summary:
              "Notify accountable leaders, verify deletion, suspend the plug-in, and build a secure alternative.",
            tradeoff: "Short-term scrutiny with stronger long-term trust and controls.",
            budgetCost: 3_000_000,
            effects: [
              { metric: "governanceMaturity", delta: 11 },
              { metric: "workforceTrust", delta: 7 },
              { metric: "technicalResilience", delta: 7 },
              { metric: "leadershipAlignment", delta: 5 },
              { metric: "riskExposure", delta: -9 },
              { metric: "deliveryMomentum", delta: -3 },
            ],
            delayedEffects: [
              {
                afterRounds: 2,
                label:
                  "The secure alternative becomes the path everyone uses.",
                effects: [
                  { metric: "technicalResilience", delta: 6 },
                  { metric: "governanceMaturity", delta: 4 },
                  { metric: "deliveryMomentum", delta: 3 },
                ],
              },
            ],
            tags: ["governance", "trust", "resilience"],
            framework: "AI incident response and data governance",
            coaching:
              "Effective response addresses the exposure and the workflow gap that encouraged employees to bypass controls.",
            action: "Add plug-in controls, protected-data detection, and a secure engineering analysis path.",
          },
          {
            id: "ip-quiet-remediation",
            title: "Resolve the issue with the vendor",
            summary:
              "Confirm deletion, remove the plug-in, and keep the incident inside security and engineering.",
            tradeoff: "Limits disruption but weakens organizational learning and accountability.",
            budgetCost: 1_000_000,
            effects: [
              { metric: "deliveryMomentum", delta: 2 },
              { metric: "riskExposure", delta: 7 },
              { metric: "governanceMaturity", delta: -5 },
              { metric: "workforceTrust", delta: -6 },
              { metric: "transformationDebt", delta: 6 },
            ],
            delayedEffects: [
              {
                afterRounds: 1,
                label:
                  "Engineering keeps its committed dates.",
                effects: [
                  { metric: "deliveryMomentum", delta: 4 },
                  { metric: "valueOutlook", delta: 3 },
                ],
              },
              {
                afterRounds: 2,
                label:
                  "A second team repeats the mistake with a different plug-in.",
                effects: [
                  { metric: "riskExposure", delta: 6 },
                  { metric: "workforceTrust", delta: -4 },
                ],
              },
            ],
            tags: ["reactive", "speed", "risk"],
            framework: "Security incident governance",
            coaching:
              "Quiet remediation may close the immediate ticket while leaving similar workflows and control gaps undiscovered.",
            action: "Run an enterprise review of plug-ins and sensitive-data workflows before broader rollout.",
          },
          {
            id: "ip-ban-external-tools",
            title: "Ban all external AI assistants",
            summary:
              "Disable external tools until a comprehensive data-protection review is complete.",
            tradeoff: "Maximum containment with significant adoption and delivery cost.",
            budgetCost: 2_000_000,
            effects: [
              { metric: "riskExposure", delta: -12 },
              { metric: "governanceMaturity", delta: 5 },
              { metric: "deliveryMomentum", delta: -12 },
              { metric: "workforceTrust", delta: -8 },
              { metric: "valueOutlook", delta: -7 },
            ],
            delayedEffects: [
              {
                afterRounds: 2,
                label:
                  "Teams come back to approved tooling with clearer boundaries.",
                effects: [
                  { metric: "governanceMaturity", delta: 5 },
                  { metric: "deliveryMomentum", delta: 4 },
                  { metric: "technicalResilience", delta: 3 },
                ],
              },
            ],
            tags: ["control", "caution", "delay"],
            framework: "Proportional risk response",
            coaching:
              "A blanket ban can reduce immediate exposure, but proportional controls preserve legitimate work and reporting trust.",
            action: "Define risk tiers and approved secure alternatives before re-enabling access.",
          },
        ],
      },
    ],
    workforce: [
      {
        id: "workforce-manager-resistance",
        sequence: 4,
        title: "Unblock the middle-management layer",
        decision: "Address managers who are quietly slowing AI-enabled work redesign.",
        tension: "Accountability versus participation and role clarity",
        stakeholder: "CHRO",
        briefing:
          "Executives support the transformation and employees are experimenting, but frontline managers fear losing authority, budget, and experienced staff.",
        evidence: [
          {
            id: "manager-interview-study",
            type: "people",
            title: "Manager interview study",
            summary: "Managers support AI in principle but cannot explain their future role.",
            detail:
              "Most managers are measured on current output and staffing stability, leaving little incentive to release experts for redesign work.",
          },
          {
            id: "workflow-delay-data",
            type: "operations",
            title: "Workflow delay analysis",
            summary: "Manager approval queues account for half of pilot delays.",
            detail:
              "Teams with explicit manager decision rights and protected expert time move twice as fast as teams relying on volunteer participation.",
          },
        ],
        options: [
          {
            id: "manager-operating-model",
            title: "Redesign manager goals and decision rights",
            summary:
              "Align incentives, clarify future roles, and fund protected time for workflow ownership.",
            tradeoff: "Durable adoption with slower short-term throughput.",
            budgetCost: 6_000_000,
            effects: [
              { metric: "workforceTrust", delta: 12 },
              { metric: "leadershipAlignment", delta: 8 },
              { metric: "deliveryMomentum", delta: 5 },
              { metric: "transformationDebt", delta: -7 },
              { metric: "valueOutlook", delta: 4 },
            ],
            delayedEffects: [
              {
                afterRounds: 2,
                label:
                  "Managers who own the workflow start improving it themselves.",
                effects: [
                  { metric: "valueOutlook", delta: 5 },
                  { metric: "deliveryMomentum", delta: 4 },
                  { metric: "transformationDebt", delta: -3 },
                ],
              },
            ],
            tags: ["people", "change", "balanced"],
            framework: "Change management and operating-model alignment",
            coaching:
              "Managers become transformation multipliers when incentives, authority, and role expectations support the new work.",
            action: "Update manager objectives and assign protected capacity for two workflow redesigns.",
          },
          {
            id: "manager-bypass-layer",
            title: "Bypass managers with executive mandates",
            summary:
              "Give transformation teams direct authority and tie functions to aggressive adoption targets.",
            tradeoff: "Faster activity with resistance, trust, and sustainability risk.",
            budgetCost: 2_000_000,
            effects: [
              { metric: "deliveryMomentum", delta: 8 },
              { metric: "valueOutlook", delta: 7 },
              { metric: "workforceTrust", delta: -13 },
              { metric: "leadershipAlignment", delta: -5 },
              { metric: "transformationDebt", delta: 8 },
            ],
            delayedEffects: [
              {
                afterRounds: 1,
                label:
                  "Adoption numbers move quickly where the mandate reaches.",
                effects: [
                  { metric: "valueOutlook", delta: 6 },
                  { metric: "deliveryMomentum", delta: 4 },
                ],
              },
              {
                afterRounds: 2,
                label:
                  "Managers route the work around the transformation teams.",
                effects: [
                  { metric: "workforceTrust", delta: -5 },
                  { metric: "transformationDebt", delta: 5 },
                  { metric: "leadershipAlignment", delta: -3 },
                ],
              },
            ],
            tags: ["speed", "mandate", "workforce-risk"],
            framework: "Change adoption and leadership alignment",
            coaching:
              "Bypassing the management layer can create movement, but unresolved incentives often reappear as hidden resistance.",
            action: "Create escalation paths and include managers in outcome and role-design decisions.",
          },
          {
            id: "manager-coaching-network",
            title: "Launch a manager coaching network",
            summary:
              "Pair willing managers with transformation coaches and publish peer success stories.",
            tradeoff: "Builds confidence gradually but leaves structural incentives unchanged.",
            budgetCost: 3_000_000,
            effects: [
              { metric: "workforceTrust", delta: 8 },
              { metric: "leadershipAlignment", delta: 4 },
              { metric: "deliveryMomentum", delta: 2 },
              { metric: "valueOutlook", delta: 2 },
            ],
            delayedEffects: [
              {
                afterRounds: 2,
                label:
                  "Coached managers become the people their peers ask.",
                effects: [
                  { metric: "workforceTrust", delta: 6 },
                  { metric: "technicalResilience", delta: 3 },
                  { metric: "leadershipAlignment", delta: 2 },
                ],
              },
            ],
            tags: ["people", "coaching", "pilot"],
            framework: "Change networks and leadership capability",
            coaching:
              "Peer coaching reduces uncertainty, but durable change also requires aligned goals and decision rights.",
            action: "Connect coaching cohorts to funded workflow outcomes and incentive changes.",
          },
        ],
      },
    ],
    "board-plan": [
      {
        id: "board-plan-downturn",
        sequence: 5,
        title: "Defend AI investment during a downturn",
        decision: "Recommend which transformation investments survive a capital reset.",
        tension: "Near-term savings versus strategic capability and resilience",
        stakeholder: "Board",
        briefing:
          "A memory-market downturn has triggered a company-wide cost review. The board expects AI spending to demonstrate value and protect strategic capability.",
        evidence: [
          {
            id: "downturn-portfolio-review",
            type: "financial",
            title: "Portfolio value review",
            summary: "Three initiatives have credible value; the rest remain exploratory.",
            detail:
              "Yield optimization, predictive maintenance, and engineering knowledge access have owners and baselines. Shared controls and data products support all three.",
          },
          {
            id: "capability-retention-risk",
            type: "people",
            title: "Capability retention risk",
            summary: "A broad pause would likely disperse scarce AI and process expertise.",
            detail:
              "Critical specialists have external opportunities, and restarting the current cross-functional teams would take nine to twelve months.",
          },
        ],
        options: [
          {
            id: "downturn-protect-value-core",
            title: "Protect a value-and-capability core",
            summary:
              "Continue three measured value streams plus the shared data, risk, and workforce capabilities they require.",
            tradeoff: "Balanced capital discipline without maximizing immediate cuts.",
            budgetCost: 0,
            effects: [
              { metric: "valueOutlook", delta: 9 },
              { metric: "leadershipAlignment", delta: 10 },
              { metric: "technicalResilience", delta: 7 },
              { metric: "governanceMaturity", delta: 6 },
              { metric: "transformationDebt", delta: -5 },
            ],
            delayedEffects: [
              {
                afterRounds: 2,
                label:
                  "The protected capabilities are still there when funding returns.",
                effects: [
                  { metric: "valueOutlook", delta: 6 },
                  { metric: "deliveryMomentum", delta: 4 },
                  { metric: "technicalResilience", delta: 3 },
                ],
              },
            ],
            tags: ["balanced", "value", "resilience"],
            framework: "Portfolio resilience and capital allocation",
            coaching:
              "Protecting a measured core preserves value and strategic capability while allowing low-evidence work to stop.",
            action: "Create quarterly stop, scale, and protect decisions using value and capability evidence.",
          },
          {
            id: "downturn-automation-sprint",
            title: "Convert the portfolio to a savings sprint",
            summary:
              "Prioritize rapid automation and remove initiatives without a twelve-month cost reduction.",
            tradeoff: "Visible savings with adoption, risk, and long-term capability exposure.",
            budgetCost: 0,
            effects: [
              { metric: "valueOutlook", delta: 12 },
              { metric: "deliveryMomentum", delta: 9 },
              { metric: "workforceTrust", delta: -11 },
              { metric: "riskExposure", delta: 7 },
              { metric: "transformationDebt", delta: 8 },
            ],
            delayedEffects: [
              {
                afterRounds: 1,
                label:
                  "The savings land inside the quarter, as promised.",
                effects: [
                  { metric: "valueOutlook", delta: 8 },
                  { metric: "deliveryMomentum", delta: 4 },
                ],
              },
              {
                afterRounds: 2,
                label:
                  "Exception handling and service recovery absorb the savings.",
                effects: [
                  { metric: "transformationDebt", delta: 6 },
                  { metric: "workforceTrust", delta: -4 },
                ],
              },
            ],
            tags: ["cost", "speed", "risk"],
            framework: "Cost transformation and change risk",
            coaching:
              "A savings-only portfolio can produce near-term returns while weakening trust and reusable capability needed for the next cycle.",
            action: "Add workforce, control, and capability gates to every automation business case.",
          },
          {
            id: "downturn-freeze-investment",
            title: "Freeze new AI investment",
            summary:
              "Operate current solutions only and redirect all uncommitted funds to the cost program.",
            tradeoff: "Maximum immediate savings with lost momentum and talent.",
            budgetCost: 0,
            effects: [
              { metric: "riskExposure", delta: -6 },
              { metric: "deliveryMomentum", delta: -13 },
              { metric: "valueOutlook", delta: -10 },
              { metric: "workforceTrust", delta: -5 },
              { metric: "leadershipAlignment", delta: -5 },
              { metric: "technicalResilience", delta: -4 },
            ],
            delayedEffects: [
              {
                afterRounds: 2,
                label:
                  "Specialists leave for companies that are still investing.",
                effects: [
                  { metric: "technicalResilience", delta: -5 },
                  { metric: "workforceTrust", delta: -4 },
                  { metric: "valueOutlook", delta: -3 },
                ],
              },
            ],
            tags: ["control", "cost", "delay"],
            framework: "Strategic investment resilience",
            coaching:
              "A broad freeze protects cash but can destroy scarce capability and delay value beyond the market cycle.",
            action: "Define the minimum capabilities and talent that must be retained through the downturn.",
          },
        ],
      },
    ],
  },
};
