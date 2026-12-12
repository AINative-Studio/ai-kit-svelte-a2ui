/**
 * componentStore
 * Reactive access to one JSON Pointer path in the shared agent's data
 * model - updates when an updateDataModel message changes that path.
 */
import { derived, type Readable } from 'svelte/store'
import { JSONPointer } from '@ainative/ai-kit-a2ui-core/json-pointer'
import { getAgentContext } from './context'

/**
 * Returns a readable store for the given JSON Pointer path into the
 * current data model. The value is `undefined` if the path doesn't
 * resolve. Must be used within an agent context (see
 * `A2UIAgentProvider`).
 */
export function componentStore(path: string): Readable<unknown> {
  const agent = getAgentContext()
  return derived(agent, (state) => JSONPointer.resolve(state.dataModel, path))
}
