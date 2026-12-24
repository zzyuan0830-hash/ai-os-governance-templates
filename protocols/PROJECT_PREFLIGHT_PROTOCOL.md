# AI OS Project + Preflight Protocol

- 文档版本: v1.3
- 日期: 2026-09-09
- 层级: Workspace 治理规范；经根 `AGENTS.md`（`AGENTS_HIERARCHY_SPEC.md` §1 Global 层）引用生效，本身不是 §1 的独立指令层

---

## 0. 定位与效力

本协议规定"开始做事之前先确定怎么做"的默认程序，以及"会话不是项目容器"这一连续性模型。

它**不能弱化**任何上层规则：Self-Verification 默认、显式 Review 机制、凭据与隐私规则、外部操作逐次授权规则、Git 与可回退性规则，全部保持最高效力。本协议只能在其之上**收紧**，不得放宽。冲突时按当前 `AGENT_PROTOCOL.md` / `TASK_ROUTING.md` / `AGENTS_HIERARCHY_SPEC.md` 的有效规则裁决；凡涉及安全、授权、凭据、不可逆操作的条款一律归 SAFETY，Global 胜。

---

## 1. 核心公理：Runtime 可替换，项目状态不可寄存于会话

**一个窗口 / 会话 / runtime 是可替换的执行体，永远不是项目状态的载体。**

关闭窗口、切换模型、上下文被压缩、进程崩溃，都不应该造成项目状态丢失。项目连续性只存在于以下五处：

1. **Git**：分支、HEAD、worktree、commit、tracked/untracked 改动。
2. **Canonical 状态与决策**：`governance/AI_OS_CURRENT_STATE.md`、`governance/AI_OS_DECISIONS.md`、`governance/AI_OS_NEXT_ACTION.md`，以及项目级对应文件（`WORKSPACE.md` §5 最小结构：`PROJECT.md` / `ROADMAP.md` / `docs/decisions/`；部分既有项目使用 `docs/DECISIONS.md`，以项目实际存在的文件为准）。
3. **正式 Handoff / Checkpoint**：按 `HANDOFF_TEMPLATE.md` 与 `AGENT_PROTOCOL.md` §3 落盘的交接与检查点。
4. **活跃 worktree 归属**：谁在哪个 worktree 上写、写哪些路径。
5. **已验证的 runtime 事实**：本次实际执行过检查命令得到的结果，而非记忆或推断。

### 1.1 推论

- 聊天历史、会话记忆、模型记忆是**线索与证据**，不是事实源；不得据其直接行动。
- `claude --continue`、会话搜索、窗口恢复等机制是**便利手段**，可以用，但不是连续性保障，也不是事实源。任何"只能靠 `--continue` 才接得上"的状态都属于治理缺陷，应立即落盘。
- 重要状态在窗口关闭前必须已经存在于第 1–4 项之一；否则不许关窗，也不许宣布完成。

### 1.2 Source Priority（事实源优先级，冲突时按序裁决）

```
当前 Git / 文件 / runtime 实测
  > canonical CURRENT_STATE / DECISIONS
  > 已批准的 Handoff / Task 指令
  > 历史归档产物（旧报告、run artifacts、旧 Handoff）
  > 聊天 / 会话历史
```

项目自己已提交的决策日志，优先于上游 review artifact 或另一 AI 的总结（`docs/history/governance/AI_OS_NEXT_ACTION-through-2026-11-07.md`「Immediate operational mainline」已记录的教训）。继承而来的验证结论（"测试已通过"）在本环境重新实测前，一律标记为**未验证**。

### 1.3 Durable Artifact 路径规范

Preflight / Plan-Lock / Checkpoint 按其性质分两类落盘，不得混放：

- **在途工作态**（PREFLIGHT_RESULT.yaml、PLAN_LOCK.md、CHECKPOINT-*.json 等本任务执行期间的工作产物）写入 `<workspace-root>/local-only/preflight/<task-id>/`（项目侧为 `<project-root>/local-only/preflight/<task-id>/`）。该路径必须被 `.gitignore` 覆盖，使其不出现在 tracked 目录下、不被判定为 canonical 漂移、不产生 commit 压力。`<task-id>` 规则同 §1.3 之前既有约定：稳定且只含字母、数字、`.`、`_`、`-`；同一 Task 的恢复复用同一目录，不得凭聊天另起一份。
- **结论态**（Decision、状态迁移、Handoff、正式 Checkpoint 摘要等需要跨机器、跨会话持久且供他人查证的产物）进入 tracked canonical 文件（如 `AI_OS_DECISIONS.md`、`AI_OS_CURRENT_STATE.md`、项目 `docs/decisions/`），并走 §7 窗口关闭规则与相应 Human Gate。

这条规范由 2026-09-03 的一次实际事故推动：早期版本把在途 Plan-Lock 写入 tracked 的 `governance/preflight/`，被另一 Agent 正确判定为 canonical 漂移并隔离——两边都没做错，是当时协议缺这条路径规范。

---

## 2. Preflight 触发条件

出现以下任一情形，执行 Preflight 并输出 §8 结构化结果：

1. 新项目启动。
2. 进入新的实施阶段（Phase / Stage 切换）。
3. 长时间运行任务（预计跨越多小时或有上下文压缩风险）。
4. 架构级或高影响决策。
5. 并行 Agent 或并行 worktree。
6. 会话被恢复、中断后续接，或上下文被压缩。
7. 外部 / 付费 / 凭据 / 部署类动作。
8. 范围或风险发生实质变化。
9. 交接接手（作为下一棒 Agent 开始工作时）。

未触发时不需要 Preflight，见 §9 比例原则。

---

## 3. Preflight 维度（只评估与本次任务相关的维度）

| 维度 | 需要确定的内容 | 何时必须评估 |
|---|---|---|
| **执行模式** | Goal / Plan / Plan-Lock（定义见 §4.1） | 全部触发 |
| **推理档位** | runtime 实际支持的 normal / high / max。架构、高影响、冲突裁决用最高可用档；常规执行用足够的较低档。不假定档位存在，先确认 runtime 能力 | 全部触发 |
| **Agent 归属** | 本次 Implementer 是谁；下一棒 Agent / Reviewer 是谁 | 全部触发 |
| **Workspace 策略** | 当前工作区 / 新分支 / 独立 worktree / 隔离 clone；canonical 是否只读 | 触发 1,2,3,5 |
| **并发与写权** | 是否并行；共享写路径的 single-writer 归属；写序 | 触发 5，或存在共享写 |
| **事实源与恢复** | 本次 Source of Truth 文件清单；Current State Recovery 是否已执行（§6） | 触发 1,2,6,9 |
| **Scope Lock** | 允许修改路径 / 受保护路径 / Dn+ 阶段边界；越界即停 | 触发 1,2,4,7,8 |
| **Anti-drift Checkpoints** | 长任务的中途复核点：重读 Scope、重测 Git 状态、确认未偏移目标 | 触发 3，或 Plan-Lock |
| **Human Gates** | commit / merge / push / deploy / 付费调用 / 凭据 / 外部不可逆或持久化动作 / 边界升级，逐项列出 | 全部触发 |
| **验证矩阵** | 具体命令与判定标准（test / typecheck / lint / build / `git diff --check` 等），以及"在 canonical 上重测"的要求 | 触发 1,2,3,4,8 |
| **数据保护** | 涉及真实数据 / 配置时的备份、校验和、幂等性、fail-loud（宁可报错停止，不静默降级） | 涉及真实数据或配置 |
| **Review policy** | 先执行 Implementer Self-Verification；仅当项目负责人或 Project/Task 明确要求独立 Review 时冻结 Review Scope。若明确要求 Claude Review，则按 `AGENT_PROTOCOL.md` §2.1 使用独立只读 Claude Reviewer | 全部触发均需判断；显式要求时**必须执行** |
| **Handoff 策略** | 何时写、写到哪、包含哪些字段 | 触发 1,2,3,5,6,9 |
| **Commit / Checkpoint 策略** | 候选检查点在哪；暂存范围如何精确控制 | 涉及 Git 写入 |
| **网络 / 离线 / 可恢复性** | 是否依赖网络；断网如何降级；中断后如何续跑 | 依赖网络或长任务 |
| **MCP / 工具 / 插件** | 是否可用、是否已认证、是否产生费用、不可用时的 fallback | 依赖外部工具 |
| **Runtime 安全** | sandbox 边界、允许写入目录、命令白名单 | 全部触发 |
| **完成标准** | 显式、可验证、可证伪的完成条件 | 全部触发 |

---

## 4. 默认 Profile

不要为了形式完整而堆治理。三个默认档，按任务选一个，再按 §3 补差异项。

### 4.1 执行模式定义

- **Goal**：只锚定目标与边界，路径由 Agent 自主选择。
- **Plan**：先产出计划并对齐，再执行；执行中可依据实测证据调整，但需说明调整点。
- **Plan-Lock**：计划冻结为契约。偏离需要显式重新授权并重跑 Preflight。用于长任务与上下文压缩风险场景——计划文件本身成为压缩后的恢复锚点。

### 4.2 三档 Profile

| | **Fast / 低风险** | **Standard 工程** | **Long / 高影响** |
|---|---|---|---|
| 模式 | Goal | Plan | Plan-Lock |
| 推理 | 足够的较低档 | 常规，关键判断上调 | 最高可用档做决策，冻结后降档执行 |
| Workspace | 当前工作区（确认安全时） | 需要时隔离（分支 / worktree） | 独立 worktree 强制 |
| 并发 | 不适用 | 避免共享写 | single-writer 强制 |
| Scope Lock | 最小改动即可 | 显式允许 / 保护路径 | 显式路径 + 阶段边界 |
| Checkpoints | 无 | 阶段性 | Anti-drift 恢复检查点 |
| 验证 | 定向验证 | 测试 + 定向验证 | 确定性全量验证 |
| Review | Self-Verification；外部 Review 按显式要求 | Self-Verification；外部 Review 按显式要求 | Self-Verification；若项目负责人/ Project / Task 明确要求则独立 Review |
| Handoff | 通常不需要 | Handoff / Checkpoint | 完整 Handoff |
| Human Gate | 按既有规则 | 按既有规则 | 明确 Human Gate |

本协议下 **Self-Verification 是 Project-State-changing 任务的默认完成验证**。外部 Reviewer 不是自动必需；但一旦项目负责人/ Project / Task 明确要求独立 Review，该 Review 就成为当前 Task 的硬要求，低风险 Profile 不能绕过。

---

## 5. 模式与档位切换触发

| 触发 | 切换 |
|---|---|
| 任务在执行中扩张（新增文件、新增子系统、边界外发现） | Goal → Plan |
| 预计多小时 / 多轮，或出现上下文压缩风险 | Plan → Plan-Lock |
| 出现共享文件写冲突 | 并行 → 串行 + 指定 single writer |
| 架构决策已冻结，进入执行 | 架构推理档 → 执行推理档（降档） |
| 本地实施完成 | 实施 → Self-Verification；若当前 Task 明确要求独立 Review，则冻结 Review Scope → 独立 Review；若动作本身触发 Human Gate，再停在 Human Gate；否则按当前授权边界完成 |
| 触及外部 / 付费 / 凭据 / 线上边界 | 停止，取得该次新授权后才继续；旧授权不自动延伸 |
| 范围或风险实质变化 | 重跑 Preflight，不在旧 Preflight 下继续 |
| 出现重复执行 / loop 意图 | Preflight 只确定模式、scope、ownership 与恢复边界；若不是默认 `turn_based`，另按 `LOOP_EXECUTION_PROTOCOL.md` 建立有效 Loop Contract，Preflight 本身不授权循环 |

---

## 6. Current State Recovery（新会话 / 中断 / 压缩后恢复）

新会话不得依赖上一个窗口的记忆。先 Resolve Project；满足 §6.0 时可走 validated compact path，否则执行 full Current State Recovery。任何 compact 结果都不得覆盖 fresh Git / runtime、canonical 事实或上层授权规则。

### 6.0 Validated Compact Resume Fast Path

项目根若存在 `docs/RESUME.md`，恢复器可在**只读、低风险的恢复任务**中先走 compact path；该文件只是 declaration-state index，不是新的事实源。

进入 compact path 前必须同时满足：

1. **Resolve Project 已通过**：Registry / manifest 唯一解析 project/root/status，项目为可恢复状态。
2. **Snapshot schema 完整**：至少包含 Identity、Fresh-check anchors、Active goal、Active scope、Verified state、Blockers / gates、Next safe action、Evidence links；缺字段视为 `missing`。
3. **Fresh Git anchors 匹配**：fresh-check 当前 branch、HEAD、upstream、dirty state，并与 Resume 的 `Git anchors` 对账；runtime 事实仍直接 fresh-check，不能从 Snapshot 继承。
4. **任务边界允许**：本轮只是 read-only recovery / status reconstruction，不会修改 project state、runtime、数据、权限或外部系统。

全部满足时，Resume 可替代下方 Steps 1–3 的**默认全文读取**：恢复器只打开 Resume 明确链接且为回答当前任务、解决冲突或验证 runtime 所必需的 evidence；不得因为“Preflight 触发”机械读取全部 Current State / Handoff / Decisions。仍必须执行 fresh Git / runtime、writer reconciliation、Human Gate、unique Next Action 与 **Durability Check**，并按 §6.3 输出 `RESUME_DECISION`。若 fresh reconciliation 已改变 durable artifacts 中可重建的 Goal / Open Issues / ownership / gate / unique Next Action，而正确结果尚未被 durable artifacts 表达，则必须返回 `STATE_SYNC_REQUIRED`；不得因 compact path 已得到足够事实而直接跨到后续 Human Gate。

以下任一条件出现，立即 fail closed，退出 compact path 并执行下方 **full Current State Recovery**：Resume `missing`、schema 不完整、Git anchors `stale`、fresh facts 与 Snapshot `conflict`、项目身份/状态不唯一、证据不足以裁决 gate/next action、存在可能共享写的 `UNKNOWN` writer，或当前任务属于 `state-changing` / 高风险 / 外部 / 凭据 / 付费 / 部署动作。

Compact path **不得覆盖 fresh Git / runtime**，不得把 Snapshot 提升为 canonical truth，**不得扩大授权**，**不得绕过 Human Gate**，也不得把“少读文件”作为正确性下降的理由。任何状态变更前都要按任务风险重新执行所需 Preflight；若因此触发 full recovery，就使用完整链。

### 6.0.1 full Current State Recovery

0. **Resolve Project**：对已登记项目，先以 `project_id` 在 `governance/project-registry.yaml` 精确解析 `root / root_type / manifest / status`，再进入项目目录；若任务给出路径，则与 Registry / manifest 交叉核验。AI OS workspace 自身按当前 canonical Git root + Current State 解析。Unknown、duplicate、`root_availability: unavailable` 或 project/root 不一致 → `BLOCKED`；禁止扫描目录或凭聊天猜项目。`status != active` 不得被 Resume 自动“唤醒”：`paused / frozen / archived` 按项目 Lifecycle/Human Gate 返回 `HUMAN_REVIEW_REQUIRED` 或 `NEEDS_AUTHORIZATION`，`external` 继续受 sidecar/read-only 边界约束。
1. **Canonical Current State**：先列目录，再读取**实际存在**的当前状态 / 决策 / 下一步文件（当前 Workspace 为 `governance/AI_OS_CURRENT_STATE.md`、`AI_OS_DECISIONS.md`、`AI_OS_NEXT_ACTION.md`；项目级读取项目自己的对应文件）。不假定文件名存在。
2. **最新已批准 Handoff**：按 §6.1 locator 选出唯一当前 Handoff；确认 Goal / State / Decisions / Validation / Open Issues / Next Action / Risks。
3. **最近 Checkpoint**：按 §6.1 locator 选出唯一与当前项目 / stage / worktree 相关的正式 checkpoint，确认 HEAD / scope / validation / pending gate；没有时明确记录 `NONE`，不得用聊天总结替代。
4. **Git / Runtime 实测**：`pwd`；`git rev-parse --show-toplevel`；`git rev-parse --abbrev-ref HEAD`；`git rev-parse HEAD`；`git status --short --branch`；`git worktree list`。确认当前 worktree、HEAD、tracked/untracked 与 Steps 0–3 声明是否一致；若冲突，按 §1.2 以实测为准并标记陈旧状态。
5. **Unresolved Issues / Human Gate**：列出仍处于 `REVIEW_PENDING` / `WAIT_APPROVAL` / 未授权边界 / 已知阻塞的问题。
6. **Run / Writer Reconciliation**：按 §6.2 分类相关 run，并确认谁正在写什么；共享写路径必须有 single writer。任何可能写同一 mutable resource 的 `ACTIVE` writer 都先等待；`UNKNOWN` 且存在共享写可能时必须 BLOCK。
7. **恢复唯一 Next Action**：综合 Steps 0–6 只产出一条明确下一步；多个候选按 §1.2 裁决，仍矛盾则 `STATE_CONFLICT`。
8. **Durability Check**：确认 reconciled Goal / Open Issues / ownership / gate / unique Next Action 已能由项目自己的 durable artifacts 重建；若只能依靠本会话或陈旧文件旁的临时推断恢复，则 `STATE_SYNC_REQUIRED`，先同步状态再进入下一实施阶段。

历史归档产物（旧报告、run artifacts、旧 Handoff）只作证据，不作指令。Resume 必须按 §6.3 输出 `RESUME_DECISION`；它补充而不替代 §8 的 `PREFLIGHT_STATUS`。

### 6.1 Handoff / Checkpoint Locator

恢复器不得把“最新”解释为单纯文件名时间或 mtime 最大。按以下顺序定位：

1. Current State / manifest / approved Next Action 显式引用的 Handoff / checkpoint；
2. 项目自己声明的标准 Handoff / checkpoint 目录中的候选；
3. 候选必须匹配当前 `project_id`，并与当前 stage / worktree / HEAD 或其可验证 ancestry 一致；标记 `invalidated / superseded / historical-only` 的候选排除；
4. 同层候选若只有一个满足 scope + approval/status 条件，则选它；若多个候选会导出不同 Gate / Next Action，标记 `AMBIGUOUS` 并进入 `STATE_CONFLICT`；
5. 没有满足条件的候选则记录 `NONE`。不得用聊天、模型记忆或“看起来更新”的文件代替。

### 6.2 Run State Classification

对与恢复范围相关的 run / Agent / worktree，用 timestamped runtime liveness、run metadata、checkpoint、Git/filesystem 四类证据综合分类：

- `ACTIVE`：有当前 liveness 证据，ownership 与 project/worktree/scope 一致，且没有更高优先级 terminal checkpoint 证明已结束；
- `COMPLETED`：已有可验证 terminal state / checkpoint，且当前 Git/filesystem 与其完成声明不冲突；
- `INTERRUPTED`：记录仍非 terminal，但 owner runtime 已不存在或明确中止，存在需要恢复的部分状态；
- `STALE`：run metadata 已被更新 checkpoint / Git / ownership 事实取代，且不存在有效 writer；
- `UNKNOWN`：证据不足或互相矛盾，无法安全判断。

PID / process existence 只能作为本次 timestamped evidence，不能单独升级为 `ACTIVE`。`UNKNOWN` 若可能与当前任务共享写路径，`PREFLIGHT_STATUS=BLOCKED`。

### 6.3 Resume Decision Contract

Resume 输出只使用以下值：

- `SAFE_TO_RESUME`：项目解析唯一、状态已对账、无冲突 writer、durable state 足以恢复唯一 Next Action；
- `WAIT_FOR_ACTIVE_RUN`：存在合法 `ACTIVE` writer 且本任务会与其共享写；只读观察可继续，写入等待；
- `HUMAN_REVIEW_REQUIRED`：唯一 Next Action 本身是未完成 Human Gate / 显式 review / disposition；不得把恢复动作当作批准；
- `STATE_SYNC_REQUIRED`：Git/runtime 已能裁决正确状态，但 canonical state / Handoff / checkpoint 仍不足以独立重建 reconciled unique Next Action；先完成最小 state sync；
- `STATE_CONFLICT`：两个或更多高优先级候选无法按 §1.2 裁决；
- `BLOCKED`：项目无法解析、root 不可用、关键证据缺失，或 `UNKNOWN` run 存在共享写风险等其他安全阻塞。

`STATE_SYNC_REQUIRED` 不是继续实施授权。同步动作若需要 commit / merge / push 或超出现有 writer scope，仍按对应 Human Gate 处理。只有 `SAFE_TO_RESUME` 才允许直接进入既有授权范围内的下一实施动作。

---

## 7. 窗口关闭规则

旧窗口 / 会话可以关闭，当且仅当同时满足：

1. **Durable reconstruction**：Git / canonical state / Handoff / Checkpoint 等项目自有 artifacts 合起来足以重建 reconciled Goal、Open Issues、当前 ownership / gate 与**唯一 Next Action**；“某处有一份旧状态”不算满足。
2. **State sync**：若本次 Git/runtime 实测推翻了旧 Current State / Handoff / checkpoint，而正确结果尚未被项目 durable artifact 表达，则先返回 `STATE_SYNC_REQUIRED` 并完成最小同步；未同步不得宣布 phase closure 或把下一阶段写成已恢复事实。
3. **Portability boundary**：若声明的恢复目标包含 clean clone / cross-machine / 只依赖 Git 的恢复，则该 reconciled state 必须进入 Git-backed checkpoint。commit 尚未授权时返回 `STATE_SYNC_REQUIRED` + 对应 Human Gate，不得虚构“可从 Git 独立恢复”。同机恢复若使用未提交 canonical state/Handoff，必须明确其 dirty ownership 与保护边界。
4. **Next owner**：下一棒归属明确（下一个 Agent、worktree、或“等待 项目负责人”），且不存在未裁决的共享 writer 冲突。
5. **Open gates**：未解决事项、Human Gate 与不能自动跨越的权限边界已写明。

不满足则先落盘或报告对应 Resume Decision 再关。**不得**把 `claude --continue`（或任何会话续接机制）当作默认连续性手段——它是可选便利，不是保障。

---

## 8. PREFLIGHT 结构化输出

Preflight 结果用下列字段输出，简洁为准；不相关的维度写 `N/A`，不要为凑格式编造内容。

```yaml
PREFLIGHT:
  MODE:                # Goal | Plan | Plan-Lock
  REASONING:           # normal | high | max（+ 该 runtime 是否支持）
  OWNERSHIP:           # 本次 Implementer / 下一棒 / Reviewer
  WORKSPACE:           # 路径、分支、worktree、canonical 是否只读
  CONCURRENCY:         # 并行/串行；共享写路径的 single writer
  SOURCE_OF_TRUTH:     # 本次事实源文件；Recovery 是否已执行
  SCOPE:               # 允许路径 / 受保护路径 / 阶段边界
  CHECKPOINTS:         # anti-drift 复核点与触发条件
  HUMAN_GATES:         # 需要项目负责人逐次授权的动作清单
  VALIDATION:          # 具体命令与判定标准
  DATA_GUARD:          # 备份/校验和/幂等/fail-loud；无真实数据则 N/A
  REVIEW:              # Self-Verification 默认；是否有显式独立 Review 要求；若有，Review Scope 如何冻结
  HANDOFF:             # 是否需要、写到哪
  COST/EXTERNAL:       # 付费/网络/凭据/外部副作用；无则 none
  COMPLETION_CRITERIA: # 显式可验证的完成条件
  RESUME_DECISION:     # N/A | SAFE_TO_RESUME | WAIT_FOR_ACTIVE_RUN | HUMAN_REVIEW_REQUIRED | STATE_SYNC_REQUIRED | STATE_CONFLICT | BLOCKED
  PREFLIGHT_STATUS:    # READY | BLOCKED | NEEDS_AUTHORIZATION
```

`BLOCKED` 与 `NEEDS_AUTHORIZATION` 不得自行解除：前者需要补齐缺失事实，后者需要项目负责人对该次动作的明确授权。

---

## 9. 比例原则

Preflight 是为了减少返工，不是为了增加仪式。

- 未触发 §2 的琐碎低风险任务：**不需要** Preflight，直接做。
- 触发时只填相关维度，其余 `N/A`。
- 不为小任务强行制造 Plan、worktree、Checkpoint 或 Human Gate。
- 但 §0 的上层安全、授权与 Self-Verification 规则不因任务“看起来小”而豁免；显式要求的独立 Review 也不能被 Profile 降级绕过。

---

## 10. 与既有治理的关系

- `AGENT_PROTOCOL.md` §2.1 / §5：Self-Verification Default、显式独立 Review 程序与并行 Agent 规则的出处；本协议只引用，不另建第二套 Review 语义。
- `LOOP_EXECUTION_PROTOCOL.md`：重复执行的 Trigger、Pass/Stop Condition、ATTEMPT_ID、Resource Bound、Loop Contract 与循环激活边界的唯一出处；Preflight 只负责执行前选择与 scope/ownership，不复制 Loop 规则，也不产生 loop/schedule/daemon 授权。
- `CODEX_COORDINATOR_SUBAGENT_PROTOCOL.md`：Codex Root Coordinator / task-local subagent 的唯一详细来源；Preflight 只确认 ownership、single-writer 与 delegation 是否适用，不复制 child/depth/context-budget 规则。
- `AGENTS_HIERARCHY_SPEC.md` §4 / §5：Non-overridable Global Rules 与冲突算法的唯一出处，效力高于本协议。
- `HANDOFF_TEMPLATE.md` / `AGENT_PROTOCOL.md` §3：Handoff 字段的唯一出处。
- `WORKSPACE.md`：环境、目录与 Git 交付规则。
- 本协议新增的只是**执行前的模式选择、连续性模型与恢复程序**；凡与上述文件重叠处，以上述文件为准。
