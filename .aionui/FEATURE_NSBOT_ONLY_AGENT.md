# NSBot 预置唯一 ACP Agent（实现记录）

**记录时间**: 2026-05-20  
**目标**: 应用仅暴露并使用 NSBot（`custom:nsbot`），隐藏其它 Agent 入口与默认选项。

## 1. 设计决策

- 复用现有 custom ACP 形态，不新增 backend 枚举：
  - `backend: 'custom'`
  - `customAgentId: 'nsbot'`
- NSBot 启动必须使用**绝对路径**，避免工作目录变化导致找不到二进制。
- NSBot-only 模式下，UI/渠道/调度等入口统一只给出 NSBot。

## 2. 启动与打包

- 新增 NSBot 常量配置：`src/common/config/nsbot.ts`
  - `NSBOT_CUSTOM_AGENT_ID = 'nsbot'`
  - `NSBOT_AGENT_NAME = 'NSBot'`
  - `NSBOT_ACP_ARGS = ['--acp']`
  - `NSBOT_DB_RELATIVE_PATH = '.nsbot/acp.sqlite'`
  - `NSBOT_AGENT_TYPE = 'pi'`
  - `NSBOT_DEBUG = 'false'`
- 新增路径解析器：`src/process/agent/nsbotResolver.ts`
  - 查找顺序：
    1. `resources/bundled-nsbot/darwin-arm64/nsbot`
    2. `bin/nsbot`
    3. `bin/nsbot-darwin-arm64`
    4. `PATH` 里的 `nsbot`
  - 生成启动配置（`cliPath/acpArgs/env`）。
- 打包新增：
  - `electron-builder.yml` 添加 `resources/bundled-nsbot -> bundled-nsbot`
  - 二进制路径：
    - `resources/bundled-nsbot/darwin-arm64/nsbot`（已赋可执行权限）

## 3. 主链路改造

- `AgentRegistry`（`src/process/agent/AgentRegistry.ts`）
  - 新增内置 NSBot detected agent 构造。
  - NSBot-only 模式下 `getDetectedAgents()` 仅返回 NSBot。
  - 不再向上游暴露 always-present 的 aionrs/gemini。

- `AcpAgentManager`（`src/process/task/AcpAgentManager.ts`）
  - `customAgentId === 'nsbot'` 时优先走内置 NSBot 启动配置。
  - 普通 custom agent 读取 `acp.customAgents`。
  - 保留 `assistants` 兼容兜底（历史数据）。

## 4. UI 与渠道入口收敛

- Local Agents 页：`src/renderer/pages/settings/AgentSettings/LocalAgents.tsx`
  - 仅显示 NSBot 卡片。
  - 隐藏 Aion/Gemini/其他 detected/custom 市场入口。

- Guid 选择：`src/renderer/pages/guid/hooks/useGuidAgentSelection.ts`
  - 默认 key 改为 `custom:nsbot`。
  - fallback 改为 `custom:nsbot`。
  - NSBot-only 下不再混入 remote agents。

- 会话下拉来源：`src/renderer/pages/conversation/hooks/useConversationAgents.ts`
  - NSBot-only 下隐藏 preset assistants，仅保留 CLI agent（NSBot）。

- 渠道侧默认与可选 Agent：
  - `src/process/channels/actions/SystemActions.ts`
  - `src/process/channels/gateway/ActionExecutor.ts`
  - 默认保存/回退均收敛为 `custom + nsbot`
  - Agent 切换菜单仅显示 NSBot（映射到 channel `acp` 类型）

- 渠道设置表单默认值统一改为 NSBot：
  - Telegram/Lark/DingTalk/Weixin/Wecom/ChannelModalContent

## 5. 测试更新

新增/调整了以下测试以覆盖 NSBot-only 行为：

- `tests/unit/acpDetector.test.ts`
- `tests/unit/process/agent/agentRegistryDeduplicate.test.ts`
- `tests/unit/acpAgentManagerCustomConfig.test.ts`
- `tests/unit/LocalAgents.dom.test.tsx`
- `tests/unit/guidAgentSelection.dom.test.ts`
- `tests/unit/channels/systemActionsNsbot.test.ts`
- `tests/unit/renderer/conversation/useConversationAgents.dom.test.ts`

## 6. 校验结果

- `bunx tsc --noEmit`：通过
- 以上 NSBot 相关定向单测：通过
- `bun run test` 全量在当前沙箱环境存在既有端口权限类失败（`listen EPERM`），非本次改动独有问题。

## 7. 已知边界

- 本轮聚焦 **macOS arm64**（`nsbot-darwin-arm64`）。
- 若后续要支持其它平台，需要补充对应打包资源路径和解析规则。
