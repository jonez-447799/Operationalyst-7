# Operationalyst Spark-to-Stitch MCP Handoff Specifications

This document outlines the operational handoff triggers and automated workflow pipeline mapping rapid UI/feature prototyping in Spark to Google Stitch MCP tools.

## 1. Automated Handoff Trigger Pipeline

```
[Spark / Rapid UI Specs] 
       │
       ▼ (Trigger 1: UI Prompt Enhancement)
[Stitch MCP: `enhance-prompt`]
       │
       ▼ (Trigger 2: Design Token Sync)
[Stitch MCP: `design-md` sync with .stitch/DESIGN.md]
       │
       ▼ (Trigger 3: Screen Generation)
[Stitch MCP: `generate_screen_from_text`]
       │
       ▼ (Trigger 4: Baton Handshake)
[Update `.stitch/next-prompt.md` frontmatter & state]
       │
       ▼ (Trigger 5: Code Integration)
[Repository Integration & Zero-Noise PR Gate Check]
```

## 2. MCP Tool Handoff Mapping & Trigger Rules

### Step 1: `enhance-prompt`
- **Trigger**: When a new feature spec or rapid UI wireframe prompt is created in Spark.
- **Action**: Call `enhance-prompt` tool passing the raw UI requirement, appending Operationalyst industrial context (dark slate `#0a0e17`, amber CTAs, monospace metrics, CNC breakdown spare shielding rules).

### Step 2: `design-md`
- **Trigger**: Following prompt enhancement or when design tokens are modified.
- **Action**: Parse design specifications against `.stitch/DESIGN.md` to ensure exact color, typography, and component compliance.

### Step 3: `generate_screen_from_text`
- **Trigger**: Completion of prompt enhancement and design validation.
- **Action**: Execute `generate_screen_from_text` with Project ID `27f1f6e5-b272-417e-a672-7663954cf15b` to render high-fidelity Next.js/React component markup.

### Step 4: Baton Update (`.stitch/next-prompt.md`)
- **Trigger**: Output generated from `generate_screen_from_text`.
- **Action**: Automatically write updated page target, state parameters, and next-iteration instructions to `.stitch/next-prompt.md` frontmatter (`page:`).

### Step 5: Repository Integration & PR Gate
- **Trigger**: Code output finalized.
- **Action**: Commit changes on a setup branch and trigger quiet Zero-Noise PR gate (`.github/workflows/pr-gate.yml`) to block failing builds, broken links, or credential leaks.
