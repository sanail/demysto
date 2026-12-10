<script lang="ts">
  import { tick } from "svelte";
  import { t } from "./i18n.svelte";

  let { ids, onchoose, selection }: {
    ids: string[];
    onchoose: (id: string) => void;
    selection?: { label: string; id: string };
  } = $props();

  const listId = $props.id();
  const panelId = `${listId}-search`;
  const alphabet = new Intl.Collator("en", { sensitivity: "base", numeric: true });
  const COMPACT_MODEL_LIMIT = 6;

  let open = $state(false);
  let query = $state("");
  let highlighted = $state(-1);
  let root: HTMLDivElement;
  let trigger = $state<HTMLButtonElement>();
  let input = $state<HTMLInputElement>();
  let list = $state<HTMLUListElement>();

  const sorted = $derived(Array.from(new Set(ids)).sort(alphabet.compare));
  const matches = $derived.by(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return sorted;

    const found = sorted.filter((id) => id.toLowerCase().includes(needle));
    const exact = found.findIndex((id) => id.toLowerCase() === needle);
    if (exact > 0) found.unshift(...found.splice(exact, 1));
    return found;
  });
  const active = $derived(Math.min(highlighted, matches.length - 1));

  function optionId(at: number) {
    return `${listId}-${at}`;
  }

  function filter(event: Event & { currentTarget: HTMLInputElement }) {
    query = event.currentTarget.value;
    highlighted = query.trim() ? 0 : -1;
    if (list) list.scrollTop = 0;
  }

  async function show() {
    open = true;
    await tick();
    input?.focus();
  }

  function close(restoreFocus: boolean) {
    open = false;
    query = "";
    highlighted = -1;
    if (restoreFocus) trigger?.focus();
  }

  function outside(event: MouseEvent | KeyboardEvent) {
    if (event instanceof KeyboardEvent && event.key !== "Tab") return;
    if (open && event.target instanceof Node && !root.contains(event.target)) close(false);
  }

  function reveal(at: number) {
    document.getElementById(optionId(at))?.scrollIntoView({ block: "nearest" });
  }

  async function choose(at: number) {
    onchoose(matches[at]);
    if (selection) {
      close(true);
      return;
    }

    await tick();
    input?.focus({ preventScroll: true });
    reveal(at);
  }

  function escape(event: KeyboardEvent) {
    if (event.key !== "Escape" || !open || event.isComposing) return false;

    event.preventDefault();
    event.stopPropagation();
    close(true);
    return true;
  }

  function triggerKeydown(event: KeyboardEvent) {
    if (escape(event)) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      void show();
    }
  }

  function compactKeydown(event: KeyboardEvent, at: number) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;

    event.preventDefault();
    const next = at + (event.key === "ArrowDown" ? 1 : -1);
    document.getElementById(optionId(next))?.focus();
  }

  async function keydown(event: KeyboardEvent) {
    if (escape(event) || event.isComposing || matches.length === 0) return;

    if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      await choose(active);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      const next = active < 0 && direction < 0 ? matches.length - 1 : active + direction;
      highlighted = Math.max(0, Math.min(next, matches.length - 1));
      await tick();
      reveal(active);
    }
  }
</script>

<svelte:document onclick={outside} onkeyup={outside} />

<div bind:this={root} class="min-w-0 flex-1">
  {#if selection}
    <button
      type="button"
      bind:this={trigger}
      aria-label={selection.id ? `${selection.label}: ${selection.id}` : selection.label}
      aria-controls={open ? panelId : undefined}
      aria-expanded={open}
      onclick={() => (open ? close(true) : show())}
      onkeydown={triggerKeydown}
      class="flex w-full cursor-pointer items-center justify-between gap-2 rounded border
             border-neutral-300 px-2 py-1 text-left text-sm dark:border-neutral-700"
    >
      <span class="min-w-0 truncate">{selection.id || selection.label}</span>
      <span
        class="size-2 shrink-0 -translate-y-0.5 rotate-45 border-r border-b opacity-60"
        aria-hidden="true"
      ></span>
    </button>
  {/if}

  {#if !selection && sorted.length <= COMPACT_MODEL_LIMIT}
    <ul class="flex max-h-32 flex-wrap gap-1 overflow-y-auto">
      {#each sorted as id, at (id)}
        <li class="max-w-full">
          <button
            type="button"
            id={optionId(at)}
            class="max-w-full cursor-pointer rounded bg-neutral-100 px-2 py-0.5 text-xs
                   [overflow-wrap:anywhere] hover:bg-neutral-200 dark:bg-neutral-800
                   dark:hover:bg-neutral-700"
            onclick={() => onchoose(id)}
            onkeydown={(event) => compactKeydown(event, at)}
          >{id}</button>
        </li>
      {/each}
    </ul>
  {:else if !selection || open}
    <div
      id={panelId}
      class="grid min-w-0 gap-1 {selection
        ? 'mt-1 rounded border border-neutral-300 bg-white p-1 shadow-sm dark:border-neutral-700 dark:bg-neutral-900'
        : ''}"
    >
      <input
        type="text"
        role="combobox"
        aria-label={t("model-search")}
        aria-autocomplete="list"
        aria-controls={listId}
        aria-expanded="true"
        aria-activedescendant={active >= 0 ? optionId(active) : undefined}
        placeholder={t("model-search")}
        autocomplete="off"
        autocorrect="off"
        autocapitalize="off"
        spellcheck={false}
        bind:this={input}
        value={query}
        oninput={filter}
        onkeydown={keydown}
        class="w-full rounded border border-neutral-300 px-2 py-1 text-sm outline-none
               focus:border-neutral-500 dark:border-neutral-700 dark:focus:border-neutral-500"
      />
      <ul
        id={listId}
        role="listbox"
        aria-label={t("settings-models")}
        bind:this={list}
        class="max-h-40 overflow-y-auto"
      >
        {#each matches as id, at (id)}
          <li role="presentation">
            <button
              type="button"
              role="option"
              tabindex="-1"
              id={optionId(at)}
              aria-selected={selection ? id === selection.id : at === active}
              onclick={() => choose(at)}
              class="flex w-full cursor-pointer justify-between gap-2 rounded px-2 py-1
                     text-left text-xs [overflow-wrap:anywhere]
                     {at === active
                ? 'bg-neutral-200 dark:bg-neutral-700'
                : 'hover:bg-neutral-100 dark:hover:bg-neutral-800'}"
            >
              <span class="min-w-0">{id}</span>
              {#if id === selection?.id}<span aria-hidden="true">✓</span>{/if}
            </button>
          </li>
        {/each}
      </ul>
      {#if matches.length === 0}
        <p role="status" class="px-2 py-1 text-xs opacity-70">{t("model-search-no-matches")}</p>
      {/if}
    </div>
  {/if}
</div>
