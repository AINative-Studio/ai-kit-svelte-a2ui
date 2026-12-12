<script lang="ts">
  /**
   * ComponentMapper
   * Maps A2UI component types to their Svelte implementations
   */
  import { untrack } from 'svelte'
  import { JSONPointer } from '@ainative/ai-kit-a2ui-core/json-pointer'
  import type { A2UIComponent } from '@ainative/ai-kit-a2ui-core/types'
  // Self-import for recursive rendering (Container's children) - <svelte:self>
  // is deprecated in Svelte 5 in favor of this.
  import ComponentMapper from './ComponentMapper.svelte'

  let {
    component,
    componentsById,
    dataModel,
    onAction,
    onDataChange,
  }: {
    component: A2UIComponent
    componentsById: Record<string, A2UIComponent>
    dataModel: Record<string, unknown>
    onAction: (action: string, context: Record<string, unknown>) => void
    onDataChange?: (path: string, value: unknown) => void
  } = $props()

  /**
   * Resolves a value from the data model using JSON Pointer. Falls back
   * to the literal value if the pointer doesn't resolve.
   */
  function resolveValue(value: unknown): unknown {
    if (typeof value !== 'string') return value
    if (value.startsWith('/')) {
      const resolved = JSONPointer.resolve(dataModel, value)
      return resolved !== undefined ? resolved : value
    }
    return value
  }

  /**
   * Reports a local value change back to the parent, but only when the
   * raw property is actually a JSON Pointer path (not a literal
   * default) - writing a literal's "path" back would corrupt the data
   * model.
   */
  function reportDataChange(rawProperty: unknown, newValue: unknown): void {
    if (onDataChange && typeof rawProperty === 'string' && rawProperty.startsWith('/')) {
      onDataChange(rawProperty, newValue)
    }
  }

  function resolveChildren(): A2UIComponent[] {
    if (!component.children || component.children.length === 0) return []
    return component.children
      .map((childId) => componentsById[childId])
      .filter((child): child is A2UIComponent => child !== undefined)
  }

  function handleButtonClick() {
    const action = component.properties?.['action']
    onAction(String(action || 'click'), { componentId: component.id })
  }

  // --- textfield state ---
  // Snapshots the resolved value once for the initial render (untrack
  // avoids the "only captures the initial value" compiler warning,
  // making the one-time-read intent explicit); the $effect below is
  // what re-syncs textValue on every subsequent external change.
  let textInitialValue = $derived(String(resolveValue(component.properties?.['value']) || ''))
  let textValue = $state(untrack(() => textInitialValue))
  $effect(() => {
    textValue = textInitialValue
  })

  function handleTextInput(event: Event) {
    const newValue = (event.target as HTMLInputElement).value
    textValue = newValue
    reportDataChange(component.properties?.['value'], newValue)

    const action = component.properties?.['action']
    if (action) {
      onAction(String(action), { componentId: component.id, value: newValue })
    }
  }

  function handleTextBlur() {
    const action = component.properties?.['action']
    if (action) {
      onAction(String(action), { componentId: component.id, value: textValue })
    }
  }
</script>

{#if component.type === 'text'}
  <div>{resolveValue(component.properties?.['value'])}</div>
{:else if component.type === 'heading'}
  {#if component.properties?.['level'] === 2}
    <h2>{resolveValue(component.properties?.['value'])}</h2>
  {:else if component.properties?.['level'] === 3}
    <h3>{resolveValue(component.properties?.['value'])}</h3>
  {:else}
    <h1>{resolveValue(component.properties?.['value'])}</h1>
  {/if}
{:else if component.type === 'button'}
  <button onclick={handleButtonClick}>{resolveValue(component.properties?.['label']) || 'Button'}</button>
{:else if component.type === 'container'}
  <div class="a2ui-container">
    {#each resolveChildren() as child (child.id)}
      <ComponentMapper component={child} {componentsById} {dataModel} {onAction} {onDataChange} />
    {/each}
  </div>
{:else if component.type === 'divider'}
  <hr />
{:else if component.type === 'textfield'}
  <div class="a2ui-textfield">
    <label for={component.id}>{resolveValue(component.properties?.['label'])}</label>
    <input
      id={component.id}
      type={String(component.properties?.['inputType'] || 'text')}
      placeholder={String(component.properties?.['placeholder'] || '')}
      disabled={Boolean(component.properties?.['disabled'])}
      required={Boolean(component.properties?.['required'])}
      value={textValue}
      oninput={handleTextInput}
      onblur={handleTextBlur}
    />
  </div>
{:else}
  <div data-component-type={component.type}>[{component.type}]</div>
{/if}
