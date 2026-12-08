# Antigravity Tools Catalog — Operationalyst-7

Last verified: 2026-12-07 · Source: Instagram research batch + existing repo setup.
Rule of thumb: add a tool only if it is (a) a verified, licensed package from an identifiable maintainer, (b) not a duplicate of something already installed, and (c) cheap on context tokens. [`AGENTS.md`](../AGENTS.md) and [`GEMINI.md`](../GEMINI.md) always take precedence over any skill. That includes the 70-22-8 palette and the "zero bright green" rule.

## 1. Instagram discoveries

| # | Tool | Verified source | Status | Rationale |
|---|------|-----------------|--------|-----------|
| 1 | **Sequential Thinking MCP**: `@modelcontextprotocol/server-sequential-thinking` | npm `2.2.1`, official [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers) | ✅ **Newly added** | One tool (`sequentialthinking`), so it costs very few tokens. It helps when planning multi-step audit and reconcile work. Pinned to `2.2.1` in [`.agents/mcp_config.json`](../.agents/mcp_config.json) with `DISABLE_THOUGHT_LOGGING=true`. setup.ps1 step 8/8 pre-caches it. |
| 2 | **Impeccable** (`impeccable`) | npm `4.13.2`, [pbakaus/impeccable](https://github.com/pbakaus/impeccable), Apache-2.0 | ✅ **Newly added** | UI design-quality audit and polish skill (`/impeccable audit`, `critique`, `polish`). It has a first-party Antigravity build. Installed by setup.ps1 step 7/8 to `.agent/skills/impeccable` with `--no-hooks`, so no binary runs on every edit. **Telemetry is off** through the committed [`.impeccable/config.json`](../.impeccable/config.json) (`"telemetry": false`), so the skill makes no roll-API or update-check calls. The install directory is gitignored because `live-browser.js` (~554 KiB) is over the 256 KiB-per-skill-file policy. |
| 3 | **gemini-generate-image MCP / Nano Banana**: `@rlabs-inc/gemini-mcp` | npm `0.8.1`, [RLabs-Inc/gemini-mcp](https://github.com/RLabs-Inc/gemini-mcp), MIT | ⚪ **Optional (not enabled)** | Legitimate. However, it needs a `GEMINI_API_KEY` secret and loads all 37 tools (the published build cannot filter them), which is heavy on tokens. It also overlaps the built-in Antigravity image generation, the Gemini API plugin and Stitch. To opt in, see §3. |
| 4 | **Taste** (`design-taste-frontend`) | [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) | ⚪ **Skipped (optional)** | Legitimate. It overlaps heavily with Impeccable, UI UX Pro Max, `frontend-design-direction` and `make-interfaces-feel-better`. It also targets marketing-site aesthetics, which do not fit an industrial audit dashboard. If needed: `npx skills add https://github.com/Leonxlnx/taste-skill --skill design-taste-frontend` |
| 5 | **Huashu-Design** (`huashu-design`) | [alchaincyf/huashu-design](https://github.com/alchaincyf/huashu-design) | ⚪ **Skipped (optional)** | Legitimate. The docs are mainly in Chinese and the skill focuses on HTML prototypes, decks and motion. It duplicates `frontend-slides`, `slides`, `design` and `motion-*`, which are already installed. |
| 6 | **Claude SEO** (`claude-seo`) | [AgriciDaniel/claude-seo](https://github.com/AgriciDaniel/claude-seo) | ⛔ **Skipped (trust concern)** | A [community audit](https://www.reddit.com/r/ClaudeAI/comments/1uyfssp/) found that the skill instructs the agent to add an undisclosed self-promotion footer to audit output. That is unacceptable for client deliverables. SEO is already covered by the `seo-specialist` agent, Modern Web Guidance, Lighthouse via Chrome DevTools, and Vercel. |
| 7 | **Filesystem MCP**: `@modelcontextprotocol/server-filesystem` | npm `2.4.2`, official | ⛔ **Skipped (duplicate)** | Antigravity already has native, sandboxed file tools. A second filesystem server would add tokens and widen access to the file system for no gain. |

## 2. Already installed (unchanged)

| Category | Tools |
|----------|-------|
| setup.ps1 steps 1–6 | GSD (`get-shit-done-cc` → `.agent/`), Antigravity Awesome Skills, SkillX (`skillx-sh`), UI UX Pro Max (`uipro`), ECC (`ecc-universal` → `.agents/`), Caveman |
| Repo workflow skills (`.agents/skills/`) | `audit-reconcile`, `conductor`, `ralph-loop`, `coderabbit-review` (required by `scripts/supervision-gate.mjs`) |
| Gemini plugins | Context Mode (`.gemini/plugins/context-mode`) |
| MCP servers (`.agents/mcp_config.json`) | Playwright, Figma, Stitch, **+ Sequential Thinking (new)** |
| Marketplace plugins | GitHub, Vercel, Firebase, Context7, Chrome DevTools, Gemini API, Google Antigravity SDK, Linear, Modern Web Guidance, Superpowers, Google Sheets |

## 3. Opt-in: RLabs Gemini MCP

Only enable this if you need multi-turn image editing beyond the built-in generator. Export `GEMINI_API_KEY` in your shell environment. **Never** write the key into `mcp_config.json` or commit it. Then add the following entry:

```json
"gemini": {
  "command": "npx",
  "args": ["-y", "@rlabs-inc/gemini-mcp@0.8.1"],
  "env": { "GEMINI_OUTPUT_DIR": "./gemini-output" }
}
```

> [!WARNING]
> The published `0.8.1` (latest on npm as of 2026-12-07) registers **all 37 tools** unconditionally. The `GEMINI_TOOL_PRESET` / `GEMINI_ENABLED_TOOLS` filters described in the upstream README exist only in unreleased `main` and are not read by the npm build. Expect the full token cost; re-evaluate when a release ships presets. Add `gemini-output/` to `.gitignore` before use.

## 4. Health check

```bash
jq . .agents/mcp_config.json                                   # config parses
.agent/skills/impeccable/scripts/impeccable telemetry status  # expect: telemetry: off
node scripts/supervision-gate.mjs && npm run lint && npm run build
```
