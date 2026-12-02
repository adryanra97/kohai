import data from "@/data/company.json";

export type Agent = {
  slug: string;
  name: string;
  title: string;
  nameJa: string | null;
  reportsTo: string | null;
  skills: string[];
  floor: FloorId;
  team: string;
  staffing: "core" | "on-demand" | "simulated";
  artifacts: string[];
  permissions: string[];
  handsOffTo: string[];
  doesNot: string[];
  role: string | null;
  adapter: string | null;
  instructions: string;
};

export type Skill = {
  slug: string;
  name: string;
  description: string;
  body: string;
  usedBy: string[];
};

export type Team = {
  slug: string;
  name: string;
  description: string;
  floor: FloorId;
  manager: string;
};

export type FloorId = "RF" | "6F" | "5F" | "4F" | "3F" | "2F" | "1F" | "GF";

export const company = data as unknown as {
  name: string;
  nameJa: string | null;
  description: string;
  goals: string[];
  agents: Agent[];
  skills: Skill[];
  teams: Team[];
};

export const agentsBySlug = Object.fromEntries(company.agents.map((a) => [a.slug, a])) as Record<
  string,
  Agent
>;
export const skillsBySlug = Object.fromEntries(company.skills.map((s) => [s.slug, s])) as Record<
  string,
  Skill
>;

export const PERMISSION_LABELS: Record<string, string> = {
  read: "Read repositories and documents",
  "run-code": "Run code and tests",
  "open-pr": "Open pull requests",
  "read-data": "Read project data",
  "propose-hire": "Propose hires to the board",
  "read-client-folder": "Read the client folder only (docs/client)",
  "use-staging": "Use the staging preview",
  "merge-staging": "Merge to staging after QA passes",
};

/** Skill shelves, in the order they stand in the lobby library. */
export const SHELVES: { name: string; skills: string[] }[] = [
  { name: "Everyone", skills: ["mirai-conventions", "handoff-note"] },
  {
    name: "Executive",
    skills: ["task-writing", "project-intake", "staffing-estimation", "status-report", "risk-log", "change-request", "handover"],
  },
  {
    name: "Analysis & Design",
    skills: [
      "kickoff-meeting",
      "requirements-elicitation",
      "brd-writing",
      "fsd-writing",
      "use-case-modeling",
      "bpmn-process-modeling",
      "wireframing",
      "nng-heuristic-review",
    ],
  },
  {
    name: "Engineering",
    skills: [
      "architecture-decision-record",
      "api-contract",
      "code-review",
      "git-pr-workflow",
      "test-driven-development",
      "ci-cd-pipeline",
    ],
  },
  {
    name: "Data & AI",
    skills: [
      "data-contracts",
      "sql-style",
      "metric-definition",
      "experiment-design",
      "llm-eval-design",
      "rag-patterns",
    ],
  },
  { name: "Quality", skills: ["test-planning", "uat-session", "accessibility-audit", "threat-modeling"] },
  { name: "External", skills: ["client-persona"] },
];
