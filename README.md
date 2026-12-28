# Pipeline History View

Compare Jenkins Pipeline builds across changes to your Jenkinsfile. Each build keeps its row, even when stages are added, removed or reordered. A failed or aborted run does not hide older builds.

Open a Pipeline job to see the history table. The **Pipeline History View** sidebar link opens a dedicated page. No Jenkinsfile changes are needed.

![Six builds of atlas-docs, with a failed link check in build 47 and no link check in builds 43 and 44](docs/images/history.png)

All screenshots show the plugin rendered in English with fictional data. The example job builds a documentation site.

## Read the history

- **Compare stage definitions.** Builds #43 and #44 have no recorded **Link check**. The dash means there is no record. In #47, **Skipped** means Jenkins explicitly reported that **Publish** did not run.
- **Find a run.** Enter a build number and press Enter, or choose a status. Pages hold 10, 20, 50 or 100 builds. Select a build number to open its details.
- **Switch views.** When [Pipeline Stage View](https://plugins.jenkins.io/pipeline-stage-view/) is present on the job page, the switch remembers your choice per job in this browser. Switching back pauses history polling.

A question mark means the stage request failed. Check the build record, permissions and [Pipeline REST API](https://plugins.jenkins.io/pipeline-rest-api/) availability.

## Investigate a failure

Select **Link check** in #47. The log identifies a broken link in `docs/index.md`. Use the step selector to inspect other steps, or **Full console** for complete output.

![Failed link check reporting a missing quickstart page](docs/images/step-log.png)

Select **Git changes** in the same row. The example commit moved the quickstart page into a subdirectory. The log still refers to the old path.

![Git commit showing the added tutorial, modified index and deleted quickstart page](docs/images/git-changes.png)

Jenkins may record a checkout revision without a changelog. An empty list does not prove that the source stayed the same.

## Compare nested stages and durations

Select **Nested stages**, then use **+** to expand a stage or parallel branch. **Overall** keeps the parent duration visible. Parallel work overlaps, so adding child durations can exceed the elapsed time of the parent. Select a child cell to inspect its steps. The log dialog shows the full path.

![The Test stage on Linux doubles in duration from build 4 while the Test stage on Mac stays steady](docs/images/nested-trends.png)

In this fictional example, **Checks / Linux / Test** went from 10 to 20 seconds. **Checks / Mac / Test** stayed at 15 seconds. Select **+100% from #4** to inspect the Git changes for the first affected sample. A timing change by itself does not identify its cause.

- Sparklines run from oldest to newest. They use positive durations from successful stages in completed successful builds on the filtered page. Changing the filter or page can change the baseline. Three samples are needed to show a median.
- A change needs at least three earlier samples and at least three recent samples. Every sample from the marked build onward must differ in the same direction by at least 20% of the earlier median, one second and three median absolute deviations. The badge compares the two medians. When a change is shown, the displayed median is the earlier baseline.
- **Duration changes only** reveals affected descendants even in collapsed groups. Clear it to restore the previous expansion state.

## Compatibility and limits

- This project is preparing for Jenkins hosting. It is not yet in the plugin catalog. See [build and test instructions](CONTRIBUTING.md) and [pom.xml](pom.xml) for the Jenkins baseline and dependencies.
- The plugin reads same-origin APIs with the current user's permissions. English and Simplified Chinese are included.
- Columns match stage names and their occurrence on the current page. A renamed stage gets a new column. The default view uses Pipeline REST API. Nested mode reads the execution graph for visible builds and matches block stages and parallel branches within their parent. It requires retained execution data and may cost more on large Pipelines. Legacy stages without a block may only appear in the default view. Nested timings are elapsed wall time, including waits.
- While visible, the view refreshes the build index every 15 seconds and reuses completed stage data on the current page. Large histories can make index requests expensive. Deleted records cannot be reconstructed.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) to run the tests and reproduce these screenshots. Use fictional examples in reports. See [SECURITY.md](SECURITY.md) for private reporting.

[MIT license](LICENSE) · [Vue runtime license](src/main/webapp/THIRD-PARTY-NOTICES.txt)
