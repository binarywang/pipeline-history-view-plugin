# Six builds of a fictional documentation job

These captures show the actual frontend bundles in Chrome at 1280px wide, using Jenkins 2.589 styles, a minimal page shell and mocked API responses. The job, dates and results are synthetic. No live controller was used.

Both [Pipeline Graph View](https://github.com/jenkinsci/pipeline-graph-view-plugin/tree/99651188ad34933ec8abc059e668706bb9c0df72) views and [Pipeline History View](https://github.com/binarywang/pipeline-history-view-plugin/tree/bb568d3cdeeb373bc31768f68b7e3d2ff19dad78) use the same six runs. Neither includes pending pull requests.

## Stages

Stage names and durations are enabled. Follow the executed path for each run. Build 45 stops during Compile.

![Stages with names and durations enabled](stages.png)

## Stage durations

Follow Link check across build columns. Builds 43 and 44 predate that stage. The median and trend provide timing context.

![Stage durations showing a failed Link check in build 47](durations.png)

## Pipeline History View

Read across build 47. Link check failed and Publish was explicitly skipped. Compare the missing records in builds 43–45. The [failure walkthrough](../../README.md#investigate-a-failure) shows the log and changed files for build 47.

![Build rows with a failed check, skipped publication and Git changes actions](history.png)
