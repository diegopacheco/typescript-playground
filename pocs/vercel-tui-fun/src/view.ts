import {
  drawBox,
  type Frame,
  Input,
  type Key,
  matchesShortcut,
  type Rect,
  split,
  Table,
  type TableColumn,
  Tabs,
  text,
  truncate,
  widthOf,
  wrap,
} from "tui"
import { summary, TABS, type Tab, toTab, visible } from "./filter.ts"
import { installCommand, statusOf } from "./status.ts"
import type { Store } from "./store.ts"
import type { Dependency, Status } from "./types.ts"

const WIDE = 96
const DETAIL = 40

const STATUS_LABEL: Readonly<Record<Status, string>> = {
  major: "● major",
  minor: "● minor",
  patch: "● patch",
  current: "✓ latest",
  missing: "✗ missing",
  loading: "… checking",
  failed: "! failed",
}

type UiState = { tab: Tab; query: string; row: string; message: string }

export type Ui = {
  view: (frame: Frame) => void
  keys: (key: Key, frame: Frame) => boolean
}

function columns(wide: boolean): readonly TableColumn[] {
  const base: TableColumn[] = [{ label: "Package" }]
  if (wide) base.push({ label: "Kind", width: 8 }, { label: "Wanted", width: 10 })
  base.push({ label: "Installed", width: 10 }, { label: "Latest", width: 10 }, { label: "Status", width: 11 })
  return base
}

function cells(dep: Dependency, wide: boolean): readonly string[] {
  const latest = dep.lookup.state === "ok" ? dep.lookup.latest.version : ""
  const tail = [dep.installed ?? "-", latest, STATUS_LABEL[statusOf(dep)]]
  return wide ? [dep.declared.name, dep.declared.kind, dep.declared.range, ...tail] : [dep.declared.name, ...tail]
}

function detailLines(dep: Dependency): readonly string[] {
  const lookup = dep.lookup
  const info =
    lookup.state === "ok"
      ? [
          `latest     ${lookup.latest.version}`,
          `license    ${lookup.latest.license || "-"}`,
          `homepage   ${lookup.latest.homepage || "-"}`,
          "",
          lookup.latest.description || "No description.",
        ]
      : lookup.state === "failed"
        ? [`error      ${lookup.error}`]
        : ["checking the registry..."]
  return [
    `kind       ${dep.declared.kind}`,
    `wanted     ${dep.declared.range}`,
    `installed  ${dep.installed ?? "not installed"}`,
    `status     ${STATUS_LABEL[statusOf(dep)]}`,
    ...info,
    "",
    "enter copies:",
    installCommand(dep),
  ]
}

function drawDetail(frame: Frame, rect: Rect, dep: Dependency | undefined): void {
  const inner = drawBox(frame.cells, rect, { border: "rounded", title: dep ? dep.declared.name : "details" })
  if (!dep) {
    text(frame, inner.x + 1, inner.y, "Pick a package to see it here.", frame.theme.muted)
    return
  }
  const lines = detailLines(dep).flatMap((line) => (line === "" ? [""] : wrap(line, inner.columns - 2)))
  lines.slice(0, inner.rows).forEach((line, index) => {
    text(frame, inner.x + 1, inner.y + index, line, undefined, inner)
  })
}

export function createUi(store: Store): Ui {
  const state: UiState = { tab: "all", query: "", row: "", message: "" }

  const view = (frame: Frame) => {
    const project = store.project()
    const [header, tabsRow, filterRow, body, footer] = split(frame.rect, "rows", [1, 1, 1, -1, 1])
    if (!header || !tabsRow || !filterRow || !body || !footer) return

    const title = project.name === "" ? "depscope  reading package.json..." : `depscope  ${project.name}@${project.version}`
    text(frame, 0, header.y, title, frame.theme.heading)
    const counts = summary(project.dependencies)
    text(frame, Math.max(widthOf(title) + 2, header.columns - widthOf(counts)), header.y, counts, frame.theme.info, header)

    Tabs.Root(
      frame,
      { id: "tabs", label: "View", items: TABS, value: state.tab, onValueChange: (value) => (state.tab = toTab(value)) },
      (root) => Tabs.List(root, tabsRow),
    )

    text(frame, 0, filterRow.y, "/", frame.theme.muted)
    Input.Root(
      frame,
      {
        id: "filter",
        label: "Filter",
        value: state.query,
        placeholder: "Filter by package name",
        onValueChange: (value) => (state.query = value),
      },
      (root) => Input.Field(root, { ...filterRow, x: 2, columns: filterRow.columns - 2 }),
    )

    const wide = body.columns >= WIDE
    const [tableRect = body, detailRect] = wide ? split(body, "columns", [-1, DETAIL], 1) : [body]
    const shown = visible(project.dependencies, state.tab, state.query)
    const current = shown.find((dep) => dep.declared.name === state.row) ?? shown[0]

    Table.Root(
      frame,
      {
        id: "deps",
        label: "Dependencies",
        autoFocus: true,
        columns: columns(wide),
        rows: shown.map((dep) => ({ value: dep.declared.name, cells: cells(dep, wide) })),
        highlighted: current?.declared.name ?? "",
        onHighlight: (value) => (state.row = value),
        onValueChange: (value) => {
          const dep = shown.find((one) => one.declared.name === value)
          if (!dep) return
          frame.copy(installCommand(dep))
          state.message = `Copied: ${installCommand(dep)}`
        },
      },
      (root) => Table.Content(root, tableRect),
    )
    if (shown.length === 0) {
      const empty =
        project.name === ""
          ? "Reading package.json..."
          : project.dependencies.length === 0
            ? "No dependencies in package.json."
            : "No packages match this view."
      text(frame, tableRect.x + 1, tableRect.y + 2, empty, frame.theme.muted)
    }
    if (detailRect) drawDetail(frame, detailRect, current)

    const help = "tab focus · ←/→ views · enter copy install command · ctrl+r recheck · ctrl+c quit"
    const line = state.message === "" ? help : state.message
    text(frame, 0, footer.y, truncate(line, footer.columns), state.message === "" ? frame.theme.muted : frame.theme.success)
  }

  const keys = (key: Key) => {
    if (matchesShortcut(key, "ctrl+r")) {
      state.message = "Checking the registry again..."
      void store.load().then(() => (state.message = ""))
      return true
    }
    return false
  }

  return { view, keys }
}
