// Reads the Mirai K.K. package in ../company and writes src/data/company.json.
// The JSON is committed, so a build still works if ../company is not present.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import yaml from "js-yaml";

const here = path.dirname(fileURLToPath(import.meta.url));
const companyDir = path.resolve(here, "../../company");
const outFile = path.resolve(here, "../src/data/company.json");

if (!fs.existsSync(path.join(companyDir, "COMPANY.md"))) {
  console.log("sync-company: ../company not found, keeping committed company.json");
  process.exit(0);
}

const read = (p) => matter(fs.readFileSync(p, "utf8"));
const dirs = (sub) =>
  fs.readdirSync(path.join(companyDir, sub), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

const company = read(path.join(companyDir, "COMPANY.md"));
const sidecar = yaml.load(fs.readFileSync(path.join(companyDir, ".paperclip.yaml"), "utf8"));

const agents = dirs("agents").map((slug) => {
  const doc = read(path.join(companyDir, "agents", slug, "AGENTS.md"));
  const k = doc.data.metadata?.kohai ?? {};
  const ext = sidecar.agents?.[slug] ?? {};
  return {
    slug,
    name: doc.data.name,
    title: doc.data.title,
    nameJa: k.nameJa ?? null,
    reportsTo: doc.data.reportsTo ?? null,
    skills: doc.data.skills ?? [],
    floor: k.floor,
    team: k.team,
    staffing: k.staffing,
    artifacts: k.artifacts ?? [],
    permissions: k.permissions ?? [],
    handsOffTo: k.handsOffTo ?? [],
    doesNot: k.doesNot ?? [],
    role: ext.role ?? null,
    adapter: ext.adapter?.type ?? null,
    instructions: doc.content.trim(),
  };
});

const skills = dirs("skills").map((slug) => {
  const doc = read(path.join(companyDir, "skills", slug, "SKILL.md"));
  return {
    slug,
    name: doc.data.name,
    description: doc.data.description,
    body: doc.content.trim(),
    usedBy: agents.filter((a) => a.skills.includes(slug)).map((a) => a.slug),
  };
});

const teams = dirs("teams").map((slug) => {
  const doc = read(path.join(companyDir, "teams", slug, "TEAM.md"));
  return {
    slug,
    name: doc.data.name,
    description: doc.data.description,
    floor: doc.data.metadata?.kohai?.floor,
    manager: path.basename(path.dirname(doc.data.manager)),
  };
});

const out = {
  name: company.data.name,
  nameJa: company.data.metadata?.kohai?.nameJa ?? null,
  description: company.data.description,
  goals: company.data.goals ?? [],
  agents,
  skills,
  teams,
};

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(out, null, 2) + "\n");
console.log(`sync-company: ${agents.length} agents, ${skills.length} skills, ${teams.length} teams`);
