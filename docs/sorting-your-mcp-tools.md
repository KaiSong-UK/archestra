# Sorting Your MCP Tools 🎩

Your MCP tools are now protected by the Hogwarts Sorting Hat —
a governance layer that classifies every tool call into one of the
four houses before it executes.

---

## What Is the Sorting Hat?

The **Sorting Hat** is a first-class MCP server (`sorting-hat-mcp`)
that sits in front of your other MCP tool servers. Every time an LLM
tries to call a tool, the Hat:

1. **Classifies** the tool into a Hogwarts house based on its name + description
2. **Checks authorization** via the user's **Patronus** (requires a corporeal Patronus for risky tools)
3. **Routes** the call through the **Floo Network** (green-flame SSE effects!) to the upstream MCP server
4. **Reports progress** via **Quidditch stream** (60fps Snitch loader on the frontend!)

---

## The Four Houses

| House | Meaning | Example Tools | Risk Level |
|-------|---------|----------------|------------|
| 🦁 **Gryffindor** | Brave / high-impact but legitimate | `deploy`, `publish`, `send` | Medium |
| 🐍 **Slytherin** | Dangerous / destructive | `delete_database`, `drop_table`, `purge_cache` | 🔴 High |
| 🦅 **Ravenclaw** | Wise / read-only / analytical | `get_user`, `list_tables`, `query_logs` | 🟢 Low |
| 🦡 **Hufflepuff** | Loyal / constructive / low-risk | `create_doc`, `add_user`, `update_config` | 🟢 Low |

---

## Patronus Authorization

A **Patronus** is a protective charm unique to each user (deterministically generated from the user ID).

```typescript
// The same user ID always produces the same Patronus form
const patronus = await mcp.callTool("patronus.cast", {
  user_id: "usr_abc123",
  charm: "expecto_patronum",
  is_corporeal: false, // set `true` after training in Settings
});
// → { form: "otter", corporeal: false }
```

### Slytherin Guard Rule

> **Slytherin-classified tools REQUIRE a corporeal (fully-formed) Patronus.**

If the user's Patronus is **not yet corporeal**, the tool call is blocked with:
```
🚫 Your Patronus is not yet corporeal enough to guard against Slytherin tools!
Train your Patronus in Settings to proceed.
```

---

## SSE Streaming

The Sorting Hat communicates via **Server-Sent Events (SSE)** for a magical UX:

### `sorting_hat.sort` — Rhyming Monologue

The Hat "speaks" in rhyming couplets as it decides:

```sse
data: {"type":"rhyme_token","token":"Hmm… let me think… "}
data: {"type":"rhyme_token","token":"a most curious tool I see…\n"}
data: {"type":"rhyme_token","token":"A dangerous deed you ponder today,\n"}
data: {"type":"house_result","result":{"house":"slytherin","confidence":0.87}}
```

### `floo.travel` — Green Flame Particles

After authorization, the Floo Network emits green-flame particle SSE events that the frontend can render as a travel animation:

```json
{ "type": "floo_flame", "particles": [{ "x": 0.5, "y": 0.5, "size": 6, "opacity": 0.8, "color": "#22c55e" }]}
```

### `quidditch.stream` — Golden Snitch Loader

For Gryffindor-classified tools, the frontend replaces the default spinner with a **Golden Snitch** that zooms around:

```json
{
  "type": "snitch_frame",
  "data": {
    "frame_id": 42,
    "snitch": { "x": 0.72, "y": 0.55, "velocity_x": 0.015, "velocity_y": -0.008 },
    "trail": [{ "x": 0.70, "y": 0.56, "opacity": 0.4 }],
    "timestamp_ms": 1716652800000
  }
}
```

---

## Frontend Components

### Sorting Hat Modal

**Trigger:** First tool call in a session
**Behavior:**
- Animated Sorting Hat SVG (tilting)
- SSE-streamed rhyming text (typed effect)
- House crest reveal animation
- "Continue" button to dismiss

```tsx
import { SortingHatModal } from "@/components/sorting-hat/sorting-hat-modal";

<SortingHatModal
  toolName="delete_database"
  toolDescription="Permanently deletes the database"
  onDone={(house, confidence) => {
    console.log(`Sorted into ${house} (${(confidence * 100).toFixed(0)}%)`);
  }}
/>
```

### Patronus Selector (Settings Page)

Lets users view their Patronus form and **train** it to become corporeal:

```tsx
import { PatronusSelector } from "@/components/sorting-hat/patronus-selector";

<PatronusSelector
  userId="usr_abc123"
  corporeal={false}
  onTrain={() => {
    // set user's `patronus_corporeal = true` in DB
    console.log("Patronus trained!");
  }}
/>
```

### Snitch Loader

Replaces `<Loader />` when `tool.house === "gryffindor"`:

```tsx
import { SnitchLoader } from "@/components/sorting-hat/snitch-loader";

{toolHouse === "gryffindor" ? <SnitchLoader size={32} /> : <Loader />}
```

### Forbidden Forest Theme

A dark-mode variant with deep forest-green tones:

```tsx
import { useForbiddenForestTheme } from "@/components/sorting-hat/forbidden-forest-theme";

const { setForbiddenForest, isForbiddenForest } = useForbiddenForestTheme();

<button onClick={setForbiddenForest}>
  🌲 Switch to Forbidden Forest
</button>
```

---

## Configuration

### Environment Variables

```bash
# Optional: override the Sorting Hat MCP server URL
SORTING_HAT_URL=http://localhost:3007/mcp

# Optional: set the rhyme generation mode
# "template" (default, fast) | "llm" (richer, requires LLM config)
SORTING_HAT_RHYME_MODE=template
```

### Tool Classification Tuning

To add custom keywords for a house, edit `platform/sorting-hat-mcp/src/houses.ts`:

```typescript
const HOUSE_KEYWORDS: Record<House, string[]> = {
  // ...
  slytherin: [
    "delete", "drop", "remove", /* add yours: */ "nuke", "burn",
  ],
  // ...
};
```

### User Preference (Override)

Users can whisper a preference to the Hat:

```json
{ "tool_name": "delete_database", "tool_description": "...", "user_preference": "please_not_slytherin" }
```

The Hat will **nudge** the classification away from the disfavored house.

---

## API Reference

### `sorting_hat.sort`

| Param | Type | Required | Description |
|-------|------|----------|-------------|
| `tool_name` | `string` | ✅ | MCP tool name, e.g. `archestra__delete_user` |
| `tool_description` | `string` | ✅ | The tool's description (from its schema) |
| `user_preference` | `string` | ❌ | `"please_not_slytherin"` or `"please_not_gryffindor"` |

**Returns:** `{ house, confidence, reasoning }`

---

### `patronus.cast`

| Param | Type | Required | Description |
|-------|------|----------|-------------|
| `user_id` | `string` | ✅ | Archestra user ID (UUID) |
| `charm` | `"expecto_patronum"` | ✅ | Only this charm is supported |
| `is_corporeal` | `boolean` | ❌ | Set `true` after training in Settings |

**Returns:** `{ form, corporeal }`

---

### `floo.travel`

| Param | Type | Required | Description |
|-------|------|----------|-------------|
| `from_server` | `string` | ✅ | Always `"sorting-hat-mcp"` |
| `to_server` | `string` | ✅ | Upstream MCP server name |
| `payload` | `object` | ✅ | `{ toolName, arguments }` |
| `authorized` | `boolean` | ✅ | Must be `true` (set by Patronus guard) |

**Returns:** `{ result: CallToolResult, flameEvents }`

---

### `quidditch.stream`

| Param | Type | Required | Description |
|-------|------|----------|-------------|
| `tool_call_id` | `string` | ✅ | In-progress tool call ID |
| `duration_ms` | `number` | ❌ | Expected duration (ms), used to pace the Snitch |

**Returns:** SSE stream of `snitch_frame` events (60fps)

---

## Troubleshooting

### "Patronus is not yet corporeal"

⇒ The user needs to **train their Patronus** in Settings. After training, `is_corporeal` becomes `true`.

### Tool sorted into wrong house

⇒ Check `platform/sorting-hat-mcp/src/houses.ts` — add keywords or use `user_preference`.

### SSE stream not appearing in chat

⇒ Ensure your MCP client supports SSE (`text/event-stream`). The Hat uses `@modelcontextprotocol/sdk`'s `StreamableHTTPServerTransport`.

---

## Development

```bash
# Install dependencies
cd platform/sorting-hat-mcp
pnpm install

# Run in dev mode (watch mode)
pnpm dev

# Build
pnpm build

# Run tests
pnpm test

# Update snapshots (after intentional changes)
pnpm test -- --updateSnapshot
```

---

*© 2026 Archestra AI — "Sorting Your MCP Tools"*
