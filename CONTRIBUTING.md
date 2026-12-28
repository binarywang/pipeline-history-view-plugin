# Contributing

Use JDK 21, Maven 3.9.9 and Node.js 24. Keep Node.js and npm on PATH. The Jenkinsfile uses the Jenkins project shared library and targets Java 21 and 25 on Linux.

1. Run `npm ci` and `npm test` for fast regression checks.
2. Run `npm run build` and `npm run browser` with Google Chrome installed.
3. Run `mvn clean verify` to build the HPI and execute integration tests.

Keep translations in sync in `frontend/messages.ts` and the Jenkins message bundles. Test both the job page and the standalone view. Keep requests relative to the current Jenkins context, preserve Job/Read checks and render untrusted text as text.

Submit only fictional fixtures. Do not include live controller addresses, job names, screenshots containing private information, logs or credentials. Include expected and actual behavior when reporting a bug.

## Commit messages

Write the subject and body in English. Use a short imperative subject, such as `Preserve skipped stages in the build history`. Add a body when the motivation or compatibility impact needs explanation.

## Local preview

The HPI is generated at `target/pipeline-history-view.hpi`. Run `mvn hpi:run` to try it on a disposable local controller. Create a Pipeline job and compare builds before and after adding a stage. The optional Stage View plugin provides the second view on the job page.

## Reproduce the screenshots

With Chrome installed, run `npm ci` and `npm run screenshots`. The script builds the real frontend, intercepts all page requests in a fresh browser context and supplies fictional responses for a reserved example domain. It opens the failed step and Git changes dialogs, checks their contents and saves three English PNGs in `docs/images/`. No running Jenkins instance or credentials are needed.

Review all images before committing. Keep the sample job, paths, commits, names and log lines fictional. Never substitute captures from a live controller.

Run `PHV_CAPTURE=1 npm run browser` after building to refresh the nested stage example in `docs/images/nested-trends.png`. The browser test uses six fictional builds.
