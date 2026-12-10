<script lang="ts">
  import { tick, untrack } from "svelte";
  import { providerModels, verifyProvider, type Preset } from "../lib/ipc";
  import { t } from "../lib/i18n.svelte";
  import ModelSearch from "../lib/ModelSearch.svelte";
  import { saidBy } from "../lib/sending";
  import { edited, fresh, type Asked, type Draft } from "./drafts";
  import { BUTTON, FIELD } from "./style";

  let {
    drafts = $bindable(),
    presets,
    wanted,
    read,
    defaultModel = $bindable(),
    defaultVisionModel = $bindable(),
    largeSelection = $bindable(),
    largeSelectionDefault,
  }: {
    drafts: Draft[];
    presets: Preset[];
    wanted: string | null;
    read: boolean;
    defaultModel: string;
    defaultVisionModel: string;
    largeSelection: number | null;
    largeSelectionDefault: number;
  } = $props();

  // A Provider's name is editable, so keep its position while it is open.
  let editingAt = $state<number | null>(null);

  let brought = $state<string | null>(null);

  $effect(() => {
    if (wanted === null || wanted === brought) return;

    brought = wanted;

    // Editing a draft must not reopen the Provider the Run named.
    const at = untrack(() =>
      drafts.findIndex((draft) => (draft.was ?? draft.name) === wanted),
    );

    if (at < 0) return;

    open(at);
  });

  // Use the drafts so newly added Models can be assigned before saving.
  const nominable = $derived(
    drafts.flatMap((draft) =>
      draft.models
        .filter((model) => model.id.trim() !== "")
        .map((model) => ({
          name: `${draft.name}/${model.id}`,
          vision: model.vision,
        })),
    ),
  );

  function about(draft: Draft): string {
    if (draft.forgetting) return t("settings-key-going");

    switch (draft.standing.state) {
      case "in_file":
        return t("settings-key-in-file");
      case "in_environment":
        return t("settings-key-in-environment", {
          variable: draft.standing.variable,
        });
      case "not_needed":
        return t("settings-key-not-needed");
      case "missing":
        return t("settings-key-missing");
    }
  }

  function open(at: number) {
    editingAt = at;

    tick().then(() =>
      document.getElementById("provider-name")?.focus({ preventScroll: true }),
    );
  }

  function add() {
    drafts.push(fresh());
    open(drafts.length - 1);
  }

  function remove(at: number) {
    drafts.splice(at, 1);

    // Keep the editor on the same Provider when a row above it is removed.
    if (editingAt === at) editingAt = null;
    else if (editingAt !== null && editingAt > at) editingAt -= 1;
  }

  function picked(draft: Draft) {
    draft.offered = null;
    draft.said = { models: null, key: null };

    // Changing services must preserve a name the user typed.
    const preset = presets.find((preset) => preset.name === draft.preset);
    if (preset && draft.name.trim() === "") draft.name = preset.name;
  }

  function offer(draft: Draft, id: string) {
    if (draft.models.some((model) => model.id === id)) return;

    draft.models.push({ id, vision: false });
    if (draft.trying === "") draft.trying = id;
  }

  function stopOffering(draft: Draft, at: number) {
    const [gone] = draft.models.splice(at, 1);
    if (draft.trying === gone.id) draft.trying = draft.models[0]?.id ?? "";
  }

  // A key just typed must be usable before the settings are saved.
  async function askForModels(draft: Draft) {
    draft.asking = "models";
    draft.said.models = null;
    const request = edited(draft);
    const sameEndpoint = () => draft.preset === request.preset && draft.base_url === request.base_url;

    try {
      const offered = await providerModels(request);
      if (!sameEndpoint()) return;
      draft.offered = offered;

      if (offered.length === 0) {
        draft.said.models = {
          well: false,
          message: t("settings-provider-offers-nothing"),
        };
      }
    } catch (error) {
      if (sameEndpoint()) draft.said.models = { well: false, message: saidBy(error) };
    } finally {
      draft.asking = null;
    }
  }

  async function verify(draft: Draft) {
    draft.asking = "key";
    draft.said.key = null;

    try {
      await verifyProvider(edited(draft), draft.trying);
      draft.said.key = {
        well: true,
        message: t("settings-provider-answered", { model: draft.trying }),
      };
    } catch (error) {
      draft.said.key = { well: false, message: saidBy(error) };
    } finally {
      draft.asking = null;
    }
  }
</script>

{#snippet answer(draft: Draft, asked: Asked)}
  {@const said = draft.said[asked]}
  {#if draft.asking === asked}
    <p class="text-xs opacity-50">{t("settings-asking-provider")}</p>
  {:else if said}
    <p
      class="text-xs {said.well
        ? 'text-green-700 dark:text-green-400'
        : 'text-red-600 dark:text-red-400'}"
    >
      {said.message}
    </p>
  {/if}
{/snippet}

<section class="flex flex-col gap-3">
  <div class="flex items-baseline justify-between gap-3">
    <h2 class="text-xs font-semibold tracking-wide uppercase opacity-50">
      {t("settings-providers")}
    </h2>
    <button type="button" class={BUTTON} onclick={add}>
      {t("settings-add-provider")}
    </button>
  </div>

  <ul class="flex flex-col gap-1">
    {#each drafts as draft, at (at)}
      <li
        data-provider={draft.was ?? draft.name}
        class="flex items-center gap-2 rounded border px-2 py-1.5
               {(draft.was ?? draft.name) === wanted
          ? 'border-red-400 dark:border-red-500'
          : 'border-neutral-200 dark:border-neutral-700'}"
      >
        <span class="flex-1 truncate text-sm">
          {draft.name || t("settings-provider-unnamed")}
        </span>

        {#if draft.preset}
          <span class="truncate text-xs opacity-40">{draft.preset}</span>
        {/if}

        {#if draft.models.length > 0}
          <span class="max-w-48 truncate text-xs opacity-40">
            {draft.models.map((model) => model.id).join(", ")}
          </span>
        {/if}

        <button
          type="button"
          class={BUTTON}
          onclick={() => open(at)}
          disabled={editingAt === at}
        >
          {t("settings-provider-edit")}
        </button>

        <button type="button" class={BUTTON} onclick={() => remove(at)}>
          {t("settings-remove-provider")}
        </button>
      </li>
    {:else}
      <li class="text-sm opacity-50">
        {read ? t("settings-no-providers") : t("settings-reading")}
      </li>
    {/each}
  </ul>

  <!-- macOS can capitalize identifiers typed into WebKit unless autocorrection is off. -->
  {#if editingAt !== null && drafts[editingAt]}
    {@const at = editingAt}
    {@const draft = drafts[at]}
    <article
      class="flex flex-col gap-3 rounded-md border border-neutral-300 p-3
             dark:border-neutral-600"
    >
      <div class="grid grid-cols-2 gap-3">
        <label class="flex flex-col gap-1">
          <span class="text-xs opacity-60">{t("settings-provider-name")}</span>
          <input
            id="provider-name"
            bind:value={draft.name}
            class={FIELD}
            autocorrect="off"
            placeholder={t("settings-provider-name-example")}
          />
        </label>

        <label class="flex flex-col gap-1">
          <span class="text-xs opacity-60">{t("settings-provider-service")}</span>
          <select
            bind:value={draft.preset}
            onchange={() => picked(draft)}
            class={FIELD}
          >
            <option value="">{t("settings-provider-no-preset")}</option>
            {#each presets as preset (preset.name)}
              <option value={preset.name}>
                {preset.needs_key
                  ? preset.name
                  : t("settings-provider-preset-keyless", {
                      preset: preset.name,
                    })}
              </option>
            {/each}
          </select>
        </label>

        <label class="col-span-2 flex flex-col gap-1">
          <span class="text-xs opacity-60">
            {draft.preset === ""
              ? t("settings-provider-base-url")
              : t("settings-provider-base-url-from-preset")}
          </span>
          <input
            bind:value={draft.base_url}
            oninput={() => {
              draft.offered = null;
              draft.said.models = null;
            }}
            class={FIELD}
            autocorrect="off"
            placeholder={presets.find((it) => it.name === draft.preset)
              ?.base_url ?? t("settings-provider-base-url-example")}
          />
        </label>

        <label class="flex flex-col gap-1">
          <span class="text-xs opacity-60">{t("settings-provider-key")}</span>
          <input
            type="password"
            bind:value={draft.typed}
            oninput={() => (draft.forgetting = false)}
            class={FIELD}
          />
          <!-- Keep the key status visible while the password field is being edited. -->
          <span class="text-xs opacity-50">{about(draft)}</span>
        </label>

        <label class="flex flex-col gap-1">
          <span class="text-xs opacity-60">
            {t("settings-provider-key-variable")}
          </span>
          <input
            bind:value={draft.api_key_env}
            class={FIELD}
            autocorrect="off"
            placeholder={presets.find((it) => it.name === draft.preset)
              ?.variable ?? t("settings-provider-key-variable-example")}
          />
        </label>
      </div>

      {#if draft.standing.state === "in_file"}
        <p class="text-xs opacity-50">
          <button
            type="button"
            class="cursor-pointer underline underline-offset-2"
            onclick={() => {
              draft.forgetting = !draft.forgetting;
              draft.typed = "";
            }}
          >
            {draft.forgetting
              ? t("settings-keep-key")
              : t("settings-remove-key")}
          </button>
        </p>
      {/if}

      <div class="flex flex-col gap-2">
        <div class="flex items-baseline justify-between gap-3">
          <span class="text-xs opacity-60">{t("settings-models")}</span>
          <div class="flex gap-2">
            <button
              type="button"
              class={BUTTON}
              disabled={draft.asking !== null}
              onclick={() => askForModels(draft)}
            >
              {t("settings-fetch-models")}
            </button>
          </div>
        </div>

        <ul class="flex flex-col gap-1">
          {#each draft.models as model, index (index)}
            <li class="flex items-center gap-2">
              <input
                bind:value={model.id}
                class="{FIELD} flex-1"
                autocorrect="off"
              />

              <label class="flex items-center gap-1 text-xs opacity-70">
                <input type="checkbox" bind:checked={model.vision} />
                {t("settings-model-sees-images")}
              </label>

              <button
                type="button"
                class={BUTTON}
                onclick={() => stopOffering(draft, index)}
              >
                {t("settings-remove-model")}
              </button>
            </li>
          {:else}
            <li class="text-xs opacity-50">{t("settings-no-models")}</li>
          {/each}
        </ul>

        {@render answer(draft, "models")}

        {#if draft.offered?.length}
          {#key draft}
            <ModelSearch ids={draft.offered} onchoose={(id) => offer(draft, id)} />
          {/key}
        {/if}

        <div class="flex gap-2">
          <button type="button" class={BUTTON} onclick={() => offer(draft, "")}>
            {t("settings-add-model")}
          </button>
        </div>

        <!-- A real request verifies the key, so the button needs a Model. -->
        <div
          class="flex flex-wrap items-center gap-2 border-t border-neutral-200
                 pt-3 dark:border-neutral-700"
        >
          <select
            bind:value={draft.trying}
            aria-label={t("settings-verify-which-model")}
            class="{FIELD} max-w-48 truncate"
          >
            <option value="">{t("settings-verify-which-model")}</option>
            {#each draft.models.filter((model) => model.id !== "") as model, index (index)}
              <option value={model.id}>{model.id}</option>
            {/each}
          </select>

          <button
            type="button"
            class={BUTTON}
            disabled={draft.asking !== null || draft.trying === ""}
            onclick={() => verify(draft)}
          >
            {t("settings-verify-key")}
          </button>
        </div>

        {@render answer(draft, "key")}

      </div>
    </article>
  {/if}
</section>

<section class="flex flex-col gap-3">
  <h2 class="text-xs font-semibold tracking-wide uppercase opacity-50">
    {t("settings-defaults")}
  </h2>

  <div class="grid grid-cols-2 gap-3">
    <label class="flex flex-col gap-1">
      <span class="text-xs opacity-60">{t("settings-default-model")}</span>
      <select bind:value={defaultModel} class="{FIELD} mt-auto">
        <option value="">{t("settings-model-none")}</option>
        {#each nominable as model (model.name)}
          <option value={model.name}>{model.name}</option>
        {/each}
      </select>
    </label>

    <label class="flex flex-col gap-1">
      <span class="text-xs opacity-60">
        {t("settings-default-vision-model")}
      </span>
      <select bind:value={defaultVisionModel} class="{FIELD} mt-auto">
        <option value="">{t("settings-model-none")}</option>
        {#each nominable as model (model.name)}
          <option value={model.name}>
            {model.vision
              ? model.name
              : t("settings-model-does-not-see", { model: model.name })}
          </option>
        {/each}
      </select>
    </label>
  </div>

  <label class="flex flex-col gap-1">
    <span class="text-xs opacity-60">{t("settings-large-selection")}</span>
    <input
      type="number"
      min="0"
      bind:value={largeSelection}
      placeholder={t("settings-large-selection-default", {
        characters: largeSelectionDefault,
      })}
      class="{FIELD} max-w-64"
    />
    <span class="text-xs opacity-50">
      {t("settings-large-selection-detail")}
    </span>
  </label>
</section>
