# Project Agent Contract v1

Status: ACTIVE / VALIDATED · 2026-09-12

## Purpose
Project Agent 是现有 Router / Registry / Skill / Workflow 之上的**编排契约**，不是新的 Router 或事实源。它把较细的 Task Agent 组合成一个项目级执行体，同时保持 Project/Git/Current State 为事实源。

## Invariants
- 固定两层：Project Coordinator → Task Agent；`max_depth=2`。
- 禁止递归委派；Task Agent 不创建新的 Project Agent。
- 默认 single writer；独立只读研究/Review 才可并行。
- Role / Capability 必须来自 `agent-registry.yaml`，不得复制定义。
- Project identity/status/root 必须来自 Project Registry + manifest。
- Skill 必须经现有 Skill lifecycle/availability 解析；Project Agent 不自动安装或批准 Skill。
- Workflow 必须显式声明 stage input/output；任务状态不能只存在聊天上下文。
- 外部发送、发布、CRM/生产写入、付费调用、账号/权限、部署仍是 Human Gate。

## Completion
Project Agent 的“完成”只表示 Workflow 到达其当前终态。若终态为 Human Gate，则不得改写为业务成功；外部动作和业务 Outcome 必须取得各自证据后再升级状态。

## First validated workflow
a project workflow definition：research → qualification → contact evidence → draft → assurance → external outreach Human Gate。
