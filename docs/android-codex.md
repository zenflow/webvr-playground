# Android XR development with Codex

These optional tools run under your user account. The [local playground](../README.md#run-locally) still runs without Android Studio or a build step. Keep SDK paths and Codex settings outside the checkout.

## Android devices

Install [Android CLI](https://developer.android.com/tools/agents/android-cli/download) and [SDK Platform Tools](https://developer.android.com/tools/releases/platform-tools). Check that `android info` reports the intended SDK. If you use the XR emulator, check its [system image](https://developer.android.com/develop/xr/jetpack-xr-sdk/run/create-avds/xr-headsets-glasses) and run `android emulator list`. Use `adb devices -l` to identify an authorized physical device.

To add [Google's Android skills](https://github.com/android/skills) to Codex, run these commands once.

```sh
codex plugin marketplace add android/skills
codex plugin add android-skills@android-skills
```

## Documentation and browser inspection

Add these entries to your user `~/.codex/config.toml` if absent. Preserve your other settings. The browser example uses Node.js and npm. On Windows use the full path to `npx.cmd` if needed.

```toml
[mcp_servers.google-developer-knowledge]
url = "https://developerknowledge.googleapis.com/mcp"

[mcp_servers.chrome-devtools]
command = "npx"
args = ["-y", "chrome-devtools-mcp@1.17.0", "--isolated", "--no-usage-statistics", "--no-performance-crux"]
```

Restart Codex and check `codex mcp list`. Try these checks in a new session.

- Ask Codex to use [Developer Knowledge](https://developers.google.com/knowledge/mcp) to search for WebXR on Android XR. Public search and retrieval work without signing in. Keep sensitive details out of queries.
- Start the local server and ask Codex to open the preview with [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp) and report the title and console errors. The isolated desktop profile keeps personal tabs separate.

[Connecting MCP to Android Chrome](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/debugging-android.md) is experimental. Only connect a dedicated test browser during a device session. The agent can inspect and modify browser data. Verify hand tracking, stereo rendering and latency on the glasses.
