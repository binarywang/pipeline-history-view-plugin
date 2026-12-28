// Optional browser smoke test. Requires playwright-core and Chrome.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')

async function check(browser, lang, width, scheme) {
  const page = await browser.newPage({ viewport: { width, height: 800 }, colorScheme: scheme })
  const base = 'https://example.test/jenkins/job/folder/job/sample/'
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
    if (path.startsWith('api/json'))
      return route.fulfill({
        json: {
          allBuilds: [
            { number: 2, result: 'SUCCESS', building: false },
            { number: 1, result: 'ABORTED', building: false },
          ],
        },
      })
    if (path.startsWith('2/api/json'))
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
