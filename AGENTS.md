# Working on WebXR Playground

The public WebXR Playground repository on GitHub is the source of truth. Check `git remote get-url origin` and start from the latest relevant revision. Edit the modules in `dist/` directly. There is no build step.

## First run

On a fresh clone or when a tool is missing, [check the local setup](docs/android-codex.md#check-the-machine) for the task. Reuse existing tools and keep SDK paths and Codex settings outside the repository. If a tool is unavailable, run the checks you can and report what remains unverified. Desktop tests can run without Android tooling.

## Project skills

Use the checked-in copies. If the client does not discover them, read the linked files directly.

- Apply [Orchestrate Progress](.agents/skills/orchestrate-progress/SKILL.md) for coordination and its [GitHub workflow](.agents/skills/orchestrate-progress/references/github.md) for all repository work.
- Apply [Ponytail](.agents/skills/ponytail/SKILL.md) to engineering work. Prefer the smallest complete solution. Check platform features and existing libraries before adding dependencies or building custom machinery.
- Use [Spec-as-Source Development](.agents/skills/spec-as-source-development/SKILL.md) for requirements, design, implementation and verification.

Keep the project copies, [Ponytail license](.agents/ponytail-LICENSE.txt) and [lockfile](skills-lock.json) together when [updating skills](https://github.com/zenflow/skills/blob/main/docs/project.md#update-skills).

## Decisions and changes

Read the [requirements](README.md#requirements) and [design](ARCHITECTURE.md) first. Record user decisions in the README before changing behavior. Flag proposed wording for review. The current play guide, tuning values, code and tests describe the implementation and do not establish additional requirements. Keep technical decisions in the architecture document.

Check the base branch, related issues, PRs and checks. Reuse one issue per continuing outcome. Work on a branch from current `main` and review the whole diff before opening a PR. Leave verification evidence and outstanding decisions on the issue or PR. Obtain separate approval for merging and for publishing.

## Android XR tools

- For Android or Chrome API questions, use anonymous search and retrieval through `google-developer-knowledge`. Send only public search terms. If unavailable, consult the official docs directly.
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
- [Spin panel](http://127.0.0.1:8000/tests/qa-resize.html) checks ray input, keypad resizing, apply, cancel and subsequent edits. Report GPU availability from `#gpu` alongside the result.

For immersive changes, check both hands on the target device. Try a fingertip hold and flick, early pinch, slow placement, moving release, out-of-view recall, catch and second throw. Check panel edits, recenter and exit/re-entry. Report hardware results separately. Simulation cannot establish real tracking accuracy, latency or stereo rendering.

### Test a local build on Aura

Run the [local server](README.md#run-locally) from the checkout under test. With the Aura connected and authorized for USB debugging, run `adb reverse --no-rebind tcp:8000 tcp:8000` in a second terminal. Open [the local playground](http://localhost:8000/dist/) in Chrome on the glasses. Remove only the mapping you created with `adb reverse --remove tcp:8000` when done.

For [real-world collisions](README.md#real-world-collisions), start with the [depth diagnostic](ARCHITECTURE.md#planned-ar-collisions). Use a physical reference so the other person knows where to move. Compare repeated contacts with near misses for a broad surface, a passing hand and a shoe near the floor. Try opposite directions. Turn your head while the surface stays still. Record hits, misses, false hits, direction and noticeable lag separately for each case.

If hardware is unavailable, finish and test the diagnostic locally. Give the user the exact launch steps and what to report. Keep unverified interactions pending. Once device results are available, implement the reliable subset and leave the rest marked planned. Cover contact, near misses, missing depth and recovery with synthetic frames. Recheck the supported interactions on Aura alongside the existing gestures.

## Publishing

GitHub pushes do not deploy the [public playground](https://webxr-playground.zenflow87.chatgpt.site/). For an approved release, compare the latest site source with the last deployed revision before syncing the reviewed `dist/` tree into the existing site checkout. Preserve the site's `.openai/` configuration there. Keep hosting identifiers and credentials out of GitHub. Verify the deployed version at the existing URL.
