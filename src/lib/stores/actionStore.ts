/**
 * actionStore
 * Returns a callback that sends a userAction message with the given
 * action name for the shared agent's active surface.
 */
import { getAgentContext } from './context'

/**
 * Binds `action` to the shared agent connection. Calling the returned
 * function sends a userAction with that name and the given context.
 * Must be used within an agent context (see `A2UIAgentProvider`).
 */
export function actionStore(action: string): (context?: Record<string, unknown>) => void {
  const agent = getAgentContext()
  return (context?: Record<string, unknown>) => agent.sendAction(action, context)
}
