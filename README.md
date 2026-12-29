# AI OS Governance Templates · 多 AI 协作治理模板与协议

**English:** Reusable templates and protocols for working with several AI coding agents: project instructions, preflight checks, loop contracts, handoffs, verification evidence, skill and workflow standards, and human approval gates.

**中文：** 面向多个 AI 编程助手协作的可复用模板与协议：项目指令、开工前检查、循环任务契约、交接、验证证据、Skill 与 Workflow 标准，以及人工审批门。

这些文件是通用化后的版本：个人称呼已改为“项目负责人”，内部项目名、内部决策编号和内部状态记录已删除。文中提到的 `governance/`、`AGENTS.md` 等路径是示例布局，请按你自己的仓库结构调整。

## Try the handoff example · 运行交接示例

[Handoff Check](examples/handoff-check/README.md) uses a fictional bilingual website change to show when a task needs another test, workflow approval, or human review. It runs offline with Node.js and reads only the example files.

下载仓库后，双击 [离线演示](examples/handoff-check/index.html) 可切换五种情形。例如，两份同号 PR 指向不同仓库时，应先核对项目归属。也可以在仓库根目录运行下面的命令，无需安装依赖或登录账号。

```sh
node examples/handoff-check/demo.cjs
node --test examples/handoff-check/check.test.cjs
```

## 目录

### templates/ 模板

| 文件 | 用途 |
|---|---|
| `PROJECT.md` | 项目说明模板 |
| `PROJECT_AGENTS.md` | 项目级 Agent 指令模板 |
| `ROADMAP.md` | 路线图模板 |
| `CHANGELOG.md` | 变更记录模板 |
| `ENVIRONMENT_BASELINE.md` | 环境基线记录模板 |
| `LOOP_CONTRACT.yaml` | 循环任务契约模板（目标、范围、资源上限、验证、人工门） |
| `JOB_REGISTRY.example.json` | 定时任务登记示例 |
| `HANDOFF_TEMPLATE.md` | 八段交接模板：Goal、State、Decisions、Changes、Validation、Open Issues、Next Action、Risks |
| `CODEX_CLI_PROFILE.toml` | 命令行工具界面配置示例 |

### protocols/ 协议

| 文件 | 用途 |
|---|---|
| `AGENT_PROTOCOL.md` | 多 Agent 协作的最低协议，默认自验证，独立审查按需启用 |
| `PROJECT_PREFLIGHT_PROTOCOL.md` | 开工前检查与恢复协议 |
| `LOOP_EXECUTION_PROTOCOL.md` | 循环执行协议：停止条件、预算、人工门 |
| `PROJECT_AGENT_CONTRACT.md` | 项目 Agent 编排契约 |
| `SKILL_STANDARD.md` | Skill 编写与生命周期标准 |
| `WORKFLOW_STANDARD.md` | Workflow 标准与自动化条件 |
| `DECISION_STANDARD.md` | 决策记录标准 |
| `VERIFICATION_EVIDENCE.md` | 验证证据与工作区状态绑定的说明 |
| `TRUST_ENVELOPE.md` | 外部文本作为非权威数据处理的封装说明 |

## 使用建议

1. 先选模板：新项目从 `templates/PROJECT.md` 和 `templates/PROJECT_AGENTS.md` 开始。
2. 交接统一用 `templates/HANDOFF_TEMPLATE.md` 的八段格式。
3. 对外发送、发布、付费、权限变更等动作，保留人工逐次确认。
4. 模板和协议提供文字约定。`examples/handoff-check/` 中的脚本只比较交接材料，不会启动服务、指挥助手或操作 PR。

## License

MIT，见 [LICENSE](LICENSE)。
