# Avela Documentation

**Updated:** 10 December 2026. The repository front page is [../README.md](../README.md). Documents are in English; the app's text and the DDD paper are in Indonesian.

## Start Here

1. [TODO.md](TODO.md) for what is done and what is next.
2. [AGENTS.md](AGENTS.md) and [WORKFLOW.md](WORKFLOW.md) for how to work in this repository.
3. [PRD.md](PRD.md) for scope, then [ARCHITECTURE.md](ARCHITECTURE.md) for the plan.

## Source of Truth

| Question | Document |
| --- | --- |
| What is the domain, which contexts exist, and who are the partner groups? | [Makalah_DDD.docx](Makalah_DDD.docx), the DDD paper submitted on 16 November (D-22) |
| What are we building and for whom? | [PRD.md](PRD.md) |
| How is it built and in what order? | [ARCHITECTURE.md](ARCHITECTURE.md) |
| What is the status of each task? | [TODO.md](TODO.md) |
| What was decided, and what is still open? | [DECISIONS.md](DECISIONS.md) |
| How should it look and behave? | [DESIGN.md](DESIGN.md) |
| What does the course require, and where is the evidence? | [COURSE_REQUIREMENTS.md](COURSE_REQUIREMENTS.md) |

When two documents disagree, the one in this table wins and the other gets fixed. The paper wins over every other document; [DOMAIN_MODEL.md](DOMAIN_MODEL.md) is its English working copy.

## Supporting Documents

| Document | Purpose |
| --- | --- |
| [PRODUCT_FLOWS.md](PRODUCT_FLOWS.md) | Resident and staff journeys, report states, navigation, demo script |
| [DOMAIN_MODEL.md](DOMAIN_MODEL.md) | English working copy of the paper: contexts, context map, subdomains, entities, rules |
| [API_CONTRACT.md](API_CONTRACT.md) | Built endpoints, response shapes, Veriqu and FlowGanic integrations; the written partner agreement is in `services/core/README.md` |
| [DATA_SOURCES.md](DATA_SOURCES.md) | Provider choices and the remaining audit |
| [API_RESEARCH.md](API_RESEARCH.md) | Provider requests run on 10 November |
| [SAFETY_PRIVACY.md](SAFETY_PRIVACY.md) | Clinical boundaries, synthetic data, access, and secrets |
| [TEST_PLAN.md](TEST_PLAN.md) | Acceptance scenarios and their status |
| `submissions/M2_Avela.docx` | M2 submission (Indonesian, styled after the DDD paper): links, Tugas 2 checklist with deploy evidence, endpoint list and example requests, app navigation and screens |
| [TESTING_REPORT.md](TESTING_REPORT.md) | Test suites, results, functional test table, and bugs found (source of the testing report PDF) |
| [BRANCH_PLAN.md](BRANCH_PLAN.md) | Branch names and merge rules |
| [REFERENCES.md](REFERENCES.md) | Sources and what each one supports |
| [VALIDATION_REPORT.md](VALIDATION_REPORT.md) | Checks run on the documentation |
| [skills/review-avela-readiness/SKILL.md](skills/review-avela-readiness/SKILL.md) | Review a feature or demo before calling it done |
| [skills/integrate-peer-api/SKILL.md](skills/integrate-peer-api/SKILL.md) | Add one peer group's service |
