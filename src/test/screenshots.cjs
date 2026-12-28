// Isolated demo. All requests must match the fictional job below.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const base = 'https://example.test/job/atlas-docs/'
const names = ['Checkout', 'Compile', 'Unit tests', 'Link check', 'Publish']
const runs = [
  [48, 'IN_PROGRESS', [2.1, 14.6, 8.2, 'running', null]],
  [47, 'FAILURE', [2.5, 15.2, 8.6, 'failed', 'skipped']],
  [46, 'SUCCESS', [2.2, 14.1, 8.9, 4.5, 6.2]],
  [45, 'ABORTED', [2.4, 'aborted', null, null, null]],
  [44, 'SUCCESS', [2.6, 16.3, 9.4, null, 6.8]],
  [43, 'SUCCESS', [2.3, 15.8, 9.1, null, 6.5]],
]
const special = {
  running: ['IN_PROGRESS', 2300],
  failed: ['FAILED', 3700],
  skipped: ['NOT_EXECUTED', 0],
  aborted: ['ABORTED', 4100],
}
const commitId = 'abc123456789abcdef0123456789abcdef012345'
function fixture(path) {
  if (path.startsWith('api/json?'))
    return {
      allBuilds: runs.map(([number, result]) => ({ number, result, building: result === 'IN_PROGRESS' })),
    }
  if (path.startsWith('47/api/json?'))
    return {
      actions: [{ lastBuiltRevision: { SHA1: commitId } }],
      changeSets: [
        {
          kind: 'git',
          items: [
            {
              commitId,
              author: { fullName: 'Alex Example' },
              msg: 'Move the quickstart guide into the tutorials section',
              paths: [
                { editType: 'add', file: 'docs/tutorials/quickstart.md' },
                { editType: 'edit', file: 'docs/index.md' },
                { editType: 'delete', file: 'docs/quickstart.md' },
              ],
            },
          ],
        },
      ],
    }
  if (path === '47/execution/node/4/wfapi/describe')
    return {
      stageFlowNodes: [
        { id: '5', name: 'Check documentation links', status: 'FAILED', durationMillis: 3700 },
      ],
    }
  if (path === '47/execution/node/5/wfapi/log')
    return {
      text: 'Checking 32 pages…\n\nERROR  docs/index.md:12\n       Broken link: ./quickstart.md\n\n31 pages passed, 1 failed.\nProcess exited with status 1.',
    }
  const run = runs.find(([number]) => path === number + '/wfapi/describe')
  assert.ok(run, 'Unexpected fixture request')
  return {
    stages: run[2].flatMap((time, i) => {
      if (time === null) return []
      const [status, durationMillis] = special[time] ?? ['SUCCESS', time * 1000]
      return [{ id: String(i + 1), name: names[i], status, durationMillis }]
    }),
  }
}

async function capture(page) {
  await page.route('**/*', (route) => {
    const url = route.request().url()
    if (url === base)
      return route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html>
      <html lang="en"><meta charset="utf-8"><title>Pipeline History View</title>
      <style>
        :root{--background:#fff;--border-color:#dce1e8;--button-background:#f1f4f8;--link-color:#1559ac}
        *{box-sizing:border-box} body{font:15px/1.35 system-ui;color:#172435;margin:0}
        main{padding:28px} a{color:var(--link-color);text-decoration:none}
        h1{font-size:24px;margin:0} p{color:#526173;margin-bottom:0}
      </style>
      <main><h1>atlas-docs</h1><div class="cbwf-stage-view">Stage View</div>
      <section id="phv-home"><div class="phv-switch" hidden><button>Pipeline History View</button><button>Stage View</button></div>
      <div id="phv-pipeline" data-job="/job/atlas-docs/"></div></section></main></html>`,
      })
    assert.ok(url.startsWith(base))
    return route.fulfill({ json: fixture(url.slice(base.length)) })
  })
  await page.goto(base)
  await page.addStyleTag({ path: 'src/main/webapp/view.css' })
  await page.addScriptTag({ path: 'src/main/webapp/view.js' })
  const rows = page.locator('tbody tr')
  await rows.last().waitFor()
  assert.equal(await rows.count(), runs.length)
  assert.equal(await rows.nth(4).locator('td').nth(3).innerText(), '—')
  const failed = rows.nth(1)
  assert.equal(await failed.locator('.NOT_EXECUTED').innerText(), 'Skipped')
  fs.mkdirSync('docs/images', { recursive: true })
  const shot = (locator, name) =>
    locator.screenshot({ path: 'docs/images/' + name + '.png', animations: 'disabled' })
  await shot(page.locator('main'), 'history')
  await failed.locator('.FAILED').click()
  await page.getByText(/Broken link/).waitFor()
  await shot(page.locator('dialog[open]'), 'step-log')
  await page.keyboard.press('Escape')
  await failed.locator('.git').click()
  await page.locator('.file').first().waitFor()
  assert.equal(await page.locator('.file').count(), 3)
  await shot(page.locator('dialog[open]'), 'git-changes')
}
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage({
      viewport: { width: 1160, height: 1100 },
      deviceScaleFactor: 1.5,
      locale: 'en-US',
      serviceWorkers: 'block',
    })
    await capture(page)
  } finally {
    await browser.close()
  }
})()
