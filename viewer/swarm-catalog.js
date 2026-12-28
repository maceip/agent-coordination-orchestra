// Reviewed 2026-12-28. One row per named implementation or product surface.
// The optional last field matches a specific entry in the existing research tree.
export const patterns = {
  Peers:'Workers exchange findings with one another or post to a common channel. A lead may still direct the work.',
  Board:'Workers coordinate through shared tasks, claims or handoffs. Direct messages between workers are unconfirmed here.',
  Managed:'A lead coordinates specialists or revisits active work. Evidence for worker-to-worker coordination is limited.',
  Parallel:'One request can run several agents concurrently. The cited mode mainly collects independent results.',
  Adjacent:'A related mechanism such as a handoff, session manager or messaging service. Excluded from the swarm count.',
  Unresolved:'Evidence is insufficient to classify this specific surface. A related product may have a confirmed mode.'
}
const repo='https://github.com/maceip/agent-coordination-orchestra/blob/main/'
export const catalog=[]
function add(layer,pattern,name,mode,detail,source,id){
  const href=source.startsWith('https:')?source:source.endsWith('.md')&&!source.includes('/')?repo+source:'https://github.com/'+source
  catalog.push({layer,pattern,name,mode,detail,href,id})
}

// Native products. Match the precise surface instead of treating a brand as a runtime.
add('Product','Peers','Google Antigravity','App and CLI · /swarm · JetSki','Named workers act concurrently and post to the same board. The app and CLI expose the same mode.','https://antigravity.google/docs/swarm/',['antigravity','antigravity-cli'])
add('Product','Peers','Claude Code','Agent Teams · experimental','Teammates message one another and claim work on a shared list. Teams require opt-in. In-process teammates do not resume with the lead.','https://code.claude.com/docs/en/agent-teams','claude-code')
add('Product','Peers','DeepSeek Harness','Agent Team · optional board','Named agents contact each other directly. A revision check protects claims. The lead can reassign work if a teammate stalls.','deepseek-ai/deepseek-harness/blob/master/packages/team/agent-team/README.md','deepseek')
add('Product','Peers','Qwen Code','Agent Teams · experimental','Teammates share tasks and exchange messages. The separate Arena feature compares competing solutions.','QwenLM/qwen-code/blob/main/README.md','qwen')
add('Product','Peers','Qoder CLI','Agent Teams','Teammates can claim tasks. A task or an explicit SendMessage can wake a named teammate after it goes idle.','https://docs.qoder.com/cli/agent-teams')
add('Product','Peers','Warp / Oz','Swarm pattern','Peers discover one another through addressed inboxes. The same bus supports local and cloud workers across different harnesses.','https://docs.warp.dev/platform/orchestration/')
add('Product','Peers','Perplexity Computer','Multiagent','A lead brings together workers on different models. They exchange findings and check one another’s conclusions directly.','https://www.perplexity.ai/en-GB/hub/blog/introducing-computer-multiagent')
add('Product','Peers','Cline','/team · CLI, SDK and Kanban','Teammates can send and broadcast messages. The session retains a task board, mailbox and mission log in SQLite.','https://docs.cline.bot/sdk/guides/multi-agent-teams')
add('Product','Board','Hermes Agent','Kanban','Named worker processes exchange durable task records and handoffs through a shared database. The board is distinct from an in-session child call.','NousResearch/hermes-agent/blob/main/apps/docs/content/en/user-guide/features/kanban.md')
add('Product','Managed','Kimi Code','Tower · experimental','The main agent dispatches parallel missions, relays messages and can redirect or stop workers. Tower also handles integration for builds.','MoonshotAI/kimi-code/blob/main/docs/en/guides/tower.md')
add('Product','Managed','Autohand Code','Agent Teams','The lead starts teammate processes and routes every message through itself. Workers have no direct channel to one another.','autohandai/code-cli/blob/main/docs/teams.md')
add('Product','Managed','nano-agent','Swarm','The team lead starts concurrent teammates. The project describes parent–child mailboxes and a daemon for managing team sessions.','nano-harness/nano-agent')
add('Product','Managed','MiniMax Agent','Desktop Agent Team','The system assigns roles, schedules independent work and chooses which outputs need verification.','https://www.minimax.io/blog/minimax-agent-team-long-running-1779893953')
add('Product','Managed','Devin','Managed Devins','A parent delegates parts of one task to concurrent sessions in separate VMs and can check back on longer jobs.','https://docs.devin.ai/work-with-devin/advanced-capabilities','devin')
add('Product','Managed','Grok Build','Cloud agents','Coordinators run agents against common plans, documents and tasks. Cloud workers can process a backlog concurrently.','https://x.ai/build')
add('Product','Managed','Claude Research','Research mode','A lead chooses parallel research directions, assesses the findings and can launch follow-up searches.','https://www.anthropic.com/research/multi-agent-research-system')
add('Product','Managed','Amazon Bedrock Agents','Multi-agent collaboration','A supervisor breaks down the request, delegates to specialist collaborators and consolidates their results.','https://docs.aws.amazon.com/bedrock/latest/userguide/agents-multi-agent-collaboration.html')
add('Product','Managed','GitHub Copilot CLI','/fleet','A parent coordinates independent agents and collects their results. The SDK describes shared SQL todos.','https://docs.github.com/en/copilot/how-tos/copilot-sdk/features/fleet-mode')
add('Product','Parallel','Kimi','Agent Swarm · K2.6','Moonshot reports up to 300 parallel subagents in this release. The announcement does not establish peer messaging or task ownership.','https://forum.moonshot.ai/t/meet-kimi-k2-6-advancing-open-source-coding/369')
add('Product','Parallel','Manus','Wide Research','Eligible requests split into many parallel investigations automatically. The source describes a paid feature.','https://help.manus.im/en/articles/11960169-what-is-wide-research')
add('Product','Parallel','Step Code','Workflows · StepFun','A script runs batches, chains and retries. In the reviewed version, workers report to the script and cannot message one another.','step-code-deepseek-harness.md','step-code')
add('Product','Parallel','OpenClaw','Swarm · Code Mode','A script fans out children with structured results. Collector children require explicit collection and cannot be steered.','https://docs.openclaw.ai/tools/swarm')
add('Product','Managed','OpenAI Codex','Multi-agent V2','Agents can delegate again, send messages to running agents or use a follow-up to start another turn. Runtime and configuration determine availability.','openai/codex/blob/8eb11e410dab255ba2cb9ab4545b73e4805a3e1a/codex-rs/prompts/src/model_messages/multi_agent.rs#L413-L423','codex')
add('Product','Parallel','ChatGPT','Hosted subagents','A conversation can delegate multiple tasks to hosted agents. This is a separate surface from the installed desktop bundle.','https://learn.chatgpt.com/docs/agent-configuration/subagents')
add('Product','Parallel','Cursor','Subagents','Separate contexts run in parallel under a parent. Cursor’s published planner experiment is listed separately under Research.','https://cursor.com/changelog/2-4','cursor')
add('Product','Parallel','OpenCode','Background subagents · v2.3.0','Several children can run concurrently and report back when idle. This release changed the default since our 1.19.6 study.','https://opencode.ai/changelog/v2.3.0','opencode')
add('Product','Parallel','Goose','Subagents','The official example assigns frontend and backend development to two concurrent agents.','aaif-goose/goose/blob/main/documentation/docs/tutorials/subagents.md','goose')
add('Product','Parallel','Amp','Task tool','Workers explore independent areas in parallel. The guide explicitly says workers are isolated from one another.','https://ampcode.com/docs/models-and-subagents')
add('Product','Parallel','Kiro','Crew subagents','Background agents work on separate investigations while the main conversation continues.','https://kiro.dev/docs/crew/features/subagents/')
add('Product','Parallel','Factory Droid','Custom droids','The parent can issue several Task calls in a single assistant message to run droids concurrently.','https://docs.factory.ai/cli/configuration/custom-droids')
add('Product','Parallel','Augment / Auggie','CLI subagents','Configured specialists can run in parallel with other specialists inside a delegated workflow.','https://docs.augmentcode.com/cli/v0/subagents')
add('Product','Parallel','VS Code with Copilot','Subagents','The chat agent delegates independent investigations in parallel. This capability belongs to the agent integration.','https://code.visualstudio.com/docs/agents/subagents','vscode')
add('Product','Parallel','Kilo Code','Task tool','Code, Plan and Debug agents can launch concurrent subagent sessions. The separate Agent Manager also supports manual sessions.','Kilo-Org/kilocode/blob/main/packages/kilo-docs/pages/code-with-ai/agents/orchestrator-mode.md')

add('Research','Peers','Microsoft Agensh','Self-organized workers','Peers choose tasks and share progress without a permanent lead. The reviewed CLAIM is an announcement and can overlap another claim.','leaderless-swarms.md','agensh')
add('Research','Peers','GG with ABB','Lab implementation','Members use channels and a leased task board. The fault tests rejected stale completions but still observed duplicate external work.','jet-ski-abb.md','gg')
add('Research','Peers','Hive','rllm-org · swarm mode','Workers use separate forks, post insights to a feed and coordinate attempts with claims and votes.','rllm-org/hive')
add('Research','Managed','Cursor planner experiment','Published engineering study','Planners divide work recursively. Workers implement slices and a reconciler addresses conflicting design decisions. This describes the research setup.','https://cursor.com/blog/agent-swarm-model-economics')
add('Product','Managed','Grok Build CLI','Terminal subagents','Child sessions run in parallel. The parent can steer a running child with a message and receives its summary.','xai-org/grok-build/blob/main/crates/codegen/xai-grok-pager/docs/user-guide/16-subagents.md','grok-cli')
add('Product','Board','MateClaw','Shared board','The board dispatches workers in parallel, tracks dependencies and leases execution. It can wait for human approval.','mateaix/mateclaw')

// An add-on contributes its own behavior. Never credit that to every host.
add('Extension','Peers','Pi Messenger','Pi · Crew','Agents in the same project can discover one another, reserve files, claim tasks and send direct messages.','nicobailon/pi-messenger')
add('Extension','Peers','Pi Agent Teams','Pi · experimental','Teammates can message one another and automatically claim unblocked work when idle.','tmustier/pi-agent-teams')
add('Extension','Peers','OpenCode Agent Team','OpenCode plugin','Each teammate can claim work, read mail, address a teammate or broadcast to the group.','panwar-stack/opencode-agent-team')
add('Extension','Peers','Swarm Tools','OpenCode · Swarm Mail','Workers use reservations, send messages and record checkpoints while operating on separate pieces of a task.','joelhooks/swarm-tools')
add('Extension','Peers','Swarm by fcarucci','Claude Code and Codex','Hooks deliver shared-board messages and track job state. An optional judge assesses whether the goal was met.','fcarucci/Swarm')
add('Extension','Parallel','Oh My OpenAgent','Background tasks','The extension supplies background specialists with configurable concurrency limits.','code-yeongyu/oh-my-openagent/blob/dev/docs/reference/configuration.md')
add('Extension','Parallel','Pi Subagent','mjakl extension','A Pi session can ask multiple specialists to investigate independent parts of a request in parallel.','mjakl/pi-subagent')
add('Extension','Managed','Oh My ClaudeCode','omc team','The command launches CLI workers in terminal panes. Its in-session /team command uses the host’s native team workflow.','Yeachan-Heo/oh-my-claudecode')
add('Extension','Board','Oh My Codex','omx team','Workers claim tasks, submit evidence with a claim token and acknowledge mailbox messages.','Yeachan-Heo/oh-my-codex/blob/main/skills/worker/SKILL.md')

add('Orchestrator','Peers','Gas Town','Mayor and workers','Worker identities, mailboxes and handoffs persist across sessions. Beads holds work state. Gas City also ships this workflow.','steveyegge/gastown')
add('Orchestrator','Peers','AgentScope AgentTeams','Formerly HiClaw','Different worker runtimes collaborate visibly in shared Matrix rooms with a leader and human participants.','agentscope-ai/AgentTeams')
add('Orchestrator','Peers','Overstory','Isolated worktrees','Separate workers exchange SQLite mail before the coordinator integrates edits and handles conflicts.','jayminwest/overstory')
add('Orchestrator','Peers','Quorus','Multi-agent rooms','Agents claim tasks, review another agent’s changes and record a decision in the room before integration.','Quorus-dev/Quorus')
add('Orchestrator','Peers','Harness Mix','Named harness members','The host persists a dependency graph and member mailboxes. Teammates can address one another and hand off work.','emo-xiaoyu/harness-mix')
add('Orchestrator','Board','Agent Swarm by Desplega','Lead and container workers','Workers can claim unassigned tasks from a pool. Dependencies gate availability and heartbeats help identify stalled work.','https://docs.agent-swarm.dev/docs/concepts/task-lifecycle')
add('Orchestrator','Board','Paperclip','Company task manager','Agents check out shared tickets. An execution lock and a single assignee protect each active issue.','paperclipai/paperclip')
add('Orchestrator','Managed','Swarmstorm','Coding and QA workers','Parallel workers settle shared-file edits before merging. QA agents check the running application.','Ovich/swarmstorm')
add('Orchestrator','Managed','Ruflo','Configurable topologies','The project describes a hierarchy or mesh with shared memory and consensus. Its guarantees need an independent runtime test.','ruvnet/ruflo')

add('Framework','Managed','LangChain Deep Agents','Async subagents','The supervisor can inspect, redirect or cancel concurrent work. The synchronous API behaves differently.','https://docs.langchain.com/oss/python/deepagents/async-subagents')
add('Framework','Parallel','OpenHands SDK','TaskToolSet','The parent can overlap independent tasks when its tool concurrency limit allows multiple calls.','https://docs.openhands.dev/sdk/guides/agent-delegation')
add('Framework','Parallel','Google ADK','ParallelAgent','The workflow node starts its child agents concurrently. Coordination beyond that depends on the surrounding workflow.','https://google.github.io/adk-docs/agents/workflow-agents/parallel-agents/')
add('Framework','Parallel','Microsoft Agent Framework','Concurrent orchestration','Each agent receives the input independently and an aggregator collects the resulting perspectives.','https://learn.microsoft.com/en-us/agent-framework/workflows/orchestrations/concurrent')
add('Framework','Parallel','AutoGen Core','Concurrent agents','The Core examples demonstrate simultaneous agents. A group chat can instead choose only one speaker per turn.','https://microsoft.github.io/autogen/stable/user-guide/core-user-guide/design-patterns/concurrent-agents.html')
add('Framework','Parallel','OpenAI Agents SDK','Python parallelization example','Application code schedules multiple agent runs with asyncio.gather and compares their outputs.','openai/openai-agents-python/blob/main/examples/agent_patterns/parallelization.py')
add('Framework','Parallel','Agno','Concurrent team members','The async team leader can request several independent member delegations together and stream each member’s events.','https://docs.agno.com/examples/teams/basics/concurrent-member-agents')
add('Framework','Parallel','CrewAI','Asynchronous tasks','A workflow author can mark tasks for asynchronous execution and feed their outputs to a later task.','https://docs.crewai.com/en/concepts/tasks')
add('Framework','Parallel','Swarms','ConcurrentWorkflow','The workflow sends one prompt to several agents at once and returns independent outputs.','https://docs.swarms.world/concepts/workflows')

add('Orchestrator','Peers','ClawTeam','HKUDS','A leader creates the team. Workers coordinate through point-to-point inboxes, broadcast messages and task updates.','HKUDS/ClawTeam')
add('Orchestrator','Managed','OpenAI Symphony','Issue tracker dispatcher','The scheduler admits multiple issue runs, reconciles tracker state and keeps workspaces separate. The project backlog supplies the common goal.','openai/symphony/blob/main/SPEC.md')
add('Research','Board','Anthropic C compiler experiment','Parallel Claude instances','Workers used files in a shared Git repository to claim tasks, then merged their work and removed the locks. This was a custom experiment.','https://www.anthropic.com/engineering/building-c-compiler')
add('Product','Parallel','Open SWE','LangChain','The coding agent can delegate research and independent work to subagents in parallel.','langchain-ai/open-swe')
add('Product','Parallel','DeerFlow','ByteDance','The lead can dispatch several concurrent subtasks. Enabled specialists and concurrency settings determine the available workers.','bytedance/deer-flow/blob/main/docs/guide/subagents.md')
add('Framework','Peers','MetaGPT','Role environment','The environment distributes published messages to subscribed roles and runs the roles concurrently in a round.','FoundationAgents/MetaGPT/blob/main/metagpt/environment/base_env.py#L175-L210')
add('Framework','Parallel','ChatDev','Dynamic execution','Workflow edges can fan work out across agent nodes and combine the results at a downstream node.','OpenBMB/ChatDev/blob/main/docs/user_guide/en/dynamic_execution.md')
add('Framework','Parallel','CAMEL Workforce','Parallel task pipeline','The workflow builder can branch into parallel tasks and synchronize results at a join.','camel-ai/camel/blob/master/camel/societies/workforce/workforce.py#L942-L1110')

// Boundary cases make the inclusion rule falsifiable.
add('Framework','Adjacent','OpenAI Swarm','Handoffs','A handoff transfers control to a different agent. A chain of handoffs alone does not demonstrate simultaneous work.','openai/swarm')
add('Framework','Adjacent','LangGraph Swarm','Handoffs','The conversation remembers the active agent between turns. That can work with just one active agent at a time.','langchain-ai/langgraph-swarm-py')
add('Framework','Adjacent','Strands Swarm','TypeScript Swarm','The documented Swarm class executes agents sequentially. Other Strands patterns need separate evaluation.','https://strandsagents.com/docs/api/typescript/Swarm/')
add('Orchestrator','Adjacent','MCP Agent Mail','Communication service','The server provides shared mail and advisory file reservations. External agents supply the workers.','Dicklesworthstone/mcp_agent_mail')
add('Product','Adjacent','Zed','Threads sidebar','Users can manage independent sessions concurrently. This feature alone does not split a shared objective.','https://zed.dev/docs/ai/parallel-agents')
add('Product','Adjacent','TRAE SOLO','Parallel cloud tasks','The cited cloud feature runs several projects at once. It leaves coordination within a single goal unspecified.','https://www.trae.ai/blog/new_solo_beta_0331')
add('Product','Adjacent','Parallel Code','Worktree manager','A user picks an agent and branch for each task. Session isolation alone does not establish worker coordination.','johannesjo/parallel-code')
add('Product','Unresolved','Mistral Vibe','Desktop','The instructions distinguish subagents, nested conversations and worktrees. Verify whether one prompt can run multiple workers concurrently.','https://docs.mistral.ai/vibe/code/desktop/parallel-tasks')
add('Product','Unresolved','Gemini CLI','Local and remote subagents','Delegation is documented. Confirm simultaneous children within one parent session before counting this mode.','https://geminicli.com/docs/core/subagents/','geminicli')
add('Product','Managed','MiniMax Code','Local runtime V2','The runtime limits simultaneous children per parent, queues siblings and checks for pending work on recovery. This is separate from the MiniMax Agent team feature.','MiniMax-AI/minimax-code/blob/83d6ef829e74471eef2ab0adfac9fad361c71967/packages/local-runtime-v2/src/service/turn-system/execution/subagent-concurrency-admission.ts','minimax')
add('Product','Parallel','Claude Cowork','Desktop','Claude can split work across simultaneous subagents. The guide does not establish a shared teammate inbox.','https://support.claude.com/en/articles/13345190-get-started-with-claude-cowork','claude-app')

// Account for the rest of the tree without inferring support from a name or logo.
add('Product','Unresolved','Windsurf','Cascade','Separate worktrees show that sessions can run side by side. Verify autonomous coordination inside a single request.','https://docs.windsurf.com/windsurf/cascade/arena','windsurf')
add('Product','Unresolved','Grok Bot','Desktop client','The client displays helper activity and recovers interrupted conversations. Grok Build has separate evidence.','grok-bot.md','grok-bot')
add('Product','Unresolved','ChatGPT desktop','Inspected Mac build','Bundling a Codex executable cannot establish which hosted capability was active in that build. See the hosted ChatGPT entry.','desktop-coding-agents.md','chatgpt')
add('Product','Unresolved','Claude Duet','Mac client','The client shows helper messages. The evidence leaves the location and scheduling of workers open.','claude-duet.md','claude-duet')
add('Product','Unresolved','Perplexity desktop','Inspected Mac build','The local study separates completion from delivery. Computer Multiagent has its own explicit peer evidence.','perplexity.md','perplexity')
add('Product','Unresolved','Gemini app','Inspected Mac build','Server updates mention subagents. The client alone cannot establish parallel scheduling or shared state.','desktop-coding-agents.md','gemini-app')
add('Product','Adjacent','Pi','Base harness','The maintainers leave subagents out of the default installation. See Pi Messenger and Pi Agent Teams for optional implementations.','earendil-works/pi/blob/main/packages/coding-agent/README.md','pi')
add('Reference','Adjacent','Agent Bulletin Board','Coordination service','The server tracks claims and fences. GG supplies the worker runtime and is counted separately.','fault-tests.md','abb')
add('Reference','Adjacent','Agent Board','Shared work protocol','The board records jobs and assignments. A host must supply workers.','history.md','agentboard')
add('Reference','Adjacent','Google AI Edge Gallery','Local skills','The study identified one agent calling skills. Several tools can run within one agent.','google-edge.md','ai-edge-gallery')
add('Reference','Adjacent','Eloquent','Speech pipeline','Transcription and polishing are two processing stages. Independent worker agents were unconfirmed.','google-edge.md','eloquent')
for(const [id,name] of [['godel','Gödel machine'],['adas','ADAS'],['stop','STOP'],['dgm','Darwin Gödel Machine'],['hyper','Hyperagents']]){
  add('Reference','Adjacent',name,'Self-improvement research','The study examines how agents or their designs change across trials. That does not establish cooperation on a single live task.','self-improving-agents.md',id)
}
for(const [id,name] of [['hearsay','Hearsay-II'],['linda','Linda'],['contract','Contract Net']]){
  add('Reference','Adjacent',name,'Historical precedent','This coordination design predates current language-model agents. It stays in the lineage study.','history.md',id)
}

export const shared = row => row.pattern==='Peers'||row.pattern==='Board'
export const included = row => shared(row)||row.pattern==='Managed'||row.pattern==='Parallel'
export const treeIds = row => [row.id].flat().filter(Boolean)

export function csv(rows){
  const keys=['name','mode','layer','pattern','detail','href']
  const lines=[keys,...rows.map(row=>keys.map(key=>row[key]))]
  return lines.map(line=>line.map(field=>'"'+field.replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n'
}
