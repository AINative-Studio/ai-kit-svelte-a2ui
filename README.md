# @ainative/ai-kit-svelte-a2ui

> A2UI renderer for Svelte 5 using runes, with a Svelte-store-compatible public API.

[![npm version](https://img.shields.io/npm/v/@ainative/ai-kit-svelte-a2ui)](https://www.npmjs.com/package/@ainative/ai-kit-svelte-a2ui)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue.svg)](https://www.typescriptlang.org/)
[![Svelte](https://img.shields.io/badge/Svelte-5-FF3E00.svg)](https://svelte.dev/)

Svelte renderer for the [A2UI protocol (v0.9)](https://github.com/google/a2ui), which lets an AI agent dynamically generate rich, interactive user interfaces as declarative JSON. Built with [bits-ui](https://github.com/huntabyte/bits-ui) for accessible, unstyled primitives, and [@lucide/svelte](https://lucide.dev) for icons.

## Features

- **17/17 A2UI components** - Text, Heading, Button, Container, Divider, TextField, CheckBox, Slider, Tabs, List, ChoicePicker, Modal, DateTimeInput, Image, Video, AudioPlayer, Icon
- **Svelte stores** - `agentStore`, `A2UIAgentProvider`, `componentStore`, `actionStore`, `connectionStore` - built on Svelte 5 runes internally, exposed as real stores so `$store` syntax and derived-store composition work like any other Svelte store
- **Reactive, two-way JSON Pointer data binding** - bound components re-sync on agent-pushed `updateDataModel` updates and write local interaction back to the shared data model
- **WebSocket transport with auto-reconnect**
- **SvelteKit SSR-safe** - renders cleanly on the server with no hydration mismatch; the WebSocket connection only ever opens on the client
- **Full TypeScript support**
- **80%+ test coverage**

## Prerequisites

- **Node.js** >= 18.0.0
- **Svelte** 5.33+ (peer dependency, not bundled) - `bits-ui` requires this minimum
- A running **A2UI agent** to connect to over WebSocket - see [`examples/`](./examples) for two complete, runnable agents (Python)

## Installation

```bash
npm install @ainative/ai-kit-svelte-a2ui
```

```bash
yarn add @ainative/ai-kit-svelte-a2ui
```

```bash
pnpm add @ainative/ai-kit-svelte-a2ui
```

### Peer Dependencies

```bash
npm install svelte@^5.33.0
```

## Quick Start

The simplest integration uses the top-level `A2UIRenderer` component, which owns the connection and renders everything itself:

```svelte
<script lang="ts">
  import { A2UIRenderer } from '@ainative/ai-kit-svelte-a2ui'
</script>

<A2UIRenderer
  agentUrl="wss://agent.example.com"
  onAction={(action, context) => console.log(action, context)}
/>
```

This is the right starting point for most apps. Reach for the stores below only when you need finer control - multiple independent surfaces, a connection shared across several components, or your own custom rendering instead of the built-in component set.

## Reactivity Guide

Every store in this package follows Svelte's standard store contract (`{ subscribe }`), so `$store` syntax, `derived()`, and `get()` all work the same way they do with any store you'd write by hand. Internally, `agentStore` is built on a plain closure over mutable state rather than runes: it needs to exist and start connecting outside any component's reactive scope (a standalone call, or shared via `A2UIAgentProvider`'s context), where runes aren't available.

`A2UIRenderer` and `ComponentMapper` themselves are built with Svelte 5 runes (`$state`, `$derived`, `$effect`) - the pattern worth knowing if you're reading their source or building your own renderer on `ComponentMapper`:

- A bound value is read once into local `$state` via `untrack()` (so Svelte doesn't warn that the read "only captures the initial value"), then an `$effect` re-syncs it whenever the resolved value changes externally (an agent-pushed `updateDataModel`).
- Local interaction (typing, toggling, dragging) updates that local `$state` immediately for a responsive UI, and separately reports the change upstream via an `onDataChange` callback prop - but only when the bound property is a JSON Pointer path (starts with `/`), not a literal default.

### Pattern 1: `agentStore` directly

Use this when one component owns a connection outright:

```svelte
<script lang="ts">
  import { agentStore } from '@ainative/ai-kit-svelte-a2ui'

  const agent = agentStore('wss://agent.example.com')

  // The data model's shape is defined by whatever surface the agent
  // sends, so agentStore types it as Record<string, unknown> - narrow
  // it for the fields you know about.
  let order = $derived($agent.dataModel.order as { status?: string } | undefined)
</script>

{#if $agent.status === 'connecting'}
  <p>Connecting...</p>
{:else if $agent.status === 'error'}
  <p>Error: {$agent.error?.message}</p>
{:else}
  <p>{order?.status}</p>
  <button onclick={() => agent.sendAction('refresh')}>Refresh</button>
{/if}
```

### Pattern 2: `A2UIAgentProvider` + consumer stores

Use this when several components need the *same* connection - only one WebSocket is opened, shared via Svelte's context API:

```svelte
<!-- App.svelte -->
<script lang="ts">
  import { A2UIAgentProvider } from '@ainative/ai-kit-svelte-a2ui'
  import StatusCard from './StatusCard.svelte'
  import ConnectionBadge from './ConnectionBadge.svelte'
</script>

<A2UIAgentProvider agentUrl="wss://agent.example.com">
  {#snippet children()}
    <ConnectionBadge />
    <StatusCard />
  {/snippet}
</A2UIAgentProvider>
```

```svelte
<!-- StatusCard.svelte -->
<script lang="ts">
  import { componentStore, actionStore } from '@ainative/ai-kit-svelte-a2ui'

  const status = componentStore('/order/status')
  const refresh = actionStore('refresh')
</script>

<p>{$status}</p>
<button onclick={() => refresh()}>Refresh</button>
```

See [`examples/stores-demo`](./examples/stores-demo) for both patterns side by side, plus a custom store built on top of `componentStore`.

## Stores Reference

### `agentStore(agentUrl, options?)`

Owns a WebSocket connection to an A2UI agent. Returns a readable store plus two methods.

| Param | Type | Description |
|---|---|---|
| `agentUrl` | `string` | The agent's WebSocket URL. |
| `options.reconnectDelayMs` | `number` | Delay before reconnecting after a disconnect. Default `1000`. |

The store's value:

| Field | Type | Description |
|---|---|---|
| `status` | `'disconnected' \| 'connecting' \| 'connected' \| 'error'` | Connection status. |
| `error` | `Error \| null` | Last connection error, if any. |
| `surfaceId` | `string \| null` | Current surface id, or `null` before `createSurface`. |
| `components` | `A2UIComponent[]` | Current component list for the active surface. |
| `dataModel` | `Record<string, unknown>` | Current data model for the active surface. |

Plus two methods on the returned object itself (not the store value):

| Method | Description |
|---|---|
| `sendAction(action, context?)` | Sends a `userAction`. No-op if disconnected or no surface. |
| `disconnect()` | Closes the connection and stops any pending reconnect. |

The store is lazy (Svelte's standard `readable` contract): it only opens the WebSocket once something subscribes, and tears it down when the last subscriber unsubscribes.

### `A2UIAgentProvider`

A component (`<A2UIAgentProvider agentUrl="...">`) that calls `agentStore` once and shares it with all descendants via Svelte's context API (`setContext`/`getContext`). Everything inside its `children` snippet can call `componentStore`, `actionStore`, or `connectionStore` without opening its own connection. Subscribes to the store inside `onMount`, so the connection starts as soon as the provider mounts on the client - never during SSR, where `onMount` never runs.

### `getAgentContext()`

Reads the nearest `<A2UIAgentProvider>`'s `agentStore` directly (the same object `agentStore()` returns). Throws if called outside one. The other three stores are built on this - reach for it directly only if you need something they don't expose.

### `componentStore(path)`

```ts
const value = componentStore('/user/name')
```

Returns a `Readable<unknown>` that reactively resolves the given JSON Pointer path against the shared data model (`undefined` if it doesn't resolve). Must be used within an `<A2UIAgentProvider>`.

### `actionStore(action)`

```ts
const submit = actionStore('submit')
submit({ formData: { ... } })
```

Returns a callback bound to one action name. Calling it sends a `userAction` with that name and the context you pass. Must be used within an `<A2UIAgentProvider>`.

### `connectionStore()`

```ts
const connection = connectionStore()
// $connection.status, $connection.error
```

Returns a `Readable<{ status, error }>` derived from the shared connection - for a small connection-indicator component that doesn't need the full agent state. Must be used within an `<A2UIAgentProvider>`.

## Component Adapter Guide

`ComponentMapper` maps every A2UI component type to a Svelte implementation. You won't usually render it directly - `A2UIRenderer` does that for you - but it's exported for advanced use.

| Component | Type | Primitive used | Notes |
|---|---|---|---|
| Text | `text` | native `<div>` | |
| Heading | `heading` | native `<h1>`-`<h3>` | `level` prop picks the tag |
| Button | `button` | native `<button>` | |
| Container | `container` | native `<div>` | Recursively renders `children` |
| Divider | `divider` | native `<hr>` | |
| TextField | `textfield` | native `<input>` + `<label>` | Re-syncs on external changes, writes back locally |
| CheckBox | `checkbox` | bits-ui `Checkbox.Root` | Re-syncs, writes back |
| Slider | `slider` | bits-ui `Slider.Root` | Re-syncs, writes back; `Slider.Root` is itself the track container (no separate `Track` subcomponent) |
| ChoicePicker | `choicepicker` | bits-ui `Select.Root` | Re-syncs, writes back; requires an explicit `type="single"` prop |
| List | `list` | native `<ul>`/`<ol>` | Clickable items, optional dividers |
| Tabs | `tabs` | bits-ui `Tabs.Root` | Properties-driven or child-component-driven |
| Modal | `modal` | bits-ui `Dialog.Root` | First `text` child becomes the title |
| DateTimeInput | `dateTimeInput` | bits-ui `Popover.Root` + `Calendar.Root` | Re-syncs, writes back; the day grid is built explicitly from the `months`/`weekdays` snippet props |
| Image | `image` | native `<img>` | `circular: true` renders a simple avatar wrapper |
| Video | `video` | native `<video>` | |
| AudioPlayer | `audioPlayer` | native `<audio>` | |
| Icon | `icon` | `@lucide/svelte` | Same 70+ Material-Design icon names as the React/Vue icon maps, remapped onto Lucide icons (Svelte has no maintained scoped Radix icon package) |

**Two-way binding**: every interactive component calls an internal `reportDataChange` helper on change, which only fires when the bound property is a JSON Pointer path (starts with `/`), not a literal default - so typing into a field, toggling a checkbox, etc. reaches the shared data model even without that component declaring its own `action`.

## SvelteKit SSR Guide

`A2UIRenderer` and `A2UIAgentProvider` are both safe to render during SvelteKit's server-side rendering: neither opens a WebSocket connection until `onMount`, which SvelteKit's server render never calls. The server renders the same "Connecting to agent..." markup the client shows before its own `onMount` fires, so there's no hydration mismatch - the agent connection and the first real data only ever arrive after the page has hydrated on the client.

```svelte
<!-- src/routes/+page.svelte -->
<script lang="ts">
  import { A2UIRenderer } from '@ainative/ai-kit-svelte-a2ui'
</script>

<A2UIRenderer agentUrl="wss://agent.example.com" />
```

No special SvelteKit configuration is required - no adapter-specific setup, no `+page.server.ts` load function needed for the A2UI surface itself (though your page can of course have one for other, actually-server-renderable content, as in [`examples/blog-comments`](./examples/blog-comments), where the post title/body come from a `load` function and only the comment section is agent-driven).

If you render `A2UIAgentProvider` or `agentStore` directly instead of going through `A2UIRenderer`, the same rule applies to anything you build on top of them: don't subscribe to `agentStore` (or call anything that does) outside `onMount`/an effect - a top-level subscribe runs during SSR too, where there's no browser WebSocket to open.

## Migration from the React Renderer

If you're coming from `@ainative/ai-kit-a2ui` (the React renderer), the top-level renderer maps directly:

| React (`ai-kit-a2ui`) | Svelte (`ai-kit-svelte-a2ui`) | Difference |
|---|---|---|
| `<A2UIRenderer agentUrl={...} onAction={...} />` | `<A2UIRenderer agentUrl="..." onAction={...} />` | Props are nearly identical - Svelte 5 uses the same camelCase prop names and callback-prop style as React, no event-binding syntax needed |
| `ComponentMapper`'s `onDataChange` prop | `ComponentMapper`'s `onDataChange` prop | Identical |

The React renderer currently exposes only `A2UIRenderer`/`ComponentMapper` - it has no equivalent to this package's `agentStore`/`A2UIAgentProvider`/`componentStore`/`actionStore`/`connectionStore` yet, so there's nothing to map those onto. If you only use `<A2UIRenderer>` today, migrating is a drop-in swap; the stores documented above are a Svelte-specific addition for apps that need a shared connection or finer-grained reactive access than the top-level renderer provides.

The protocol-level behavior (message types, JSON Pointer resolution, re-sync on `updateDataModel`, write-back on local interaction) is identical - both renderers are built on the same `@ainative/ai-kit-a2ui-core` package.

## Deployment Guide

This package has no deployment step of its own - it's a library your app bundles. A few things to check when deploying an app that uses it:

1. **Build your app normally** (Vite, SvelteKit, etc.) - `@ainative/ai-kit-svelte-a2ui` ships pre-built ESM with its own `.d.ts` types via `@sveltejs/package`, so no special bundler config is required.
2. **`bits-ui`, `@lucide/svelte`, and `date-fns` are real dependencies** of this package (not peer dependencies) - they're bundled transitively, you don't need to install them yourself.
3. **Agent URL**: don't hardcode a `ws://localhost:...` URL in production - read it from your app's own environment/config, and use `wss://` (TLS) for any non-local deployment.
4. **SvelteKit SSR**: no extra configuration needed (see the SSR guide above) - the connection only ever opens client-side regardless of which SvelteKit adapter you deploy with.

## Troubleshooting

**"This store must be used within an agent context (see A2UIAgentProvider)"**
You called `componentStore`, `actionStore`, or `connectionStore` outside an `<A2UIAgentProvider>`'s subtree. Either wrap the component in one, or use `agentStore` directly if you don't need a shared connection.

**Typed input isn't reaching the agent on submit**
Make sure the field's bound `value`/`checked`/etc. property is a JSON Pointer path (starts with `/`), not a literal string - two-way write-back only fires for bound paths. A field with a literal default (e.g. `properties: { value: 'placeholder text' }`) is intentionally not writable.

**`state_referenced_locally` compiler warning in code built on `ComponentMapper`'s patterns**
Reading a `$derived` value directly inside `$state()`'s initializer only captures it once, which Svelte 5 flags - wrap the read in `untrack()` to make that one-time snapshot intentional: `$state(untrack(() => myDerivedValue))`.

**A value named `state` conflicts with the `$state` rune**
Naming a local `$state` variable literally `state` shadows the `$state` rune itself in TypeScript's scope analysis, producing confusing "used before its declaration" errors on unrelated lines. Give it a more specific name (`connectionState`, `isOpen`, etc.).

**Type-checking fails with "Could not find a declaration file for module '@ainative/ai-kit-svelte-a2ui'"**
If you're developing against an unpublished/linked copy of this package (`npm link`), make sure you ran `npm run build` in the package first - `svelte-package` needs to run (the package's own `build` script does this) before `dist/*.d.ts` exists. Also run a plain `npm link @ainative/ai-kit-svelte-a2ui` in the consuming app rather than `npm install` first - npm tries to resolve the package from the registry and 404s before it gets a chance to honor the link.

**Dialog/Popover/Select content doesn't show up in my component test**
`bits-ui`'s portal-based components (`Dialog.Portal`, `Popover.Portal`, `Select.Portal`) teleport their content to `document.body` on a tick *after* mount, not synchronously, and outside your test's own render container. Assert against `document.body.textContent`, after `await tick()`.

**A Select interaction doesn't fire in a test**
`bits-ui`'s `Select.Item` only selects on a real `pointerdown`/`pointerup` sequence, not a plain `click` - jsdom can't simulate this without layout geometry it doesn't provide. Test that the listbox opens and renders its options instead, or use a real browser-based test runner (Playwright) for full interaction coverage. Checkbox, Tabs, Dialog (Escape key), and Calendar day cells do respond to a plain `click`/`keydown` in jsdom, since bits-ui binds real `onclick`/`onkeydown` handlers for those.

## Examples

See [`examples/`](./examples) for two complete, runnable apps:

- **[`blog-comments`](./examples/blog-comments)** - SvelteKit blog with server-rendered post content and an agent-generated comment form, demonstrating SSR
- **[`stores-demo`](./examples/stores-demo)** - every store, both connection patterns, a custom store built on `componentStore`

Each example is a standalone Python `websockets` agent + a Svelte client. See each example's own README for setup; all currently require `npm link` until this package is published.

## License

MIT © [AINative Studio](https://ainative.studio)

## Links

- **GitHub**: https://github.com/AINative-Studio/ai-kit-svelte-a2ui
- **Core Package**: https://github.com/AINative-Studio/ai-kit-a2ui-core
- **React Renderer**: https://github.com/AINative-Studio/ai-kit-a2ui
- **Vue Renderer**: https://github.com/AINative-Studio/ai-kit-vue-a2ui
- **A2UI Specification**: https://github.com/google/a2ui
