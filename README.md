# Pipeline History View

Compare Jenkins Pipeline builds even when the Jenkinsfile changes. Each build keeps its row, including failed or aborted runs. Columns combine stage names on the current page. A missing stage is shown as a dash, a skipped stage has its own label, and a question mark indicates unavailable stage data.

| Build | Checkout | Test | Package | Publish |
| --- | --- | --- | --- | --- |
| #3 | Success | Success | Success | Success |
| #2 | Success | Failed | Skipped | — |
| #1 | Success | — | Success | — |

## Use

Open a Pipeline job or follow **Pipeline History View** in its sidebar. If the optional Stage View plugin provides a view on the job page, the switch remembers your choice in this browser for each job.

- Filter by build status or enter a build number and press Enter.
- Select a stage to inspect a step log. Choose another step or open the full console if the node has no output.
- Select **Git changes** to inspect recorded commits, authors and file operations. Missing changelogs do not establish that the source was unchanged.

The plugin uses the current user's Jenkins permissions and same-origin APIs. It does not require Jenkinsfile changes. English and Simplified Chinese labels are included.

## Build and test

Requires a JDK 21, Maven 3.9.9 or newer in the 3.9 series, Node.js 24 and npm on PATH.

```sh
mvn clean verify
```

Maven installs the locked npm dependencies, runs the frontend tests, builds the Vue bundle and runs the Jenkins test harness. Install `target/pipeline-history-view.hpi` on a test controller with Jenkins 2.555.3 or later, Pipeline Job and Pipeline REST API. This project has not been published to the Jenkins plugin catalog.

For frontend work, run `npm ci`, then `npm test` and `npm run build`. The generated bundle is ignored by Git. With Chrome installed, run `npm install --no-save --package-lock=false playwright-core` and `node src/test/browser.cjs` for an optional smoke test using only synthetic data. Use `mvn hpi:run` after building to try the plugin locally.

## Limitations

Stage matching uses name and occurrence within each build. Renamed stages occupy separate columns. Nested parallel branches are not expanded. The browser retrieves the build index every 15 seconds while the view is visible and reuses completed stage data on the current page. Large jobs can make the build index expensive. Deleted history cannot be reconstructed.

## Contributing

Include a small synthetic example and a regression test for changes to stage alignment. Avoid uploading build logs or real job data in bug reports. See [LICENSE](LICENSE) for the MIT license.

The HPI includes the [Vue runtime license](src/main/webapp/THIRD-PARTY-NOTICES.txt).
