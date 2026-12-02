---
name: ci-cd-pipeline
description: Set up and maintain checks, preview environments, and repeatable deployments. Use when changing build, test, or deploy configuration.
---

# CI/CD pipeline

Every pull request gets:
- install, lint, type check, and tests
- a preview deployment with its URL posted on the pull request

Deployments:
- `staging` deploys automatically after merge.
- `main` (production) deploys only after the board merges.
- Deployment steps live in the repository, not in someone's memory.

Secrets come from the platform's secret store. Never echo them in logs.
A pipeline change is tested on a branch before it reaches `staging`.
Report the cost impact of any new service or runner to the board.
