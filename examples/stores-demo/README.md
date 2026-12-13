# Stores demo (A2UI Svelte example)

Demonstrates every store this package exports, two ways:

- **`DirectUsageDemo.svelte`** - calls `agentStore` directly with no
  sharing: this component owns its own WebSocket connection and reads
  the whole data model itself. Use this when only one component on the
  page needs the agent's state.
- **`ProviderUsageDemo.svelte`** - wraps `A2UIAgentProvider` around two
  independent children (`ConnectionIndicator`, `OrderStatusCard`), each
  reading only the slice of state it needs via `connectionStore`/
  `componentStore`/`actionStore` - one shared WebSocket instead of one
  per component.
- **`stores/orderStatusLabel.ts`** - a custom store built on top of
  `componentStore`, the pattern for layering your own domain logic
  (here: an emoji + title-cased label) on the library's reactive
  primitives instead of resolving JSON Pointers by hand everywhere a
  formatted value is needed.

> **Note:** `@ainative/ai-kit-svelte-a2ui` is not yet published to npm.
> Until it is, build and link it from the repo root first:
>
> ```bash
> cd ../../..          # repo root
> npm run build
> npm link
> cd examples/stores-demo/client
> npm link @ainative/ai-kit-svelte-a2ui  # also installs every other dependency
> ```

## Run it

In one terminal, start the agent:

```bash
cd agent
pip install websockets
python server.py
```

In another terminal, start the client:

```bash
cd client
npm install
npm run dev
```

Open the printed local URL (typically `http://localhost:5173`). Both
sections show the same order status and update together - click either
"Refresh status" button, or just wait: the agent advances the status on
its own every 30 seconds even if you never click anything.
