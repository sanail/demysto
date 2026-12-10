<script lang="ts">
  import ModelSearch from "../lib/ModelSearch.svelte";
  import { onMount } from "svelte";
  import {
    accessibilityAskedFor,
    autostart,
    catalogue as catalogued,
    dismiss,
    hotkeys as allowed,
    screenAreaUnavailable,
    openAccessibility,
    presets as offeredPresets,
    providerModels,
    saveSettings,
    setAutostart,
    settings as configured,
    status,
    verifyProvider,
    type Capturing,
    type ConfiguredProvider,
    type Edit,
    type Exported,
    type Preset,
    type ProviderEdit,
    type Settings,
  } from "../lib/ipc";
  import { combination, reading } from "../lib/hotkey";
  import { LANGUAGES } from "../lib/languages";
  import { spokenTag, t } from "../lib/i18n.svelte";
  import { saidBy, sending } from "../lib/sending";
  import HotkeyField from "../settings/HotkeyField.svelte";

  type Pictures = "same" | "other" | "later";

  type Step =
    | "language"
    | "provider"
    | "pictures"
    | "accessibility"
    | "autostart"
    | "hotkeys"
    | "done";

  const ORDER: Step[] = [
    "language",
    "provider",
    "pictures",
    "accessibility",
    "autostart",
    "hotkeys",
    "done",
  ];

  let asksForAccessibility = $state(false);

  // On Wayland the desktop manages Hotkeys when Demysto can only read the clipboard.
  const steps = $derived(
    ORDER.filter(
      (step) =>
        (step !== "accessibility" || asksForAccessibility) &&
        (step !== "hotkeys" || clipboardOnly === null),
    ),
  );
  let at = $state(0);
  const step = $derived(steps[at]);

  // Save from the last read Settings so other Providers and their Models survive.
  let saved = $state<Settings | null>(null);
  let presets = $state<Preset[]>([]);
  let paletteDefault = $state("");
  let screenAreaDefault = $state("");
  let screenAreaOff = $state(false);
  // A null Hotkey uses the default. An empty string clears it.
  let paletteHotkey = $state<string | null>(null);
  let screenAreaHotkey = $state<string | null>(null);
  let recording = $state<"palette" | "screen_area" | null>(null);
  let bareKeys = $state<ReadonlySet<string>>(new Set());
  let unclaimed = $state<string[]>([]);
  const offersPause = !navigator.userAgent.includes("Mac");

  let language = $state(spokenTag());
  // Confirming the detected language keeps following the system or environment.
  let detected = $state(spokenTag());
  // A choice made under a language override takes effect when the override is removed.
  let languageFixed = $state<Exported | null>(null);
  let clipboardOnly = $state<string | null>(null);

  function cannotRead(capturing: Capturing): string | null {
    return capturing.reads === "clipboard_only"
      ? t("capture-clipboard-only")
      : null;
  }

  let name = $state("");
  let preset = $state("");
  let baseUrl = $state("");
  let key = $state("");
  let model = $state("");
  let offered = $state<string[] | null>(null);
  let was = $state<string | null>(null);

  // The user identifies a Model that accepts images because discovery only returns IDs.
  let pictures = $state<Pictures>("later");
  let seeing = $state("");
  let visionBefore: string | null = null;

  let asking = $state(false);
  let said = $state<{ well: boolean; message: string } | null>(null);
  let verified = $state(false);

  let autostartWanted = $state(false);
  let autostartProblem = $state<string | null>(null);
  let accessibilityProblem = $state<string | null>(null);
  let problem = $state<string | null>(null);
  let saving = $state(false);

  const FIELD =
    "w-full rounded border border-neutral-300 bg-transparent px-2 py-1 text-sm " +
    "outline-none focus:border-neutral-500 dark:border-neutral-700 " +
    "dark:focus:border-neutral-500";

  const BUTTON =
    "cursor-pointer rounded border border-neutral-300 px-2 py-1 text-xs " +
    "hover:bg-neutral-100 disabled:cursor-default disabled:opacity-40 " +
    "disabled:hover:bg-transparent dark:border-neutral-700 " +
    "dark:hover:bg-neutral-800 dark:disabled:hover:bg-transparent";

  const PRIMARY =
    "cursor-pointer rounded bg-neutral-900 px-3 py-1.5 text-xs font-medium " +
    "text-white hover:bg-neutral-700 disabled:cursor-default " +
    "disabled:opacity-40 disabled:hover:bg-neutral-900 dark:bg-neutral-100 " +
    "dark:text-neutral-900 dark:hover:bg-neutral-300 " +
    "dark:disabled:hover:bg-neutral-100";

  onMount(async () => {
    presets = await offeredPresets();
    const may = await allowed();
    paletteDefault = may.palette_default;
    bareKeys = new Set(may.no_modifier_needed);
    screenAreaDefault = may.screen_area_default;
    void screenAreaUnavailable().then((off) => (screenAreaOff = off));
    // Offer to enable Autostart when the system's current state is unknown.
    autostartWanted = (await autostart()) ?? false;
    const reported = await status();
    languageFixed = reported.language_env;
    clipboardOnly = cannotRead(reported.capturing);

    asksForAccessibility = await accessibilityAskedFor();

    try {
      show(await configured());
      visionBefore = saved?.default_vision_model ?? null;
    } catch (error) {
      // The Settings File can become unreadable after the backend has opened Welcome.
      problem = saidBy(error);
    }
  });

  function show(settings: Settings) {
    saved = settings;
    language = settings.language ?? spokenTag();
    detected = language;
    paletteHotkey = settings.palette_hotkey;
    screenAreaHotkey = settings.screen_area_hotkey;
  }

  const hotkey = $derived(reading(saved?.palette_hotkey ?? paletteDefault));
  const areaHotkey = $derived(
    screenAreaOff
      ? ""
      : reading(saved?.screen_area_hotkey ?? screenAreaDefault),
  );

  function drafted(): ProviderEdit {
    return {
      was,
      name,
      base_url: baseUrl,
      preset,
      api_key_env: null,
      // A blank key preserves a saved key and still allows a key from the environment.
      api_key: key.trim() === "" ? { action: "keep" } : { action: "set", key },
      models: model.trim() === "" ? [] : offering(),
    };
  }

  function offering() {
    const sees = pictures === "same" ? model : pictures === "other" ? seeing : "";
    const models = [{ id: model, vision: sees === model }];

    if (sees !== "" && sees !== model) models.push({ id: sees, vision: true });

    return models;
  }

  function visionModel(): string | null {
    if (pictures === "same") return `${name}/${model}`;
    if (pictures === "other" && seeing.trim() !== "") return `${name}/${seeing}`;

    return visionBefore;
  }

  // Replace the Provider saved earlier so going back cannot create a duplicate.
  function edit(): Edit {
    const others = (saved?.providers ?? [])
      .filter((provider) => provider.name !== was)
      .map(kept);

    const configuring = name.trim() !== "";

    return {
      providers: configuring ? [...others, drafted()] : others,
      default_model:
        configuring && model.trim() !== ""
          ? `${name}/${model}`
          : (saved?.default_model ?? null),
      default_vision_model: configuring
        ? visionModel()
        : (saved?.default_vision_model ?? null),
      palette_hotkey: paletteHotkey,
      screen_area_hotkey: screenAreaHotkey,
      large_selection: saved?.large_selection ?? null,
      // Persist an explicit language choice so confirming the detected one keeps following it.
      language: language === detected ? (saved?.language ?? null) : language,
    };
  }

  function kept(provider: ConfiguredProvider): ProviderEdit {
    return {
      was: provider.name,
      name: provider.name,
      base_url: provider.base_url,
      preset: provider.preset,
      api_key_env: provider.api_key_env,
      api_key: { action: "keep" },
      models: provider.models.map((model) => ({ ...model })),
    };
  }

  function picked() {
    changedEndpoint();

    const chosen = presets.find((it) => it.name === preset);
    if (chosen && name.trim() === "") name = chosen.name;
  }

  // The previous verification cannot carry over to an edited Provider.
  function changed() {
    verified = false;
    said = null;
  }

  function changedEndpoint() {
    changed();
    offered = null;
    if (pictures === "other") pictures = "later";
    seeing = "";
  }

  async function askForModels() {
    asking = true;
    said = null;
    const request = drafted();
    const sameEndpoint = () => preset === request.preset && baseUrl === request.base_url;

    try {
      const models = await providerModels(request);
      if (!sameEndpoint()) return;
      offered = models;
      if (offered.length === 0) {
        said = { well: false, message: t("settings-provider-offers-nothing") };
      } else if (model.trim() === "") {
        model = offered[0];
      }
      if (seeing.trim() === "") seeing = another();
    } catch (error) {
      if (sameEndpoint()) said = { well: false, message: saidBy(error) };
    } finally {
      asking = false;
    }
  }

  async function verify() {
    asking = true;
    said = null;

    try {
      await verifyProvider(drafted(), model);
      verified = true;
      said = { well: true, message: t("settings-provider-answered", { model }) };
    } catch (error) {
      verified = false;
      said = { well: false, message: saidBy(error) };
    } finally {
      asking = false;
    }
  }

  async function save(): Promise<boolean> {
    saving = true;
    problem = null;

    try {
      show(await saveSettings(edit()));
      if (name.trim() !== "") was = name;

      return true;
    } catch (error) {
      problem = saidBy(error);

      return false;
    } finally {
      saving = false;
    }
  }

  async function autostartIs(wanted: boolean) {
    const was = autostartWanted;
    autostartWanted = wanted;
    autostartProblem = await sending(() => setAutostart(wanted));

    // Keep the previous value if the system refuses the change and cannot report its current state.
    if (autostartProblem !== null) autostartWanted = (await autostart()) ?? was;
  }

  function another(): string {
    return offered?.find((id) => id !== model) ?? offered?.[0] ?? "";
  }

  function choosePictures(choice: Pictures) {
    pictures = choice;
    if (choice === "other" && seeing.trim() === "") seeing = another();
  }

  async function showAccessibility() {
    accessibilityProblem = await sending(openAccessibility);
  }

  // Verifying a request succeeds even with a blank Provider name, which cannot be saved.
  const settled = $derived(
    step === "provider"
      ? verified && name.trim() !== "" && model.trim() !== ""
      : step !== "pictures" || pictures !== "other" || seeing.trim() !== "",
  );

  async function forward() {
    recording = null;
    // Save each confirmed choice so closing Welcome early keeps it.
    if (step !== "accessibility" && step !== "autostart" && step !== "done") {
      if (!(await save())) return;
    }

    // Show Hotkey refusals once so the user can read them or continue.
    if (step === "hotkeys") {
      const said = (await catalogued()).unclaimed;
      const news = said.some((it) => !unclaimed.includes(it));
      unclaimed = said;
      if (news) return;
    }

    if (at + 1 < steps.length) {
      at += 1;
      return;
    }

    // The backend records Welcome as complete even when the window is dismissed.
    dismiss();
  }

  function back() {
    problem = null;
    recording = null;
    if (at > 0) at -= 1;
  }

  function onKeydown(event: KeyboardEvent) {
    if (recording !== null) {
      event.preventDefault();
      record(event);
      return;
    }

    if (event.key !== "Escape") return;

    event.preventDefault();
    dismiss();
  }

  function record(event: KeyboardEvent) {
    const pressed = combination(event, bareKeys);

    if (event.code === "Escape" && !pressed) {
      recording = null;
      return;
    }

    if (!pressed) return;

    if (recording === "palette") paletteHotkey = pressed;
    else screenAreaHotkey = pressed;

    recording = null;
  }
</script>

<svelte:window onkeydown={onKeydown} />

<main
  class="flex h-screen flex-col gap-5 bg-white p-6 font-sans text-neutral-900
         dark:bg-neutral-900 dark:text-neutral-100"
>
  <header class="flex items-baseline justify-between gap-3">
    <h1 class="text-sm font-semibold tracking-tight">{t("welcome-title")}</h1>
    <span class="text-xs opacity-40">
      {t("welcome-step", { at: at + 1, total: steps.length })}
    </span>
  </header>

  <div class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto">
    {#if step === "language"}
      <section class="flex flex-col gap-3">
        <h2 class="text-sm font-medium">{t("welcome-language-title")}</h2>
        <p class="text-sm opacity-60">{t("welcome-language-detail")}</p>

        <label class="flex flex-col gap-1">
          <span class="text-xs opacity-60">{t("settings-language-field")}</span>
          <select bind:value={language} class={FIELD}>
            {#each LANGUAGES as offered (offered.tag)}
              <option value={offered.tag}>{offered.name}</option>
            {/each}
          </select>
        </label>

        {#if languageFixed}
          <p class="text-xs opacity-50">
            {t("settings-language-from-environment", {
              variable: languageFixed.variable,
              value: languageFixed.value,
            })}
          </p>
        {/if}
      </section>
    {:else if step === "provider"}
      <section class="flex flex-col gap-3">
        <h2 class="text-sm font-medium">{t("welcome-provider-title")}</h2>
        <p class="text-sm opacity-60">{t("welcome-provider-detail")}</p>

        <!-- macOS can capitalize identifiers typed into WebKit unless autocorrection is off. -->
        <div class="grid grid-cols-2 gap-3">
          <label class="flex flex-col gap-1">
            <span class="text-xs opacity-60">
              {t("settings-provider-service")}
            </span>
            <select bind:value={preset} onchange={picked} class={FIELD}>
              <option value="">{t("settings-provider-no-preset")}</option>
              {#each presets as offered (offered.name)}
                <option value={offered.name}>
                  {offered.needs_key
                    ? offered.name
                    : t("settings-provider-preset-keyless", {
                        preset: offered.name,
                      })}
                </option>
              {/each}
            </select>
          </label>

          <label class="flex flex-col gap-1">
            <span class="text-xs opacity-60">{t("settings-provider-name")}</span>
            <input
              bind:value={name}
              oninput={changed}
              class={FIELD}
              autocorrect="off"
              placeholder={t("settings-provider-name-example")}
            />
          </label>

          <label class="col-span-2 flex flex-col gap-1">
            <span class="text-xs opacity-60">
              {preset === ""
                ? t("settings-provider-base-url")
                : t("settings-provider-base-url-from-preset")}
            </span>
            <input
              bind:value={baseUrl}
              oninput={changedEndpoint}
              class={FIELD}
              autocorrect="off"
              placeholder={presets.find((it) => it.name === preset)?.base_url ??
                t("settings-provider-base-url-example")}
            />
          </label>

          <label class="col-span-2 flex flex-col gap-1">
            <span class="text-xs opacity-60">{t("settings-provider-key")}</span>
            <input
              type="password"
              bind:value={key}
              oninput={changed}
              class={FIELD}
            />
          </label>
        </div>

        <div class="grid grid-cols-[minmax(0,1fr)_auto_auto] items-start gap-x-2 gap-y-1">
          {#if offered?.length}
            {@const label = t("welcome-provider-model")}
            <span class="col-span-3 text-xs opacity-60">{label}</span>
            <ModelSearch
              ids={offered}
              selection={{ id: model, label }}
              onchoose={(id) => {
                if (id === model) return;
                model = id;
                changed();
              }}
            />
          {:else}
            <label for="welcome-model" class="col-span-3 text-xs opacity-60">
              {t("welcome-provider-model")}
            </label>
            <input
              id="welcome-model"
              bind:value={model}
              oninput={changed}
              class={FIELD}
              autocorrect="off"
            />
          {/if}

          <button
            type="button"
            class="{BUTTON} mt-1"
            disabled={asking}
            onclick={askForModels}
          >
            {t("settings-fetch-models")}
          </button>

          <button
            type="button"
            class="{BUTTON} mt-1"
            disabled={asking || name.trim() === "" || model.trim() === ""}
            onclick={verify}
          >
            {t("settings-verify-key")}
          </button>
        </div>

        {#if asking}
          <p class="text-xs opacity-50">{t("settings-asking-provider")}</p>
        {:else if said}
          <p
            class="text-xs {said.well
              ? 'text-green-700 dark:text-green-400'
              : 'text-red-600 dark:text-red-400'}"
          >
            {said.message}
          </p>
        {:else}
          <p class="text-xs opacity-50">{t("welcome-provider-verify-first")}</p>
        {/if}
      </section>
    {:else if step === "pictures"}
      <section class="flex flex-col gap-3">
        <h2 class="text-sm font-medium">{t("welcome-pictures-title")}</h2>
        <p class="text-sm opacity-60">{t("welcome-pictures-detail")}</p>

        <div class="flex flex-col gap-2">
          <label class="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="pictures"
              checked={pictures === "same"}
              onchange={() => choosePictures("same")}
            />
            {t("welcome-pictures-same", { model })}
          </label>

          <label class="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="pictures"
              checked={pictures === "other"}
              onchange={() => choosePictures("other")}
            />
            {t("welcome-pictures-other")}
          </label>

          {#if pictures === "other"}
            <div class="ml-6 flex items-end gap-2">
              {#if offered?.length}
                <ModelSearch
                  ids={offered}
                  selection={{ id: seeing, label: t("welcome-pictures-other") }}
                  onchoose={(id) => (seeing = id)}
                />
              {:else}
                <input
                  bind:value={seeing}
                  class={FIELD}
                  autocorrect="off"
                  aria-label={t("welcome-pictures-other")}
                />
                <button
                  type="button"
                  class={BUTTON}
                  disabled={asking}
                  onclick={askForModels}
                >
                  {t("settings-fetch-models")}
                </button>
              {/if}
            </div>
          {/if}

          <label class="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="pictures"
              checked={pictures === "later"}
              onchange={() => choosePictures("later")}
            />
            {t("welcome-pictures-later")}
          </label>
        </div>

        {#if asking}
          <p class="text-xs opacity-50">{t("settings-asking-provider")}</p>
        {:else if said && !said.well}
          <p class="text-xs text-red-600 dark:text-red-400">{said.message}</p>
        {:else if pictures === "later"}
          <p class="text-xs opacity-50">{t("welcome-pictures-in-settings")}</p>
        {/if}
      </section>
    {:else if step === "accessibility"}
      <section class="flex flex-col gap-3">
        <h2 class="text-sm font-medium">{t("welcome-accessibility-title")}</h2>
        <p class="text-sm opacity-60">{t("welcome-accessibility-detail")}</p>

        <div>
          <button type="button" class={BUTTON} onclick={showAccessibility}>
            {t("welcome-open-accessibility")}
          </button>
        </div>

        {#if accessibilityProblem}
          <p class="text-xs text-red-600 dark:text-red-400">
            {accessibilityProblem}
          </p>
        {/if}

        <p class="text-xs opacity-50">{t("welcome-accessibility-later")}</p>
      </section>
    {:else if step === "autostart"}
      <section class="flex flex-col gap-3">
        <h2 class="text-sm font-medium">{t("welcome-autostart-title")}</h2>
        <p class="text-sm opacity-60">{t("welcome-autostart-detail")}</p>

        <label class="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={autostartWanted}
            onchange={(event) => autostartIs(event.currentTarget.checked)}
          />
          {t("welcome-autostart-choice")}
        </label>

        {#if autostartProblem}
          <p class="text-xs text-red-600 dark:text-red-400">
            {autostartProblem}
          </p>
        {/if}
      </section>
    {:else if step === "hotkeys"}
      <section class="flex flex-col gap-3">
        <h2 class="text-sm font-medium">{t("welcome-hotkeys-title")}</h2>
        <p class="text-sm opacity-60">{t("welcome-hotkeys-detail")}</p>

        <HotkeyField
          which="palette"
          caption={t("settings-palette-hotkey")}
          bind:bound={paletteHotkey}
          fallback={paletteDefault}
          bind:recording
        />
        <HotkeyField
          which="screen_area"
          caption={t("settings-screen-area-hotkey")}
          bind:bound={screenAreaHotkey}
          fallback={screenAreaDefault}
          bind:recording
          off={screenAreaOff}
        />
        {#if screenAreaOff}
          <p id="screen_area-unavailable" class="text-xs opacity-50">
            {t("settings-screen-area-unavailable")}
          </p>
        {/if}
        <p id="hotkey-rule" class="text-xs opacity-50">
          {t("settings-palette-hotkey-rule")}
        </p>

        {#if offersPause}
          <p class="text-sm opacity-60">{t("welcome-hotkeys-pause")}</p>
        {/if}

        {#each unclaimed as refusal (refusal)}
          <p class="text-xs text-red-600 dark:text-red-400">{refusal}</p>
        {/each}
      </section>
    {:else}
      <section class="flex flex-col gap-3">
        <h2 class="text-sm font-medium">{t("welcome-done-title")}</h2>
        <!-- Wayland can read from the clipboard when it cannot read the selection. -->
        {#if hotkey}
          <p class="text-sm opacity-60">
            {clipboardOnly
              ? t("welcome-done-clipboard", { hotkey })
              : t("welcome-done-detail", { hotkey })}
          </p>
        {/if}
        {#if clipboardOnly}
          <p class="text-sm opacity-60">{clipboardOnly}</p>
        {/if}
        {#if areaHotkey && !saved?.default_vision_model}
          <p class="text-sm opacity-60">{t("welcome-done-no-pictures")}</p>
        {:else if areaHotkey}
          <p class="text-sm opacity-60">
            {t("welcome-done-area", { hotkey: areaHotkey })}
          </p>
        {/if}
        <p class="text-sm opacity-60">{t("welcome-done-tray")}</p>
      </section>
    {/if}

    {#if problem}
      <p class="text-sm text-red-600 dark:text-red-400">{problem}</p>
    {/if}
  </div>

  <footer class="flex items-center justify-between gap-3">
    <button
      type="button"
      class="{BUTTON} {at === 0 ? 'invisible' : ''}"
      onclick={back}
    >
      {t("welcome-back")}
    </button>

    <button
      type="button"
      class={PRIMARY}
      disabled={saving || !settled}
      onclick={forward}
    >
      {step === "done" ? t("welcome-finish") : t("welcome-continue")}
    </button>
  </footer>
</main>
