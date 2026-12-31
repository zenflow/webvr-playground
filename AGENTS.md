# Working on WebXR Playground

## Required skills

Before starting work, use manage-skills to load and follow
the skills below. If unable, stop and tell me why.

- `DietrichGebert/ponytail`
- `zenflow/spec-as-source-development`
- `zenflow/orchestrate-progress`
- `zenflow/develop-android` for Android setup, Android-specific development or testing WebXR in Chrome on Android.

## Source

Check `git remote get-url origin` against [WebXR Playground](https://github.com/zenflow/webxr-playground). Edit `dist/` directly. There is no build step.

Start with the [requirements](README.md#requirements) and [design](ARCHITECTURE.md). The play guide and tuning values describe the current implementation.

## Verification

Add a regression test for each bug. Run `node --test tests/*.test.mjs` from the repository root (tested with Node 24).

[Serve this checkout](README.md#run-locally). Adjust URLs if port 8000 is busy. Open the [preview](http://127.0.0.1:8000/dist/) and affected tests in isolated desktop Chrome via `chrome-devtools` or a local browser. Check the console and wait for each test’s `#result` to report PASS or FAIL.

- [Simulated XR](http://127.0.0.1:8000/tests/qa-immersive.html) checks the production scene and gloves with synthetic input.
- [Spin panel](http://127.0.0.1:8000/tests/qa-resize.html) checks ray input, resizing, apply, cancel and subsequent edits. Report `#gpu`. Software rendering can provide WebGL.

For immersive changes, open [Cube Toss](http://localhost:8000/dist/) in Chrome on the glasses using the mapped device port. Check both hands, fingertip hold and flick, early pinch, slow placement, moving release, out-of-view recall, catch and second throw. Try panel edits, recenter and exit/re-entry.

## Publishing

GitHub pushes do not deploy the [public playground](https://webxr-playground.zenflow87.chatgpt.site/). Get separate approval to merge and publish. Compare the latest site source with its last deployed revision before syncing. Copy the reviewed `dist/` tree into the existing site checkout, preserve `.openai/` there and verify the existing URL. Keep hosting identifiers and credentials out of GitHub.
