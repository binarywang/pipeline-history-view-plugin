# Jenkins hosting request draft

Use the [hosting request form](https://github.com/jenkins-infra/repository-permissions-updater/issues/new?template=1-hosting-request.yml) after checking the latest public commit. This draft does not imply approval or publication.

## Repository URL

https://github.com/binarywang/pipeline-history-view-plugin

## New repository name

`pipeline-history-view-plugin`

## Description

Pipeline History View compares stages across builds of a Pipeline job, including runs whose Jenkinsfiles have different stage layouts. It aligns stages by name and occurrence within the selected page, keeps partial and aborted runs visible, and distinguishes missing records from explicitly skipped stages and API errors.

[Pipeline Stage View](https://plugins.jenkins.io/pipeline-stage-view/) provides a familiar stage table. This plugin focuses on navigating across changes in stage definitions and offers a switch back to that table. [Pipeline Graph View](https://plugins.jenkins.io/pipeline-graph-view/) helps inspect execution graphs. Here the primary unit of comparison is a page of historical builds. A user can open a failed step log and review Git changes without leaving that comparison.

The plugin uses Pipeline Job and Pipeline REST API. The [README](https://github.com/binarywang/pipeline-history-view-plugin#readme) shows a synthetic failure investigation and documents limitations.

## GitHub and Jenkins project users

`@binarywang binarywang`

## Automated release via GitHub Actions

Yes. Release execution is restricted to the target repository under jenkinsci.

## Preflight

Follow the [official local check instructions](https://github.com/jenkins-infra/repository-permissions-updater#running-the-hosting-checks-locally). In a checkout of that tool, with Java 25 or later, Maven and GitHub CLI authentication, run the following after pushing.

```sh
./bin/check-hosting.sh \
  --repository-url https://github.com/binarywang/pipeline-history-view-plugin \
  --new-repository-name pipeline-history-view-plugin \
  --github-user binarywang --jenkins-user binarywang
```

Only mark the form's hosting checks box once the command completes successfully with no required findings. Confirm account access and review the proposed transfer with the hosting team before changing repository ownership.
