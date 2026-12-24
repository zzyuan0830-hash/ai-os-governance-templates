# Workflow Standard v1.0

## 1. 定位
Workflow 描述一个可以重复执行的过程；Skill 描述能力；Project 描述长期目标与上下文。

## 2. Workflow 最小定义
每个长期 Workflow 至少说明：
- Trigger：什么情况下开始；
- Inputs：需要什么；
- Preconditions：开始前必须满足什么；
- Steps：最小必要步骤；
- Decision Points：哪里需要判断；
- Human Approval：哪里必须由项目负责人授权；
- Validation：如何验证；
- Failure Path：失败如何处理；
- Outputs：产生什么；
- State：需要保留什么状态。

## 3. 自动化边界
只有以下条件同时满足时才优先自动化：
- 高频；
- 输入稳定；
- 风险可控；
- 输出可验证；
- 失败可恢复；
- 自动化收益明显高于维护成本。

不要为了“自动化率”自动化低频复杂判断。

## 4. 状态机建议
```text
READY
→ RUNNING
→ NEEDS_APPROVAL / BLOCKED
→ VERIFYING
→ COMPLETED / FAILED
```

具体系统可以扩展，但不要无必要制造复杂状态。
