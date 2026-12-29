# Handoff Check · 交接检查示例

Can a finished AI task be reviewed yet? Replay a fictional bilingual website fix, then compare a handoff with a separately collected snapshot. This offline example never launches an agent, calls a provider, approves a run, merges a PR or publishes a page.

助手说已完成，下一步轮到谁？这里用虚构的双语纸品网站 Paper Garden 演示。先看版本是否相同，再看本地验收、远端检查和审批各自到了哪一步。

## 先用一分钟体验

双击 [index.html](index.html)。选「等批准」「新提交」「同号 PR」「结果齐了」「已合并」，也可按 Tab 后用方向键切换。页面只演示预先写好的五个场景。它不会读取本地仓库，也不会上传你选过的内容。手机图仅示意适合手机显示的信息。

安装了 Node.js 的电脑可以在解压后的目录运行下面两条命令。测试环境为 Node.js 24。没有依赖安装步骤。

```sh
node demo.cjs
node --test check.test.cjs
```

## Replay the example

Open `index.html` offline or run the commands above. The five cases are evaluated at the **fixture time** by `demo.cjs`. The HTML is a static companion. The checker uses the current clock when invoked directly.

| Example | Output | Human action |
| --- | --- | --- |
| Worker done, workflow awaiting approval | `open · wait_for_approval` | Wait for the authorized reviewer. |
| New commit on the PR | `open · head_changed` | Inspect the diff and retest affected behavior. |
| Same PR number in another repository | `unknown · different_target` | Locate the original PR. Discard the unrelated result. |
| Evidence matches, checks reported as passed | `open · human_review` | Review the change against the goal. |
| Host reports a merge | `merged · review_history` | Keep the record and verify deployment separately if required. |

## 用在自己的项目里

1. 在你的私有目录中另存一份 `handoff.md`。保留八个二级标题的英文拼写和顺序，每段写至少一句普通正文。正文行最多缩进三个空格。四个空格或制表符缩进的代码、围栏代码块、引用和 HTML 注释都不能单独代替正文。显式写出未完成项和人工决定。
2. 另外采集一份 `snapshot.json`。项目负责人给出目标仓库、PR 编号和预期来源。用本地工作树与远端 PR 分别核对来源仓库、分支和完整提交。手工填写时需对照原始记录，勿在两个位置复制同一个猜测。示例中的重复数字仅是虚构占位。
3. 只在确认交接单与对应的变更和验收记录一致后，用下方第一条命令取得该文件校验值，填入 `handoffSha256`。第二条命令用当前时钟核对。直接用随包的旧快照会提示刷新，这是预期行为。不得只改时间或校验值来消除提示。

```sh
node -e "const {digest}=require('./check.cjs');console.log(digest(require('node:fs').readFileSync(process.argv[1],'utf8')))" handoff.md
node check.cjs handoff.md snapshot.json
```

## Snapshot contract

| Field | Meaning |
| --- | --- |
| `v` and `at` | Schema 1 and actual observation time. Use UTC ISO format with milliseconds and a trailing Z. This example flags observations at least 24 hours old or over five minutes ahead of the local clock. |
| `target` | `repo` identifies the base repository, `pr` is its positive numeric PR number, `headRepo` is the expected source repository including its owner, `branch` is the source branch, and `head` is the local commit. Use owner/repository names and the full 40 lowercase hexadecimal characters for Git object IDs in this example. |
| `remote` | Independently obtained PR identity, its own head commit and `state` of `open`, `draft`, `closed`, `merged` or `unknown`. Mark a PR merged only from the host's explicit merge record. If identity or commits are unavailable, stop and collect fresh evidence. |
| `worker` and `tree` | Use `working`, `needs_input`, `done`, `none` or `unknown` for the agent and `clean`, `dirty` or `unknown` for the local tree. |
| `validation` | Full tested `head` and the local `outcome` of `passed`, `failed` or `unknown`. If no evidence exists, use `null` for this head and `unknown` for the outcome. Results from a modified tree need separate file-level evidence. |
| `checks` | Capture commit `rollup` and workflow `actions` separately. Each takes `passed`, `failed`, `pending`, `action_required`, `none` or `unknown`. `none` means a successful lookup yielded no rows. Failed or incomplete lookups mean `unknown`. A successful review does not settle a workflow awaiting approval. |
| `handoffSha256` | Digest of the separately reviewed UTF-8 handoff with CRLF normalized to LF. It detects edits relative to that record. Anyone who controls both files can rewrite both. |

## 结果边界

- `state` 记录托管平台的状态。`next` 给出首要提示。`issues` 保留其他待办，`missing` 只列固定标题。未返回原文、仓库名、命令或本地路径。
- 退出码 `0` 表示可交给人检查，`1` 表示有待处理事项或需要复核历史，`2` 表示输入格式或读取错误。已关闭与已合并分开记录。任何退出码都不授权自动合并、部署、付款、发信或删除。
- 这是一份只读、一张卡对应一个 PR 的教学样例。它只比较提供的材料，不能验证填表者身份、文字真假、所有必需检查或真实部署。它不扫描仓库，不运行交接单中的内容，也不会访问网络。请只传入本人选择的普通 UTF-8 文件，每个文件上限 256 KiB。
- 分享时保留虚构材料。把真实交接单、快照、截图、日志和私有附件留在本机。
