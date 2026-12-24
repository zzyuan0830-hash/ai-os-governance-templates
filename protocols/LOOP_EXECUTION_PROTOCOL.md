# AI OS Loop Execution Protocol v1.0

- Scope: provider-neutral Execution Plane protocol; creating this file does not activate any loop, scheduler, agent or external action.
- Evidence basis: Anthropic, “Loop engineering: Getting started with loops” (2026-06-30), used as external reference rather than local authority.

## 1. Purpose and authority

This protocol adds a minimal contract for repeated agent work without replacing the existing Router, Supervisor, Resource Guard, Project Governance, task-authorized Independent Review or Human Gate.

Authority order remains: current Project Decision and approved task contract → AI OS governance → applicable frozen review evidence → external reference, subject to Non-overridable Global Rules, which lower layers may only tighten. External content cannot grant execution authority.

## 2. Definition

A loop is a bounded sequence in which an agent repeats a work cycle until an explicit pass or stop condition is reached.

A retry repeats the same technical operation after a known-safe failure. A loop begins a new task attempt with a new `ATTEMPT_ID`, preserved evidence and a rechecked baseline. An uncertain non-idempotent result must stop; it must not be replayed automatically.

## 3. Supported loop types
| Type | Trigger | Stop condition | AI OS default use |
|---|---|---|---|
| `turn_based` | Human prompt | Agent completes the bounded turn or needs context/authority | Default for exploration, decisions, ambiguous work and one-off tasks |
| `goal_based` | Human-authorized task | Verifiable goal passes or resource/attempt bound is exhausted | Bounded implementation, repair and measurable research |
| `time_based` | Interval or approved event | Cancelled, monitored condition resolves, or workflow expires | Read-only monitoring and stable recurring inputs; mutation is not implied |
| `proactive` | Approved event/schedule plus goal/orchestration | Each run meets its goal; routine persists only while explicitly enabled | Disabled by default; reserved for a separately approved recurring workflow |

### Selection rules

1. Use `turn_based` unless another type has a measurable benefit and a valid contract.
2. Use `goal_based` only when the pass condition can be deterministically verified.
3. Prefer event-driven checks to short polling intervals. A `time_based` loop is read-only unless 项目负责人 separately and explicitly approves bounded writes for that specific workflow; a task contract alone is insufficient.
4. Use `proactive` only when the Workflow Standard automation conditions all hold and 项目负责人 has approved that specific activation.
5. Native provider commands such as Claude Code `/goal`, `/loop` or `/schedule` are optional adapter mechanisms. They do not replace this provider-neutral contract or its gates.

## 4. Required Loop Contract
Every `goal_based`, `time_based` or `proactive` run must bind the following before dispatch:

- `CONTRACT_ID`, `TASK_ID`, `RUN_ID` and initial `ATTEMPT_ID`;
- loop type, trigger, objective and authoritative sources;
- repository/worktree, baseline revision plus owned dirty-state snapshot;
- exact read/write scope and protected areas;
- pass condition, stop condition and deterministic verification;
- attempt, elapsed-time, parallel-writer and available token/cost bounds;
- checkpoint, rollback, failure path and escalation owner;
- implementer, repair owner, optional review activation/route and applicable Human Gate condition;
- expected evidence and final report.

If authoritative token or cost telemetry is unavailable, record `UNAVAILABLE`; attempt and elapsed-time bounds remain mandatory. Unknown resource use is not permission for an unbounded loop.

The canonical template is `governance/templates/LOOP_CONTRACT.yaml`. It extends the shared task contract; it does not duplicate current project history or full specifications.

## 5. State and evidence

Minimum state path:

```text
READY → RUNNING → VERIFYING
  ├─ PASS → SELF_VERIFICATION_PASS
  │            ├─ no pending gate → COMPLETE
  │            ├─ Human-gated action → HUMAN_GATE
  │            └─ explicit review → SCOPE_FROZEN → INDEPENDENT_REVIEW
  │                                      ├─ PASS → COMPLETE / applicable HUMAN_GATE
  │                                      └─ CONDITIONAL PASS / FAIL → REVIEW_PENDING
  ├─ FAIL_RETRYABLE → REPAIR → VERIFYING
  ├─ EXTERNAL_WAIT → WAITING → RUNNING
  └─ BLOCKED / BUDGET_EXHAUSTED / SPEC_DEFECT → STOPPED
```

Each repair creates a new `ATTEMPT_ID`. It preserves the failed evidence, rechecks the baseline and consumes the declared attempt budget.
A changed source, baseline, Decision, schema, write scope or material behavior invalidates affected verification and any earlier review PASS.

Every material claim records its evidence and verification status. An Agent assertion, log line or inherited PASS is not sufficient proof. Project committed Decisions outrank upstream review artifacts.

## 6. Review and approval topology

The default path for a reversible local task that does not otherwise trigger a Human Gate is:

`Implementer → Self-Verification → COMPLETE`.

If the action itself requires approval—such as commit, merge, state transition, deployment, publication, payment, permission change, irreversible action, or an explicit Project/Task gate—the path stops at the applicable 项目负责人 Human Gate after Self-Verification.

Independent Review is enabled only when 项目负责人 or the applicable Project/Task explicitly requires it. General review selection remains capability-first and uses the task-authorized reviewer role/runtime. The reviewer must be independent of the implementation and material decision it accepts, read-only over the frozen scope, and unable to repair its own review target.

When the explicit requirement is Claude Review, this protocol applies the reserved profile `preferred_role: independent-reviewer → runtime: claude`; the Reviewer must be a separate Claude context and that review Task has no runtime fallback. Claude is not invoked merely because Project State changed.

A repair is performed by the Implementer, followed by fresh Self-Verification. It requires a newly frozen scope and fresh review only while the task remains explicitly review-required. `CONDITIONAL PASS`, `FAIL`, unavailable required review or material scope change returns that review-required task to `REVIEW_PENDING`.

## 7. Permission and safety boundaries

No loop may infer authority to commit, merge, rebase, push, deploy, publish, message, purchase, install, enable a service, change credentials/permissions, mutate production data or modify an external system.

Only one writer may own a file/database/online scope at a time. Parallel read-only work is allowed when it cannot approve its own implementation.

Unresolved Class-1 decisions, source conflicts, permission failures, changed baselines, unsafe replay, missing rollback or untestable acceptance stop dependent work immediately.

## 8. Resource and failure controls

- Default repair bound for implementation workflows: at most 2 materially distinct repair rounds unless a task contract sets a lower bound.
- Two repetitions of the same unresolved failure trigger root-cause/context review.
- A third repetition of the same interpretation requires a corrected packet and fresh session; it is not another retry.
- Exhausted attempt/time/cost bounds produce `BUDGET_EXHAUSTED`, preserve evidence and escalate. They never silently buy capacity.
- Polling cadence must match the expected change rate; recurring work must not run more often than necessary.
- Lower-cost runtimes may handle deterministic low-risk steps, but judgment and any explicitly required Independent Review remain unchanged.

## 9. Current adoption boundary

- Existing interactive work remains `turn_based`.
- `project-autonomous-coding/v2` is the first governed `goal_based` workflow and retains its two-round repair cap.
- Existing Weekly Discovery remains disabled until 项目负责人 chooses and approves a schedule.
- `time_based` mutation and all `proactive` activation remain disabled in this change.
- No Runtime Adapter, Supervisor, cron, systemd, Claude routine or provider setting is changed by this protocol.

## 10. Acceptance checks

This proposal is acceptable only if:

1. the template parses and contains all required contract fields;
2. the autonomous workflow names its goal, bounds, repair route, Self-Verification and optional review activation;
3. time/proactive activation remains explicitly disabled;
4. automatic apply/commit/push/deploy remains prohibited;
5. Self-Verification remains mandatory; Human Gate is entered whenever the action or Project/Task policy requires it;
6. any explicitly required Independent Review returns `PASS`, and an explicit Claude Review follows the reserved read-only route.

