# NanoClaw Features

A complete overview of NanoClaw's capabilities — a personal Claude AI assistant that runs securely in Docker containers and communicates via WhatsApp.

---

## WhatsApp Messaging

NanoClaw connects to WhatsApp using the Baileys library, letting you message Claude from your phone like any other contact.

- **Trigger word activation** — Messages must start with the trigger word (default: `@Andy`) to invoke the assistant. Case insensitive.
- **Conversation catch-up** — When triggered, the agent receives all messages since its last interaction in that chat, formatted with timestamps and sender names. This gives the agent full conversation context even if it wasn't mentioned in every message.
- **Session continuity** — Each group maintains a persistent Claude session so the assistant remembers prior conversations.
- **Configurable assistant name** — Change the trigger word and response prefix via the `ASSISTANT_NAME` environment variable or by editing `src/config.ts`.

---

## Group Isolation

Every WhatsApp group operates in its own sandboxed environment.

- **Per-group memory** — Each group has its own `CLAUDE.md` file for persistent context and memory.
- **Isolated filesystem** — Groups can only see their own directory (`groups/{name}/`). One group cannot access another's files.
- **Separate Docker containers** — Each agent invocation runs in its own container with only that group's directory mounted.
- **Independent session history** — Conversation context is stored per-group at `data/sessions/{group}/.claude/`.
- **Global shared memory** — Non-main groups have read access to `groups/global/CLAUDE.md` for shared context.

---

## Main Channel (Admin Control)

The main channel is your private self-chat and serves as the administrative control plane.

- **Group management** — Register and unregister WhatsApp groups (`add group`, `remove group`, `list groups`).
- **Global memory writes** — Only the main channel can write to global memory shared across all groups.
- **Cross-group task management** — View, schedule, pause, and cancel tasks across all groups.
- **Mount configuration** — Configure additional host directories to mount into specific group containers.

---

## Container Isolation (Security)

Agents run inside Docker containers, providing OS-level sandboxing rather than application-level permission checks.

- **Filesystem isolation** — Agents can only access explicitly mounted directories.
- **Safe Bash execution** — Shell commands run inside the container, not on the host machine.
- **Non-root execution** — Containers run as an unprivileged `node` user (uid 1000).
- **Process isolation** — Container processes cannot affect the host system.
- **Credential isolation** — Only `CLAUDE_CODE_OAUTH_TOKEN` and `ANTHROPIC_API_KEY` are exposed to containers. Sensitive files (`.ssh`, `.gnupg`, `.aws`, `.env`, credentials) are never mounted.
- **External mount allowlist** — Permitted mount paths are defined in `~/.config/nanoclaw/mount-allowlist.json`, stored outside the project to prevent agent tampering.

---

## Scheduled Tasks

A built-in scheduler runs tasks as full Claude agents on a recurring or one-time basis.

- **Cron scheduling** — Standard cron expressions (e.g., `0 9 * * 1-5` for weekdays at 9am).
- **Interval scheduling** — Run tasks at fixed intervals specified in milliseconds.
- **One-time scheduling** — Schedule a task for a specific ISO timestamp.
- **Full agent capabilities** — Scheduled tasks have access to all tools (web search, file operations, browser, etc.).
- **Group context** — Tasks run within their group's working directory and memory.
- **Message delivery** — Tasks can send results back to their WhatsApp group via the `send_message` tool, or complete silently.
- **Execution logging** — Task run history and logs are tracked in the SQLite database and per-group log files.
- **Task lifecycle** — Tasks can be paused, resumed, and cancelled.

---

## Memory System

A hierarchical, file-based memory system gives the assistant persistent knowledge.

| Level | Location | Scope |
|-------|----------|-------|
| **Global** | `groups/CLAUDE.md` | Read by all groups; writable by main channel only |
| **Group** | `groups/{name}/CLAUDE.md` | Read/written by that group's agent |
| **Files** | `groups/{name}/*.md` | Arbitrary files created by the agent (notes, research, etc.) |

- Memory is loaded automatically by the Claude Agent SDK via `settingSources: ['project']`.
- Agents can create structured data files (e.g., `customers.md`, `preferences.md`) in their group folder.

---

## Web Access

Agents can search the web and fetch content from URLs.

- **Web search** — Query search engines for up-to-date information.
- **Web fetch** — Retrieve and process content from specific URLs.

---

## Browser Automation

Agents have access to a full Chromium browser inside the container via the `agent-browser` skill and Playwright.

- Open and interact with web pages.
- Take screenshots.
- Fill forms, click buttons, and navigate sites.

---

## File Operations

Agents can perform full file operations within their mounted directories.

- **Read** — Read file contents.
- **Write** — Create or overwrite files.
- **Edit** — Make targeted text replacements in files.
- **Search** — Find files by pattern (Glob) and search file contents (Grep).

---

## Database

SQLite (via `better-sqlite3`) backs persistent storage for runtime data.

- **Message history** — Sender, timestamp, content, and chat metadata.
- **Scheduled tasks** — Task definitions with schedule type, prompt, and group association.
- **Task execution logs** — Run timestamps, status, and output for each task execution.

---

## IPC (Inter-Process Communication)

File-based IPC enables communication between the host process and Docker containers.

- The host writes snapshots of tasks and group state to the container.
- Containers write responses back via stdout parsing.
- An IPC watcher on the host monitors for container-initiated messages (e.g., `send_message` from scheduled tasks).

---

## Deployment

NanoClaw runs as a single Node.js process, optionally managed by macOS launchd.

- **Single process** — No microservices, no message queues, no daemons.
- **launchd integration** — `com.nanoclaw.plist` for automatic start on boot and auto-restart on failure.
- **Platform support** — macOS and Linux. Windows support possible via WSL2 (community skill requested).

---

## Customization via Claude Code Skills

Instead of configuration files, NanoClaw uses Claude Code skills — interactive guides that teach Claude how to modify your installation.

| Skill | Purpose |
|-------|---------|
| `/setup` | Initial installation: dependencies, auth, container build, service config |
| `/customize` | Add channels, change behavior, add integrations |
| `/debug` | Troubleshoot container and runtime issues |
| `/add-gmail` | Add Gmail as a tool or full channel |
| `/add-parallel` | Enable parallel agent execution |

---

## Technology Stack

| Component | Technology | Version |
|-----------|------------|---------|
| WhatsApp connection | @whiskeysockets/baileys | 7.0.0-rc.9 |
| Agent runtime | @anthropic-ai/claude-agent-sdk | 0.2.29 |
| Database | better-sqlite3 | 11.8.1 |
| Task scheduling | cron-parser | 5.5.0 |
| Validation | Zod | 4.3.6 |
| Logging | Pino | 9.6.0 |
| Container runtime | Docker | — |
| Browser automation | Chromium + Playwright | — |
| Language | TypeScript | 5.7.0 |
| Runtime | Node.js | 20+ (host), 22-slim (container) |
