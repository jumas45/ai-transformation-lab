import type { PlayableScenario } from "./scenario";

/**
 * The second hand-authored scenario, and deliberately not the same shape as the
 * first. Silicon Horizon is a capital-intensive manufacturer with a real
 * platform, an aligned board, and a mandate everyone agrees on; the engine
 * constants added by ADR-0028 and the beam width added by ADR-0032 were tuned
 * against that one shape.
 *
 * A partnership inverts most of it. There is almost no platform (technical
 * resilience 28) and almost no shared governance (30), so ADR-0028's absorption
 * rule bites from the first round: this firm cannot carry exposure it has built
 * nothing to hold. Its people are the asset, so workforce trust starts high and
 * is the thing every efficient decision spends. And the partners do not agree
 * with each other (leadership alignment 32, the lowest in the registry), which
 * makes consensus something the player has to build rather than something they
 * start with.
 *
 * The tension that makes it a different lesson: here AI attacks the revenue
 * model itself. Every hour automated is an hour not billed, so value and
 * workforce trust pull against each other in a way no other scenario reproduces.
 * The board reflects that — it counts trust and client exposure, and discounts
 * delivery speed and the platform, which are means rather than the business.
 */
export const billableHourScenario: PlayableScenario = {
  id: "professional-services-billable-hour",
  version: "1.0.0",
  title: "The Billable Hour",
  industry: "Professional Services",
  summary:
    "A partnership of 400 lawyers and advisers has to adopt AI that makes its own billing model obsolete, without losing the people the model is built on.",
  mandate:
    "Protect realization and client confidence through an AI transition that reduces the hours the firm can bill, and hold the partnership together while doing it.",
  constraints: [
    "Revenue billed by the hour",
    "Partners who each control their own clients",
    "Client confidentiality obligations",
    "No central technology function",
    "Associate promotion tied to hours recorded",
  ],
  stages: [
    { id: "purpose", title: "Decide what AI is for here" },
    { id: "first-practice", title: "Choose the practice that changes first" },
    { id: "confidentiality", title: "Answer a confidentiality failure" },
    { id: "compensation", title: "Rewrite how people are paid" },
    { id: "price-pressure", title: "Answer the fixed-fee competitor" },
    { id: "partnership-vote", title: "Take the number to the partnership" },
  ],
  maxTurns: 6,
  apPerTurn: 1,
  startingCapital: 12_000_000,
  // A firm, not a factory: the people are strong and trusted, the platform and
  // the shared governance barely exist, and the partners do not agree.
  startingMetrics: {
    valueOutlook: 42,
    deliveryMomentum: 36,
    workforceTrust: 52,
    riskExposure: 40,
    governanceMaturity: 30,
    technicalResilience: 28,
    leadershipAlignment: 32,
    transformationDebt: 36,
  },
  // What a partnership's board counts: the people and the client relationship.
  // Delivery speed and the platform are discounted four points each — real, but
  // means rather than the business.
  scoringWeights: {
    valueOutlook: 12.5,
    deliveryMomentum: 8.5,
    workforceTrust: 16.5,
    riskExposure: 16.5,
    governanceMaturity: 12.5,
    technicalResilience: 8.5,
    leadershipAlignment: 12.5,
    transformationDebt: 12.5,
  },
  rounds: [
    {
      id: "purpose",
      sequence: 1,
      title: "Decide what AI is for here",
      decision:
        "Tell the partnership what the firm is adopting AI in order to achieve.",
      tension: "Margin on the same work versus work the firm cannot bill today",
      stakeholder: "Managing Partner",
      briefing:
        "Three practice groups have bought their own tools on their own budgets. Two partners have told clients the firm is 'using AI'; one has told a client it never will. Nobody has said what it is for.",
      evidence: [
        {
          id: "bh-purpose-realization",
          type: "financial",
          title: "Realization analysis",
          summary:
            "Document review and first-draft work is 22% of billed hours and the least defensible line on every client's bill.",
          detail:
            "Clients already discount it in negotiation. Automating it removes revenue the firm is partly failing to collect anyway — but it is also the work that fills an associate's first three years.",
        },
        {
          id: "bh-purpose-partners",
          type: "people",
          title: "Partner soundings",
          summary:
            "Partners are split roughly evenly, and the split is not by age.",
          detail:
            "The dividing line is whether a partner's book is fee-sensitive. Those competing on price want the efficiency; those competing on judgment think it cheapens the brand.",
        },
      ],
      options: [
        {
          id: "bh-purpose-margin",
          title: "Say it is for margin on the work you already have",
          summary:
            "Frame AI as recovering the write-offs on document-heavy work, and keep the billing model exactly as it is.",
          tradeoff:
            "The easiest thing to get agreement on, and it commits the firm to defending an hours model it is about to undermine.",
          budgetCost: 900_000,
          effects: [
            { metric: "valueOutlook", delta: 7 },
            { metric: "leadershipAlignment", delta: 8 },
            { metric: "deliveryMomentum", delta: 4 },
            { metric: "transformationDebt", delta: 6 },
            { metric: "governanceMaturity", delta: -2 },
          ],
          delayedEffects: [
            {
              afterRounds: 2,
              label:
                "Associates work out that recorded hours are falling and nobody has changed how they are judged.",
              effects: [
                { metric: "workforceTrust", delta: -8 },
                { metric: "transformationDebt", delta: 5 },
              ],
            },
          ],
          tags: ["value", "consensus"],
          framework: "Value realization and portfolio discipline",
          coaching:
            "Framing a change as protecting the existing model buys agreement quickly and spends it later, when the model turns out to be what was changing.",
          action:
            "Name, in the same memo, what happens to associate progression when the hours fall.",
        },
        {
          id: "bh-purpose-newwork",
          title: "Say it is for work the firm cannot sell today",
          summary:
            "Point AI at fixed-fee advisory the firm currently turns away because it cannot staff it profitably, and leave existing matters alone.",
          tradeoff:
            "Creates revenue that does not cannibalize anything, but needs capability and pricing the firm does not have.",
          budgetCost: 1_800_000,
          effects: [
            { metric: "valueOutlook", delta: 5 },
            { metric: "technicalResilience", delta: 6 },
            { metric: "governanceMaturity", delta: 4 },
            { metric: "workforceTrust", delta: 5 },
            { metric: "deliveryMomentum", delta: -5 },
            { metric: "leadershipAlignment", delta: -4 },
          ],
          delayedEffects: [
            {
              afterRounds: 2,
              label:
                "The first fixed-fee engagements land and the associates on them are not counting hours.",
              effects: [
                { metric: "valueOutlook", delta: 8 },
                { metric: "deliveryMomentum", delta: 6 },
                { metric: "workforceTrust", delta: 3 },
              ],
            },
          ],
          tags: ["foundation", "growth"],
          framework: "Business-model innovation",
          coaching:
            "Aiming a disruptive capability at work you do not currently have avoids the fight over work you do — but only if the firm can actually price and staff it.",
          action:
            "Commission a fixed-fee pricing model before promising any client a number.",
        },
        {
          id: "bh-purpose-defer",
          title: "Say nothing yet and let the practices experiment",
          summary:
            "Decline to set a firm-wide purpose, keep the tools each group has already bought, and revisit in six months.",
          tradeoff:
            "Costs almost nothing and avoids a fight, at the price of every group building something different with client data.",
          budgetCost: 200_000,
          effects: [
            { metric: "valueOutlook", delta: 6 },
            { metric: "deliveryMomentum", delta: 6 },
            { metric: "riskExposure", delta: 9 },
            { metric: "transformationDebt", delta: 8 },
            { metric: "governanceMaturity", delta: -6 },
            { metric: "leadershipAlignment", delta: 3 },
          ],
          delayedEffects: [
            {
              afterRounds: 1,
              label:
                "Two groups demonstrate real results, which makes the absence of a firm position louder rather than quieter.",
              effects: [
                { metric: "valueOutlook", delta: 5 },
                { metric: "leadershipAlignment", delta: -6 },
              ],
            },
          ],
          tags: ["defer", "decentralize"],
          framework: "Governance and decision rights",
          coaching:
            "Not deciding is a decision with a cost, and in a partnership the cost is usually that the decision gets made for you, badly, in five places at once.",
          action:
            "If you defer, at least publish what may not be put into a tool while you wait.",
        },
      ],
    },
    {
      id: "first-practice",
      sequence: 2,
      title: "Choose the practice that changes first",
      decision: "Pick where the first real change happens, and with whom.",
      tension: "The group that will succeed versus the group that matters",
      stakeholder: "Head of Practice",
      briefing:
        "Litigation support has volunteer teams and unglamorous work. Corporate has the firm's three largest clients, a sceptical practice head, and the most to lose.",
      evidence: [
        {
          id: "bh-practice-litigation",
          type: "operations",
          title: "Litigation support readiness",
          summary:
            "High-volume, well-defined work with associates who asked to be involved.",
          detail:
            "The work is repetitive enough to measure honestly, and the group carries no marquee clients — so a visible failure would be survivable and a visible success would be discounted as easy.",
        },
        {
          id: "bh-practice-corporate",
          type: "brief",
          title: "Corporate practice position",
          summary:
            "The practice head will not volunteer, and the firm's revenue concentration sits here.",
          detail:
            "Nothing changes at the firm until this group changes. Nothing here changes without either the practice head's agreement or the managing partner spending authority they will not get back.",
        },
      ],
      options: [
        {
          id: "bh-practice-willing",
          title: "Start where people volunteered",
          summary:
            "Run the first change in litigation support, with the teams that asked, and publish the measured result whatever it is.",
          tradeoff:
            "Builds a real result and a willing precedent, and proves nothing to the group that has to move next.",
          budgetCost: 1_400_000,
          effects: [
            { metric: "workforceTrust", delta: 9 },
            { metric: "technicalResilience", delta: 5 },
            { metric: "valueOutlook", delta: 4 },
            { metric: "governanceMaturity", delta: 3 },
            { metric: "leadershipAlignment", delta: -3 },
          ],
          delayedEffects: [
            {
              afterRounds: 2,
              label:
                "The published result is credible, and corporate reads it as evidence about a practice unlike theirs.",
              effects: [
                { metric: "valueOutlook", delta: 5 },
                { metric: "workforceTrust", delta: 4 },
                { metric: "leadershipAlignment", delta: -2 },
              ],
            },
          ],
          tags: ["foundation", "trust"],
          framework: "Adoption and change readiness",
          coaching:
            "Volunteers give you a true reading of whether the work improves. They do not give you a reading of whether the firm will follow.",
          action:
            "Agree the measure with a sceptic before the pilot starts, not after it succeeds.",
        },
        {
          id: "bh-practice-corporate-deal",
          title: "Buy the corporate practice's participation",
          summary:
            "Give the practice head control of scope, a protected revenue guarantee for two years, and firm funding to do it their way.",
          tradeoff:
            "Moves the group that actually matters, at the price of a precedent every other practice head will now ask for.",
          budgetCost: 3_600_000,
          effects: [
            { metric: "leadershipAlignment", delta: 10 },
            { metric: "valueOutlook", delta: 7 },
            { metric: "deliveryMomentum", delta: 6 },
            { metric: "transformationDebt", delta: 9 },
            { metric: "governanceMaturity", delta: -4 },
            { metric: "workforceTrust", delta: -3 },
          ],
          delayedEffects: [
            {
              afterRounds: 1,
              label:
                "Corporate moves, visibly and fast, and the firm's largest clients notice.",
              effects: [
                { metric: "valueOutlook", delta: 7 },
                { metric: "deliveryMomentum", delta: 4 },
              ],
            },
            {
              afterRounds: 3,
              label:
                "Two other practice heads arrive with the same terms written out.",
              effects: [
                { metric: "transformationDebt", delta: 7 },
                { metric: "leadershipAlignment", delta: -5 },
                { metric: "governanceMaturity", delta: -3 },
              ],
            },
          ],
          tags: ["speed", "accepted-risk"],
          framework: "Coalition building and decision rights",
          coaching:
            "Paying for consent works once. What it costs is the ability to refuse the same payment to everyone who watched.",
          action:
            "Write down what the firm will not concede next time, before conceding this time.",
        },
        {
          id: "bh-practice-platform",
          title: "Build the shared capability before choosing anyone",
          summary:
            "Stand up a single reviewed, client-safe environment for the whole firm and let practices come to it when they are ready.",
          tradeoff:
            "Removes the constraint every group will otherwise hit separately, and shows nothing for two quarters.",
          budgetCost: 2_600_000,
          effects: [
            { metric: "technicalResilience", delta: 12 },
            { metric: "governanceMaturity", delta: 9 },
            { metric: "transformationDebt", delta: -7 },
            { metric: "deliveryMomentum", delta: -6 },
            { metric: "valueOutlook", delta: -4 },
            { metric: "workforceTrust", delta: 2 },
          ],
          delayedEffects: [
            {
              afterRounds: 2,
              label:
                "Practices that adopt later start from something that already works and already passes review.",
              effects: [
                { metric: "deliveryMomentum", delta: 9 },
                { metric: "transformationDebt", delta: -6 },
                { metric: "riskExposure", delta: -5 },
              ],
            },
          ],
          tags: ["foundation", "readiness"],
          framework: "Enterprise readiness and responsible AI",
          coaching:
            "A firm with no technology function has to build one at some point. The only question is whether it does so once, or five times in parallel.",
          action:
            "Fund the shared environment against a named first tenant, not as a general capability.",
        },
      ],
    },
    {
      id: "confidentiality",
      sequence: 3,
      title: "Answer a confidentiality failure",
      decision:
        "Decide what the firm does about privileged material that went into an external tool.",
      tension: "The client's right to know versus the firm's exposure in saying so",
      stakeholder: "General Counsel",
      briefing:
        "An associate pasted a privileged memo into a consumer AI tool to summarize it. No leak is known. The engagement letter with that client requires notification of any disclosure to a third party.",
      evidence: [
        {
          id: "bh-conf-scope",
          type: "risk",
          title: "Scope review",
          summary:
            "Logging shows this was not isolated: 60-odd similar uses across four practices.",
          detail:
            "Most involved no privileged content. Fourteen did. The firm cannot presently tell which tool retained what, because nobody agreed terms with any of them.",
        },
        {
          id: "bh-conf-client",
          type: "brief",
          title: "Engagement terms",
          summary:
            "Notification is contractual, not discretionary, for at least one affected client.",
          detail:
            "Counsel's view is that the obligation is triggered. Two partners argue that no known leak means no disclosure, and that telling the client invites a review of every matter.",
        },
      ],
      options: [
        {
          id: "bh-conf-disclose",
          title: "Tell the clients and rebuild on terms you control",
          summary:
            "Notify every affected client, stop consumer tools firm-wide, and move the work to an environment with agreed data terms.",
          tradeoff:
            "Costs revenue and a difficult quarter with three clients, and settles what the firm is for the next ten years.",
          budgetCost: 2_200_000,
          effects: [
            { metric: "riskExposure", delta: -14 },
            { metric: "governanceMaturity", delta: 12 },
            { metric: "workforceTrust", delta: 6 },
            { metric: "technicalResilience", delta: 5 },
            { metric: "valueOutlook", delta: -6 },
            { metric: "deliveryMomentum", delta: -5 },
          ],
          delayedEffects: [
            {
              afterRounds: 2,
              label:
                "Two of the three notified clients cite the handling of it when they extend their panel appointment.",
              effects: [
                { metric: "valueOutlook", delta: 7 },
                { metric: "leadershipAlignment", delta: 5 },
                { metric: "workforceTrust", delta: 3 },
              ],
            },
          ],
          tags: ["trust", "governance"],
          framework: "Incident response and accountable AI",
          coaching:
            "In a firm that sells judgment, how a failure is handled is the product. Disclosure is expensive exactly once; concealment is expensive for as long as anyone remembers it.",
          action:
            "Notify, then publish one approved environment and make everything else a disciplinary matter.",
        },
        {
          id: "bh-conf-contain",
          title: "Contain it quietly and tighten the policy",
          summary:
            "Handle it internally, issue a firm-wide reminder about permitted tools, and notify nobody.",
          tradeoff:
            "Protects this quarter's revenue and leaves a contractual obligation unmet and a practice unchanged.",
          budgetCost: 400_000,
          effects: [
            { metric: "valueOutlook", delta: 5 },
            { metric: "deliveryMomentum", delta: 6 },
            { metric: "riskExposure", delta: 11 },
            { metric: "transformationDebt", delta: 8 },
            { metric: "workforceTrust", delta: -6 },
            { metric: "governanceMaturity", delta: -5 },
          ],
          delayedEffects: [
            {
              afterRounds: 1,
              label:
                "Nothing surfaces, and the practices read the silence as permission.",
              effects: [
                { metric: "deliveryMomentum", delta: 5 },
                { metric: "riskExposure", delta: 6 },
              ],
            },
            {
              afterRounds: 2,
              label:
                "A second incident reaches a client through their own monitoring rather than through the firm.",
              effects: [
                { metric: "riskExposure", delta: 8 },
                { metric: "workforceTrust", delta: -7 },
                { metric: "leadershipAlignment", delta: -6 },
              ],
            },
          ],
          tags: ["speed", "reactive"],
          framework: "Operational risk management",
          coaching:
            "A policy reminder addresses the associate. It does not address the absence of an approved place to do the work, which is what actually caused it.",
          action:
            "If you contain, at least give people a sanctioned tool the same week — a prohibition with no alternative is a prohibition that fails.",
        },
        {
          id: "bh-conf-freeze",
          title: "Freeze everything until the review is finished",
          summary:
            "Suspend all AI use across the firm, commission an independent review, and decide nothing until it reports.",
          tradeoff:
            "Removes the exposure completely and stops the two practices that were actually working.",
          budgetCost: 1_100_000,
          effects: [
            { metric: "riskExposure", delta: -16 },
            { metric: "transformationDebt", delta: -5 },
            { metric: "governanceMaturity", delta: 7 },
            { metric: "deliveryMomentum", delta: -11 },
            { metric: "valueOutlook", delta: -8 },
            { metric: "workforceTrust", delta: -4 },
          ],
          delayedEffects: [
            {
              afterRounds: 2,
              label:
                "The review reports, and the teams that had built something have moved on or moved firms.",
              effects: [
                { metric: "technicalResilience", delta: -5 },
                { metric: "workforceTrust", delta: -3 },
                { metric: "governanceMaturity", delta: 6 },
              ],
            },
          ],
          tags: ["control", "delay"],
          framework: "Assurance and operational readiness",
          coaching:
            "A freeze is right when the exposure is unbounded and wrong when it is merely embarrassing. The cost is rarely the delay; it is the people who stop believing the firm will finish anything.",
          action:
            "Time-box the review to weeks and name what it is allowed to conclude.",
        },
      ],
    },
    {
      id: "compensation",
      sequence: 4,
      title: "Rewrite how people are paid",
      decision:
        "Decide what replaces recorded hours in how associates are measured and promoted.",
      tension: "The measure the firm runs on versus the measure the work now needs",
      stakeholder: "Compensation Committee",
      briefing:
        "Associates in the changed practices are recording 15% fewer hours for the same output. Under the current scheme that reads as underperformance. Two have already asked whether they should stop using the tools.",
      evidence: [
        {
          id: "bh-comp-hours",
          type: "people",
          title: "Associate hours analysis",
          summary:
            "Adoption correlates negatively with recorded hours and positively with client feedback.",
          detail:
            "The firm is currently paying people less for doing the thing it asked them to do. Nobody has said this out loud in a committee meeting.",
        },
        {
          id: "bh-comp-committee",
          type: "financial",
          title: "Compensation committee position",
          summary:
            "The committee will consider a change but not a change that lowers partner distributions this year.",
          detail:
            "Any new scheme has to be funded from the efficiency it creates, which means it cannot be paid out until the efficiency is measurable.",
        },
      ],
      options: [
        {
          id: "bh-comp-outcome",
          title: "Pay for outcomes and fund it from the saving",
          summary:
            "Replace the hours target with client outcome and contribution measures, funded from the realization the change created.",
          tradeoff:
            "Fixes the contradiction at its source, and asks the committee to trust a saving that is only partly proven.",
          budgetCost: 2_800_000,
          effects: [
            { metric: "workforceTrust", delta: 14 },
            { metric: "governanceMaturity", delta: 6 },
            { metric: "valueOutlook", delta: 4 },
            { metric: "leadershipAlignment", delta: -5 },
            { metric: "deliveryMomentum", delta: -3 },
          ],
          delayedEffects: [
            {
              afterRounds: 2,
              label:
                "Adoption stops being something the firm has to push, and two lateral hires cite the scheme.",
              effects: [
                { metric: "valueOutlook", delta: 8 },
                { metric: "deliveryMomentum", delta: 7 },
                { metric: "workforceTrust", delta: 4 },
              ],
            },
          ],
          tags: ["foundation", "trust"],
          framework: "Operating-model and incentive design",
          coaching:
            "People do what they are measured on. A transformation that changes the work without changing the measure is asking them to volunteer for a pay cut.",
          action:
            "Publish the new measure before the next review cycle, not after it.",
        },
        {
          id: "bh-comp-credit",
          title: "Credit the saved hours as if they were billed",
          summary:
            "Keep the scheme and add a notional credit for hours the tools removed, calculated centrally.",
          tradeoff:
            "Removes the disincentive this year without a partnership fight, and preserves a measure everyone now knows is fictional.",
          budgetCost: 1_300_000,
          effects: [
            { metric: "workforceTrust", delta: 6 },
            { metric: "leadershipAlignment", delta: 7 },
            { metric: "deliveryMomentum", delta: 5 },
            { metric: "transformationDebt", delta: 10 },
            { metric: "governanceMaturity", delta: -3 },
          ],
          delayedEffects: [
            {
              afterRounds: 2,
              label:
                "Credit claims outgrow any saving anyone can evidence, and the committee starts arbitrating them one by one.",
              effects: [
                { metric: "transformationDebt", delta: 7 },
                { metric: "valueOutlook", delta: -6 },
                { metric: "leadershipAlignment", delta: -4 },
              ],
            },
          ],
          tags: ["balanced", "consensus"],
          framework: "Incentive design",
          coaching:
            "A workaround that keeps a broken measure alive buys a year and makes the eventual change harder, because by then the fiction has its own defenders.",
          action:
            "Set the date the notional credit ends when you set the date it starts.",
        },
        {
          id: "bh-comp-hold",
          title: "Hold the scheme and push adoption anyway",
          summary:
            "Leave compensation untouched this cycle and rely on practice heads to make the case to their associates.",
          tradeoff:
            "Costs nothing and holds the partnership steady, while the people doing the work absorb the difference.",
          budgetCost: 300_000,
          effects: [
            { metric: "leadershipAlignment", delta: 8 },
            { metric: "valueOutlook", delta: 6 },
            { metric: "deliveryMomentum", delta: 7 },
            { metric: "workforceTrust", delta: -11 },
            { metric: "transformationDebt", delta: 6 },
          ],
          delayedEffects: [
            {
              afterRounds: 1,
              label:
                "Recorded hours recover, because people quietly stop using the tools.",
              effects: [
                { metric: "valueOutlook", delta: -5 },
                { metric: "technicalResilience", delta: -4 },
                { metric: "riskExposure", delta: 4 },
              ],
            },
          ],
          tags: ["speed", "accepted-risk"],
          framework: "Adoption and change readiness",
          coaching:
            "Adoption that costs the adopter reverses the moment nobody is watching, and it reverses silently, which is why it is usually discovered a year late.",
          action:
            "If you hold, measure tool usage weekly — it is the only early warning you will get.",
        },
      ],
    },
    {
      id: "price-pressure",
      sequence: 5,
      title: "Answer the fixed-fee competitor",
      decision:
        "Decide how the firm responds to a rival pricing the same work at 40% less.",
      tension: "Defending this year's revenue versus defending the next five",
      stakeholder: "Chief Financial Officer",
      briefing:
        "A competitor has offered two of the firm's largest clients fixed fees for document-heavy work at roughly 40% below current rates, and has said publicly that AI is how. Both clients have asked the firm to respond by the end of the quarter.",
      evidence: [
        {
          id: "bh-price-cost",
          type: "financial",
          title: "Cost-to-serve model",
          summary:
            "The firm can match the price on changed practices and not on unchanged ones.",
          detail:
            "Where the change has landed, the margin at the new price is thin but real. Where it has not, matching the price means working at a loss until it does.",
        },
        {
          id: "bh-price-clients",
          type: "brief",
          title: "Client conversations",
          summary:
            "Neither client wants to move firms. Both want a reason not to.",
          detail:
            "The relationship partners believe a credible transition commitment would hold both accounts. Neither client has asked for the lowest price; both have asked for an explanation.",
        },
      ],
      options: [
        {
          id: "bh-price-match-all",
          title: "Match the price across the board",
          summary:
            "Meet the competitor's fee on all document-heavy work immediately, everywhere in the firm.",
          tradeoff:
            "Holds every account this quarter and commits practices that have not changed to loss-making work.",
          budgetCost: 3_400_000,
          effects: [
            { metric: "valueOutlook", delta: 12 },
            { metric: "deliveryMomentum", delta: 10 },
            { metric: "leadershipAlignment", delta: 5 },
            { metric: "riskExposure", delta: 9 },
            { metric: "transformationDebt", delta: 12 },
            { metric: "workforceTrust", delta: -7 },
          ],
          delayedEffects: [
            {
              afterRounds: 1,
              label:
                "Both accounts stay, every other client is told the rate holds, and the firm's pricing survives the quarter intact.",
              effects: [
                { metric: "valueOutlook", delta: 14 },
                { metric: "deliveryMomentum", delta: 5 },
                { metric: "leadershipAlignment", delta: 4 },
              ],
            },
            {
              afterRounds: 2,
              label:
                "The unchanged practices are running the new price on the old cost base, and the partners there want it reversed.",
              effects: [
                { metric: "valueOutlook", delta: -6 },
                { metric: "leadershipAlignment", delta: -7 },
                { metric: "workforceTrust", delta: -4 },
              ],
            },
          ],
          tags: ["speed", "scale"],
          framework: "Competitive pricing strategy",
          coaching:
            "Matching a price you cannot yet serve converts a competitor's advantage into your own losses, and does it across the whole book at once.",
          action:
            "If you match everywhere, publish the date each practice has to reach the cost base that supports it.",
        },
        {
          id: "bh-price-where-ready",
          title: "Match it only where the firm can serve it",
          summary:
            "Offer the fixed fee in the practices that have changed, and give the two clients a dated commitment for the rest.",
          tradeoff:
            "Defensible and honest, and it tells a competitor exactly which parts of the firm are not ready.",
          budgetCost: 1_900_000,
          effects: [
            { metric: "valueOutlook", delta: 7 },
            { metric: "governanceMaturity", delta: 5 },
            { metric: "leadershipAlignment", delta: 4 },
            { metric: "deliveryMomentum", delta: 3 },
            { metric: "riskExposure", delta: -3 },
            { metric: "transformationDebt", delta: 3 },
          ],
          delayedEffects: [
            {
              afterRounds: 2,
              label:
                "The dated commitment becomes the schedule the remaining practices are held to, by clients rather than by the firm.",
              effects: [
                { metric: "deliveryMomentum", delta: 7 },
                { metric: "valueOutlook", delta: 5 },
                { metric: "workforceTrust", delta: -3 },
              ],
            },
          ],
          tags: ["balanced", "value"],
          framework: "Value realization and portfolio discipline",
          coaching:
            "Pricing what you can actually serve turns a competitive threat into a delivery deadline, which is a problem the firm can act on.",
          action:
            "Put the practice-by-practice dates in the client letter, so they bind internally.",
        },
        {
          id: "bh-price-refuse",
          title: "Refuse to compete on price",
          summary:
            "Hold rates, argue the work is judgment rather than volume, and accept the accounts that leave.",
          tradeoff:
            "Protects margin and the firm's positioning, and bets the whole thing on clients agreeing with you.",
          budgetCost: 700_000,
          effects: [
            { metric: "leadershipAlignment", delta: 9 },
            { metric: "workforceTrust", delta: 5 },
            { metric: "transformationDebt", delta: -6 },
            { metric: "riskExposure", delta: -4 },
            { metric: "valueOutlook", delta: -10 },
            { metric: "deliveryMomentum", delta: -6 },
          ],
          delayedEffects: [
            {
              afterRounds: 2,
              label:
                "One client leaves and one stays, and the partnership treats the one that stayed as proof.",
              effects: [
                { metric: "valueOutlook", delta: -4 },
                { metric: "leadershipAlignment", delta: 6 },
                { metric: "deliveryMomentum", delta: -3 },
              ],
            },
          ],
          tags: ["stop", "positioning"],
          framework: "Competitive positioning",
          coaching:
            "Declining to compete on price is a real strategy and a comfortable place to hide. The test is whether you can name the client who paid the premium and why.",
          action:
            "Set the number of lost accounts at which this decision gets revisited, in advance.",
        },
      ],
    },
    {
      id: "partnership-vote",
      sequence: 6,
      title: "Take the number to the partnership",
      decision:
        "Decide what the firm commits to in front of the partners who have to fund it.",
      tension: "A number that will pass versus a number that is true",
      stakeholder: "Managing Partner",
      briefing:
        "The annual partnership meeting votes on next year's investment. The finance team's defensible figure is materially below what has been said to clients and to the market, and materially above what the sceptics will accept.",
      evidence: [
        {
          id: "bh-vote-evidence",
          type: "financial",
          title: "Realization to date",
          summary:
            "The audited saving is real, smaller than claimed, and concentrated in two practices.",
          detail:
            "Extrapolating it firm-wide assumes every practice changes at the rate the fastest two did, which nothing so far supports.",
        },
        {
          id: "bh-vote-partners",
          type: "people",
          title: "Vote count",
          summary:
            "The vote is close, and the undecided partners are asking for evidence rather than ambition.",
          detail:
            "The partners who have already changed will vote yes at almost any number. The ones who have not will vote against anything that reads as a commitment on their behalf.",
        },
      ],
      options: [
        {
          id: "bh-vote-audited",
          title: "Present the audited number and what it does not cover",
          summary:
            "Take the smaller, evidenced figure to the partnership together with an explicit statement of where it does not yet apply.",
          tradeoff:
            "Wins a smaller mandate that will survive contact with next year, and disappoints everyone who was promised more.",
          budgetCost: 1_200_000,
          effects: [
            { metric: "leadershipAlignment", delta: 11 },
            { metric: "governanceMaturity", delta: 8 },
            { metric: "workforceTrust", delta: 6 },
            { metric: "transformationDebt", delta: -6 },
            { metric: "valueOutlook", delta: -4 },
          ],
          delayedEffects: [
            {
              afterRounds: 1,
              label:
                "The mandate is smaller than asked for and nobody spends the year defending it.",
              effects: [
                { metric: "valueOutlook", delta: 6 },
                { metric: "deliveryMomentum", delta: 5 },
                { metric: "governanceMaturity", delta: 3 },
              ],
            },
          ],
          tags: ["evidence", "governance"],
          framework: "Evidence-based value realization",
          coaching:
            "A number that survives the year is worth more than a number that wins the room, because the second one has to be defended every quarter until it is withdrawn.",
          action:
            "State the two practices the figure comes from, by name, in the paper.",
        },
        {
          id: "bh-vote-extrapolate",
          title: "Extrapolate the two practices firm-wide",
          summary:
            "Present the figure the fastest practices imply across the whole firm, and commit to it.",
          tradeoff:
            "Wins the vote and the market narrative, and puts the firm on a number only two practices have ever produced.",
          budgetCost: 2_100_000,
          effects: [
            { metric: "valueOutlook", delta: 13 },
            { metric: "deliveryMomentum", delta: 8 },
            { metric: "leadershipAlignment", delta: 6 },
            { metric: "transformationDebt", delta: 11 },
            { metric: "riskExposure", delta: 8 },
            { metric: "workforceTrust", delta: -5 },
          ],
          delayedEffects: [
            {
              afterRounds: 1,
              label:
                "The vote passes comfortably and the committed figure is repeated externally.",
              effects: [
                { metric: "valueOutlook", delta: 7 },
                { metric: "leadershipAlignment", delta: 3 },
              ],
            },
          ],
          tags: ["speed", "value"],
          framework: "Portfolio governance",
          coaching:
            "Extrapolating your best case is how a transformation acquires a number it spends the following two years explaining. It is also, sometimes, the only way to get funded at all.",
          action:
            "Write down now what you will say in the quarter the figure is first missed.",
        },
        {
          id: "bh-vote-conditional",
          title: "Ask for a conditional mandate",
          summary:
            "Request funding released in tranches against practice-by-practice evidence, with the partnership voting again in a year.",
          tradeoff:
            "Nobody has to believe anything they do not yet believe, and the firm carries a governance overhead and a slower start.",
          budgetCost: 1_600_000,
          effects: [
            { metric: "governanceMaturity", delta: 11 },
            { metric: "leadershipAlignment", delta: 7 },
            { metric: "riskExposure", delta: -7 },
            { metric: "transformationDebt", delta: -4 },
            { metric: "deliveryMomentum", delta: -5 },
            { metric: "valueOutlook", delta: -3 },
          ],
          delayedEffects: [
            {
              afterRounds: 1,
              label:
                "The first tranche releases on evidence, and the practices that were waiting to be convinced start asking how to qualify.",
              effects: [
                { metric: "valueOutlook", delta: 5 },
                { metric: "workforceTrust", delta: 4 },
                { metric: "deliveryMomentum", delta: 4 },
              ],
            },
          ],
          tags: ["bounded", "governance"],
          framework: "Staged funding and decision rights",
          coaching:
            "A conditional mandate converts a disagreement about belief into an agreement about evidence, which is the only kind of agreement a divided partnership can actually keep.",
          action:
            "Define the qualifying evidence for tranche two before tranche one is released.",
        },
      ],
    },
  ],
  roundVariants: {
    purpose: [
      {
        id: "purpose-client-asked-first",
        sequence: 1,
        title: "Decide what AI is for here: the client asked first",
        decision:
          "Answer a client's written question about the firm's AI position before the partnership has agreed one.",
        tension: "Answering honestly versus answering usefully",
        stakeholder: "Managing Partner",
        briefing:
          "The firm's second-largest client has sent a panel questionnaire asking what AI the firm uses, on what data, and under whose supervision. It is due in ten days. The honest answer today is that nobody knows.",
        evidence: [
          {
            id: "bh-purpose-var-questionnaire",
            type: "brief",
            title: "Panel questionnaire",
            summary:
              "Three of the eight questions cannot currently be answered accurately.",
            detail:
              "The client is not hostile; the questionnaire is standard. But a wrong answer is a contractual representation, and a blank one is read as a no.",
          },
          {
            id: "bh-purpose-var-practice",
            type: "operations",
            title: "Actual usage",
            summary:
              "Four practices are using tools the firm has no record of approving.",
            detail:
              "Two are using them on client material. None of it is prohibited by anything the firm has actually written down.",
          },
        ],
        options: [
          {
            id: "bh-purpose-var-position",
            title: "Write the firm's position, then answer",
            summary:
              "Take the ten days to agree a firm-wide position on permitted use, and answer the questionnaire from it.",
            tradeoff:
              "Forces the decision the partnership has been avoiding, on a client's timetable rather than its own.",
            budgetCost: 1_500_000,
            effects: [
              { metric: "governanceMaturity", delta: 11 },
              { metric: "riskExposure", delta: -8 },
              { metric: "leadershipAlignment", delta: 5 },
              { metric: "technicalResilience", delta: 3 },
              { metric: "deliveryMomentum", delta: -4 },
              { metric: "valueOutlook", delta: -3 },
            ],
            delayedEffects: [
              {
                afterRounds: 2,
                label:
                  "The position becomes the firm's standard panel answer, and two further questionnaires are returned in a day.",
                effects: [
                  { metric: "valueOutlook", delta: 7 },
                  { metric: "deliveryMomentum", delta: 5 },
                  { metric: "governanceMaturity", delta: 3 },
                ],
              },
            ],
            tags: ["foundation", "governance"],
            framework: "Governance and decision rights",
            coaching:
              "An external deadline is the cheapest way to end an internal stalemate, provided the answer you reach is one you would have chosen anyway.",
            action:
              "Circulate the draft position to the sceptics first, not last.",
          },
          {
            id: "bh-purpose-var-reassure",
            title: "Answer reassuringly and tidy up afterwards",
            summary:
              "Describe the firm's intended controls in the present tense and align practice behaviour to the answer over the following months.",
            tradeoff:
              "Keeps the panel place and puts a representation in writing that the firm cannot yet support.",
            budgetCost: 600_000,
            effects: [
              { metric: "valueOutlook", delta: 8 },
              { metric: "deliveryMomentum", delta: 7 },
              { metric: "leadershipAlignment", delta: 4 },
              { metric: "riskExposure", delta: 13 },
              { metric: "transformationDebt", delta: 9 },
              { metric: "governanceMaturity", delta: -4 },
            ],
            delayedEffects: [
              {
                afterRounds: 1,
                label:
                  "The panel place is confirmed and the answer is quoted in the engagement letter.",
                effects: [
                  { metric: "valueOutlook", delta: 6 },
                  { metric: "leadershipAlignment", delta: 3 },
                ],
              },
              {
                afterRounds: 2,
                label:
                  "The client's own audit asks the firm to evidence what it said.",
                effects: [
                  { metric: "riskExposure", delta: 7 },
                  { metric: "workforceTrust", delta: -5 },
                  { metric: "transformationDebt", delta: 5 },
                ],
              },
            ],
            tags: ["speed", "accepted-risk"],
            framework: "Client assurance and disclosure",
            coaching:
              "Describing an intention in the present tense is the most common way a firm acquires an obligation it did not decide to take on.",
            action:
              "If you answer ahead of the reality, put the date you will be telling the truth in your own calendar.",
          },
          {
            id: "bh-purpose-var-narrow",
            title: "Answer narrowly and precisely",
            summary:
              "Describe only what is actually approved today, note that the position is under review, and offer the client a date.",
            tradeoff:
              "Costs nothing to say and tells a major client the firm is behind, in writing.",
            budgetCost: 500_000,
            effects: [
              { metric: "governanceMaturity", delta: 6 },
              { metric: "riskExposure", delta: -5 },
              { metric: "workforceTrust", delta: 4 },
              { metric: "valueOutlook", delta: -6 },
              { metric: "leadershipAlignment", delta: -3 },
            ],
            delayedEffects: [
              {
                afterRounds: 1,
                label:
                  "The client accepts the answer, notes the date, and puts the firm on a shorter panel review cycle.",
                effects: [
                  { metric: "riskExposure", delta: -4 },
                  { metric: "deliveryMomentum", delta: 4 },
                  { metric: "valueOutlook", delta: 3 },
                ],
              },
            ],
            tags: ["bounded", "evidence"],
            framework: "Evidence-based client assurance",
            coaching:
              "Saying only what is true is safe and slow, and it works precisely once the date you offered arrives. It is a promise, not an escape.",
            action:
              "Put the date in the answer, and put the same date in front of the partnership.",
          },
        ],
      },
    ],
    "first-practice": [
      {
        id: "first-practice-departure",
        sequence: 2,
        title: "Choose the practice that changes first: after the departure",
        decision:
          "Pick where the first change happens, now that the obvious candidate has gone.",
        tension: "Replacing capability versus proceeding without it",
        stakeholder: "Head of Practice",
        briefing:
          "The partner who was going to lead the first change has left for a competitor, taking two associates and the working relationship with the pilot client.",
        evidence: [
          {
            id: "bh-practice-dep-signal",
            type: "people",
            title: "Exit analysis",
            summary:
              "The departure was about the firm's pace, not its direction.",
            detail:
              "The exit interview says the firm's decision-making was the reason. Two other partners have had the same conversation with recruiters this quarter.",
          },
          {
            id: "bh-practice-dep-client",
            type: "brief",
            title: "Pilot client position",
            summary:
              "The client will continue, with someone, and has not yet chosen.",
            detail:
              "The relationship was personal rather than institutional, which is the same weakness the transformation was supposed to address.",
          },
        ],
        options: [
          {
            id: "bh-practice-dep-promote",
            title: "Promote from inside and hand over publicly",
            summary:
              "Give the work to the senior associate who was already doing it, with visible firm backing and the client relationship transferred deliberately.",
            tradeoff:
              "Signals that the change belongs to the firm rather than a person, at the cost of putting an untested lead in front of a nervous client.",
            budgetCost: 1_100_000,
            effects: [
              { metric: "workforceTrust", delta: 11 },
              { metric: "governanceMaturity", delta: 5 },
              { metric: "leadershipAlignment", delta: 3 },
              { metric: "valueOutlook", delta: -3 },
              { metric: "deliveryMomentum", delta: -2 },
            ],
            delayedEffects: [
              {
                afterRounds: 2,
                label:
                  "The client stays, and two other senior associates decline approaches from the same competitor.",
                effects: [
                  { metric: "workforceTrust", delta: 5 },
                  { metric: "valueOutlook", delta: 6 },
                  { metric: "technicalResilience", delta: 3 },
                ],
              },
            ],
            tags: ["foundation", "trust"],
            framework: "Capability and succession",
            coaching:
              "A change that only one person can lead was never a firm capability. A departure is the cheapest time to find that out.",
            action:
              "Transfer the client relationship in a meeting the firm hosts, not a call the departing partner makes.",
          },
          {
            id: "bh-practice-dep-hire",
            title: "Hire a replacement lead from outside",
            summary:
              "Recruit a partner with the capability already built and give them the mandate on arrival.",
            tradeoff:
              "Buys credibility and pace immediately, and tells everyone inside that the way to lead this is to have done it somewhere else.",
            budgetCost: 3_200_000,
            effects: [
              { metric: "deliveryMomentum", delta: 9 },
              { metric: "technicalResilience", delta: 7 },
              { metric: "valueOutlook", delta: 6 },
              { metric: "workforceTrust", delta: -8 },
              { metric: "transformationDebt", delta: 6 },
              { metric: "leadershipAlignment", delta: -3 },
            ],
            delayedEffects: [
              {
                afterRounds: 1,
                label:
                  "The hire lands and moves faster than anyone internal would have.",
                effects: [
                  { metric: "deliveryMomentum", delta: 6 },
                  { metric: "valueOutlook", delta: 5 },
                ],
              },
              {
                afterRounds: 3,
                label:
                  "Two internal candidates who were passed over leave.",
                effects: [
                  { metric: "workforceTrust", delta: -6 },
                  { metric: "technicalResilience", delta: -4 },
                ],
              },
            ],
            tags: ["speed", "partner"],
            framework: "Capability sourcing",
            coaching:
              "Hiring the capability is the fastest route and the one that teaches the firm least. Whether that matters depends on whether you need this once or repeatedly.",
            action:
              "Pair the hire with a named internal successor from the first week.",
          },
          {
            id: "bh-practice-dep-pause",
            title: "Stand the pilot down and fix why they left",
            summary:
              "Stop the first change, take the retention problem to the partnership, and restart once the decision-making has been addressed.",
            tradeoff:
              "Treats the real cause rather than the symptom, and gives up the quarter and the pilot client.",
            budgetCost: 800_000,
            effects: [
              { metric: "leadershipAlignment", delta: 9 },
              { metric: "governanceMaturity", delta: 8 },
              { metric: "transformationDebt", delta: -8 },
              { metric: "valueOutlook", delta: -7 },
              { metric: "deliveryMomentum", delta: -8 },
              { metric: "workforceTrust", delta: 2 },
            ],
            delayedEffects: [
              {
                afterRounds: 2,
                label:
                  "Decisions start being made in weeks rather than quarters, and the restart is faster than the original start was.",
                effects: [
                  { metric: "deliveryMomentum", delta: 10 },
                  { metric: "leadershipAlignment", delta: 4 },
                  { metric: "riskExposure", delta: -4 },
                ],
              },
            ],
            tags: ["stop", "reallocate"],
            framework: "Operating-model readiness",
            coaching:
              "Stopping to fix the thing that caused the failure is right when the cause will recur, and self-indulgent when it will not. A partner leaving over pace is a cause that recurs.",
            action:
              "Name the decision that took too long, and who now owns making it.",
          },
        ],
      },
    ],
    confidentiality: [
      {
        id: "confidentiality-vendor-change",
        sequence: 3,
        title: "Answer a confidentiality failure: the vendor changed the terms",
        decision:
          "Decide what the firm does about a supplier that has quietly begun retaining submitted content.",
        tension: "Everything that was compliant yesterday versus what is compliant today",
        stakeholder: "General Counsel",
        briefing:
          "The tool three practices standardized on has updated its terms to retain submitted content for model improvement, effective last month. The firm was notified by email. Nobody read it.",
        evidence: [
          {
            id: "bh-conf-var-terms",
            type: "risk",
            title: "Terms comparison",
            summary:
              "The change is real, retrospective in effect, and buried in a routine update.",
            detail:
              "Content submitted since the effective date is in scope. The vendor offers an enterprise tier that excludes retention, at roughly four times the price the practices are paying.",
          },
          {
            id: "bh-conf-var-usage",
            type: "operations",
            title: "Usage in the window",
            summary:
              "Roughly 900 submissions in the affected period, an unknown share of them client material.",
            detail:
              "The firm cannot tell which without the vendor's cooperation, and asking creates a record of having asked.",
          },
        ],
        options: [
          {
            id: "bh-conf-var-enterprise",
            title: "Buy the enterprise tier and tell the affected clients",
            summary:
              "Move to terms the firm controls, pay the difference, and notify the clients whose material may be in scope.",
            tradeoff:
              "Closes the exposure properly and puts a four-times cost increase and three awkward calls on this quarter.",
            budgetCost: 2_800_000,
            effects: [
              { metric: "riskExposure", delta: -15 },
              { metric: "governanceMaturity", delta: 10 },
              { metric: "technicalResilience", delta: 7 },
              { metric: "workforceTrust", delta: 5 },
              { metric: "valueOutlook", delta: -7 },
              { metric: "deliveryMomentum", delta: -3 },
            ],
            delayedEffects: [
              {
                afterRounds: 2,
                label:
                  "Supplier terms become something the firm reviews before adopting anything, and one later tool is rejected because of it.",
                effects: [
                  { metric: "governanceMaturity", delta: 5 },
                  { metric: "riskExposure", delta: -5 },
                  { metric: "valueOutlook", delta: 4 },
                ],
              },
            ],
            tags: ["trust", "governance"],
            framework: "Third-party risk and accountable AI",
            coaching:
              "A supplier's terms are part of your control environment whether or not anyone read them. The cost of the enterprise tier is the cost of the control you assumed you already had.",
            action:
              "Make supplier terms review a condition of adoption, not a post-incident action.",
          },
          {
            id: "bh-conf-var-switch",
            title: "Switch tools and say nothing",
            summary:
              "Move the practices onto a different supplier quickly and treat the exposure as closed by the move.",
            tradeoff:
              "Stops the bleeding cheaply, leaves whatever was already submitted where it is, and tells nobody.",
            budgetCost: 1_200_000,
            effects: [
              { metric: "deliveryMomentum", delta: 5 },
              { metric: "valueOutlook", delta: 4 },
              { metric: "riskExposure", delta: 8 },
              { metric: "transformationDebt", delta: 10 },
              { metric: "governanceMaturity", delta: -4 },
              { metric: "workforceTrust", delta: -4 },
            ],
            delayedEffects: [
              {
                afterRounds: 1,
                label:
                  "The switch completes without disruption and the practices are relieved.",
                effects: [
                  { metric: "deliveryMomentum", delta: 5 },
                  { metric: "technicalResilience", delta: 3 },
                ],
              },
              {
                afterRounds: 2,
                label:
                  "A client's own supplier audit reaches the original vendor and asks the firm what was submitted.",
                effects: [
                  { metric: "riskExposure", delta: 9 },
                  { metric: "leadershipAlignment", delta: -6 },
                  { metric: "workforceTrust", delta: -4 },
                ],
              },
            ],
            tags: ["speed", "reactive"],
            framework: "Operational risk management",
            coaching:
              "Changing supplier addresses the future and does nothing about the past, which is the part a client will eventually ask about.",
            action:
              "Even if you switch quietly, write down what was submitted and when — you will need it.",
          },
          {
            id: "bh-conf-var-negotiate",
            title: "Hold use and make the vendor account for it",
            summary:
              "Suspend submissions, demand deletion and a written account of what was retained, and resume only once you have it.",
            tradeoff:
              "Gets the firm the facts it needs to decide anything, at the price of stopping three practices for an unknown number of weeks.",
            budgetCost: 900_000,
            effects: [
              { metric: "riskExposure", delta: -11 },
              { metric: "governanceMaturity", delta: 8 },
              { metric: "leadershipAlignment", delta: 4 },
              { metric: "deliveryMomentum", delta: -9 },
              { metric: "valueOutlook", delta: -5 },
              { metric: "transformationDebt", delta: -4 },
            ],
            delayedEffects: [
              {
                afterRounds: 2,
                label:
                  "The vendor confirms deletion in writing, and the firm has a precedent it uses in every later contract.",
                effects: [
                  { metric: "governanceMaturity", delta: 6 },
                  { metric: "technicalResilience", delta: 4 },
                  { metric: "workforceTrust", delta: 3 },
                ],
              },
            ],
            tags: ["control", "governance"],
            framework: "Third-party risk management",
            coaching:
              "You cannot notify a client accurately, or decide whether to, until you know what actually happened. Buying that knowledge is usually cheaper than deciding without it.",
            action:
              "Ask for the retention record in writing before you ask for anything else.",
          },
        ],
      },
    ],
    compensation: [
      {
        id: "compensation-associate-letter",
        sequence: 4,
        title: "Rewrite how people are paid: after the letter",
        decision:
          "Decide how to answer sixty associates who have put their position in writing.",
        tension: "Answering the letter versus answering the problem",
        stakeholder: "Compensation Committee",
        briefing:
          "Sixty associates have co-signed a letter saying the current scheme penalizes them for using the tools the firm asked them to use. It has been sent to the compensation committee and, deliberately, to nobody else.",
        evidence: [
          {
            id: "bh-comp-letter-content",
            type: "people",
            title: "The letter",
            summary:
              "Specific, unemotional, and correct on the facts.",
            detail:
              "It asks for one change: that the measure be fixed before the next review, not that anyone be paid more. It notes that it has not been sent externally.",
          },
          {
            id: "bh-comp-letter-market",
            type: "risk",
            title: "Lateral market",
            summary:
              "Two competitors have already moved to outcome-based associate measures.",
            detail:
              "Both are recruiting actively from firms that have not. The signatories include most of the associates the firm would least like to lose.",
          },
        ],
        options: [
          {
            id: "bh-comp-letter-meet",
            title: "Meet them, and change the measure before the review",
            summary:
              "Accept the substance, commit to the new measure in this cycle, and say so to the whole associate body rather than only the signatories.",
            tradeoff:
              "Costs the committee a concession under visible pressure, and settles the issue while it is still internal.",
            budgetCost: 2_600_000,
            effects: [
              { metric: "workforceTrust", delta: 15 },
              { metric: "governanceMaturity", delta: 5 },
              { metric: "leadershipAlignment", delta: -6 },
              { metric: "valueOutlook", delta: 3 },
              { metric: "deliveryMomentum", delta: -2 },
            ],
            delayedEffects: [
              {
                afterRounds: 2,
                label:
                  "Associate attrition falls below the market rate for the first time in three years.",
                effects: [
                  { metric: "workforceTrust", delta: 5 },
                  { metric: "valueOutlook", delta: 7 },
                  { metric: "deliveryMomentum", delta: 5 },
                ],
              },
            ],
            tags: ["foundation", "trust"],
            framework: "Operating-model and incentive design",
            coaching:
              "Conceding to a correct argument is not weakness, and treating it as weakness is how a correct argument ends up somewhere it cannot be conceded to.",
            action:
              "Answer the whole associate body, not the signatories — a private answer creates a private channel.",
          },
          {
            id: "bh-comp-letter-consult",
            title: "Open a consultation and decide next cycle",
            summary:
              "Thank the signatories, start a formal review with associate representation, and commit to a decision at the next compensation cycle.",
            tradeoff:
              "Keeps the committee's authority intact and asks sixty people to wait a year for something they have already proved.",
            budgetCost: 900_000,
            effects: [
              { metric: "governanceMaturity", delta: 8 },
              { metric: "leadershipAlignment", delta: 6 },
              { metric: "workforceTrust", delta: -4 },
              { metric: "transformationDebt", delta: 5 },
              { metric: "deliveryMomentum", delta: 2 },
            ],
            delayedEffects: [
              {
                afterRounds: 2,
                label:
                  "The consultation reaches the conclusion the letter already stated, and eleven signatories have left by then.",
                effects: [
                  { metric: "workforceTrust", delta: -7 },
                  { metric: "technicalResilience", delta: -4 },
                  { metric: "valueOutlook", delta: -4 },
                ],
              },
            ],
            tags: ["balanced", "governance"],
            framework: "Consultation and decision rights",
            coaching:
              "Process is the right answer to a question the organization has not yet worked out, and the wrong answer to one it has already answered in writing.",
            action:
              "If you consult, publish the decision date and hold it.",
          },
          {
            id: "bh-comp-letter-firm",
            title: "Restate the scheme and address it individually",
            summary:
              "Confirm the current measure stands for this cycle and have practice heads speak to signatories one by one.",
            tradeoff:
              "Preserves the committee's position and partner distributions, and converts a collective request into sixty separate grievances.",
            budgetCost: 400_000,
            effects: [
              { metric: "leadershipAlignment", delta: 10 },
              { metric: "valueOutlook", delta: 5 },
              { metric: "deliveryMomentum", delta: 4 },
              { metric: "workforceTrust", delta: -13 },
              { metric: "riskExposure", delta: 5 },
            ],
            delayedEffects: [
              {
                afterRounds: 1,
                label:
                  "Tool usage falls sharply in the practices the signatories work in.",
                effects: [
                  { metric: "valueOutlook", delta: -6 },
                  { metric: "technicalResilience", delta: -5 },
                  { metric: "transformationDebt", delta: 6 },
                ],
              },
            ],
            tags: ["speed", "accepted-risk"],
            framework: "Adoption and change readiness",
            coaching:
              "Breaking a collective position into individual conversations works. What it does not do is change the thing sixty people were right about.",
            action:
              "If you hold, track tool usage by practice weekly — the answer will arrive there first.",
          },
        ],
      },
    ],
    "price-pressure": [
      {
        id: "price-pressure-client-proposal",
        sequence: 5,
        title: "Answer the fixed-fee competitor: the client set the number",
        decision:
          "Respond to a client that has proposed its own fixed fee rather than asking for one.",
        tension: "Taking the work at their number versus deciding your own",
        stakeholder: "Chief Financial Officer",
        briefing:
          "The firm's largest client has written offering a three-year fixed fee across all document-heavy work, at a number roughly 35% below current billings. It is presented as a renewal, not a negotiation.",
        evidence: [
          {
            id: "bh-price-var-model",
            type: "financial",
            title: "Three-year model",
            summary:
              "Profitable from year two if the change lands on schedule, loss-making throughout if it does not.",
            detail:
              "The number is achievable and only on the assumption the firm completes the change it has so far completed in two practices out of nine.",
          },
          {
            id: "bh-price-var-relationship",
            type: "brief",
            title: "Relationship position",
            summary:
              "The client has offered the same terms to two other firms.",
            detail:
              "Declining does not preserve the status quo; it ends the relationship at the current renewal. The relationship partner believes a counter-proposal would be heard.",
          },
        ],
        options: [
          {
            id: "bh-price-var-accept",
            title: "Accept the client's number",
            summary:
              "Sign the three-year fixed fee as offered and commit the firm to reaching the cost base it assumes.",
            tradeoff:
              "Secures the largest relationship for three years and makes the transformation's schedule contractual.",
            budgetCost: 3_000_000,
            effects: [
              { metric: "valueOutlook", delta: 10 },
              { metric: "deliveryMomentum", delta: 9 },
              { metric: "leadershipAlignment", delta: 6 },
              { metric: "riskExposure", delta: 11 },
              { metric: "transformationDebt", delta: 9 },
              { metric: "workforceTrust", delta: -6 },
            ],
            delayedEffects: [
              {
                afterRounds: 1,
                label:
                  "The renewal is signed and the firm's largest relationship is secured through the transition.",
                effects: [
                  { metric: "valueOutlook", delta: 11 },
                  { metric: "leadershipAlignment", delta: 4 },
                  { metric: "deliveryMomentum", delta: 4 },
                ],
              },
              {
                afterRounds: 2,
                label:
                  "The practices that have not changed are being staffed against a fee that assumes they have.",
                effects: [
                  { metric: "workforceTrust", delta: -7 },
                  { metric: "transformationDebt", delta: 6 },
                ],
              },
            ],
            tags: ["speed", "scale"],
            framework: "Competitive pricing strategy",
            coaching:
              "A contractual deadline is the most effective forcing function available to a firm that cannot make itself decide. It is also the least forgiving.",
            action:
              "Publish the internal cost-base milestones the fee depends on, in the week you sign.",
          },
          {
            id: "bh-price-var-counter",
            title: "Counter with a staged fee tied to scope",
            summary:
              "Propose the client's number on the work the firm can already serve, stepping to full scope on dated milestones.",
            tradeoff:
              "Keeps the relationship and the firm's honesty, and risks the client preferring a competitor who simply said yes.",
            budgetCost: 1_700_000,
            effects: [
              { metric: "governanceMaturity", delta: 7 },
              { metric: "valueOutlook", delta: 5 },
              { metric: "leadershipAlignment", delta: 3 },
              { metric: "workforceTrust", delta: 3 },
              { metric: "riskExposure", delta: -4 },
              { metric: "deliveryMomentum", delta: -3 },
            ],
            delayedEffects: [
              {
                afterRounds: 2,
                label:
                  "The client accepts the staged version and cites it to its own board as the more credible offer.",
                effects: [
                  { metric: "valueOutlook", delta: 8 },
                  { metric: "leadershipAlignment", delta: 5 },
                  { metric: "deliveryMomentum", delta: 5 },
                ],
              },
            ],
            tags: ["bounded", "value"],
            framework: "Value realization and portfolio discipline",
            coaching:
              "Clients buying a transition are usually buying the credibility of the plan rather than the size of the discount. A staged number is evidence you have one.",
            action:
              "Attach the milestone dates to the fee steps so both sides are holding the same schedule.",
          },
          {
            id: "bh-price-var-decline",
            title: "Decline and rebuild the book elsewhere",
            summary:
              "Turn the renewal down, keep rates intact, and redirect the capacity to fixed-fee advisory the firm is already good at.",
            tradeoff:
              "Frees the firm from a commitment it cannot yet meet, and gives up its largest relationship to do it.",
            budgetCost: 1_000_000,
            effects: [
              { metric: "transformationDebt", delta: -9 },
              { metric: "riskExposure", delta: -8 },
              { metric: "workforceTrust", delta: 4 },
              { metric: "governanceMaturity", delta: 4 },
              { metric: "valueOutlook", delta: -12 },
              { metric: "deliveryMomentum", delta: -5 },
            ],
            delayedEffects: [
              {
                afterRounds: 2,
                label:
                  "The freed capacity lands on advisory work at better margin, and covers roughly half of what left.",
                effects: [
                  { metric: "valueOutlook", delta: 8 },
                  { metric: "deliveryMomentum", delta: 6 },
                  { metric: "leadershipAlignment", delta: -4 },
                ],
              },
            ],
            tags: ["stop", "reallocate"],
            framework: "Portfolio and client selection",
            coaching:
              "Declining the largest client is survivable when the capacity has somewhere better to go, and catastrophic when the decision is really about pride.",
            action:
              "Name the advisory work the capacity moves to before you send the letter.",
          },
        ],
      },
    ],
    "partnership-vote": [
      {
        id: "partnership-vote-press",
        sequence: 6,
        title: "Take the number to the partnership: with the press waiting",
        decision:
          "Decide what the firm commits to, knowing the figure will be public within a day.",
        tension: "The internal number versus the external one",
        stakeholder: "Managing Partner",
        briefing:
          "A trade publication has the partnership meeting in its diary and has asked for the firm's AI investment figure. Whatever the partners vote on will be reported, and the competitor's own number is already in print.",
        evidence: [
          {
            id: "bh-vote-press-market",
            type: "brief",
            title: "Competitor disclosure",
            summary:
              "The rival has published a figure the firm's finance team believes is gross rather than net.",
            detail:
              "Matching it on a like-for-like basis would require the firm to present its own number the same way, which its auditors have already declined to support.",
          },
          {
            id: "bh-vote-press-risk",
            type: "risk",
            title: "Disclosure review",
            summary:
              "A committed external figure becomes a statement the firm is held to by clients.",
            detail:
              "Two panel appointments this year included questions about stated AI capability. A number given to the press will be quoted back in both.",
          },
        ],
        options: [
          {
            id: "bh-vote-press-audited",
            title: "Publish the audited number and explain the difference",
            summary:
              "Give the press the evidenced figure and an explanation of why it is not comparable to the rival's.",
            tradeoff:
              "Looks smaller than the competition in print, and is the only figure the firm can still be standing behind in a year.",
            budgetCost: 1_400_000,
            effects: [
              { metric: "governanceMaturity", delta: 10 },
              { metric: "leadershipAlignment", delta: 8 },
              { metric: "riskExposure", delta: -8 },
              { metric: "workforceTrust", delta: 5 },
              { metric: "valueOutlook", delta: -6 },
              { metric: "deliveryMomentum", delta: -3 },
            ],
            delayedEffects: [
              {
                afterRounds: 1,
                label:
                  "Two clients cite the explanation approvingly in panel reviews; the trade coverage is unflattering and brief.",
                effects: [
                  { metric: "valueOutlook", delta: 7 },
                  { metric: "leadershipAlignment", delta: 3 },
                  { metric: "governanceMaturity", delta: 3 },
                ],
              },
            ],
            tags: ["evidence", "governance"],
            framework: "Evidence-based value realization",
            coaching:
              "A smaller number you can explain outlives a larger one you cannot, and in a firm that sells judgment the explanation is the thing being bought.",
            action:
              "Give the press the basis alongside the figure, so the comparison is made in your terms.",
          },
          {
            id: "bh-vote-press-match",
            title: "Publish a comparable figure",
            summary:
              "Present the number on the same gross basis the competitor used, so the two can be compared directly.",
            tradeoff:
              "Holds the firm's position in the market this week, on a basis the auditors will not sign and clients will later test.",
            budgetCost: 2_400_000,
            effects: [
              { metric: "valueOutlook", delta: 14 },
              { metric: "deliveryMomentum", delta: 7 },
              { metric: "leadershipAlignment", delta: 5 },
              { metric: "riskExposure", delta: 12 },
              { metric: "transformationDebt", delta: 10 },
              { metric: "governanceMaturity", delta: -6 },
            ],
            delayedEffects: [
              {
                afterRounds: 1,
                label:
                  "The coverage is favourable and the figure is repeated in two pitches.",
                effects: [
                  { metric: "valueOutlook", delta: 8 },
                  { metric: "deliveryMomentum", delta: 3 },
                ],
              },
            ],
            tags: ["speed", "value"],
            framework: "Market positioning",
            coaching:
              "Publishing on someone else's basis wins the comparison and hands them the definition. The bill arrives when a client asks you to reconcile it.",
            action:
              "Record the reconciliation to the audited figure now, while anyone still remembers how the number was built.",
          },
          {
            id: "bh-vote-press-decline",
            title: "Give the partnership a number and the press nothing",
            summary:
              "Vote internally, decline to give the publication a figure, and say the firm does not comment on investment levels.",
            tradeoff:
              "Keeps the firm out of a comparison it loses and cedes the public account of the market to a competitor.",
            budgetCost: 1_000_000,
            effects: [
              { metric: "riskExposure", delta: -10 },
              { metric: "governanceMaturity", delta: 6 },
              { metric: "transformationDebt", delta: -5 },
              { metric: "leadershipAlignment", delta: 4 },
              { metric: "valueOutlook", delta: -8 },
              { metric: "workforceTrust", delta: -3 },
            ],
            delayedEffects: [
              {
                afterRounds: 1,
                label:
                  "The article runs with the competitor's figure and the firm's silence, and two associates forward it internally.",
                effects: [
                  { metric: "workforceTrust", delta: -5 },
                  { metric: "valueOutlook", delta: -3 },
                  { metric: "riskExposure", delta: -3 },
                ],
              },
            ],
            tags: ["control", "positioning"],
            framework: "Disclosure and reputation management",
            coaching:
              "Declining to comment protects you from being wrong in public and guarantees someone else describes you. Silence is a position; it is rarely a neutral one.",
            action:
              "Decide what the firm will say to its own people the day the article runs.",
          },
        ],
      },
    ],
  },
};
