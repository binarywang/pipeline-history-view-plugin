import { t } from './messages.ts'
import { gitChanges } from './changes.ts'
import { candidates } from './logs.ts'
import { createApp, h, ref, computed, watch, onUnmounted } from 'vue'
import { StageCache } from './cache.ts'
import { layout } from './columns.ts'
import type { trend } from './trends.ts'
import { hierarchy, type Stage } from './matrix.ts'

interface Run {
  number: number
  result: string | null
  building: boolean
}
interface Row extends Run {
  stages: Stage[]
  failed?: boolean
}
const root = document.querySelector<HTMLElement>('#phv-pipeline')!
const job = root.dataset.job!
const labels: Record<string, string> = {
  SUCCESS: t.success,
  FAILURE: t.failed,
  FAILED: t.failed,
  ABORTED: t.aborted,
  IN_PROGRESS: t.running,
  UNSTABLE: t.unstable,
  NOT_EXECUTED: t.skipped,
  NOT_BUILT: t.notBuilt,
  PAUSED_PENDING_INPUT: t.paused,
}
const state = (run: Run) => (run.building ? 'IN_PROGRESS' : (run.result ?? 'UNKNOWN'))
async function read(path: string, signal: AbortSignal) {
  const response = await fetch(job + path, { signal })
  if (!response.ok) throw Error(String(response.status))
  return response.json()
}

const active = ref(true)
const app = createApp({
  setup() {
    const page = ref(0),
      size = ref(20),
      filter = ref(''),
      query = ref('')
    const rows = ref<Row[]>([]),
      total = ref(0),
      busy = ref(false),
      error = ref('')
    const nested = ref(false),
      changedOnly = ref(false)
    const expanded = ref(new Set<string>())
    const tree = computed(() => hierarchy(rows.value.map((row) => row.stages)))
    const grid = computed(() => layout(tree.value, rows.value, expanded.value, changedOnly.value))
    watch(nested, () => {
      cache.retain([])
      expanded.value.clear()
    })
    const cache = new StageCache()
    let controller: AbortController
    let timer: number
    async function load() {
      clearTimeout(timer)
      controller?.abort()
      controller = new AbortController()
      const { signal } = controller
      busy.value = true
      error.value = ''
      try {
        const { allBuilds }: { allBuilds: Run[] } = await read(
          'api/json?tree=allBuilds[number,result,building]',
          signal,
        )
        if (signal.aborted) return
        const matches = allBuilds.filter(
          (run) =>
            (!filter.value || state(run) === filter.value) &&
            (!query.value || String(run.number) === query.value.replace(/^#/, '')),
        )
        const start = page.value * size.value
        const batch: Row[] = matches.slice(start, start + size.value).map((run) => ({ ...run, stages: [] }))
        cache.retain(batch)
        let next = 0
        async function worker() {
          while (!signal.aborted && next < batch.length) {
            const run = batch[next++]
            try {
              run.stages = await cache.read(
                run,
                async () => {
                  const data = await read(
                    nested.value
                      ? 'pipeline-history-view/tree?number=' + run.number
                      : run.number + '/wfapi/describe',
                    signal,
                  )
                  if (!Array.isArray(data.stages)) throw Error('stages')
                  return data.stages
                },
                signal,
              )
            } catch {
              run.failed = true
            }
          }
        }
        await Promise.all(Array.from({ length: 4 }, worker))
        if (signal.aborted) return
        total.value = matches.length
        rows.value = batch
        if (!batch.length && page.value) page.value = 0
      } catch {
        if (!signal.aborted) error.value = t.buildError
      } finally {
        if (!signal.aborted) {
          busy.value = false
          schedule()
        }
      }
    }
    function schedule() {
      timer = window.setTimeout(() => (document.hidden ? schedule() : load()), 15000)
    }
    watch([size, filter, query], () => {
      page.value = 0
    })
    watch(
      [active, size, filter, query, page, nested],
      () => {
        clearTimeout(timer)
        controller?.abort()
        if (active.value) {
          rows.value = []
          load()
        }
      },
      { immediate: true },
    )
    onUnmounted(() => {
      clearTimeout(timer)
      controller.abort()
    })

    const dialog = ref<HTMLDialogElement>()
    const heading = ref(''),
      output = ref(''),
      selected = ref(''),
      build = ref(0)
    const nodes = ref<Stage[]>([])
    let logs: AbortController | undefined
    function cancelLogs() {
      logs?.abort()
      output.value = ''
      nodes.value = []
    }
    onUnmounted(cancelLogs)
    function nodePath(id: string) {
      return build.value + '/execution/node/' + encodeURIComponent(id) + '/wfapi/'
    }
    async function showLogs(options: Stage[]) {
      logs?.abort()
      logs = new AbortController()
      const { signal } = logs
      output.value = t.loadingLog
      for (const step of options) {
        selected.value = step.id
        try {
          const log = await read(nodePath(step.id) + 'log', signal)
          if (signal.aborted) return
          if (log.text) {
            output.value = log.text + (log.hasMore ? t.truncated : '')
            return
          }
        } catch {
          if (!signal.aborted) output.value = t.logError
          return
        }
      }
      output.value = t.emptyLog
    }
    async function openStage(run: Row, stage: Stage) {
      cancelLogs()
      logs = new AbortController()
      const { signal } = logs
      build.value = run.number
      heading.value = '#' + run.number + ' · ' + stage.name
      output.value = t.loadingSteps
      dialog.value?.showModal()
      try {
        const data = await read(nodePath(stage.id) + 'describe', signal)
        if (signal.aborted) return
        const steps: Stage[] = data.stageFlowNodes ?? []
        nodes.value = [...steps, stage]
        // Limit automatic requests for large stages. All steps remain selectable.
        await showLogs(candidates(stage, steps).slice(0, 4))
      } catch {
        if (!signal.aborted) output.value = t.stepError
      }
    }

    function cell(run: Row, stage: Stage | undefined, path: string) {
      if (!stage) return h('td', run.failed ? '?' : '—')
      const skipped = stage.status === 'NOT_EXECUTED'
      return h(
        'td',
        h(
          skipped ? 'span' : 'button',
          {
            class: 'stage ' + stage.status,
            onClick: skipped ? undefined : () => openStage(run, { ...stage, name: path }),
            title: path + (skipped ? '' : t.viewLog),
          },
          [
            labels[stage.status] ?? stage.status,
            skipped ? null : h('small', (stage.durationMillis / 1000).toFixed(1) + t.seconds),
          ],
        ),
      )
    }
    const changesDialog = ref<HTMLDialogElement>()
    const changeBuild = ref(0)
    const report = ref<ReturnType<typeof gitChanges>>()
    const message = ref('')
    let request: AbortController | undefined
    function resetChanges() {
      request?.abort()
      report.value = undefined
    }
    onUnmounted(resetChanges)
    async function openChanges(number: number) {
      resetChanges()
      changeBuild.value = number
      message.value = t.loadingChanges
      changesDialog.value?.showModal()
      request = new AbortController()
      const { signal } = request
      try {
        const data = await read(
          number +
            '/api/json?tree=changeSets[kind,items[commitId,msg,author[fullName],paths[editType,file]]],actions[lastBuiltRevision[SHA1]]',
          signal,
        )
        if (signal.aborted) return
        report.value = gitChanges(data)
        message.value = report.value.commits.length
          ? report.value.commits.length + (report.value.commits.length === 1 ? t.commit : t.commits)
          : t.noChanges
      } catch {
        if (!signal.aborted) message.value = t.changesError
      }
    }
    const edits: Record<string, string> = { add: t.added, edit: t.edited, delete: t.deleted }
    function changesPanel() {
      return h(
        'dialog',
        { ref: changesDialog, class: 'changes', onClose: resetChanges, 'aria-labelledby': 'change-heading' },
        [
          h('div', { class: 'controls' }, [
            h('strong', { id: 'change-heading' }, '#' + changeBuild.value + t.changesTitle),
            h('button', { onClick: () => changesDialog.value?.close() }, t.close),
          ]),
          h('div', { class: 'controls' }, [
            h('span', { role: 'status' }, message.value),
            h('a', { href: job + changeBuild.value + '/changes' }, t.changePage),
          ]),
          report.value?.revisions && h('p', [t.revision, h('code', report.value.revisions)]),
          ...(report.value?.commits.map((commit, index) =>
            h('details', { open: index === 0 }, [
              h('summary', [
                h('code', { title: commit.commitId }, commit.commitId.slice(0, 10)),
                ' · ' + (commit.author?.fullName || t.unknownAuthor) + ' · ' + commit.msg,
                commit.paths?.length ? ' (' + commit.paths.length + t.files : '',
              ]),
              commit.paths?.length
                ? commit.paths.map((path) =>
                    h('div', { class: 'file' }, [
                      h('span', edits[path.editType] ?? path.editType),
                      h('code', path.file),
                    ]),
                  )
                : h('p', t.noFiles),
            ]),
          ) ?? []),
        ],
      )
    }

    function spark(stats: ReturnType<typeof trend>) {
      const { values, baseline, change } = stats
      if (baseline === undefined) return null
      const min = Math.min(...values),
        range = Math.max(...values) - min
      const points = values
        .map(
          (ms, i) => 2 + (i * 96) / (values.length - 1) + ',' + (range ? 22 - (20 * (ms - min)) / range : 12),
        )
        .join(' ')
      return h('div', { class: 'trend', title: t.samples + values.length }, [
        h('svg', { viewBox: '0 0 100 24', 'aria-hidden': true }, [
          h('polyline', { points, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }),
        ]),
        h('small', t.median + (baseline / 1000).toFixed(1) + t.seconds),
        change &&
          h(
            'button',
            {
              class: change.percent > 0 ? 'slower' : 'faster',
              title: t.view + change.number + t.changesLabel,
              onClick: () => openChanges(change.number),
            },
            (change.percent > 0 ? '+' : '') + change.percent + '%' + t.since + change.number,
          ),
      ])
    }
    function headers() {
      const { levels, leaves } = grid.value
      const depth = Math.max(1, levels.length)
      return h(
        'thead',
        (levels.length ? levels : [[]]).map((line, i) =>
          h('tr', [
            !i && h('th', { scope: 'col', rowspan: depth }, t.build),
            ...line.map(({ column, span, group, index }) => {
              const parent = column.children.length > 0
              const toggle = parent && !changedOnly.value && (group || !expanded.value.has(column.key))
              const label = (column.branch ? '⑂ ' : '') + column.title
              return h(
                'th',
                {
                  scope: group ? 'colgroup' : 'col',
                  colspan: span,
                  rowspan: group ? 1 : depth - i,
                  title: column.path,
                  key: column.key,
                },
                [
                  toggle
                    ? h(
                        'button',
                        {
                          class: 'group',
                          'aria-expanded': group,
                          onClick: () =>
                            group ? expanded.value.delete(column.key) : expanded.value.add(column.key),
                        },
                        (group ? '− ' : '+ ') + label,
                      )
                    : parent && !group
                      ? t.overall
                      : label,
                  !group && spark(leaves[index].stats),
                ],
              )
            }),
          ]),
        ),
      )
    }

    return () => [
      changesPanel(),
      h('dialog', { ref: dialog, onClose: cancelLogs, 'aria-labelledby': 'stage-heading' }, [
        h('div', { class: 'controls' }, [
          h('strong', { id: 'stage-heading' }, heading.value),
          h('button', { onClick: () => dialog.value?.close() }, t.close),
        ]),
        h('div', { class: 'controls' }, [
          nodes.value.length
            ? h(
                'select',
                {
                  value: selected.value,
                  'aria-label': t.step,
                  onChange: (e: Event) =>
                    showLogs([nodes.value[(e.target as HTMLSelectElement).selectedIndex]]),
                },
                nodes.value.map((node) => h('option', { value: node.id }, '#' + node.id + ' · ' + node.name)),
              )
            : null,
          h('a', { href: job + build.value + '/console' }, t.console),
        ]),
        h('pre', { role: 'region', 'aria-label': t.output }, output.value),
      ]),
      h('div', { class: 'controls' }, [
        h('input', {
          placeholder: t.number,
          'aria-label': t.number,
          type: 'search',
          onChange: (e: Event) => (query.value = (e.target as HTMLInputElement).value.trim()),
        }),
        h(
          'select',
          {
            'aria-label': t.status,
            onChange: (e: Event) => (filter.value = (e.target as HTMLSelectElement).value),
          },
          ['', 'SUCCESS', 'FAILURE', 'ABORTED', 'IN_PROGRESS', 'UNSTABLE', 'NOT_BUILT'].map((value) =>
            h('option', { value }, labels[value] ?? t.allStatuses),
          ),
        ),
        h(
          'select',
          {
            'aria-label': t.size,
            value: size.value,
            onChange: (e: Event) => (size.value = Number((e.target as HTMLSelectElement).value)),
          },
          [10, 20, 50, 100].map((value) => h('option', { value }, value + t.perPage)),
        ),
        h(
          'button',
          {
            disabled: busy.value,
            onClick: () => {
              cache.retain([])
              load()
            },
          },
          busy.value ? t.refreshing : t.refresh,
        ),
        h(
          'button',
          { 'aria-pressed': nested.value, onClick: () => (nested.value = !nested.value) },
          t.nested,
        ),
        h(
          'button',
          { 'aria-pressed': changedOnly.value, onClick: () => (changedOnly.value = !changedOnly.value) },
          t.changed,
        ),
        h('span', t.total + total.value + t.builds),
        h('div', { class: 'pager' }, [
          h('button', { disabled: busy.value || !page.value, onClick: () => page.value-- }, t.previous),
          String(page.value + 1),
          h(
            'button',
            {
              disabled: busy.value || (page.value + 1) * size.value >= total.value,
              onClick: () => page.value++,
            },
            t.next,
          ),
        ]),
      ]),
      error.value && h('p', { role: 'alert' }, error.value),
      rows.value.some((row) => row.failed) && h('p', t.stageError),
      rows.value.length && changedOnly.value && !grid.value.leaves.length
        ? h('p', { role: 'status' }, t.noneChanged)
        : rows.value.length
          ? h(
              'div',
              { class: 'scroll' },
              h('table', [
                headers(),
                h(
                  'tbody',
                  rows.value.map((run, i) =>
                    h('tr', { key: run.number }, [
                      h('th', { scope: 'row' }, [
                        h('a', { href: job + run.number + '/' }, '#' + run.number),
                        h('small', labels[state(run)] ?? state(run)),
                        run.failed ? t.unavailable : '',
                        h(
                          'button',
                          {
                            class: 'git',
                            'aria-label': t.view + run.number + t.changesLabel,
                            onClick: () => openChanges(run.number),
                          },
                          t.changes,
                        ),
                      ]),
                      ...grid.value.leaves.map(({ column }) => cell(run, column.cells[i], column.path)),
                    ]),
                  ),
                ),
              ]),
            )
          : h('p', busy.value ? t.loading : error.value ? '' : t.empty),
      h('p', t.trendHelp),
      h('p', t.legend),
    ]
  },
})

const home = document.getElementById('phv-home')
const original = document.querySelector<HTMLElement>('.cbwf-stage-view')
if (home && original) {
  const group = home.querySelector<HTMLElement>('.phv-switch')!
  const buttons = group.querySelectorAll('button')
  const key = 'phv.pipeline.view:' + job
  try {
    active.value = localStorage.getItem(key) !== 'original'
  } catch {
    /* storage disabled */
  }
  app.mount(root)
  // Keep the original plugin and its event handlers in place.
  original.before(home)
  function switchView(phv: boolean, save: boolean) {
    active.value = phv
    root.hidden = !phv
    original!.classList.toggle('phv-original-hidden', phv)
    buttons[0].setAttribute('aria-pressed', String(phv))
    buttons[1].setAttribute('aria-pressed', String(!phv))
    if (save) {
      try {
        localStorage.setItem(key, phv ? 'phv' : 'original')
      } catch {
        /* session only */
      }
    }
  }
  buttons[0].onclick = () => switchView(true, true)
  buttons[1].onclick = () => switchView(false, true)
  switchView(active.value, false)
  group.hidden = false
} else {
  app.mount(root)
}
