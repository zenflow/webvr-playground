# Set up Android XR tools for Codex

## Check the machine

Run the checks for your task from the agent's shell. When setting up a machine, cover the workflows you plan to use. Desktop work needs no Android tooling.

| Task | Check | Expected result |
| --- | --- | --- |
| Run tests | `node --version`, then the [test suite](../AGENTS.md#verification) | The suite passes (tested on Node.js 24). |
| Serve the preview | `python3 --version`, then [start the server](../README.md#run-locally) | Python 3 and a working preview in a browser. On Windows, use `python` if it reports Python 3. |
| Look up APIs | `codex mcp list`, then [try a search](#verify-in-a-new-session) | `google-developer-knowledge` returns relevant documentation. |
| Inspect desktop Chrome | `codex mcp list`, then [open the preview](#verify-in-a-new-session) | `chrome-devtools` can inspect this checkout in an isolated browser. |
| Use Google's Android skills | `codex plugin list`, then check the session's skills | `android-skills@android-skills` is enabled and the agent can load `android-cli`. |
| Manage the SDK | `android info` | The CLI uses the intended SDK. |
| Use an emulator | `android emulator list` | The intended virtual device is listed. Boot it to verify it works. |
| Test on glasses over USB | `adb devices -l` | The target shows `device`. If `unauthorized`, approve USB debugging on the glasses. |

The `codex` commands use the [Codex CLI](https://developers.openai.com/codex/cli/). Configure missing tools only when requested. Keep settings local to the user.

## Android tools

- For [USB testing](#android-chrome), install [SDK Platform Tools](https://developer.android.com/tools/releases/platform-tools) and put the directory containing `adb` on your user `PATH`.
- For SDK management, install [Android CLI](https://developer.android.com/tools/agents/android-cli/download). If Windows exposes only `android-cli.exe`, substitute it for `android`. Check [`ANDROID_HOME`](https://developer.android.com/tools/variables) if `android info` points to the wrong SDK.
- For emulation, follow Google's [XR virtual device setup](https://developer.android.com/develop/xr/jetpack-xr-sdk/run/create-avds/xr-headsets-glasses). Report emulator results separately from physical tests.

The [Android Skills plugin](https://github.com/android/skills) and CLI are separate installs. If the plugin is missing, use the commands below. Skip the first if `codex plugin marketplace list` already includes `android-skills`.

```sh
codex plugin marketplace add android/skills
codex plugin add android-skills@android-skills
```

## Codex MCP servers

Add only the entries you need to the [Codex user configuration](https://developers.openai.com/codex/mcp/) at `~/.codex/config.toml`. Preserve working configurations. The [Chrome DevTools server](https://github.com/ChromeDevTools/chrome-devtools-mcp) needs Chrome, Node.js and npm. Allow time for `npx` to download the pinned package on first use.

```toml
[mcp_servers.google-developer-knowledge]
url = "https://developerknowledge.googleapis.com/mcp"

[mcp_servers.chrome-devtools]
command = "npx"
args = ["-y", "chrome-devtools-mcp@1.17.0", "--isolated", "--no-usage-statistics", "--no-performance-crux"]
startup_timeout_sec = 30
```

Chrome uses a temporary profile with MCP usage reporting and performance trace URL lookups disabled. [Developer Knowledge](https://developers.google.com/knowledge/mcp) supports anonymous search and retrieval with shared rate limits. No Google credentials or extra skill are needed.

## Verify in a new session

After changes, restart Codex and verify only the affected tools. If a command works only in an external terminal, compare the executable path and SDK location with those visible to Codex.

1. Use `google-developer-knowledge` to search for `WebXR Android XR` with `search_documents`. To test retrieval, pass a result's `parent` in the `names` list to `get_documents`. Anonymous calls can work even when Codex shows “Not logged in”.
2. Start the [local server](../README.md#run-locally) and use `chrome-devtools` to open the preview. Confirm the title is **WebXR Playground · Cube Toss** and check the console. Run the [browser checks](../AGENTS.md#verification).
3. Check that Codex can load the `android-cli` skill. If the plugin is enabled but the skill is missing, check which Codex profile and installation the session uses. Run `android info` separately to check the executable.

## Android Chrome

For a USB preview, start the [local server](../README.md#run-locally). In a second terminal, replace `SERIAL` with the glasses' serial from `adb devices -l`. The first port is on the device and the second is the server port on the computer.

```sh
adb -s SERIAL reverse --no-rebind tcp:8000 tcp:8000
```

Open [the preview](http://localhost:8000/dist/) in Chrome on the glasses. Remove only your mapping with `adb -s SERIAL reverse --remove tcp:8000`.

If the device port is taken, retry with a free one and keep `--no-rebind`. For example, `tcp:8001 tcp:8000` uses port 8001 in the device URL and cleanup command, while the server stays on 8000.

[Inspecting Android Chrome through MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/debugging-android.md) is a separate, experimental step. It exposes the connected browser's data and controls. Use a dedicated test browser and a temporary connection. Leave the global desktop configuration isolated.
