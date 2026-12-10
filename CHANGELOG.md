# Changelog

What each release brought, newest first.

## 1.3.1 — 2026-12-11

### Models

- Search a Provider's Model catalog in Settings or the Welcome window.
  The results can be browsed and selected with the keyboard.

### OpenRouter

- Requests appear under Demysto in OpenRouter activity.
- Demysto asks OpenRouter to turn off Reasoning when the selected Model
  supports disabling it.

## 1.3.0 — 2026-10-30

### Chat

- The × next to "Chats" clears this session's chats, the open one included,
  after asking first.

### Welcome window

- The welcome window asks which Model answers questions about pictures.
- The welcome window lets you change both Hotkeys, and suggests Pause and
  Alt+Pause on keyboards that have it.

## 1.2.0 — 2026-10-22

### Palette

- The Palette shows the captured picture whole, fitted above the Actions,
  instead of a strip cut from its top-left corner.
- The Palette is as tall as what it shows, up to ten Actions or the bottom of
  the screen, and opens centred on the screen the pointer is on.
- The Palette appears already filled in and at its final size instead of
  resizing in front of you.

### Chat

- A click or Enter on the picture in the chat opens it over the chat, fitted to
  the window; a click or Escape closes it. It is the picture the Model was last
  sent: the fitted one, or the original once you ask again at the original
  resolution.

### Capture

- Reading the Selection no longer fails when the clipboard holds a picture that
  cannot be read. That picture is not put back on the clipboard afterwards.

### Settings

- The two Default Model fields are named for what each serves, "Default Model
  for text" and "Default Model for pictures", and stay level in every language.

### Security

- markdown-it, which renders the Model's answers, is updated past its security
  advisory.

## 1.1.0 — 2026-10-14

### Capture

- A second Hotkey lets you drag out an area of the screen and opens the list of
  Actions on that picture: Ctrl+Shift+Space on macOS, Ctrl+Alt+Space on Windows
  and Linux. The tray menu's "Area of the Screen…" does the same.
- Either Hotkey can be cleared in Settings → General, and put back to its
  default there.
- On Linux the area is chosen in the desktop's own screenshot tool, through its
  screenshot portal. Where a Wayland desktop offers none, Settings says so; a
  tool that fails says so in a notification.
- On Windows, and on an X11 desktop without a screenshot portal such as Xfce,
  Demysto draws the selection itself, over a still picture of the monitor under
  the pointer taken when the Hotkey is pressed.
- On macOS the area needs the Screen Recording permission. The first press asks
  for it; without it a press says so in a notification instead of doing
  nothing.
- Hotkeys work on GNOME 48 and later on Wayland: the `.deb` and `.rpm` now
  install the desktop entry the shortcuts portal looks Demysto up by.

### Installation and updates

- Linux gets only the `.deb` and the `.rpm`; the `.AppImage` is no longer
  built. An AppImage already installed stays on its version and reports that it
  cannot update: install the `.deb` or `.rpm` instead.

### License

- Demysto is now licensed under the Apache License 2.0. Releases up to
  and including 1.0.0 remain under the MIT License.

## 1.0.0 — 2026-10-06

### Palette

- The Palette opens in the same place every time: centred on the screen the
  pointer is on, a quarter of the way down, clear of the Dock, the menu bar and
  the taskbar. It no longer opens beside the pointer, which was often nowhere
  near the text being read.

### Tray

- The tray menu no longer has an Actions submenu, which offered every Action
  whatever was selected. Its first item, **Actions…**, opens the Palette, which
  lists only the Actions that accept the Selection.
- **Chats…** in the tray menu brings back the chat window after it was closed,
  on the chat that was on screen.
- On Windows, the tray menu reaches the Selection of the application in front.
  It used to capture nothing and fall back on the clipboard, and it still did
  while the tray icon's tooltip was on screen.

### Capture

- On Windows, copying the Selection no longer types a "c" over it when Ctrl is
  released at the wrong moment, and no longer opens Notepad's menu keys instead
  of copying.

### Hotkeys

- A Hotkey pressed in the first seconds after Demysto starts runs its Action.
  It sometimes did nothing, or opened the Palette instead.

### Notifications

- On Linux, a failed Run nobody could see is notified, as on the other
  systems.

### Startup

- On Windows, Demysto's hidden windows no longer take the keyboard while it
  starts.

### Documentation

- A README and a getting-started guide, and the MIT license.

## 0.3.2 — 2026-09-15

### Actions

- **Translate** takes a picture as well as text. A sign, a screenshot of a
  dialogue or a page of a scan is translated by the Action that was already
  there, without writing one. Over a picture the list still opens on **Describe
  image**, so Enter does what it did.

## 0.3.1 — 2026-09-11

A release about one picture Windows kept drawing from memory.

### Windows

- The taskbar button of an updated copy shows Demysto's own icon instead of the
  Tauri one it was installed with. The picture was never in the application —
  the tray, the window and the file itself all carried the new one — but the
  shell remembers an icon per application and an update in place never told it
  otherwise. The installer now does.

## 0.3.0 — 2026-09-11

### Actions

- **Custom…**, a fifth built-in Action, runs whatever prompt the user types,
  over text or a picture. A one-off question no longer means writing an Action
  first.

### Interface

- The five language catalogues are rewritten from the English out rather than
  translated sentence by sentence, and help text that repeated what the window
  already showed is gone.
- An API key's state moves out of the field's placeholder, where the longest of
  the five messages did not fit and all of them vanished on the first keystroke.
- Verifying a key leaves the row it shared with "Add a Model", and takes the
  Model it is verified on with it.
- What a Provider answers appears under the button that asked it.
- An Action's Parameters have labels instead of placeholders.

### Icon

- Demysto has an icon of its own in place of the Tauri default. In the tray it
  is monochrome on macOS, following the menu bar, and a rounded plate on Windows
  and Linux.

## 0.2.1 — 2026-09-08

A release about one field the Action editor never had.

### Actions

- An Action says in the window which Selections it accepts — text, pictures, or
  both — instead of being written for text and nothing else. Writing one that
  answers about a picture no longer means editing a file by hand, and **describe
  image** becomes a starting point rather than the whole of what a picture can
  be asked. An Action accepting neither is refused, saying why.

## 0.2.0 — 2026-09-06

A release about pictures. What you are looking at is no longer only text: copy a
diagram, a screenshot or an error dialog and the Hotkey you already press works
over it. And Settings, which had grown into one long page, is divided into four.

### Pictures

- A copied picture is a Selection like any other. The Palette shows a thumbnail
  of what it caught and lists the Actions that accept an image. Where the
  clipboard holds text and a picture both — a spreadsheet cell, a fragment of a
  page — the text wins, and what the Capture displaced is put back either way.
- A **describe image** Action out of the box, the fourth built-in, answering in
  the interface's language whatever language the picture is written in.
- The picture is shown above the first Turn and stays in front of the Model for
  every question after it, so a follow-up is one line of typing.
- What is sent is fitted to 1568 px on its longest side. Where that lost
  something the answer needed, the Conversation offers to ask again at the
  original resolution with the weight of doing so written on the button, and
  every Turn after that one is asked at the original too.
- A picture with no Default Vision Model nominated is reported inside the
  Conversation, with a way to the setting, rather than answered by a Model that
  cannot see. A Model that was nominated is used whether or not it is ticked
  vision-capable.
- A picture lives as long as the window that shows it: closing the result window
  lets go of every picture in it, and a ceiling of 128 MB releases the oldest
  first. The Conversation stays there to be read and says plainly that it can no
  longer be added to.

### Settings

- Four tabs — Models, Actions, General, About — instead of one page to scroll.
  A tab holding edits that are not written yet carries a dot, as does About when
  an update is ready, and a screen reader is told which of the two it is.
- Closing the window puts back everything that was not saved. A half-typed key
  no longer waits a week to be shown back as though it were the setting in
  force; the window and the settings file now agree whenever it opens.
- Providers are a list, opened one at a time. A Run refused for want of a key
  opens the Provider it named rather than pointing at a row.
- About says which folder the settings file and the Actions are in.

## 0.1.3 — 2026-09-06

A release about Settings: what it can say about the rest of the system, and what
it says to a screen reader.

### Starting at login

- Settings turns starting at login on and off, and shows what the login items
  hold rather than what Demysto last asked of them. The choice had been offered
  once, during the first run, with nowhere afterwards to change one's mind.
- The box answers in turn. A click into a window that did not have focus asks
  the system two questions at once, and the older answer could land last and
  undo the click. A list that could not be read is no longer reported as a list
  that says no.

### What Settings knows

- The Provider the first run wrote is in Settings straight away. The window had
  read the file before the flow finished writing it, and the first Provider
  appeared only after a restart.
- A Model is written as it was typed. macOS autocorrection was capitalising
  identifiers in the first-run and Settings fields, and `mock-small` reached the
  file as `Mock-small`.

### Reading the window aloud

- The Hotkey row in Settings says what it is for, what is bound now, that a
  recording is under way, and which combinations are allowed. On Linux the row
  had been two unlabelled buttons and nothing besides. The per-Action Hotkey row
  in the Action editor answers the same way.

## 0.1.2 — 2026-09-04

A release about the mouse, and three places where it could start something only
the keyboard could finish.

### The pointer

- Recording a Hotkey can be called off with the pointer: the Record button
  becomes Cancel while it listens, where before it stood there disabled and the
  way out was the keyboard alone.
- The Parameters an Action collects have steps of their own to press, so a
  translation asking for its language can be walked through and backed out of
  without the keyboard. Escape now steps back one Parameter at a time instead of
  abandoning all of them at once.
- The list of Conversations closes the way a menu closes: a click elsewhere or a
  Tab away dismisses it, the click still lands where it was aimed, and its items
  are menu items, so the keyboard reaches them at all.

## 0.1.1 — 2026-09-03

A release about the seconds before an answer, and about a list on Windows that
could not be read.

### The wait

- Where a service takes the instruction, Demysto asks for an answer with no
  chain of thought before it. DeepSeek takes it, and a translation that used to
  spend seconds reasoning now starts straight away.
- Where reasoning arrives anyway it is still no part of the answer, and the
  window says the Model is reasoning instead of standing on "Asking the Model…"
  until the first word.

### Windows

- The open list of a dropdown was white on white. WebView2 paints it from the
  element's own colours, and the form reset had left them transparent.

## 0.1.0 — 2026-09-02

The first release. Demysto sits in the tray, and a Hotkey over whatever you are
looking at turns it into an answer you can keep asking about.

### The loop

- A global Hotkey captures the Selection from the foreground application and
  opens the Palette over it, listing the Actions that accept it. Whatever the
  Capture disturbed on the clipboard is put back.
- An Action may own a Hotkey of its own and run straight away, skipping the
  Palette.
- The answer streams into the result window as Markdown, code blocks
  highlighted, and the Selection it came from is quoted above it.
- The window is a Conversation: follow-up Turns go on about the same Selection.
  Fifty Conversations are held, and the oldest is forgotten first.

### Actions

- Three built-in Actions — explain, translate and summarize — defined the same
  way a user's own are, and running through the same path.
- Any of them can be given an edited prompt, a Model or a personal Hotkey;
  removing the Override brings the built-in definition back.
- An Action declares Parameters and collects them before it runs, which is how
  a translation asks for its target language.
- What an Action says to a Model stays in English whatever the interface speaks.

### Providers and Models

- Several Providers at once over the OpenAI-compatible protocol, with presets
  for openai, deepseek, openrouter, lmstudio and ollama — the last two keyless,
  being servers on this machine.
- Keys come from the settings file, from the environment, or from the variable
  the service's own documentation names.
- A key is verified with a real request to a Model rather than by its shape.
- Actions that bind no Model of their own resolve to the Default Model.

### The desktop

- macOS, Windows, and Linux on X11 and Wayland. On Wayland the Capture is the
  clipboard, and the interface says so rather than pretending otherwise.
- A first run is met by a flow that configures a Provider and ends by inviting a
  press of the Hotkey.
- Tray, macOS menu bar, and an entry in the login items that can be switched
  off.
- The interface speaks the system's language: English, German, Spanish, French
  and Russian.
- A rotating log, reachable from Settings, recording what happened rather than
  what it was about.
- On macOS the Accessibility permission is asked for at the Capture and its
  refusal reported through the Run, so a Capture that fell back to the clipboard
  says so.

### Installation and updates

- A universal `.dmg`, an `.msi` and an NSIS installer, an `.AppImage` and a
  `.deb`.
- Demysto looks for a newer version at startup and once a day after that, offers
  what it finds, and installs nothing until asked. Every artifact is verified
  against a key of Demysto's own.

### Known limits

- The builds carry no Developer ID and no Windows certificate, so the first
  launch warns: on macOS open the application from its context menu once, on
  Windows dismiss SmartScreen once. Neither warning returns.
- Text only. Images and files come in later releases.
- Conversations last as long as the session; nothing is written to disk and
  nothing can be searched afterwards.
