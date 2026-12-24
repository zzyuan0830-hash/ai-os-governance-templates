# Skill Standard v1.1

## 1. 什么值得成为 Skill
满足多数条件时才沉淀：
- 重复出现；
- 输入输出相对稳定；
- 有明确方法、判断框架或可复用能力；
- 能显著减少重复解释；
- 可以验证质量；
- 与单一项目临时状态无强绑定。

单次任务、偶发偏好、尚未验证的方法不要立即升级为 Skill。

## 2. Skill 最小结构
```markdown
---
name:
version:
purpose:
scope:
description: # 精确说明何时使用；必要时同时写明 Not for
---

# Trigger
什么任务触发；什么相邻任务不触发。

# Inputs
完成能力所需的最小输入与缺失输入处理。

# Outcome / Contract
Skill 应产生什么结果、状态或交付物。

# Decision Invariants
只有稳定且会影响正确性的业务判断、约束或算法放在这里。

# Boundaries
不做什么、何时需要人工确认或升级到其他能力。

# References
把详细工作流、模板、示例、实现说明和大段领域知识按需下沉到 references/、scripts/ 或项目文档。

# Validation
定义输出合格的证据与完成标准；只要求与本次影响面相适用的验证。
```

`Workflow / Procedure` 不是必填项。只有当执行顺序本身具有稳定业务意义、改变顺序会影响正确性，或需要确定性脚本时才写；不要为了指导模型而把 Skill 写成逐步操作手册。

## 3. Skill 生命周期
Draft → Trial → Approved → Revised → Deprecated

长期 Skill 的创建、升级和废弃需要项目负责人明确批准。

## 4. 设计原则
- Skill description 使用任务触发边界，不使用“所有某领域工作都调用”之类宽泛描述。
- Skill 根文件保持为最小能力契约；复杂知识、模板、历史实现和运行细节采用渐进式披露。
- Skill 描述可复用能力，不复制完整 Project 背景或阶段历史。
- 尽量引用 Project/Schema/reference，而不是复制事实。
- 不规定 Agent 的普通思考步骤；只保留影响正确性的稳定 invariant、边界和完成标准。
- 不在 Skill 中保存密钥、账号或个人敏感数据。
- 不把特定模型品牌写成永久依赖，除非能力本身只存在于该平台。
