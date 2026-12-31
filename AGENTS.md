# Working on WebXR Playground

The public WebXR Playground repository on GitHub is the source of truth. Check `git remote get-url origin` and start from the latest relevant revision. Edit the modules in `dist/` directly. There is no build step.

## First run

In a new environment or when a tool fails, [check the local setup](docs/android-codex.md#check-the-machine) for the task. Reuse existing tools and keep machine settings outside the repository. If an optional tool is unavailable, run independent checks and report what remains unverified.

## Required skills

Before starting work, use manage-skills to load and follow
the skills below. If unable, stop and tell me why.

- `DietrichGebert/ponytail`
- `zenflow/spec-as-source-development`
- `zenflow/orchestrate-progress`

## Decisions and changes

Read the [requirements](README.md#requirements) and [design](ARCHITECTURE.md) first. Record user decisions in the README before changing behavior. Flag proposed wording for review. The current play guide, tuning values, code and tests describe the implementation and do not establish additional requirements. Keep technical decisions in the architecture document.

Check platform features and existing libraries before adding dependencies or building custom machinery.

Check the base branch, related issues, PRs and checks. Reuse one issue per continuing outcome. Work on a branch from current `main` and review the whole diff before opening a PR. Leave verification evidence and outstanding decisions on the issue or PR. Obtain separate approval for merging and for publishing.

## Android XR tools

- For Android or Chrome API questions, search `google-developer-knowledge` anonymously with public terms. Retrieve full pages only as needed. If unavailable, consult the official docs directly.
- For SDK or emulator tasks, use the `android-cli` skill from Google's Android Skills plugin when available. The playground itself runs in Chrome from the local server.
- Identify the target in `adb devices -l` and use `adb -s SERIAL` throughout, including cleanup. For [Chrome on Android](docs/android-codex.md#android-chrome), `reverse` lets the device reach the local server and `forward` lets the computer inspect the device's browser. Use `--no-rebind` and remove only mappings you created.

## Verification

Derive expected outcomes from the user decisions. Add a focused regression check for a defect. From the repository root, run the test suite with a current Node.js release (verified with Node 24).

```sh
node --test tests/*.test.mjs
```

Start the [local server](README.md#run-locally) from the checkout under test. If port 8000 is busy, use a free port and adjust the URLs and device mappings.

Open the [preview](http://127.0.0.1:8000/dist/) and the affected tests in isolated desktop Chrome via `chrome-devtools`, or in a local browser if MCP is unavailable. Check the console. Wait for `#result` on each test page to report PASS or FAIL.

- [Simulated XR](http://127.0.0.1:8000/tests/qa-immersive.html) exercises the production scene and glove assets with synthetic poses, selection events and a test renderer.
- [Spin panel](http://127.0.0.1:8000/tests/qa-resize.html) checks ray input, keypad resizing, apply, cancel and subsequent edits. Report `#gpu` alongside the result. A WebGL context can use software rendering.

For immersive changes, check which features the browser granted and whether both hands provide input in the actual WebXR session. Try a fingertip hold and flick, early pinch, slow placement, moving release, out-of-view recall, catch and second throw. Check panel edits, recenter and exit/re-entry. Report hardware results separately. Simulation cannot establish real tracking accuracy, latency or stereo rendering.

## Publishing

GitHub pushes do not deploy the [public playground](https://webxr-playground.zenflow87.chatgpt.site/). For an approved release, compare the latest site source with the last deployed revision before syncing the reviewed `dist/` tree into the existing site checkout. Preserve the site's `.openai/` configuration there. Keep hosting identifiers and credentials out of GitHub. Verify the deployed version at the existing URL.
