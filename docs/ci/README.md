# CI

`e2e.yml` is the end-to-end workflow: it brings the compose stack up on a runner, waits for the API to
answer, runs the Playwright suite in `frontend/e2e`, and uploads the report.

It lives here rather than in `.github/workflows/` because the fine-grained token used to push this
branch has no `workflow` scope, and GitHub refuses any push that creates or edits a workflow file
without it. Moving the file is the whole install:

```bash
mkdir -p .github/workflows && cp docs/ci/e2e.yml .github/workflows/e2e.yml
git add .github/workflows/e2e.yml && git commit -m "ci: e2e workflow" && git push
```

A token with `workflow` scope, or the GitHub web editor, does the same thing. Until it is in
`.github/workflows/`, nothing runs on push: the suite is only what a person runs with
`cd frontend && npm run e2e`.
