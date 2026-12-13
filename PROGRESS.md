# Docks of Silicon — Development checkpoint

Last updated: 2026-12-12
Source reviewed: uploaded `docksofsilicon-main.zip` (commit `a08816941f30321470f93121e2ef0db65cf5bf44`).

## Project roadmap

1. Company: finish a small set of business rules, constraints and tests; add only the services/API needed for the playable prototype.
2. User: player as an AI agent within the company.
3. Core game loop: get a minimal playable model running.
4. Environment: economy, residents/workers, government, EU regulation and infrastructure. Until then, use simple external inputs where necessary.

## Current checkpoint

- Phase: Company.
- Existing foundation: company/product/location entities and repositories; simulation state objects; six `CompanyCalculator` methods and one `DemandCalculator` method.
- Last activity: static rules audit. Implementation is not equivalent to correctness or test coverage.
- Active task: review `CompanyCalculator.applyProductValueLoss(CompanyState, int)`; no implementation change approved yet.
- Current behavior: ignores null company or non-positive loss; reduces headcount proportionally (minimum one layoff when headcount > 1, retains at least one employee); reduces positive debt by 10%; subtracts 2.5 percentage points from effective tax rate (floor 5%, default starting rate 20% if null); increases worker dissatisfaction by 10 (clamped 0–100).
- Open decisions: whether loss points represent percentage loss; whether debt relief and tax rate changes should be automatic or separate rules; whether layoffs should be automatic; valid range for loss points and repeated application semantics.
- Next action: agree the intended behavior, write Given/When/Then examples, then implement or test one small change.
- Deferred: other calculator changes, new abstractions, full market/regulatory simulation, and unrelated refactoring.
- Verification: source inspected; application and tests not run. No repository code modified.

## Working agreement

The developer owns the design and approves changes. Discuss one rule at a time, agree inputs/outputs and examples, decide whether to write it manually, pair-program or hand a narrow task to Codex, review the diff and test results, then update this checkpoint. Do not silently add features, dependencies, broad refactors or new architecture. Record unresolved ideas for later rather than implementing them immediately.
