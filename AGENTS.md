# Working on WebVR Playground

Start from the latest relevant revision of [zenflow/webvr-playground](https://github.com/zenflow/webvr-playground). This public repository is the source of truth. Edit the modules in `dist/` directly. There is no build step.

## Project skills

Use the checked-in copies. If the client does not discover them, read the linked files directly.

- Apply [Orchestrate Progress](.agents/skills/orchestrate-progress/SKILL.md) for coordination and its [GitHub workflow](.agents/skills/orchestrate-progress/references/github.md) for all repository work.
- Apply [Ponytail](.agents/skills/ponytail/SKILL.md) to engineering work. Prefer the smallest complete solution. Check platform features and existing libraries before adding dependencies or building custom machinery.
- Use [Spec-as-Source Development](.agents/skills/spec-as-source-development/SKILL.md) for requirements, design, implementation and verification.

Keep the project copies, [Ponytail license](.agents/ponytail-LICENSE.txt) and [lockfile](skills-lock.json) together when [updating skills](https://github.com/zenflow/skills/blob/main/docs/project.md#update-skills).

## Decisions and changes

Read the [requirements](README.md#requirements) and [design](ARCHITECTURE.md) first. Record user decisions in the README before changing behavior. Flag proposed wording for review. The current play guide, tuning values, code and tests describe the implementation and do not establish additional requirements. Keep technical decisions in the architecture document.

Check the base branch, related issues, PRs and checks. Reuse one issue per continuing outcome. Work on a branch from current `main` and review the whole diff before opening a PR. Leave verification evidence and outstanding decisions on the issue or PR. Obtain separate approval for merging and for publishing.

## Verification

Derive expected outcomes from the user decisions. Add a focused regression check for a defect. From the repository root, run the test suite with a current Node.js release (verified with Node 24).

```sh
node --test tests/*.test.mjs
```

With the [local server](README.md#run-locally) running, check the preview and the affected browser tests. Each test page reports PASS or FAIL.

- [Simulated XR](http://127.0.0.1:8000/tests/qa-immersive.html) exercises the production scene and glove assets with synthetic poses, selection events and a test renderer.
- [Spin panel](http://127.0.0.1:8000/tests/qa-resize.html) checks ray input, keypad resizing, apply, cancel and subsequent edits. Report whether GPU rendering was available.

For immersive changes, check both hands on the target device. Try a fingertip hold and flick, early pinch, slow placement, moving release, out-of-view recall, catch and second throw. Check panel edits, recenter and exit/re-entry. Report hardware results separately. Simulation cannot establish real tracking accuracy, latency or stereo rendering.

### Test a local build on Aura

Run the [local server](README.md#run-locally) from the checkout under test. With the Aura connected and authorized for USB debugging, run `adb reverse --no-rebind tcp:8000 tcp:8000` in a second terminal. Open [the local playground](http://localhost:8000/dist/) in Chrome on the glasses. Remove only the mapping you created with `adb reverse --remove tcp:8000` when done.

For [real-world collisions](README.md#real-world-collisions), start with the [depth diagnostic](ARCHITECTURE.md#planned-ar-collisions). Use a physical reference so the other person knows where to move. Compare repeated contacts with near misses for a broad surface, a passing hand and a shoe near the floor. Try opposite directions. Turn your head while the surface stays still. Record hits, misses, false hits, direction and noticeable lag separately for each case.

If hardware is unavailable, finish and test the diagnostic locally. Give the user the exact launch steps and what to report. Keep unverified interactions pending. Once device results are available, implement the reliable subset and leave the rest marked planned. Cover contact, near misses, missing depth and recovery with synthetic frames. Recheck the supported interactions on Aura alongside the existing gestures.

## Publishing

GitHub pushes do not deploy the [public playground](https://webvr-playground.zenflow87.chatgpt.site/). For an approved release, compare the latest site source with the last deployed revision before syncing the reviewed `dist/` tree into the existing site checkout. Preserve the site's `.openai/` configuration there. Keep hosting identifiers and credentials out of GitHub. Verify the deployed version at the existing URL.
