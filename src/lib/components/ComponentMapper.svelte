<script lang="ts">
  /**
   * ComponentMapper
   * Maps A2UI component types to their Svelte implementations
   */
  import { untrack } from 'svelte'
  import { format, parseISO } from 'date-fns'
  import { Checkbox, Slider, Select, Tabs, Dialog, Popover, Calendar } from 'bits-ui'
  import { JSONPointer } from '@ainative/ai-kit-a2ui-core/json-pointer'
  import type { A2UIComponent } from '@ainative/ai-kit-a2ui-core/types'
  import { resolveIcon } from '../icon-map'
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

  // --- checkbox ---
  let checkboxInitialValue = $derived(Boolean(resolveValue(component.properties?.['checked'])))
  let checkboxValue = $state(untrack(() => checkboxInitialValue))
  $effect(() => {
    checkboxValue = checkboxInitialValue
  })

  function handleCheckboxChange(newChecked: boolean) {
    checkboxValue = newChecked
    reportDataChange(component.properties?.['checked'], newChecked)

    const action = component.properties?.['action']
    if (action) {
      onAction(String(action), { componentId: component.id, checked: newChecked })
    }
  }

  // --- choicepicker ---
  let choiceInitialValue = $derived(String(resolveValue(component.properties?.['value']) || ''))
  let choiceValue = $state(untrack(() => choiceInitialValue))
  $effect(() => {
    choiceValue = choiceInitialValue
  })
  let choiceOptions = $derived.by(() => {
    const optionsValue = component.properties?.['options']
    return (Array.isArray(optionsValue) ? optionsValue : resolveValue(optionsValue)) as
      | Array<{ value: string; label: string }>
      | undefined
  })
  let choiceSelectedLabel = $derived(
    choiceOptions?.find((option) => option.value === choiceValue)?.label
  )

  function handleChoiceChange(newValue: string | undefined) {
    const value = newValue ?? ''
    choiceValue = value
    reportDataChange(component.properties?.['value'], value)

    const action = component.properties?.['action']
    if (action) {
      onAction(String(action), { componentId: component.id, value })
    }
  }

  // --- list ---
  let listItems = $derived.by(() => {
    const itemsValue = component.properties?.['items']
    return (Array.isArray(itemsValue) ? itemsValue : resolveValue(itemsValue)) as
      | Array<{ id: string; label: string; description?: string }>
      | undefined
  })
  let listClickable = $derived(component.properties?.['clickable'] !== false)
  let listOrdered = $derived(Boolean(component.properties?.['ordered']))
  let listDividers = $derived(Boolean(component.properties?.['dividers']))

  function handleListItemClick(itemId: string) {
    const action = component.properties?.['action']
    if (action && listClickable) {
      onAction(String(action), { componentId: component.id, itemId })
    }
  }

  // --- tabs ---
  let tabsDefaultValue = $derived(String(resolveValue(component.properties?.['defaultValue']) || ''))
  let tabsItems = $derived(
    component.properties?.['tabs'] as Array<{ value: string; label: string; content?: string }> | undefined
  )
  let tabsChildren = $derived.by(() => resolveChildren())
  let tabsTriggerChildren = $derived(tabsChildren.filter((c) => c.type === 'tab-trigger'))
  let tabsContentChildren = $derived(tabsChildren.filter((c) => c.type === 'tab-content'))

  function tabContentChildrenOf(content: A2UIComponent): A2UIComponent[] {
    const ids = content.children || []
    return ids.map((id) => componentsById[id]).filter((c): c is A2UIComponent => c !== undefined)
  }

  function handleTabsChange(newValue: string) {
    const action = component.properties?.['action']
    if (action) {
      onAction(String(action), { componentId: component.id, value: newValue })
    }
  }

  // --- slider ---
  let sliderInitialValue = $derived(Number(resolveValue(component.properties?.['value']) || 0))
  let sliderValue = $state(untrack(() => sliderInitialValue))
  $effect(() => {
    sliderValue = sliderInitialValue
  })
  let sliderMin = $derived(Number(component.properties?.['min'] || 0))
  let sliderMax = $derived(Number(component.properties?.['max'] || 100))
  let sliderStep = $derived(Number(component.properties?.['step'] || 1))
  let sliderShowValue = $derived(Boolean(component.properties?.['showValue']))

  function handleSliderChange(newValue: number) {
    sliderValue = newValue
    reportDataChange(component.properties?.['value'], newValue)

    const action = component.properties?.['action']
    if (action) {
      onAction(String(action), { componentId: component.id, value: newValue })
    }
  }

  // --- modal ---
  let modalInitialOpen = $derived(Boolean(resolveValue(component.properties?.['open'])))
  let modalOpen = $state(untrack(() => modalInitialOpen))
  $effect(() => {
    modalOpen = modalInitialOpen
  })
  let modalChildren = $derived.by(() => resolveChildren())
  let modalTitleChild = $derived(modalChildren.find((c) => c.type === 'text'))
  let modalTitleValue = $derived(
    modalTitleChild ? String(resolveValue(modalTitleChild.properties?.['value']) || '') : undefined
  )
  let modalBodyChildren = $derived(modalChildren.filter((c) => c.id !== modalTitleChild?.id))

  function handleModalOpenChange(newOpen: boolean) {
    modalOpen = newOpen
    const action = component.properties?.['action']
    if (action) {
      onAction(String(action), { componentId: component.id, open: newOpen })
    }
  }

  // --- dateTimeInput ---
  let dateInitialValueRaw = $derived(resolveValue(component.properties?.['value']))
  let dateInitialValue = $derived.by(() => {
    const raw = dateInitialValueRaw
    return typeof raw === 'string' && raw ? parseISO(raw) : undefined
  })
  let dateValue = $state<Date | undefined>(untrack(() => dateInitialValue))
  $effect(() => {
    dateValue = dateInitialValue
  })
  let datePopoverOpen = $state(false)
  let datePlaceholder = $derived(String(component.properties?.['placeholder'] || 'Pick a date'))
  let dateFormatted = $derived(dateValue ? format(dateValue, 'MMMM do, yyyy') : '')

  function handleDateSelect(newDate: Date | undefined) {
    dateValue = newDate
    datePopoverOpen = false

    if (newDate) {
      reportDataChange(component.properties?.['value'], newDate.toISOString())
      const action = component.properties?.['action']
      if (action) {
        onAction(String(action), { componentId: component.id, value: newDate.toISOString() })
      }
    }
  }

  // --- image ---
  let imageSrc = $derived(String(resolveValue(component.properties?.['src']) || ''))
  let imageAlt = $derived(String(resolveValue(component.properties?.['alt']) || ''))
  let imageCircular = $derived(Boolean(component.properties?.['circular']))

  // --- video ---
  let videoSrc = $derived(String(resolveValue(component.properties?.['src']) || ''))
  let videoPoster = $derived.by(() => {
    const poster = component.properties?.['poster']
    return poster ? String(resolveValue(poster)) : undefined
  })

  // --- audioPlayer ---
  let audioSrc = $derived(String(resolveValue(component.properties?.['src']) || ''))
  let audioTitle = $derived.by(() => {
    const title = component.properties?.['title']
    return title ? String(resolveValue(title)) : undefined
  })

  // --- icon ---
  let iconName = $derived(String(component.properties?.['name'] || ''))
  let iconComponent = $derived(resolveIcon(iconName))
  function handleIconClick() {
    const action = component.properties?.['action']
    if (action) {
      onAction(String(action), { componentId: component.id })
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
{:else if component.type === 'checkbox'}
  <div class="a2ui-checkbox">
    <Checkbox.Root
      id={component.id}
      checked={checkboxValue}
      disabled={Boolean(component.properties?.['disabled'])}
      required={Boolean(component.properties?.['required'])}
      onCheckedChange={handleCheckboxChange}
    />
    <label for={component.id}>{resolveValue(component.properties?.['label'])}</label>
  </div>
{:else if component.type === 'choicepicker'}
  <div class="a2ui-choicepicker">
    <label for={component.id}>{resolveValue(component.properties?.['label'])}</label>
    <Select.Root
      type="single"
      value={choiceValue}
      disabled={Boolean(component.properties?.['disabled'])}
      onValueChange={handleChoiceChange}
    >
      <Select.Trigger id={component.id}>
        {choiceSelectedLabel || String(component.properties?.['placeholder'] || 'Select...')}
      </Select.Trigger>
      <Select.Portal>
        <Select.Content>
          <Select.Viewport>
            {#each choiceOptions ?? [] as option (option.value)}
              <Select.Item value={option.value} label={option.label}>
                {option.label}
              </Select.Item>
            {/each}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if component.type === 'list'}
  <svelte:element this={listOrdered ? 'ol' : 'ul'} class="a2ui-list">
    {#each listItems ?? [] as item, index (item.id)}
      <li>
        {#if listClickable}
          <button type="button" onclick={() => handleListItemClick(item.id)}>
            <div>{item.label}</div>
            {#if item.description}<div>{item.description}</div>{/if}
          </button>
        {:else}
          <div>
            <div>{item.label}</div>
            {#if item.description}<div>{item.description}</div>{/if}
          </div>
        {/if}
        {#if listDividers && listItems && index < listItems.length - 1}
          <hr />
        {/if}
      </li>
    {/each}
  </svelte:element>
{:else if component.type === 'tabs'}
  <div class="a2ui-tabs">
    {#if tabsItems && tabsItems.length > 0}
      <Tabs.Root value={tabsDefaultValue || tabsItems[0]?.value} onValueChange={handleTabsChange}>
        <Tabs.List>
          {#each tabsItems as tab (tab.value)}
            <Tabs.Trigger value={tab.value}>{tab.label}</Tabs.Trigger>
          {/each}
        </Tabs.List>
        {#each tabsItems as tab (tab.value)}
          <Tabs.Content value={tab.value}>{tab.content || ''}</Tabs.Content>
        {/each}
      </Tabs.Root>
    {:else if component.children && component.children.length > 0}
      <Tabs.Root value={tabsDefaultValue} onValueChange={handleTabsChange}>
        <Tabs.List>
          {#each tabsTriggerChildren as trigger (trigger.id)}
            <Tabs.Trigger value={String(trigger.properties?.['value'] || '')}>
              {String(trigger.properties?.['label'] || '')}
            </Tabs.Trigger>
          {/each}
        </Tabs.List>
        {#each tabsContentChildren as content (content.id)}
          <Tabs.Content value={String(content.properties?.['value'] || '')}>
            {#each tabContentChildrenOf(content) as child (child.id)}
              <ComponentMapper component={child} {componentsById} {dataModel} {onAction} {onDataChange} />
            {/each}
          </Tabs.Content>
        {/each}
      </Tabs.Root>
    {:else}
      <div>[Empty tabs]</div>
    {/if}
  </div>
{:else if component.type === 'slider'}
  <div class="a2ui-slider">
    <div>
      <label for={component.id}>{resolveValue(component.properties?.['label'])}</label>
      {#if sliderShowValue}<span>{sliderValue}</span>{/if}
    </div>
    <Slider.Root
      id={component.id}
      type="single"
      value={sliderValue}
      min={sliderMin}
      max={sliderMax}
      step={sliderStep}
      disabled={Boolean(component.properties?.['disabled'])}
      onValueChange={handleSliderChange}
    >
      {#snippet children()}
        <div class="a2ui-slider-track">
          <Slider.Range />
        </div>
        <Slider.Thumb index={0} />
      {/snippet}
    </Slider.Root>
  </div>
{:else if component.type === 'modal'}
  <Dialog.Root open={modalOpen} onOpenChange={handleModalOpenChange}>
    <Dialog.Portal>
      <Dialog.Overlay />
      <Dialog.Content>
        {#if modalTitleValue !== undefined}<Dialog.Title>{modalTitleValue}</Dialog.Title>{/if}
        {#each modalBodyChildren as child (child.id)}
          <ComponentMapper component={child} {componentsById} {dataModel} {onAction} {onDataChange} />
        {/each}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
{:else if component.type === 'dateTimeInput'}
  <div class="a2ui-datetimeinput">
    <Popover.Root bind:open={datePopoverOpen}>
      <Popover.Trigger id={component.id} disabled={Boolean(component.properties?.['disabled'])}>
        {dateFormatted || datePlaceholder}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content>
          <Calendar.Root
            type="single"
            onValueChange={(v) => handleDateSelect(v ? new Date(v.toDate('UTC')) : undefined)}
          >
            {#snippet children({ months, weekdays })}
              <Calendar.Header>
                <Calendar.PrevButton>&lt;</Calendar.PrevButton>
                <Calendar.Heading />
                <Calendar.NextButton>&gt;</Calendar.NextButton>
              </Calendar.Header>
              {#each months as month (month.value.toString())}
                <Calendar.Grid>
                  <Calendar.GridHead>
                    <Calendar.GridRow>
                      {#each weekdays as day, dayIndex (dayIndex)}
                        <Calendar.HeadCell>{day}</Calendar.HeadCell>
                      {/each}
                    </Calendar.GridRow>
                  </Calendar.GridHead>
                  <Calendar.GridBody>
                    {#each month.weeks as week, weekIndex (weekIndex)}
                      <Calendar.GridRow>
                        {#each week as date (date.toString())}
                          <Calendar.Cell {date} month={month.value}>
                            <Calendar.Day />
                          </Calendar.Cell>
                        {/each}
                      </Calendar.GridRow>
                    {/each}
                  </Calendar.GridBody>
                </Calendar.Grid>
              {/each}
            {/snippet}
          </Calendar.Root>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  </div>
{:else if component.type === 'image'}
  {#if imageCircular}
    <div class="a2ui-avatar">
      <img src={imageSrc} alt={imageAlt} />
    </div>
  {:else}
    <img src={imageSrc} alt={imageAlt} class="a2ui-image" />
  {/if}
{:else if component.type === 'video'}
  <div class="a2ui-video">
    <!-- svelte-ignore a11y_media_has_caption: the A2UI protocol's video
         component carries no caption-track data to supply here. -->
    <video src={videoSrc} poster={videoPoster} controls></video>
  </div>
{:else if component.type === 'audioPlayer'}
  <div class="a2ui-audioplayer">
    {#if audioTitle}<p>{audioTitle}</p>{/if}
    <audio src={audioSrc} controls></audio>
  </div>
{:else if component.type === 'icon' && component.properties?.['action']}
  {@const IconComponent = iconComponent}
  <button type="button" class="a2ui-icon" aria-label={iconName} onclick={handleIconClick}>
    <IconComponent />
  </button>
{:else if component.type === 'icon'}
  {@const IconComponent = iconComponent}
  <span class="a2ui-icon" aria-hidden="true">
    <IconComponent />
  </span>
{:else}
  <div data-component-type={component.type}>[{component.type}]</div>
{/if}
