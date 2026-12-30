# Set up Android XR tools for Codex

## Check the machine

For agent work, install `manage-skills` and the [required skills](../AGENTS.md#required-skills) as personal skills once per environment. See the [skill catalogue](https://github.com/zenflow/skills#readme) for sources and installation instructions.

Check the tools you need from the shell Codex uses. Configure only missing tools, once per user.

| Task | Check | Expected result |
| --- | --- | --- |
| Run tests and serve the preview | `node --version` and `python3 --version` | Current Node.js and Python 3. On Windows, use `python` if it reports Python 3. |
| Look up docs or inspect desktop Chrome | `codex mcp list` | `google-developer-knowledge` and `chrome-devtools` enabled. [Check both live](#verify-in-a-new-session). |
| Use Android skills | `codex plugin list` | `android-skills@android-skills` installed and enabled. |
| Manage the SDK or an emulator | `android info` and `android emulator list` | The intended SDK path and, if configured, the XR virtual device. |
| Test on glasses | `adb devices -l` | The intended device has state `device`. If `unauthorized`, approve USB debugging on the glasses. |

Node.js, Python 3 and a browser are enough for [desktop verification](../AGENTS.md#verification). The `codex` commands use the [Codex CLI](https://developers.openai.com/codex/cli/).

## Android tools

- For [USB testing](#android-chrome), install [SDK Platform Tools](https://developer.android.com/tools/releases/platform-tools) and put the directory containing `adb` on your user `PATH`.
- For SDK management, install [Android CLI](https://developer.android.com/tools/agents/android-cli/download). If Windows exposes only `android-cli.exe`, substitute it for `android`. Check [`ANDROID_HOME`](https://developer.android.com/tools/variables) if `android info` points to the wrong SDK.
- For emulation, follow Google's [XR virtual device setup](https://developer.android.com/develop/xr/jetpack-xr-sdk/run/create-avds/xr-headsets-glasses). Boot the virtual device to verify the image works. Report emulator results separately from physical tests.

Install [Google's Android Skills](https://github.com/android/skills) with the commands below. Skip the first if `codex plugin marketplace list` already includes `android-skills`.

```sh
codex plugin marketplace add android/skills
codex plugin add android-skills@android-skills
```

## Codex MCP servers

Add missing entries to the [Codex user configuration](https://developers.openai.com/codex/mcp/) at `~/.codex/config.toml`. Preserve working configurations. The [Chrome DevTools server](https://github.com/ChromeDevTools/chrome-devtools-mcp) needs Chrome, Node.js and npm. Allow time for `npx` to download the pinned package on first use.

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

Restart Codex after changing the environment or configuration. In a new session, verify each tool you enabled.

1. Use `google-developer-knowledge` to search for `WebXR Android XR` with `search_documents`, then read the [WebXR guide](https://developer.android.com/develop/xr/web) with `get_documents`. These calls work even when Codex shows “Not logged in”.
2. Start the [local server](../README.md#run-locally) and use `chrome-devtools` to open the preview. Confirm the title is **WebXR Playground · Cube Toss** and check the console. Run the [browser checks](../AGENTS.md#verification).
3. For Android work, confirm the `android-cli` skill is available and repeat the relevant device checks above from Codex. If a command only works in an external terminal, compare its executable path and SDK location with those visible to Codex.

## Android Chrome

For a USB preview, start the [local server](../README.md#run-locally). In a second terminal, replace `SERIAL` with the glasses' serial from `adb devices -l`. The first port is on the device. Set the second to the port serving this checkout.

```sh
adb -s SERIAL reverse --no-rebind tcp:8000 tcp:8000
```

Open [the preview](http://localhost:8000/dist/) in Chrome on the glasses. If you created the mapping, remove it afterwards with `adb -s SERIAL reverse --remove tcp:8000`.

[Inspecting Android Chrome through MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/debugging-android.md) is a separate, experimental step. It exposes the connected browser's data and controls. Use a dedicated test browser and a temporary connection. Leave the global desktop configuration isolated.
