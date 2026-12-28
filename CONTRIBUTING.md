# Contributing

Use JDK 21, Maven 3.9.9 and Node.js 24. The Jenkinsfile assumes a Unix agent with these tools available on PATH.

1. Run `npm ci` and `npm test` for fast regression checks.
2. Run `npm run build` before the optional browser checks in the README.
3. Run `mvn clean verify` to build the HPI and execute integration tests.

Keep translations in sync in `frontend/messages.ts` and the Jenkins message bundles. Test both the job page and the standalone view. Keep requests relative to the current Jenkins context, preserve Job/Read checks and render untrusted text as text.

Submit only fictional fixtures. Do not include live controller addresses, job names, screenshots containing private information, logs or credentials. Include expected and actual behavior when reporting a bug.

## Commit messages

Write the subject and body in English. Use a short imperative subject, such as `Preserve skipped stages in the build history`. Add a body when the motivation or compatibility impact needs explanation.
