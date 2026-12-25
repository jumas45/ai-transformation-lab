import type {
  DecisionOption,
  MetricEffect,
  MetricKey,
  ScenarioRound,
  ScenarioStage,
} from "./scenario";
import { MARKS, RECALL, type MemoryEntry } from "./scenario-agentic-memory";

/**
 * Agents in Production, written case by case. Every figure is invented for the
 * exercise. Effects belong to the situation, so the same kind of move pays in
 * one question and costs in another. No question assumes an earlier choice.
 *
 * Shorthand: V value, D delivery, T trust, R risk, G governance, X resilience,
 * A alignment, B transformation debt. Costs are in millions.
 */
const METRIC: Record<string, MetricKey> = {
  V: "valueOutlook",
  D: "deliveryMomentum",
  T: "workforceTrust",
  R: "riskExposure",
  G: "governanceMaturity",
  X: "technicalResilience",
  A: "leadershipAlignment",
  B: "transformationDebt",
};

const effects = (text: string): MetricEffect[] =>
  text.split(" ").map((part) => ({
    metric: METRIC[part[0]],
    delta: Number(part.slice(1)),
  }));

/** s: move fast, f: build first, b: bounded step. */
type Tag = "s" | "f" | "b";
const TAGS: Record<Tag, string> = { s: "speed", f: "foundation", b: "balanced" };

type Choice = [
  tag: Tag,
  title: string,
  summary: string,
  tradeoff: string,
  cost: number,
  now: string,
  later: [afterRounds: number, label: string, changes: string],
  coaching: string,
];

interface Question {
  key: string;
  title: string;
  who: string;
  brief: string;
  decide: string;
  tension: string;
  evidence: [string, string];
  choices: [Choice, Choice, Choice];
}

const STAGES: { title: string; framework: string; questions: Question[] }[] = [
  {
    title: "Decide how much agents may do",
    framework: "Delegated authority and action risk tiers",
    questions: [
      {
        key: "policy",
        title: "No written line between suggest and act",
        who: "CEO",
        brief: "7 agent pilots can call internal tools. Two send changes without approval and nobody decided they should.",
        decide: "Set the rule for what an agent may do on its own.",
        tension: "Teams shipping now versus authority nobody granted",
        evidence: ["The 2 unapproved agents made 1,900 changes last month and 14 were reversed by hand.", "A full action-tier policy took a peer company 10 weeks to write."],
        choices: [
          ["f", "Tier every action by reversibility and reach", "Sort actions into read, reversible write and irreversible, and set the approval rule for each before new agents launch.", "Clear authority, but new launches wait about a quarter while the 2 agents carry on.", 2.4, "G+11 R-3 D-10 V-6 A-3", [2, "Teams reuse the tiers, and two argue their work is ranked too high", "D+5 B-4 A-4"], "Tiering by what can be undone beats tiering by team or tool."],
          ["b", "Gate only irreversible actions this week", "Require approval for payments, deletions and external messages now, and write the full policy as cases arrive.", "Fast protection on the worst cases, with gaps elsewhere.", 0.6, "R-8 G+4 D-2", [2, "Unclassified actions turn up one surprise at a time", "B+4 G-2"], "A narrow rule today can be worth more than a complete one next quarter."],
          ["s", "Let system owners decide case by case", "Leave each owner to approve agent actions in their own system, so no central rule holds anyone up.", "Keeps momentum, but the same action gets different rules.", 0.2, "D+8 V+5 G-6 R+7", [1, "Two owners set opposite rules for the same customer record", "A-6 B+5"], "Local ownership works when a shared floor exists under it."],
        ],
      },
      {
        key: "board-question",
        title: "The board asks who answers for an agent",
        who: "Board",
        brief: "A director asks who is accountable if an agent moves money wrongly. Three executives each name someone else.",
        decide: "Assign accountability for agent actions.",
        tension: "One accountable owner versus ownership inside the business",
        evidence: ["Internal audit found no named owner for 5 of 7 agents.", "Process owners already sign off the same refunds when staff make them."],
        choices: [
          ["f", "Make each process owner answer for its agent", "Write agent outcomes into the job of the leader who already owns the process, with stop authority.", "Accountability sits with the work, but some owners will refuse agents.", 0.5, "G+8 A+4 D-4 V-2", [2, "Owners who accepted accountability start asking for better controls", "G+4 R-5 T+3"], "An agent is delegated authority, so the delegator has to be a person."],
          ["b", "Name one executive for all agents for a year", "Give a single leader temporary accountability while processes learn what owning an agent involves.", "Immediate clarity, with a bottleneck and a handover to come.", 1.1, "A+7 G+5 D+12", [2, "Approvals queue behind one overloaded executive", "D-6 B+4"], "Temporary central ownership needs a written exit date."],
          ["s", "Name each process owner in a one-page memo", "Extend the sign-off each leader already holds to cover what an agent does in that process.", "Done in a week, before anyone has training for it.", 0.1, "G+9 A+8 R-7 D+5 T+2", [1, "One owner signs without understanding the agent and asks for help", "D-2 G+3"], "Reuse the accountability you already have before inventing a new one."],
        ],
      },
      {
        key: "vendor-agents",
        title: "Suppliers are switching on their own agents",
        who: "CIO",
        brief: "3 software vendors enabled agent features by default in tools you already license.",
        decide: "Decide how supplier agents enter your environment.",
        tension: "Free capability versus actors you did not approve",
        evidence: ["One vendor agent can edit support tickets and read attachments.", "Turning all 3 off would remove a drafting feature 1,200 staff used last week."],
        choices: [
          ["b", "Keep read and draft, disable vendor writes", "Allow supplier agents to suggest, and turn off actions until each passes your review.", "Keeps the popular feature while some promised automation waits.", 0.4, "R-6 G+5 T+3 D-2", [2, "Reviewed vendor actions are switched on one at a time", "V+6 D+4"], "Splitting read from write usually keeps most value and drops most risk."],
          ["f", "Put suppliers through third-party agent review", "Add agent terms to contracts: action logs, a kill switch, notice of new capability and incident duties.", "Durable protection that takes months, with the default features live meanwhile.", 1.8, "G+9 R+2 D-6 V-5 T-3", [2, "A renewal is signed with logging and notice rights in it", "X+7 R-6"], "A supplier's agent acts in your name, so the contract is a control."],
          ["s", "Accept the defaults and monitor", "Leave the features on, since vendors carry their own testing, and watch for complaints.", "Value at no cost, with actions you cannot see or stop.", 0.1, "V+8 D+7 R+9 G-4", [1, "A routine vendor update widens an agent's write access unannounced", "R+6 X-5"], "Vendor testing says nothing about your data or your approval rules."],
        ],
      },
      {
        key: "shadow-agents",
        title: "Staff are building agents on their own",
        who: "CISO",
        brief: "A scan finds 43 agents that employees assembled with low-code tools and personal tokens.",
        decide: "Decide what happens to unofficial agents.",
        tension: "Grassroots initiative versus unknown access",
        evidence: ["6 of the 43 can write to customer systems.", "Builders report saving about 300 hours a week in total."],
        choices: [
          ["b", "Register within 30 days, with amnesty", "Ask builders to list their agents, cut off write access for the 6 risky ones and help the useful ones move to a supported path.", "Surfaces most of them, though some will stay hidden.", 0.7, "G+6 R-6 T+6 D-1", [2, "Registered builders become trained owners, with uneven code to support", "D+6 V+4 T+3 X-4"], "People report what they will not be punished for."],
          ["f", "Block all of them until a platform exists", "Disable unofficial agents and offer a supported build path in about four months.", "Closes the exposure and throws away working automation.", 2.2, "R-10 G+4 T-11 V-10 D-6", [2, "The supported platform opens with identity and logging built in", "X+9 B-6"], "A ban holds only when the approved path arrives quickly."],
          ["s", "Celebrate them and spread the best ones", "Publicize the builders and let other teams copy their agents.", "Energizes staff while copying unreviewed access.", 0.3, "V+9 D+9 T+5 R+10", [1, "A copied agent carries its author's personal token into three teams", "R+5 B+8 G-4"], "Reuse multiplies whatever access the original had."],
        ],
      },
      {
        key: "ambition",
        title: "A public promise about agents",
        who: "CEO",
        brief: "The CEO wants to tell investors next week that agents will handle routine operations within 2 years.",
        decide: "Advise what the company should commit to publicly.",
        tension: "A rallying goal versus a number nobody has tested",
        evidence: ["Only 1 of 7 pilots has a measured baseline.", "A staff survey shows 58% expect agent news to mean layoffs."],
        choices: [
          ["b", "Commit to three named workflows with dates", "Announce specific processes, the measures you will publish and the conditions for expanding.", "Defensible when results arrive, though staff in those three workflows will read it closely.", 0.5, "A+1 V+6 G+3 D+1 T-3", [2, "Reported results match what was promised and budget follows", "A+6 V+6"], "A narrow public promise creates pressure in a place you can deliver."],
          ["f", "Say nothing until baselines exist", "Delay any announcement for two quarters while measuring the current work.", "No credibility risk, and less urgency inside the company.", 0.9, "G+5 B-5 V-3 A-5 D-3", [2, "Measured baselines make the later case hard to dispute", "V+7 A+3"], "Waiting has a cost when sponsors read silence as doubt."],
          ["s", "Publish what agents will not be allowed to do", "Announce the limits, such as no automated dismissals or credit refusals, and promise no headline number.", "Builds confidence without giving investors a target.", 0.1, "T+9 A+7 G+6 V+3 D+2", [2, "Staff bring forward real use cases because the limits reassure them", "D+7 V+6"], "A stated boundary can move adoption further than a stated ambition."],
        ],
      },
      {
        key: "regulator",
        title: "A new duty to explain automated actions",
        who: "General Counsel",
        brief: "A rule taking effect in 9 months requires a human route to contest automated decisions that affect customers.",
        decide: "Choose how to meet the duty before it takes effect.",
        tension: "Designing once versus patching each agent",
        evidence: ["3 current agents affect customer outcomes and none records why it acted.", "Legal estimates 2 of them could be redesigned as advice-only."],
        choices: [
          ["f", "Build decision records into the shared path", "Log inputs, tool calls and the responsible person for every customer-affecting action, with an appeal route.", "Covers future agents, and takes most of the window.", 2.6, "G+9 X+6 R-6 D-5", [2, "An appeal is answered in a day from the stored record", "T+5 R-5 A+4"], "If you cannot reconstruct an action you cannot defend it."],
          ["b", "Make 2 agents advisory and record the third", "Return decisions to people where possible and add logging only where the agent still acts.", "Cheaper and quick, giving up some automation.", 0.8, "R-7 G+4 V-4 T+4", [2, "The next customer-facing agent needs the same work again", "B+5 D-3"], "Removing autonomy is a legitimate way to remove an obligation."],
          ["s", "Keep agents acting and add a complaints inbox", "Offer a contact address now and improve records if complaints show a need.", "Little effort, with a weak position if challenged.", 0.2, "D+6 V+5 R+8 G-3", [2, "Complaints arrive that nobody can investigate", "R+8 T-6 A-4"], "A contact route without evidence behind it is not an appeal."],
        ],
      },
    ],
  },
  {
    title: "Choose what agents work on first",
    framework: "Blast radius and value-based workflow selection",
    questions: [
      {
        key: "triage-or-refunds",
        title: "Ticket triage or refunds first",
        who: "COO",
        brief: "Two candidates are ready. Triage is high volume and reversible. Refunds move money and finance wants the savings.",
        decide: "Pick the first workflow to hand to an agent.",
        tension: "Safe learning versus visible financial return",
        evidence: ["Triage runs 6,000 actions a week and a wrong route costs about 20 minutes.", "Refunds run 900 a week worth $410,000, 40% are under $250 and errors are rarely recovered."],
        choices: [
          ["b", "Automate triage and shadow refunds", "Let the agent route tickets and only propose refunds, comparing its proposals with staff decisions.", "Learns on safe work, while finance waits on the savings it asked for.", 1.6, "V+1 D+2 T+3 A-6", [2, "Shadow results show which refund types are safe to release", "V+7 D+4 G+3"], "Shadow mode buys evidence on risky work without carrying its risk."],
          ["s", "Start with refunds under a $250 cap", "Let the agent issue small refunds now and raise the cap as confidence grows.", "Real money saved early, with real money lost on errors.", 1.2, "V+14 D+10 R+6", [1, "Customers learn that small repeat claims are approved automatically", "R+7 B+3"], "A per-action cap does not limit what happens 900 times a week."],
          ["f", "Fix refund rules before automating either", "Spend the quarter turning refund judgment into written policy with examples.", "Better foundations, and finance sees nothing this quarter.", 0.9, "G+7 B-6 D-11 V-9 A-6", [2, "Clear rules make both agents and new staff more consistent", "X+5 T+4 D+4"], "An agent cannot follow a policy that lives in people's heads."],
        ],
      },
      {
        key: "coding-agent",
        title: "Coding agents want merge rights",
        who: "CTO",
        brief: "Engineers report large gains from coding agents and ask to let them merge small changes without review.",
        decide: "Set what coding agents may change unreviewed.",
        tension: "Engineering throughput versus unreviewed production code",
        evidence: ["Agents opened 420 changes last month and reviewers rejected 12%.", "The payment service has tests covering 44% of its code."],
        choices: [
          ["b", "Auto-merge docs, tests and dependency patches", "Allow unreviewed merges only where a failing check or a rollback catches mistakes.", "Modest gain with a clear boundary to defend.", 0.5, "D+6 V+4 X+3 R+2", [2, "A dependency patch passes every check and slows checkout for a day", "R+5 X-3 A-3"], "Autonomy is safest where verification is automatic."],
          ["f", "Raise test coverage before any auto-merge", "Invest in tests and rollback for critical services, keeping human review meanwhile.", "Slower now, and it improves human changes too.", 2.0, "X+11 B-7 D-5", [2, "Strong tests let autonomy widen without new debate", "D+9 V+5 R-4"], "Your test suite is the agent's supervisor."],
          ["s", "Let agents merge anything that passes checks", "Trust the pipeline and revert when something breaks.", "Big speed gain, limited by how good the checks are.", 0.2, "D+11 V+8 R+9 B+5", [1, "A passing change alters payment rounding and runs for six days", "R+6 A-6 X-4"], "Passing checks proves only what the checks cover."],
        ],
      },
      {
        key: "finance-close",
        title: "Finance wants agents in month-end close",
        who: "CFO",
        brief: "Close takes 9 days. A vendor claims an agent can post reconciliations and cut it to 5.",
        decide: "Decide the agent's role in the close.",
        tension: "Speed of close versus control evidence",
        evidence: ["62% of reconciliations match on simple rules today.", "Auditors require that the person posting an entry differs from the person approving it."],
        choices: [
          ["b", "Agent matches and drafts, staff post", "Let the agent prepare entries with its evidence attached while two people keep posting and approval.", "Saves preparation time and keeps separation of duties.", 1.1, "V+4 D+1 G+4 T-2", [2, "Auditors accept the attached evidence and ask for it elsewhere", "G+5 A+4 X+3"], "An agent that prepares and approves breaks segregation of duties."],
          ["f", "Replace the simple matches with fixed rules first", "Script the 62% that needs no judgment and revisit agents for the rest.", "Cheap and predictable, with less to announce.", 0.6, "B-8 X+6 V+3 A-4", [2, "The remaining exceptions form a clean, narrow job for an agent", "V+5 D+4"], "Not every automation problem is an agent problem."],
          ["s", "Let the agent post entries under a threshold", "Automate posting below $10,000 and sample them after close.", "Fastest close, with a control auditors may reject.", 1.4, "V+10 D+9 G-5 R+7", [1, "Auditors flag entries with no independent approver", "A-7 R+4 D-5"], "A threshold limits each error, not the control failure."],
        ],
      },
      {
        key: "it-ops",
        title: "Night incidents and no one awake",
        who: "VP Infrastructure",
        brief: "On-call engineers are burning out and ask for an agent that can restart and reconfigure production systems.",
        decide: "Choose what an operations agent may do at night.",
        tension: "Relief for people versus automated change in production",
        evidence: ["70% of night pages are resolved by 1 of 8 known runbook steps.", "5 alerts cause 60% of night pages and none has ever needed action."],
        choices: [
          ["b", "Automate the 8 runbook steps, page for the rest", "Give the agent only the tested restarts and clears, with every run logged and reversible.", "Removes most pages while novel faults still wake someone.", 1.0, "T+5 V+4 X+2 R+4", [2, "Better rested engineers fix root causes behind repeat pages", "X+7 B-5"], "A fixed menu of tested actions is a strong permission boundary."],
          ["s", "Silence and fix the 5 noisiest alerts this week", "Leave agents out of production for now and remove the pages that never needed anyone.", "Fast relief with no new automation to show.", 0.1, "T+10 X+7 D+8 V+4 B-6 R-4", [2, "One silenced alert would have warned of a filling disk", "R+3 X-3"], "Check whether the problem needs an agent before buying one."],
          ["f", "Clean up alerts and runbooks before automating", "Remove noisy alerts and write missing runbooks while people stay in the loop.", "Attacks the cause, while the same tired people keep taking the calls.", 1.3, "B-7 X+7 T-10 D-7 R+3", [2, "Page volume falls and remaining incidents are well understood", "T+9 D+5"], "Automating noise preserves the noise."],
        ],
      },
      {
        key: "customer-chat",
        title: "Customer service wants an agent that acts",
        who: "Chief Customer Officer",
        brief: "The chat assistant answers questions today. The team wants it to change orders and issue credits.",
        decide: "Decide which customer actions the assistant takes.",
        tension: "Resolving in one conversation versus manipulation by users",
        evidence: ["31% of chats end in a handoff only to change an address or delivery date.", "Testers talked the assistant into an unearned credit in 4 of 50 attempts."],
        choices: [
          ["b", "Allow address and date changes only", "Release the two common, checkable actions after identity verification, keeping credits with staff.", "Most of the convenience without the money.", 0.9, "V+7 D+5 T+2 R+1", [2, "Handoffs drop and staff take on harder cases", "V+5 T+4"], "Choose actions whose correctness the system can verify."],
          ["f", "Move limits out of the prompt into the tools", "Enforce credit and change limits in the service itself, then release actions.", "Misses the holiday peak, but a persuasive user cannot argue with code.", 1.9, "X+10 R-5 G+4 D-9 V-6", [1, "Manipulation attempts fail at the service no matter what the model says", "V+9 R-4 A+3"], "A prompt states intent. Only the tool can enforce a limit."],
          ["s", "Release credits with a stronger prompt", "Tighten instructions and launch all actions for the holiday peak.", "Quick wins and a known weakness left open.", 0.3, "V+9 D+10 R+10", [1, "A method for extracting credits circulates online", "R+7 A-6 V-5"], "4 in 50 failures becomes thousands at customer volume."],
        ],
      },
      {
        key: "hr-screening",
        title: "Hiring managers ask for a screening agent",
        who: "CHRO",
        brief: "Recruiters face 9,000 applications a month and want an agent to reject weak ones automatically.",
        decide: "Set the agent's part in screening applicants.",
        tension: "Recruiter capacity versus decisions about people",
        evidence: ["Recruiters spend 6 minutes per application.", "Booking and status questions take 35% of recruiter time."],
        choices: [
          ["b", "Agent summarizes, recruiters decide", "Produce consistent summaries against the job criteria with no score and no rejection.", "Keeps judgment with people, though recruiters still open every application.", 0.7, "V+2 D-3 T+4 R-2", [2, "Candidates and works council accept the process as fair", "A+5 T+3"], "Summarizing supports a decision. Ranking starts to make it."],
          ["s", "Use the agent only to schedule and answer applicants", "Hand it booking and status questions, and keep every screening judgment with recruiters.", "Frees time without touching who gets hired.", 0.2, "V+9 D+9 T+6 A+4 R-2", [2, "Applicants like the fast replies and more of them apply, so the queue grows", "V+4 D-3"], "The best first task near a sensitive decision may be the one beside it."],
          ["f", "Audit past hiring data before any tool", "Test for bias and define job criteria properly, then decide what to automate.", "Responsible groundwork while 9,000 applications a month keep arriving.", 1.2, "G+8 R-4 T-4 D-11 V-7", [2, "Clear criteria speed human screening even without an agent", "D+6 B-5 X+2"], "You cannot test an agent for fairness against undefined criteria."],
        ],
      },
    ],
  },
  {
    title: "Give agents identity and access",
    framework: "Least privilege and non-human identity",
    questions: [
      {
        key: "shared-credentials",
        title: "Agents running as developers",
        who: "CISO",
        brief: "4 agents act with developers' personal credentials, including admin rights.",
        decide: "Replace the borrowed access.",
        tension: "Fixing identity properly versus keeping agents running",
        evidence: ["One developer's token reaches 31 systems and the agent needs 3.", "Rebuilding identities for all 4 takes an estimated 8 weeks."],
        choices: [
          ["f", "Issue each agent its own scoped identity", "Create per-agent credentials limited to required calls, short-lived and logged.", "The durable fix, with some agents paused during rebuild.", 2.2, "R-11 G+6 X+5 D-6", [2, "Agents are now traceable, and teams queue for new permissions", "X+7 R-4 D-4"], "If you cannot tell agent actions from human ones you cannot investigate either."],
          ["b", "Strip admin rights now, rebuild in order of risk", "Remove the dangerous permissions this week and migrate identities one agent at a time.", "Quick reduction, with borrowed accounts lingering.", 0.9, "R-7 D-2 G+3", [2, "The last agents stay on personal tokens longer than planned", "B+6 R+3"], "Cutting scope first is cheap. Finishing the migration is the hard part."],
          ["s", "Move them to one shared service account", "Get off personal tokens quickly by giving all agents a single powerful account.", "Easy to do and it concentrates the risk.", 0.3, "D+6 V+3 R+6 G-4", [1, "An incident cannot be traced to any particular agent", "R+6 X-7 B+5"], "A shared account fixes the wrong half of the problem."],
        ],
      },
      {
        key: "injection",
        title: "A document told an agent what to do",
        who: "CISO",
        brief: "In testing, hidden text in a supplier invoice made an agent export a customer list.",
        decide: "Choose the defense against instructions in untrusted content.",
        tension: "Keeping broad agent reach versus containing hostile input",
        evidence: ["The agent reads external documents and can also send email.", "A filtering product blocks 92% of known injection samples."],
        choices: [
          ["f", "Separate reading untrusted content from acting", "An agent that reads outside material gets no send or export rights, and limits sit in the tool layer.", "Strong containment that means redesigning two workflows.", 2.3, "R-12 X+8 D-7", [2, "A live injection attempt reaches a reader with nothing to exploit", "A+6 T+3 R-3"], "Assume the model can be fooled and limit what a fooled model can do."],
          ["b", "Restrict outbound destinations and watch exports", "Allow sending only to approved addresses and alert on bulk data movement.", "Cuts the obvious path while other misuse remains.", 0.9, "R-3 X+3 G+2 D-2", [1, "A new hidden instruction changes a payment instead of sending mail", "R+8 X-4 A-4"], "Egress limits are a cheap and effective second line."],
          ["s", "Add the injection filter and carry on", "Buy the filtering product and keep agent permissions as they are.", "Fast, and it leaves about 1 in 12 known attacks through.", 0.5, "D+5 R+4 A+2", [2, "A new injection pattern passes the filter and sends data out", "R+10 A-7 T-3"], "A filter lowers the odds. It does not bound the damage."],
        ],
      },
      {
        key: "gateway",
        title: "Every team is wiring its own tools",
        who: "Enterprise Architect",
        brief: "5 teams have built separate tool connectors for the same CRM, each with different permissions and logging.",
        decide: "Decide how agents reach business systems.",
        tension: "Team autonomy versus one enforceable control point",
        evidence: ["2 of the 5 connectors keep no record of calls.", "A shared tool gateway is estimated at 2 engineers for 2 quarters."],
        choices: [
          ["f", "Build a shared tool gateway", "One place that authenticates agents, enforces limits, records calls and can switch any of them off.", "A platform that takes two quarters, while the 5 connectors keep running.", 3.4, "G+9 X+8 B-5 D-12 V-7 A-5 R+3", [2, "New agents connect in days, and the gateway becomes one point of failure", "D+10 V+6 R-5 X-5"], "A gateway turns policy into something that runs."],
          ["b", "Set a connector standard and check against it", "Require logging, scopes and an off switch, and let teams keep their own code.", "Less to build, more to police.", 0.8, "G+6 R-4 T+3", [2, "Connectors drift from the standard between reviews", "B+5 R+3"], "A standard without a shared runtime depends on discipline."],
          ["s", "Let teams keep their connectors", "Keep delivery moving and consolidate once patterns settle.", "No delay, with fragmentation hardening.", 0.3, "D+8 V+5 B+8", [2, "Revoking one compromised agent means hunting through five codebases", "R+9 X-7"], "Consolidation gets more expensive with every agent added."],
        ],
      },
      {
        key: "kill-switch",
        title: "Who can stop an agent at 2 a.m.",
        who: "COO",
        brief: "An agent looped overnight and closed 260 support cases. The person who could stop it was asleep.",
        decide: "Put stop authority in place.",
        tension: "Stopping quickly versus stopping the business needlessly",
        evidence: ["It took 5 hours to revoke the agent's access.", "The on-call desk can already disable any account in 10 minutes, day or night."],
        choices: [
          ["b", "Give on-call staff a per-agent off switch", "Let the on-duty lead pause any single agent, with a written fallback to manual work.", "Fast stops, relying on people noticing.", 0.6, "R-3 X+3 T+1 G+3", [2, "A loop starts at 3 a.m. and nobody notices for two hours", "R+7 A-5 X-3"], "A stop button needs a named holder and a rehearsed fallback."],
          ["f", "Add automatic rate limits and circuit breakers", "Pause agents on unusual volume or reversal rates, and drill the recovery.", "Catches runaways without a human, after real engineering.", 1.8, "X+10 R-8 D-5", [1, "A loop is halted after 20 cases instead of 260", "R-3 T+4 A+3"], "Machines act faster than a pager, so the first brake should be automatic."],
          ["s", "Add agents to the existing account-disable runbook", "Treat each agent like a compromised user, so the on-call desk can lock it in minutes.", "Uses a drill people know, without any manual fallback plan.", 0.1, "R-9 X+7 G+5 T+4 D+3", [1, "The first real stop shows one process has no manual fallback", "D-4 A-2"], "A control people already practice beats a better one they have never used."],
        ],
      },
      {
        key: "data-access",
        title: "An agent that needs to see everything",
        who: "Chief Data Officer",
        brief: "An analytics agent would be far more useful with read access to all warehouse data, including pay and health fields.",
        decide: "Set what data the agent can read.",
        tension: "Better answers versus exposure through a helpful interface",
        evidence: ["The warehouse holds 1,400 tables and 90 contain sensitive fields.", "The data office audited sensitivity tags on all 1,400 tables last month."],
        choices: [
          ["b", "Open curated datasets with sensitive fields removed", "Publish governed views for the common questions and add more on request.", "Safe, with many of the questions people ask left unanswered.", 1.3, "V+1 G+5 R-3 D-4 A-4", [2, "The views become trusted, and requests for more outrun the data team", "B-6 A+4 D-3"], "Data the agent cannot read cannot leak through it."],
          ["f", "Make the agent query as the person asking", "Pass each user's identity through so existing access rules apply to every answer.", "Correct by design, and it exposes weak rules already in place.", 2.5, "X+8 G+7 R-6 D-10 V-4", [2, "Stale permissions are found and fixed across the warehouse", "R-5 B-4 T+4"], "An agent should not be a way around the user's own limits."],
          ["s", "Open the untagged tables today", "Give read access to every table without a sensitive tag and keep the 90 tagged ones closed.", "Very useful at once, and only as safe as the tagging.", 0.2, "V+12 D+11 A+7 R-4 G+6 X+4", [2, "One sensitive field turns up in a table nobody tagged", "R+4 B+3 T-2"], "Controls you already trust can carry a new tool."],
        ],
      },
      {
        key: "multi-agent",
        title: "Agents asking other agents to act",
        who: "CTO",
        brief: "A sales agent now asks a billing agent to apply discounts, using the billing agent's wider rights.",
        decide: "Set the rule for agents delegating to each other.",
        tension: "End-to-end automation versus borrowed authority",
        evidence: ["41 discounts last week exceeded what the sales agent could grant itself.", "No log links the billing change back to the original request."],
        choices: [
          ["f", "Carry the original requester's limits through", "Every delegated call keeps the first caller's permissions and a shared trace ID.", "Closes the loophole with real platform work.", 2.1, "X+8 G+8 R-8 D-5", [2, "New agent chains are safe by default and easy to audit", "D+6 V+5"], "Delegation should narrow authority, never widen it."],
          ["b", "Require a person for cross-agent money moves", "Let agents coordinate freely but hold any financial change for approval.", "Contains the costly cases and adds a queue.", 0.7, "R-6 V+7 D+3 T+3 G+2", [2, "Approvers cannot see why the request was made", "D-4 T-4"], "Approval without context is a weak check."],
          ["s", "Allow chaining and review discounts monthly", "Keep the automation that works and audit totals afterwards.", "Smooth for customers, with authority nobody granted.", 0.3, "V+9 D+8 R+8 G-6", [1, "Margin leaks through discounts no person agreed to", "V-9 A-7 B+4"], "A monthly review finds the loss after it has happened."],
        ],
      },
    ],
  },
  {
    title: "Redesign the human work",
    framework: "Meaningful human oversight",
    questions: [
      {
        key: "approval-fatigue",
        title: "Approvals in six seconds",
        who: "COO",
        brief: "Reviewers approve 1,400 agent actions a day and median review time is 6 seconds.",
        decide: "Make human review meaningful again.",
        tension: "Coverage of every action versus attention on the risky ones",
        evidence: ["2 wrong account closures passed review last month.", "About 85% of actions are low-value address and tag updates."],
        choices: [
          ["b", "Review by risk and sample the rest", "Send closures and money moves to full review and check a random 5% of routine updates.", "Attention goes where it matters, and some routine errors slip.", 0.6, "T+6 R-5 D+4 V+3", [2, "Reviewers start catching problems and proposing rule changes", "X+5 G+4 T+3"], "Reviewing everything often means reviewing nothing."],
          ["f", "Rebuild the review screen with evidence", "Show what the agent saw, what will change and how to undo it, with a minimum review standard.", "Better judgment later, while six-second approvals continue.", 1.7, "X+7 G+6 T-3 D-10 V-5 R+5", [2, "Review data shows which actions never need a person", "D+9 V+4 R-3"], "A person can only oversee what they can see."],
          ["s", "Drop approvals reviewers nearly always give", "Make the high-approval actions autonomous and free the team.", "Big capacity gain that removes the remaining check.", 0.2, "D+10 V+9 R+8 T+2", [2, "An error repeats thousands of times before a customer reports it", "R+7 T-6 A-4"], "A high approval rate can mean good actions or bored reviewers."],
        ],
      },
      {
        key: "roles",
        title: "What happens to the triage team",
        who: "CHRO",
        brief: "An agent can do most of what a 40-person triage team does, and the team knows it.",
        decide: "Tell the team what comes next.",
        tension: "Capturing savings versus keeping the people who know the exceptions",
        evidence: ["The team handles about 300 unusual cases a week that the agent gets wrong.", "6 of the 40 have resigned since the pilot was announced."],
        choices: [
          ["f", "Retrain them as supervisors and exception owners", "Fund new roles, pay bands and training, with places for most of the team.", "Keeps knowledge and trust, at a cost the savings plan never included.", 3.0, "T+10 X+6 V-4 D-8 A-5", [2, "Exceptions become tests, and some retrained staff leave for better pay", "V+8 X+6 B-4 T-3"], "The people doing the work are your best evaluators."],
          ["b", "Redeploy through attrition with a written promise", "Commit to no forced exits for a year while roles change as people move.", "Affordable and humane, with savings arriving slowly.", 1.0, "T+7 A-3 D+2", [2, "Some strong people leave anyway for clearer roles elsewhere", "X-4 V+5"], "A promise helps only when the new work is described."],
          ["s", "Cut the team once the agent is live", "Book the headcount saving in this year's plan.", "Fast savings, and exception knowledge walks out.", 0.8, "V+11 A+5 T-12", [1, "Unusual cases pile up with nobody who knows how to handle them", "X-8 R+7 D-6"], "Savings booked before exceptions are understood often reverse."],
        ],
      },
      {
        key: "skills",
        title: "New staff never learn the job",
        who: "Head of Operations",
        brief: "Agents now draft the work that used to train new hires. Recent joiners cannot spot a wrong draft.",
        decide: "Protect the skill needed to check agents.",
        tension: "Productivity today versus competent reviewers tomorrow",
        evidence: ["New hires accepted 9 of 10 deliberately flawed drafts in a test.", "Staff with 5 or more years caught 8 of 10."],
        choices: [
          ["b", "Keep a share of cases fully manual for trainees", "New staff work some cases unaided and compare with the agent afterwards.", "A small productivity cost for lasting judgment.", 0.5, "T+4 X+4 D-6 V-3", [2, "Trainees become reviewers who can challenge the agent", "R-6 X+5 V+3"], "Oversight is a skill, and skills need practice."],
          ["f", "Create a supervisor certification with drills", "Train and test reviewers regularly with planted errors, and require a pass to approve.", "Measurable competence, and a program to run.", 1.6, "G+8 X+6 T+3 D-4", [1, "Drills expose weak spots, and some reviewers resent being tested", "R-5 G+3 T-4"], "Test the human control the way you test the software one."],
          ["s", "Rely on senior staff to review", "Route checking to experienced people and let new hires use agents for output.", "Output stays high while the bench thins.", 0.2, "D+7 V+6 T-4", [2, "Two senior reviewers leave and nobody can replace them", "X-9 R+6 B+4"], "A control that rests on a few people has a retirement date."],
        ],
      },
      {
        key: "engineers",
        title: "Three engineers doing everything",
        who: "CIO",
        brief: "The same 3 engineers build agents, review traces and take incident calls.",
        decide: "Relieve the bottleneck.",
        tension: "Shipping more agents versus running the ones you have",
        evidence: ["The incident queue for agents is 23 deep.", "4 agents cause half the incidents and do under 5% of completed work."],
        choices: [
          ["b", "Stop new builds for a quarter and clear the queue", "Use the capacity to fix the noisiest agents and write handover guides.", "Stability improves while sponsors wait.", 0.4, "X+8 B-7 D-7 A-3", [2, "Stable agents need far less attention and building resumes faster", "D+8 V+4 T+4"], "Every agent shipped is an agent someone has to operate."],
          ["f", "Train existing operations staff to run agents", "Move monitoring and first response to people who already run production.", "Lasting capacity, but the 23 open incidents wait for the training.", 1.8, "X+3 T+2 G+3 D-9 V-5 R+4", [2, "Operations handles routine failures without the builders", "D+7 X+4"], "Running agents is an operations discipline, not a research one."],
          ["s", "Switch off the 4 agents that earn the least", "Retire them and point the freed capacity at the agents people depend on.", "Immediate relief, and four sponsors lose their agent.", 0.1, "X+10 B-9 D+6 R-5 V+2", [2, "A retired agent's sponsor asks for it back with a named owner", "A-4 G+4"], "Removing work is a capacity plan."],
        ],
      },
      {
        key: "trust",
        title: "Staff are quietly redoing agent work",
        who: "COO",
        brief: "Success reports show 92%, but people silently redo a share of completed actions.",
        decide: "Respond to the hidden rework.",
        tension: "Protecting the success story versus learning the truth",
        evidence: ["Sampling suggests 11% of actions are redone without being reported.", "The team's bonus is linked to the reported success rate."],
        choices: [
          ["b", "Measure corrections and unlink the bonus", "Count every human fix as useful signal and remove the reward for a high headline.", "The number drops before it improves.", 0.3, "T+9 G+5 V-4", [1, "Honest data exposes two failure types and embarrasses a sponsor", "X+5 D+4 A-4"], "If reporting a fault hurts the reporter, you will not hear about it."],
          ["f", "Instrument systems to detect every reversal", "Capture edits and undos automatically so no one has to report them.", "Reliable data later, while people go on hiding the rework.", 1.5, "X+6 G+6 D-7 V-4 T-3", [2, "Reversal rates by action type guide where autonomy is safe", "R-6 A+4 V+4"], "Measure the outcome in the system, not in a survey."],
          ["s", "Keep the measure and tell staff to stop redoing", "Ask teams to trust the agent and escalate only clear errors.", "Protects momentum and buries the evidence.", 0.1, "D+6 A+3 T-9 R+4", [2, "Uncorrected errors reach customers and the reported rate proves false", "A-9 V-7 R+4"], "Rework is often the only thing hiding a failing agent."],
        ],
      },
      {
        key: "consultation",
        title: "The works council wants a say",
        who: "CHRO",
        brief: "Employee representatives ask to review agents that monitor or direct staff work before rollout.",
        decide: "Choose how employees take part.",
        tension: "Rollout pace versus consent from the people affected",
        evidence: ["The scheduling agent would assign shifts to 2,200 people.", "An existing agreement already covers software that monitors or directs staff."],
        choices: [
          ["f", "Co-design rules for agents that direct people", "Agree with representatives what agents may decide about staff and how to appeal.", "Slower start and a durable agreement.", 1.2, "T+11 G+5 D-7", [2, "Later agents follow the rules, and one is ruled out altogether", "A+4 T+3 V-4"], "People accept limits they helped write."],
          ["b", "Consult on scheduling only, pilot elsewhere", "Run consultation where shifts are affected while other agents continue.", "Keeps progress, with the next dispute likely.", 0.5, "T-4 D+8 A+2 V+4", [2, "A second agent touching staff reopens the whole argument", "D-5 T-4"], "Case by case consultation repeats itself."],
          ["s", "Take each rollout to the monthly works council meeting", "Use the standing agenda and the existing agreement on monitoring software.", "Light process that can slip when the agenda is full.", 0.1, "T+9 D+6 V+6 A+4 G+4", [1, "One rollout waits a month for space on the agenda", "D-4 T+2"], "Check what you have already agreed before negotiating it again."],
        ],
      },
    ],
  },
  {
    title: "Decide which agents earn more",
    framework: "Evidence-based autonomy and incident management",
    questions: [
      {
        key: "widen",
        title: "A good record and a request for freedom",
        who: "CEO",
        brief: "One agent has 12 weeks of traces with 1.5% of actions corrected. Its sponsor wants all approvals removed.",
        decide: "Rule on the request for full autonomy.",
        tension: "Rewarding evidence versus trusting it too far",
        evidence: ["The record covers 3 action types but the request covers 9.", "Year-end volume is 4 times higher than anything in the 12 weeks."],
        choices: [
          ["b", "Release the 3 proven actions with a rollback trigger", "Remove approval where the record exists and withdraw it automatically if corrections pass 3%.", "Real gain, with the other actions still queued.", 0.9, "V+7 D+6 R+2 G+4", [1, "The trigger fires twice at peak and work falls back on staff", "X+4 G+3 D-4"], "Autonomy should be earned per action and be reversible."],
          ["f", "Test all 9 actions on replayed and hostile cases", "Build an evaluation set including peak volume and attacks before any change.", "Strong evidence later, and no relief before the year-end peak.", 2.4, "X+9 G+7 D-11 A-9 V-6", [1, "Testing finds two actions that fail under load before customers do", "R-9 V+5"], "A quiet record says little about conditions you have not had."],
          ["s", "Remove approvals before year end", "Grant the request to absorb peak volume without extra staff.", "Solves the peak by betting on untested actions.", 0.3, "V+11 D+10 R+9 G-4", [1, "An untested action misfires at peak volume", "R+9 T-6 V-6"], "Removing checks just before the busiest period stacks two risks."],
        ],
      },
      {
        key: "incident",
        title: "The first serious agent incident",
        who: "Board",
        brief: "An agent sent 4,000 customers another customer's order details. The board meets Friday.",
        decide: "Choose the response to the incident.",
        tension: "Containment and candor versus keeping the program alive",
        evidence: ["The cause was one agent's cached context, fixed within 3 hours.", "Privacy law requires telling the regulator within 72 hours."],
        choices: [
          ["b", "Notify, pause that agent class and report openly", "Tell customers and regulators, stop agents that send personal data and publish the findings internally.", "Painful week and a program that can be believed.", 1.0, "G+8 T+6 R-6 V-4", [1, "The review hardens every outbound agent and delays two launches", "X+7 R-5 D-4"], "How the first incident is handled sets what people report later."],
          ["f", "Halt all agents until an independent review", "Stop everything that acts and bring in outside assessors.", "Maximum caution at the cost of all current value.", 2.8, "R-10 X+5 V-10 D-10 A-3", [2, "Agents return in stages with controls assessors accepted", "G+9 T+4 R-4"], "A full stop is justified when you do not know the blast radius."],
          ["s", "Fix the bug, notify quietly and continue", "Meet the legal minimum and avoid disrupting the roadmap.", "Keeps momentum while the underlying pattern stays.", 0.4, "D+6 V+4 R+7 T-7", [1, "The same class of fault appears in a second agent", "R+9 A-10 T-4"], "Fixing the instance leaves the class of failure open."],
        ],
      },
      {
        key: "scale-case",
        title: "Asking for the scale budget",
        who: "CFO",
        brief: "The program claims $18M of savings. Finance can trace $5M.",
        decide: "Choose what to put in front of the board.",
        tension: "Funding the future versus standing behind the number",
        evidence: ["The other $13M is hours saved with no change in cost.", "Model and tool usage fees ran 2.1 times the estimate."],
        choices: [
          ["b", "Ask on the $5M with gates for more", "Present traced savings, show the rest as capacity and release funding against results.", "Smaller approval that survives audit.", 0.5, "A+4 V+1 G+5 D-4", [1, "The smaller budget delays two workflows that were ready", "D-6 V-4 A+3"], "Capacity saved is not money saved until something changes."],
          ["f", "Delay until unit cost per action is known", "Spend a quarter measuring fully loaded cost and value by workflow.", "Better decisions later, after this year's budget has been divided.", 1.4, "G+6 B-5 D-10 A-10 V-6", [1, "Two agents that cost more than they save are switched off", "V+8 B-4"], "Cost per completed action is the number that scales."],
          ["s", "Ask for expansion on the $18M", "Lead with the large figure while enthusiasm is high.", "More money now and a promise to repay later.", 0.6, "D+13 V+17 A+9 B+4", [1, "The next finance review cannot find the savings", "A-13 V-7 D-4"], "An untraceable number becomes your next commitment."],
        ],
      },
      {
        key: "model-change",
        title: "The model underneath is being retired",
        who: "CTO",
        brief: "The provider retires the model behind 5 agents in 90 days.",
        decide: "Plan the change of model.",
        tension: "A quick swap versus proving behavior is unchanged",
        evidence: ["The replacement scores higher on public benchmarks.", "The provider's contract grants a 6-month extension on request."],
        choices: [
          ["f", "Build regression cases for all 5 before switching", "Turn traces and past errors into tests each agent must pass, with autonomy reduced until it does.", "Protects behavior and uses most of the 90 days, with autonomy cut back meanwhile.", 2.0, "X+10 G+6 B-6 D-9 A-4", [1, "The next model change takes a week instead of a quarter", "D+8 V+4 R-4"], "Benchmarks measure the model, not your workflow."],
          ["b", "Switch with approvals back on for a month", "Move on schedule and have people check actions until results hold.", "Low effort, paid for in reviewer time.", 0.7, "R-3 D-3 X+3 T-2", [1, "Reviewers catch a change in refund behavior early", "R-4 G+2"], "Temporary approval is a reasonable stand-in for missing tests."],
          ["s", "Request the contract's 6-month extension", "Keep the old model longer and write tests at a normal pace.", "Buys time, and only delays the move.", 0.1, "R-10 X+10 D+8 G+6 A+4 V+4 T+4", [2, "The extra time is half spent before anyone writes a test", "B+5 D-2"], "Buying time is a sound move when you say what the time is for."],
        ],
      },
      {
        key: "retire",
        title: "Agents nobody uses still have access",
        who: "CISO",
        brief: "19 agents have had no sponsor activity for 3 months and still hold live credentials.",
        decide: "Deal with the idle agents.",
        tension: "Tidiness and safety versus breaking something unseen",
        evidence: ["4 of the 19 still run scheduled jobs.", "Each idle agent costs about $3,000 a month."],
        choices: [
          ["b", "Suspend credentials, delete after 30 quiet days", "Switch off access now, restore on request and remove what nobody asks for.", "Quick cleanup with a safety net.", 0.3, "R-7 B-6 V+2", [1, "One owner reclaims a job and the other 18 are removed cleanly", "R-2 X+4"], "Suspend before delete makes cleanup reversible."],
          ["f", "Introduce an expiry date for every agent", "Each agent needs a named owner to renew it, or its access ends.", "Stops the problem recurring, while the 19 keep their access until the rule starts.", 1.1, "G+9 R+3 D-6 T-3", [2, "Sprawl stays flat as the number of agents grows", "B-7 G+3 X+3"], "Access that must be renewed does not quietly pile up."],
          ["s", "Leave them until someone complains", "Avoid breaking scheduled jobs and revisit at year end.", "No disruption and a growing unwatched surface.", 0.1, "D+4 R+7 B+6", [1, "A forgotten credential is used to reach customer data", "R+10 A-8 X-4"], "Unused access is risk with no return."],
        ],
      },
      {
        key: "operating-model",
        title: "Who runs the fleet next year",
        who: "CEO",
        brief: "Agents now number 60 across 8 functions and every function wants its own rules.",
        decide: "Choose the operating model for the next year.",
        tension: "Speed in the functions versus one standard of care",
        evidence: ["3 functions have their own review boards and 5 have none.", "An audit found 90% of agent problems came from 4 missing basics."],
        choices: [
          ["b", "Central guardrails, local ownership", "One platform, identity standard and incident process, with functions owning their agents and outcomes.", "Balanced, and it needs both sides to keep their part.", 1.8, "G+8 X+5 A+5 D+3", [1, "Functions dispute who pays for the platform and three launches stall", "D-6 A-7 B+3"], "Centralize what must not fail and leave the rest with the work."],
          ["f", "Central team approves and operates all agents", "Put the whole fleet under one group with deep skills.", "Consistent and safe, and a queue for everyone.", 3.2, "G+12 R-8 X+7 D-8 T-3", [1, "Functions build around the queue with unapproved tools", "R+6 A-6 B+4"], "Control that is too slow gets bypassed."],
          ["s", "Publish a one-page minimum standard", "Require an owner, a scoped identity, logs and an off switch, and change nothing else.", "Quick to adopt, with no one checking closely.", 0.2, "G+10 A+7 D+9 V+6 R-7", [2, "Two functions read one rule differently and ask for a ruling", "A-4 B+4"], "A short standard that everyone follows can beat a structure nobody has built."],
        ],
      },
    ],
  },
];

const marks = (text = ""): DecisionOption["marks"] =>
  Object.fromEntries(
    text.split(" ").filter(Boolean).map((part) => [part[0], part[1] === "+" ? 1 : -1]),
  );

/** Turns "s:R-3; b:V+2" into effects keyed by the ids of those options. */
function reaction(note: string, text: string, question: Question, id: string) {
  const changes = Object.fromEntries(
    text.split("; ").map((part) => {
      const [tag, list] = part.split(":");
      const index = question.choices.findIndex((choice) => choice[0] === tag);
      return [`${id}-${index + 1}`, effects(list)];
    }),
  );
  return { note, changes };
}

function recall(
  [theme, strength, strengthChanges, gap, gapChanges]: MemoryEntry,
  question: Question,
  id: string,
) {
  return {
    theme,
    strength: reaction(strength, strengthChanges, question, id),
    gap: reaction(gap, gapChanges, question, id),
    reported: true as const,
  };
}

function option(id: string, framework: string, choice: Choice): DecisionOption {
  const [tag, title, summary, tradeoff, cost, now, [after, label, later], coaching] = choice;
  return {
    id,
    title,
    summary,
    tradeoff,
    budgetCost: Math.round(cost * 1_000_000),
    effects: effects(now),
    delayedEffects: [{ afterRounds: after, label, effects: effects(later) }],
    tags: [TAGS[tag]],
    framework,
    coaching,
    action: `Name an owner and a review date for: ${title.toLowerCase()}.`,
  };
}

/**
 * Starts the list at a different option each time. The sound option was usually
 * written first, so always taking the first one passed. Ids do not change.
 */
const inTurn = <T,>(items: T[], turn: number): T[] => {
  const first = turn % items.length;
  return [...items.slice(first), ...items.slice(0, first)];
};

export function agenticPools(
  scenarioId: string,
  stages: ScenarioStage[],
): ScenarioRound[][] {
  return STAGES.map((stage, index) =>
    stage.questions.map((question, position) => {
      const id = `${scenarioId}-${stages[index].id}-${question.key}`;
      return {
        id,
        sequence: index + 1,
        title: question.title,
        decision: question.decide,
        tension: question.tension,
        stakeholder: question.who,
        briefing: question.brief,
        evidence: question.evidence.map((detail, i) => ({
          id: `${id}-evidence-${i + 1}`,
          type: i === 0 ? ("risk" as const) : ("operations" as const),
          title: i === 0 ? "What the data shows" : "What complicates it",
          summary: detail,
          detail: "Simulated figure for this exercise.",
        })),
        options: inTurn(
          question.choices.map((choice, i) => ({
            ...option(`${id}-${i + 1}`, stage.framework, choice),
            marks: marks(MARKS[question.key]?.[["s", "f", "b"].indexOf(choice[0])]),
          })),
          index + position,
        ),
        // Nothing comes before the first stage, so it has nothing to recall.
        ...(index > 0 && { recall: recall(RECALL[question.key], question, id) }),
      };
    }),
  );
}

export const AGENTIC_STAGE_TITLES = STAGES.map((stage) => stage.title);
