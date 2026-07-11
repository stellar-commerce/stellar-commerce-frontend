#!/usr/bin/env node
/**
 * seed-issues.js
 *
 * Creates GitHub issues from issues.json across all three Stellar Commerce repos.
 * Issues are categorised by Drips Wave complexity (trivial / medium / high).
 *
 * Usage:
 *   GITHUB_TOKEN=your_pat GITHUB_ORG=your-org node scripts/seed-issues.js
 *
 * Optional env vars:
 *   DRY_RUN=true      — print issues without creating them
 *   REPO=backend      — only seed one repo (contracts | backend | frontend)
 *   DELAY_MS=1000     — delay between API calls (default: 800ms, respect rate limits)
 */

const fs = require("fs");
const path = require("path");
const https = require("https");

// ── Config ────────────────────────────────────────────────────────────────────

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const GITHUB_ORG = process.env.GITHUB_ORG || "stellar-commerce";
const DRY_RUN = process.env.DRY_RUN === "true";
const ONLY_REPO = process.env.REPO || null;
const DELAY_MS = parseInt(process.env.DELAY_MS || "800", 10);

if (!GITHUB_TOKEN && !DRY_RUN) {
  console.error(
    "Error: GITHUB_TOKEN environment variable is required.\n" +
    "Generate a Personal Access Token at https://github.com/settings/tokens\n" +
    "with the 'repo' scope, then set it:\n\n" +
    "  GITHUB_TOKEN=ghp_... GITHUB_ORG=your-org node scripts/seed-issues.js\n\n" +
    "To preview without creating issues:\n" +
    "  DRY_RUN=true node scripts/seed-issues.js"
  );
  process.exit(1);
}

// ── Load issues ───────────────────────────────────────────────────────────────

const issuesPath = path.join(__dirname, "issues.json");
const { repos } = JSON.parse(fs.readFileSync(issuesPath, "utf-8"));

// ── GitHub API ────────────────────────────────────────────────────────────────

function githubRequest(method, endpoint, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const options = {
      hostname: "api.github.com",
      path: endpoint,
      method,
      headers: {
        Authorization: `Bearer ${GITHUB_TOKEN}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "stellar-commerce-seed-issues",
        "Content-Type": "application/json",
        ...(data ? { "Content-Length": Buffer.byteLength(data) } : {}),
      },
    };

    const req = https.request(options, (res) => {
      let body = "";
      res.on("data", (chunk) => (body += chunk));
      res.on("end", () => {
        try {
          const parsed = JSON.parse(body);
          if (res.statusCode >= 400) {
            reject(new Error(`GitHub API ${res.statusCode}: ${JSON.stringify(parsed)}`));
          } else {
            resolve(parsed);
          }
        } catch {
          reject(new Error(`Failed to parse response: ${body}`));
        }
      });
    });

    req.on("error", reject);
    if (data) req.write(data);
    req.end();
  });
}

async function ensureLabels(owner, repo) {
  const labelDefs = [
    { name: "drips:trivial", color: "c5f015", description: "Drips Wave — 100 points" },
    { name: "drips:medium",  color: "f0ad4e", description: "Drips Wave — 150 points" },
    { name: "drips:high",    color: "d9534f", description: "Drips Wave — 200 points" },
    { name: "good first issue", color: "7057ff", description: "Good for newcomers" },
    { name: "documentation", color: "0075ca", description: "Improvements to docs" },
    { name: "enhancement",   color: "a2eeef", description: "New feature or request" },
    { name: "bug",           color: "d73a4a", description: "Something isn't working" },
    { name: "testing",       color: "e4e669", description: "Related to tests" },
    { name: "refactor",      color: "fef2c0", description: "Code refactoring" },
    { name: "performance",   color: "0e8a16", description: "Performance improvements" },
    { name: "security",      color: "b60205", description: "Security related" },
    { name: "blockchain",    color: "1d76db", description: "Stellar/Soroban integration" },
    { name: "ui",            color: "bfd4f2", description: "UI changes" },
    { name: "ux",            color: "d4c5f9", description: "UX improvements" },
    { name: "devops",        color: "ededed", description: "CI/CD and infrastructure" },
    { name: "chore",         color: "f9d0c4", description: "Maintenance tasks" },
    { name: "database",      color: "ffa500", description: "Database related" },
    { name: "observability", color: "84b6eb", description: "Logging and monitoring" },
    { name: "accessibility", color: "e99695", description: "Accessibility improvements" },
    { name: "mobile",        color: "c2e0c6", description: "Mobile-specific issues" },
    { name: "seo",           color: "0052cc", description: "SEO improvements" },
    { name: "i18n",          color: "5319e7", description: "Internationalisation" },
    { name: "architecture",  color: "006b75", description: "Architectural changes" },
    { name: "developer experience", color: "fbca04", description: "DX improvements" },
    { name: "code quality",  color: "e4e669", description: "Code quality improvements" },
    { name: "community",     color: "0075ca", description: "Community related" },
  ];

  // Get existing labels
  const existing = await githubRequest("GET", `/repos/${owner}/${repo}/labels?per_page=100`);
  const existingNames = new Set(existing.map((l) => l.name));

  for (const label of labelDefs) {
    if (!existingNames.has(label.name)) {
      try {
        await githubRequest("POST", `/repos/${owner}/${repo}/labels`, label);
        console.log(`  ✓ Created label: ${label.name}`);
      } catch (err) {
        console.warn(`  ⚠ Failed to create label "${label.name}": ${err.message}`);
      }
      await delay(200);
    }
  }
}

async function createIssue(owner, repo, issue) {
  return githubRequest("POST", `/repos/${owner}/${repo}/issues`, {
    title: issue.title,
    body: issue.body,
    labels: issue.labels,
  });
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  const repoMap = {
    "stellar-commerce-contracts": repos["stellar-commerce-contracts"],
    "stellar-commerce-backend":   repos["stellar-commerce-backend"],
    "stellar-commerce-frontend":  repos["stellar-commerce-frontend"],
  };

  const totalIssues = Object.values(repoMap).reduce(
    (sum, issues) => sum + issues.length, 0
  );

  console.log(`\n🚀 Stellar Commerce — Drips Issue Seeder`);
  console.log(`   Organisation: ${GITHUB_ORG}`);
  console.log(`   Total issues: ${totalIssues}`);
  console.log(`   Dry run: ${DRY_RUN}\n`);

  for (const [repoName, issues] of Object.entries(repoMap)) {
    if (ONLY_REPO && !repoName.includes(ONLY_REPO)) continue;

    const trivial = issues.filter((i) => i.labels.includes("drips:trivial")).length;
    const medium  = issues.filter((i) => i.labels.includes("drips:medium")).length;
    const high    = issues.filter((i) => i.labels.includes("drips:high")).length;

    console.log(`\n📦 ${repoName} (${issues.length} issues: ${trivial} trivial, ${medium} medium, ${high} high)`);

    if (DRY_RUN) {
      issues.forEach((issue, i) => {
        const badge = issue.labels.includes("drips:trivial")
          ? "🟡"
          : issue.labels.includes("drips:medium")
          ? "🟠"
          : "🔴";
        console.log(`  ${badge} [${i + 1}/${issues.length}] ${issue.title}`);
      });
      continue;
    }

    // Ensure all labels exist before creating issues
    console.log(`  → Syncing labels…`);
    await ensureLabels(GITHUB_ORG, repoName);

    // Create issues
    let created = 0;
    for (const issue of issues) {
      try {
        const result = await createIssue(GITHUB_ORG, repoName, issue);
        console.log(`  ✓ #${result.number}: ${issue.title}`);
        created++;
      } catch (err) {
        console.error(`  ✗ Failed: "${issue.title}" — ${err.message}`);
      }
      await delay(DELAY_MS);
    }

    console.log(`  → Created ${created}/${issues.length} issues`);
  }

  console.log("\n✅ Done!\n");
}

main().catch((err) => {
  console.error("Fatal error:", err.message);
  process.exit(1);
});
