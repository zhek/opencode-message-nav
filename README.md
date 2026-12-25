# OpenCode Message Nav

[![npm version](https://img.shields.io/npm/v/opencode-message-nav)](https://www.npmjs.com/package/opencode-message-nav)
[![License: MIT](https://img.shields.io/npm/l/opencode-message-nav)](https://github.com/zhek/opencode-message-nav/blob/main/LICENSE)
[![OpenCode V2](https://img.shields.io/badge/OpenCode-V2-5b8def)](https://opencode.ai/v2/docs/)

First, Prev and Next buttons under the “Jump to latest ↓” row for jumping to
the first message and moving between user messages in the OpenCode TUI.
Mouse-driven, no keybinds, no modal mode.

## What it does

Three buttons appear above the prompt, under the `Jump to latest ↓` row:

- `First ↑` loads the full session history, then jumps to the first message.
- `Prev ↑` moves to the previous user message.
- `Next ↓` moves to the next user message.

`Prev` and `Next` skip assistant messages. All three buttons are visible by
default, can each be hidden, and have the same weight. Hovering a button
changes its colour like `Jump to latest ↓`.

## Install

OpenCode V2 loads TUI-only plugins from `~/.config/opencode/cli.json`. Add the
package to `plugins`:

```json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "plugins": ["opencode-message-nav"]
}
```

OpenCode reloads `cli.json` on save. If the buttons do not appear, restart
OpenCode.

For a local checkout, use its path instead:

```json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "plugins": [{ "package": "/path/to/opencode-message-nav" }]
}
```

## Labels

`labels.first`, `labels.prev` and `labels.next` rename the buttons. The
defaults are `First ↑`, `Prev ↑` and `Next ↓`.

```json
{
  "plugins": [
    {
      "package": "opencode-message-nav",
      "options": {
        "labels": { "first": "Begin ↑", "prev": "Back ↑", "next": "Forward ↓" }
      }
    }
  ]
}
```

- `labels.first` — default `First ↑`.
- `labels.prev` — default `Prev ↑`.
- `labels.next` — default `Next ↓`.
- Each value must be a non-empty string; anything else falls back to the default
  for that button.

## Visibility

`visible.first`, `visible.prev` and `visible.next` hide or show each button.
Each defaults to `true`, so all three buttons are visible unless a flag is
explicitly `false`.

```json
{
  "plugins": [
    {
      "package": "opencode-message-nav",
      "options": {
        "visible": { "first": false }
      }
    }
  ]
}
```

- `visible.first` — default `true`.
- `visible.prev` — default `true`.
- `visible.next` — default `true`.
- Each value must be a boolean; a missing or non-boolean value falls back to
  `true` for that button, so the button stays visible.
- Visibility is independent of `labels`.
- Setting all three flags to `false` removes the row.

## Requirements

- OpenCode V2 with the TUI.
- `mouse` left enabled in `cli.json`. It is `true` by default; without mouse
  capture the buttons do not receive clicks.

## Limitations

- Visible buttons are always shown. They do not appear only when scrolled up:
  the plugin cannot read the scroll position.
- There is no message counter such as `3/10`: the plugin cannot read the current
  message or the total.
- `Prev` and `Next` move between user messages only. `First ↑` jumps to the first
  message in the transcript, which may not be a user message.
- `First ↑` loads the full session history. On very long sessions, loading it
  can take a while; OpenCode shows `Loading session history…` while it loads.
- Mouse only: there are no keybinds and no modal mode.

## License

[MIT](https://github.com/zhek/opencode-message-nav/blob/main/LICENSE)
