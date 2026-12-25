/** @jsxImportSource @opentui/solid */
import { describe, expect, test } from "bun:test"
import { testRender } from "@opentui/solid"
import { RGBA } from "@opentui/core"
import type { Context } from "@opencode/plugin/tui/context"
import plugin, {
  COMMANDS,
  DEFAULT_LABELS,
  DEFAULT_VISIBLE,
  NavButtons,
  resolveLabels,
  resolveVisible,
  type Labels,
  type Visibility,
} from "../src/tui.tsx"

const BASE = RGBA.fromHex("#101010")
const HOVER = RGBA.fromHex("#202020")

async function flushEffects() {
  for (let index = 0; index < 20; index += 1) await Promise.resolve()
}

function firstRow(setup: { captureCharFrame: () => string }): string {
  return setup.captureCharFrame().split("\n")[0] ?? ""
}

function spanFor(
  setup: { captureSpans: () => { lines: Array<{ spans: Array<{ text: string; fg: RGBA }> }> } },
  text: string,
) {
  for (const line of setup.captureSpans().lines) {
    for (const span of line.spans) {
      if (span.text.includes(text)) return span
    }
  }
  throw new Error(`No span containing ${JSON.stringify(text)}`)
}

async function mountNav(labels: Labels = DEFAULT_LABELS, visible: Visibility = DEFAULT_VISIBLE) {
  const calls: string[] = []
  let renderer: { requestRender: () => void } | undefined
  const setup = await testRender(
    () => (
      <NavButtons
        labels={labels}
        visible={visible}
        colors={{ base: BASE, hovered: HOVER }}
        dispatch={(command) => calls.push(command)}
        requestRender={() => renderer?.requestRender()}
      />
    ),
    { width: 32, height: 2 },
  )
  renderer = setup.renderer
  await setup.renderOnce()
  return { setup, calls }
}

describe("resolveLabels", () => {
  test("uses the default labels when the option is absent", () => {
    expect(resolveLabels({})).toEqual(DEFAULT_LABELS)
  })

  test("accepts all labels from options.labels", () => {
    expect(
      resolveLabels({ labels: { first: "Begin ↑", prev: "Back ↑", next: "Forward ↓" } }),
    ).toEqual({
      first: "Begin ↑",
      prev: "Back ↑",
      next: "Forward ↓",
    })
  })

  test("falls back per label for empty, non-string and malformed values", () => {
    expect(resolveLabels({ labels: { first: 17, prev: "", next: 42 } })).toEqual(DEFAULT_LABELS)
    expect(resolveLabels({ labels: { first: " Begin ", prev: "  ", next: " Next " } })).toEqual({
      first: " Begin ",
      prev: DEFAULT_LABELS.prev,
      next: " Next ",
    })
    expect(resolveLabels({ labels: null })).toEqual(DEFAULT_LABELS)
    expect(resolveLabels({ labels: [] })).toEqual(DEFAULT_LABELS)
    expect(resolveLabels({ labels: "Prev" })).toEqual(DEFAULT_LABELS)
  })
})

describe("resolveVisible", () => {
  test("uses the default visibility when the option is absent", () => {
    expect(resolveVisible({})).toEqual(DEFAULT_VISIBLE)
  })

  test("accepts all flags from options.visible", () => {
    expect(resolveVisible({ visible: { first: false, prev: true, next: false } })).toEqual({
      first: false,
      prev: true,
      next: false,
    })
  })

  test("falls back per flag for non-boolean and malformed values", () => {
    expect(resolveVisible({ visible: { first: false, prev: "no", next: 0 } })).toEqual({
      first: false,
      prev: true,
      next: true,
    })
    expect(resolveVisible({ visible: { prev: false } })).toEqual({
      first: true,
      prev: false,
      next: true,
    })
    expect(resolveVisible({ visible: null })).toEqual(DEFAULT_VISIBLE)
    expect(resolveVisible({ visible: [] })).toEqual(DEFAULT_VISIBLE)
    expect(resolveVisible({ visible: "Prev" })).toEqual(DEFAULT_VISIBLE)
  })
})

describe("NavButtons", () => {
  test("renders all labels on one right-aligned row", async () => {
    const { setup } = await mountNav()
    const rows = setup.captureCharFrame().split("\n")
    const row = rows[0] ?? ""

    expect(row).toContain("First ↑")
    expect(row).toContain("Prev ↑")
    expect(row).toContain("Next ↓")
    expect(row.trimEnd().endsWith("First ↑ Prev ↑ Next ↓")).toBe(true)
    expect(row.indexOf("First ↑")).toBeGreaterThan(0)
    expect(
      rows.filter(
        (line) => line.includes("First ↑") || line.includes("Prev ↑") || line.includes("Next ↓"),
      ),
    ).toHaveLength(1)

    await setup.dispose()
  })

  test("renders labels from options", async () => {
    const { setup } = await mountNav({ first: "Begin ↑", prev: "Back ↑", next: "Forward ↓" })
    const row = firstRow(setup)

    expect(row).toContain("Begin ↑")
    expect(row).toContain("Back ↑")
    expect(row).toContain("Forward ↓")

    await setup.dispose()
  })

  for (const hidden of ["first", "prev", "next"] as const) {
    test(`hides only the ${hidden} button`, async () => {
      const { setup } = await mountNav(DEFAULT_LABELS, { ...DEFAULT_VISIBLE, [hidden]: false })
      const row = firstRow(setup)
      const visible = (["first", "prev", "next"] as const)
        .filter((key) => key !== hidden)
        .map((key) => DEFAULT_LABELS[key])

      for (const key of ["first", "prev", "next"] as const) {
        if (key === hidden) expect(row).not.toContain(DEFAULT_LABELS[key])
        else expect(row).toContain(DEFAULT_LABELS[key])
      }
      expect(row.trimEnd().endsWith(visible.join(" "))).toBe(true)
      expect(row.indexOf(visible[0]!)).toBeGreaterThan(0)

      await setup.dispose()
    })
  }

  test("renders no row when every button is hidden", async () => {
    const { setup } = await mountNav(DEFAULT_LABELS, { first: false, prev: false, next: false })

    expect(setup.captureCharFrame().trim()).toBe("")

    await setup.dispose()
  })

  test("dispatches the first message command on click", async () => {
    const { setup, calls } = await mountNav()
    const column = firstRow(setup).indexOf("First ↑")

    await setup.mockMouse.click(column, 0)
    await setup.renderOnce()

    expect(calls).toEqual([COMMANDS.first])
    await setup.dispose()
  })

  test("dispatches the previous user message command on click", async () => {
    const { setup, calls } = await mountNav()
    const column = firstRow(setup).indexOf("Prev ↑")

    await setup.mockMouse.click(column, 0)
    await setup.renderOnce()

    expect(calls).toEqual([COMMANDS.prev])
    await setup.dispose()
  })

  test("dispatches the next user message command on click", async () => {
    const { setup, calls } = await mountNav()
    const column = firstRow(setup).indexOf("Next ↓")

    await setup.mockMouse.click(column, 0)
    await setup.renderOnce()

    expect(calls).toEqual([COMMANDS.next])
    await setup.dispose()
  })

  test("switches the label colour on hover and back on leave", async () => {
    const { setup, calls } = await mountNav()
    const column = firstRow(setup).indexOf("Prev ↑")

    expect(spanFor(setup, "Prev ↑").fg.equals(BASE)).toBe(true)

    await setup.mockMouse.moveTo(column, 0)
    await flushEffects()
    await setup.renderOnce()
    expect(spanFor(setup, "Prev ↑").fg.equals(HOVER)).toBe(true)
    expect(calls).toEqual([])

    await setup.mockMouse.moveTo(0, 1)
    await flushEffects()
    await setup.renderOnce()
    expect(spanFor(setup, "Prev ↑").fg.equals(BASE)).toBe(true)

    await setup.dispose()
  })
})

describe("plugin", () => {
  test("uses the package name as its id and pins the default labels, visibility and commands", () => {
    expect(plugin.id).toBe("opencode-message-nav")
    expect(DEFAULT_LABELS).toEqual({ first: "First ↑", prev: "Prev ↑", next: "Next ↓" })
    expect(DEFAULT_VISIBLE).toEqual({ first: true, prev: true, next: true })
    expect(COMMANDS).toEqual({
      first: "session.first",
      prev: "session.message.user.previous",
      next: "session.message.user.next",
    })
  })

  test("registers the row in session.composer.top and reads labels from options", async () => {
    const calls: string[] = []
    const unregister = () => {}
    let claim: {
      append?: string
      render: (input: { sessionID: string }) => unknown
    } | undefined

    const context = {
      options: { labels: { first: "Begin ↑", prev: "Back ↑", next: "Forward ↓" } },
      theme: { text: { action: { secondary: { base: BASE, hovered: HOVER } } } },
      renderer: { requestRender: () => {} },
      keymap: { dispatch: (command: string) => calls.push(command) },
      ui: {
        slot: (next: typeof claim) => {
          claim = next
          return unregister
        },
      },
    } as unknown as Context

    const cleanup = plugin.setup(context)
    expect(claim?.append).toBe("session.composer.top")
    expect(cleanup).toBe(unregister)

    const setup = await testRender(() => claim!.render({ sessionID: "ses_test" }) as never, {
      width: 32,
      height: 2,
    })
    await setup.renderOnce()

    const row = firstRow(setup)
    expect(row).toContain("Begin ↑")
    expect(row).toContain("Back ↑")
    expect(row).toContain("Forward ↓")

    await setup.mockMouse.click(row.indexOf("Back ↑"), 0)
    await setup.renderOnce()
    expect(calls).toEqual([COMMANDS.prev])

    await setup.dispose()
  })

  test("reads visibility from options and hides buttons", async () => {
    let claim:
      | {
          append?: string
          render: (input: { sessionID: string }) => unknown
        }
      | undefined

    const context = {
      options: { visible: { first: false, prev: true, next: false } },
      theme: { text: { action: { secondary: { base: BASE, hovered: HOVER } } } },
      renderer: { requestRender: () => {} },
      keymap: { dispatch: () => {} },
      ui: {
        slot: (next: typeof claim) => {
          claim = next
          return () => {}
        },
      },
    } as unknown as Context

    plugin.setup(context)

    const setup = await testRender(() => claim!.render({ sessionID: "ses_test" }) as never, {
      width: 32,
      height: 2,
    })
    await setup.renderOnce()
    const row = firstRow(setup)

    expect(row).not.toContain("First ↑")
    expect(row).toContain("Prev ↑")
    expect(row).not.toContain("Next ↓")

    await setup.dispose()
  })

  test("does not register the slot when all buttons are hidden", () => {
    let registered = false
    const context = {
      options: { visible: { first: false, prev: false, next: false } },
      theme: { text: { action: { secondary: { base: BASE, hovered: HOVER } } } },
      renderer: { requestRender: () => {} },
      keymap: { dispatch: () => {} },
      ui: {
        slot: () => {
          registered = true
          return () => {}
        },
      },
    } as unknown as Context

    const cleanup = plugin.setup(context)

    expect(registered).toBe(false)
    expect(cleanup).toBeUndefined()
  })
})
