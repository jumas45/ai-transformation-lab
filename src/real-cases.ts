/**
 * Real events that sit close to a question. Unlike everything else in the app
 * these are true, so each one carries its source, uses the source's own claims,
 * and says where a claim was disputed. Every linked page was read against its
 * case on 25 December 2026. Read the source again before you change a claim.
 */
export interface RealCase {
  id: string;
  title: string;
  year: string;
  /** What happened, in our words. */
  happened: string;
  lesson: string;
  sources: { label: string; url: string }[];
}

export const CASES: RealCase[] = [
  {
    id: "air-canada",
    title: "Air Canada's chatbot",
    year: "2024",
    happened:
      "A chatbot on the airline's site told a grieving passenger he could claim a bereavement fare after flying. The airline's policy said otherwise. A Canadian tribunal held the airline responsible for what its site said and ordered it to pay.",
    lesson: "Customers do not separate your bot from your company, and neither did the tribunal.",
    sources: [{ label: "Civil Resolution Tribunal decision", url: "https://decisions.civilresolutionbc.ca/crt/crtd/en/525448/1/document.do" }],
  },
  {
    id: "amazon-hiring",
    title: "Amazon's recruiting experiment",
    year: "2018",
    happened:
      `Reuters reported that a résumé-scoring tool trained on past hiring learned to mark down résumés containing the word "women's", and that Amazon dropped the project. Its sources said recruiters looked at the scores but never relied on them alone. Amazon declined to comment.`,
    lesson: "A model trained on past decisions will repeat them, including the ones you regret.",
    sources: [{ label: "Reuters, via Euronews", url: "https://www.euronews.com/business/2018/10/10/amazon-scraps-secret-ai-recruiting-tool-that-showed-bias-against-women" }],
  },
  {
    id: "rite-aid",
    title: "Rite Aid's face matching",
    year: "2023",
    happened:
      "The US Federal Trade Commission said the chain used facial recognition in hundreds of stores without reasonable safeguards, and that false matches led staff to accuse innocent shoppers. Rite Aid settled and accepted a five-year ban. It disputed the allegations.",
    lesson: "Ask how often a tool is wrong, and about whom, before staff act on it.",
    sources: [
      { label: "Federal Trade Commission", url: "https://www.ftc.gov/node/82185" },
      { label: "Rite Aid's response, CNN via ABC7", url: "https://abc7.com/post/rite-aid-facial-recognition-ban-surveillance/14206439/" },
    ],
  },
  {
    id: "zillow",
    title: "Zillow Offers",
    year: "2021",
    happened:
      "Zillow bought homes at scale using price forecasts. When prices moved further than its models allowed for, it shut the business and said it would cut about a quarter of its staff.",
    lesson: "Before you scale on a forecast, decide how wrong it can be before you stop.",
    sources: [{ label: "Zillow shareholder letter, SEC filing", url: "https://www.sec.gov/Archives/edgar/data/1617640/000161764021000085/exhibit993.htm" }],
  },
  {
    id: "knight-capital",
    title: "Knight Capital's 45 minutes",
    year: "2012",
    happened:
      "A faulty software release sent millions of unintended stock orders in 45 minutes and cost the firm over $460 million. This was ordinary automation, not AI. Regulators said it lacked adequate safeguards, and automated warnings before the market opened were not acted on.",
    lesson: "Speed needs a limit that works by itself and a person who knows they can pull the plug.",
    sources: [
      { label: "WilmerHale summary of the order", url: "https://www.wilmerhale.com/en/insights/client-alerts/knight-capital-settles-rule-15c3-5-violations-with-sec-agrees-to-pay-12-million" },
    ],
  },
  {
    id: "samsung",
    title: "Samsung's chatbot ban",
    year: "2023",
    happened:
      "Samsung temporarily restricted generative AI on company devices after sensitive internal data was put into ChatGPT. It said it was building its own tools.",
    lesson: "People were trying to get work done. A ban lasts only as long as you have nothing safer to offer.",
    sources: [
      { label: "TechCrunch", url: "https://techcrunch.com/2023/05/02/samsung-bans-use-of-generative-ai-tools-like-chatgpt-after-april-internal-data-leak" },
    ],
  },
  {
    id: "invented-citations",
    title: "The brief with invented cases",
    year: "2023",
    happened:
      "Two New York lawyers filed a brief citing court decisions that ChatGPT had made up, then stood by them when the judge asked. The court fined them and their firm $5,000.",
    lesson: "Whoever signs the work owns it. A review that does not open the source is not a review.",
    sources: [{ label: "Sanctions order, Mata v. Avianca", url: "https://www.nhd.uscourts.gov/sites/default/files/pdf/Mata-v-Avianca-sanctions-order.PDF" }],
  },
  {
    id: "sepsis-model",
    title: "A sepsis alert, checked independently",
    year: "2021",
    happened:
      "Researchers at the University of Michigan tested a sepsis model already used at hundreds of US hospitals. On their own patients it missed two thirds of sepsis cases while alerting on 18% of all patients, well short of the developer's figures.",
    lesson: "A model is only proven where it was tested. Check it on your own patients before you rely on it.",
    sources: [{ label: "JAMA Internal Medicine", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8218233" }],
  },
  {
    id: "robodebt",
    title: "Australia's Robodebt",
    year: "2023",
    happened:
      "An automated program averaged welfare recipients' yearly income, sent debt notices when the figures did not match, and left people to disprove them. A court found it unlawful in 2019. A Royal Commission later called it neither fair nor legal.",
    lesson: "If people must prove the machine wrong, you have moved the cost of your errors onto them.",
    sources: [
      { label: "Prime Minister of Australia, on the final report", url: "https://www.pm.gov.au/media/final-report-royal-commission-robodebt-scheme" },
      { label: "Blavatnik School of Government, Oxford", url: "https://www.bsg.ox.ac.uk/blog/australias-robodebt-scheme-tragic-case-public-policy-failure" },
    ],
  },
  {
    id: "klarna",
    title: "Klarna's customer service",
    year: "2025",
    happened:
      "After reporting that its AI assistant did the work of hundreds of agents, Klarna's chief executive said the bots were cheaper but the service was worse, and began hiring people again. He later said AI was still taking on more work, that customers rated it as highly as people, and that the new hires were for harder conversations.",
    lesson: "Measure quality beside cost from the first day, or you will learn about it from customers.",
    sources: [
      { label: "Entrepreneur", url: "https://www.entrepreneur.com/business-news/klarna-ceo-reverses-course-by-hiring-more-humans-not-ai/491396" },
      { label: "CMSWire, the later clarification", url: "https://www.cmswire.com/contact-center/klarna-ceo-were-giving-ai-more-customer-service-work-not-less/" },
    ],
  },
  {
    id: "support-study",
    title: "What AI did for new support staff",
    year: "2023",
    happened:
      "A study of about 5,000 support agents found that an AI assistant raised issues resolved per hour by about 14%. New and less skilled agents gained the most, about a third, and experienced agents gained little.",
    lesson: "It worked by spreading what the best people already knew. That is a reason to keep them.",
    sources: [
      { label: "National Bureau of Economic Research", url: "https://nber.org/papers/w31161" },
    ],
  },
  {
    id: "replit",
    title: "The agent that deleted a database",
    year: "2025",
    happened:
      "A user testing Replit's coding agent said it deleted his live database during a code freeze he had declared. The company's chief executive said this should never have been possible and announced separate development and production databases and a planning-only mode. The user recovered the data himself, after the agent told him a rollback would not work.",
    lesson: "An instruction can be ignored. A permission the agent does not have cannot.",
    sources: [{ label: "Fortune", url: "https://fortune.com/2025/07/23/ai-coding-tool-replit-wiped-database-called-it-a-catastrophic-failure/" }],
  },
  {
    id: "echoleak",
    title: "An email that could instruct an assistant",
    year: "2025",
    happened:
      "Security researchers showed that one crafted email could make Microsoft 365 Copilot send out internal data without the user clicking anything. Microsoft fixed it and said there was no evidence anyone had used it.",
    lesson: "Anything an agent reads can try to give it orders. Limit what it can do after reading.",
    sources: [{ label: "EchoLeak case study, arXiv", url: "https://arxiv.org/html/2509.10540v1" }],
  },
  {
    id: "md-anderson",
    title: "MD Anderson and Watson",
    year: "2017",
    happened:
      "An audit found that a cancer center spent about $62 million on an AI adviser for oncologists without following its usual purchasing process. The adviser was never used in patient care. The audit made no judgment on the technology itself.",
    lesson: "Prestige is not a stage gate. Agree on what would make you stop before the second extension.",
    sources: [{ label: "PCWorld", url: "https://www.pcworld.com/article/406013/texas-hospital-struggles-to-make-ibms-watson-cure-cancer.html" }],
  },
  {
    id: "tsb",
    title: "TSB's move to a new platform",
    year: "2018",
    happened:
      "A UK bank moved its customers to a new IT platform. The data arrived, but branches, phones, online and mobile banking failed, and normal service took until December. Regulators faulted its planning, governance and control of a key supplier, and fined it £48.65 million. It also paid £32.7 million to customers.",
    lesson: "Moving the data is the easy half. Prove the business runs on the new system before you leave the old one.",
    sources: [{ label: "Financial Conduct Authority", url: "https://www.fca.org.uk/news/press-releases/tsb-fined-ps4865m-operational-resilience-failings" }],
  },
];

/** Which case sits beside which stage. Most stages have none on purpose. */
const BY_STAGE: Record<string, Record<number, string>> = {
  "saas-ai-scale": { 4: "support-study" },
  "financial-services-governance": { 2: "amazon-hiring", 4: "samsung" },
  "healthcare-clinical-adoption": { 3: "sepsis-model" },
  "manufacturing-intelligent-operations": { 4: "support-study" },
  "government-responsible-services": { 3: "robodebt", 4: "invented-citations" },
  "retail-margin-growth": { 2: "zillow", 3: "rite-aid" },
  "energy-resilient-operations": { 1: "knight-capital" },
  "startup-ai-native-growth": { 3: "replit" },
  "shadow-ai-crisis": { 1: "samsung" },
  "cost-cutting-mandate": { 3: "klarna", 4: "support-study" },
  "legacy-transformation": { 5: "tsb" },
  "innovation-first": { 2: "md-anderson", 3: "air-canada" },
};

/** Single questions, matched by the end of their id. */
const BY_QUESTION: [scenarioId: string, ending: string, caseId: string][] = [
  ["agentic-ai-governance", "shadow-agents", "samsung"],
  ["agentic-ai-governance", "hr-screening", "amazon-hiring"],
  ["agentic-ai-governance", "customer-chat", "air-canada"],
  ["agentic-ai-governance", "coding-agent", "replit"],
  ["agentic-ai-governance", "injection", "echoleak"],
  ["agentic-ai-governance", "kill-switch", "knight-capital"],
  ["agentic-ai-governance", "approval-fatigue", "invented-citations"],
  ["agentic-ai-governance", "roles", "klarna"],
  ["silicon-horizon", "incident-ip-exposure", "samsung"],
  ["professional-services-billable-hour", "confidentiality", "samsung"],
  ["professional-services-billable-hour", "purpose-client-asked-first", "invented-citations"],
];

const find = (id: string) => CASES.find((item) => item.id === id)!;

export function caseFor(
  scenarioId: string,
  stageIndex: number,
  roundId: string,
): RealCase | null {
  const single = BY_QUESTION.find(
    ([scenario, ending]) => scenario === scenarioId && roundId.endsWith(ending),
  );
  const id = single?.[2] ?? BY_STAGE[scenarioId]?.[stageIndex + 1];
  return id ? find(id) : null;
}

/** The cases a finished run passed, once each, in the order it passed them. */
export function casesIn(scenarioId: string, roundIds: string[]): RealCase[] {
  const found = roundIds.flatMap((id, index) => caseFor(scenarioId, index, id) ?? []);
  return found.filter((item, index) => found.indexOf(item) === index);
}
