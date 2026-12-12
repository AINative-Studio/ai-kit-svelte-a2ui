/**
 * @ainative/ai-kit-svelte-a2ui
 * A2UI renderer for Svelte 5
 */

// Main renderer component
export { default as A2UIRenderer } from './components/A2UIRenderer.svelte'
export { default as ComponentMapper } from './components/ComponentMapper.svelte'
export { default as A2UIAgentProvider } from './components/A2UIAgentProvider.svelte'

// Stores
export { agentStore } from './stores/agentStore'
export type { AgentStore, AgentStoreOptions, AgentState } from './stores/agentStore'
export { componentStore } from './stores/componentStore'
export { actionStore } from './stores/actionStore'
export { connectionStore } from './stores/connectionStore'
export type { ConnectionState } from './stores/connectionStore'
export { getAgentContext } from './stores/context'

// Icon map
export { resolveIcon, ICON_MAP } from './icon-map'

// Version
export const VERSION = '0.1.0-alpha.1'
