// Optional browser smoke test. Requires playwright-core and Chrome.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')

async function check(browser, lang, width, scheme) {
  const page = await browser.newPage({ viewport: { width, height: 800 }, colorScheme: scheme })
  const base = 'https://example.test/jenkins/job/folder/job/sample/'
  let nested = false
  page.setDefaultTimeout(6000)
  await page.route('**/*', (route) => {
    const url = route.request().url()
    assert.ok(url.startsWith(base))
    const path = url.slice(base.length)
    if (!path)
      return route.fulfill({
        contentType: 'text/html',
        body: `
      <html lang="${lang}" style="color-scheme:${scheme}"><body>
      <div class="cbwf-stage-view">Stage View</div>
      <section id="phv-home"><div class="phv-switch" hidden><button>History</button><button>Classic</button></div>
      <div id="phv-pipeline" data-job="/jenkins/job/folder/job/sample/"></div></section>
      </body></html>`,
      })
    if (nested && path.startsWith('api/json')) {
      return route.fulfill({
        json: {
          allBuilds: Array.from({ length: 6 }, (_, i) => ({
            number: 6 - i,
            result: 'SUCCESS',
            building: false,
          })),
        },
      })
    }
    if (path.startsWith('pipeline-history-view/tree?number=')) {
      const number = Number(path.split('=')[1])
      const stage = (id, name, durationMillis, children = [], kind = 'stage') => ({
        id,
        name,
        durationMillis,
        children,
        kind,
        status: 'SUCCESS',
      })
      return route.fulfill({
        json: {
          stages: [
            stage('1', 'Checks', 30000, [
              stage('2', 'Linux', 25000, [stage('3', 'Test', number >= 4 ? 20000 : 10000)], 'branch'),
              stage('4', 'Mac', 22000, [stage('5', 'Test', 15000)], 'branch'),
            ]),
          ],
        },
      })
    }
    if (path === '6/execution/node/3/wfapi/describe') return route.fulfill({ json: { stageFlowNodes: [] } })
    if (path === '6/execution/node/3/wfapi/log') return route.fulfill({ json: { text: 'Nested output' } })
    if (path.startsWith('api/json'))
      return route.fulfill({
        json: {
          allBuilds: [
            { number: 2, result: 'SUCCESS', building: false },
            { number: 1, result: 'ABORTED', building: false },
          ],
        },
      })
    if (path.startsWith('2/api/json') || path.startsWith('4/api/json'))
      return route.fulfill({
        json: {
          changeSets: [
            {
              kind: 'git',
              items: [
                {
                  commitId: 'abcdef123456',
                  author: { fullName: 'Example' },
                  msg: 'Update docs',
                  paths: [{ editType: 'edit', file: 'README.md' }],
                },
              ],
            },
          ],
        },
      })
    const stages = (path.startsWith('1/') ? ['Test'] : ['Test', 'Publish']).map((name, id) => ({
      name,
      id: String(id),
      status: 'SUCCESS',
      durationMillis: 1000,
    }))
    return route.fulfill({ json: { stages } })
  })
  await page.goto(base)
  await page.addStyleTag({ path: 'src/main/webapp/view.css' })
  await page.addScriptTag({ path: 'src/main/webapp/view.js' })
  await page.locator('tbody tr').nth(1).waitFor()
  assert.equal(await page.locator('tbody tr').last().locator('td').last().innerText(), '—')
  const git = page.locator('.git').first()
  assert.equal(await git.innerText(), lang === 'en' ? 'Git changes' : 'Git 变更')
  await git.click()
  await page.locator('.file').waitFor()
  assert.match(await page.locator('.file').innerText(), /README.md/)
  await page.keyboard.press('Escape')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.getByText('Classic').click()
  assert.ok(await page.locator('.cbwf-stage-view').isVisible())
  await page.getByText('History').click()
  await page.locator('tbody tr').first().waitFor()
  nested = true
  await page.getByText(lang === 'en' ? 'Nested stages' : '嵌套阶段').click()
  const groups = page.locator('button.group')
  await groups.filter({ hasText: 'Checks' }).click()
  await groups.filter({ hasText: 'Linux' }).click()
  await page.locator('.slower').waitFor()
  assert.match(await page.locator('.slower').innerText(), /\+100%.*#4/)
  if (lang === 'en' && process.env.PHV_CAPTURE) {
    await page.setViewportSize({ width: 1280, height: 1280 })
    await page.addStyleTag({ content: `
      :root { --border-color:#dce1e8; --button-background:#f1f4f8; --link-color:#1559ac }
      body { font:15px/1.35 system-ui,sans-serif; color:#172435; margin:0 }
      #phv-pipeline { padding:24px }
      a { color:var(--link-color); text-decoration:none }
    ` })
    await groups.filter({ hasText: 'Mac' }).click()
    await page.locator('#phv-pipeline').screenshot({ path: 'docs/images/nested-trends.png' })
  }
  await page.locator('.slower').click()
  await page.locator('.file').waitFor()
  assert.match(await page.locator('#change-heading').innerText(), /#4/)
  await page.keyboard.press('Escape')
  await groups.filter({ hasText: 'Checks' }).click()
  assert.equal(await groups.count(), 1)
  await page.getByText(lang === 'en' ? 'Duration changes only' : '仅耗时变化').click()
  assert.equal(await page.locator('tbody tr').first().locator('td').count(), 1)
  await page.locator('tbody tr').first().locator('.stage').click()
  await page.getByText('Nested output').waitFor()
  assert.match(await page.locator('#stage-heading').innerText(), /Checks \/ Linux \/ Test/)
  await page.keyboard.press('Escape')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.close()
}
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    await check(browser, 'en', 1280, 'light')
    await check(browser, 'zh-CN', 390, 'dark')
    console.log('Browser checks passed')
  } finally {
    await browser.close()
  }
})()
