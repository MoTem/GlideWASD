# GlideWASD | WASD keyboard scrolling and auto-scroll for Firefox

Keep your left hand on WASD. Hold **S** to scroll through a feed, tap **W** to back up, or press **3** then **S** to read a long article hands-free. Press **Esc** to stop.

![GlideWASD speed sliders and scrolling controls](docs/control.png)

## Install on Firefox desktop 140 or later

Choose one update channel. Both builds use the same add-on ID and scrolling code.

- **[Firefox Add-ons](https://addons.mozilla.org/firefox/addon/glidewasd/)** distributes the listed edition and handles updates through Mozilla.
- **[GitHub Releases](https://github.com/MoTem/GlideWASD/releases/latest)** distributes the Mozilla-signed GitHub edition. Download the .xpi asset, open about:addons and choose **Install Add-on From File** from the gear menu. Firefox checks the GitHub update manifest for this edition.

Allow website access when prompted and reload existing tabs. Pin GlideWASD for quick access. Firefox controls automatic updates in the extension's Details tab. Export your settings before switching editions.

## Controls

| Keys | Action |
| --- | --- |
| W A S D | Up, left, down, right. Press or hold in manual mode. Tap a direction again to stop in auto mode. |
| Z / X | Decrease or increase distance or speed in the current mode |
| 1 / 2 | Top or bottom of the targeted scroll area |
| 3 | Select manual or auto mode |
| Q / E | Send left or right arrow events to compatible galleries |
| Escape | Stop automatic movement |

Default manual distance is 150 px and default automatic speed is 60 px/s. The sliders cover 25–1,000 px and 5–1,200 px/s. Advanced controls add per-site speeds, optional hold acceleration and game protection. Game protection pauses shortcuts during pointer lock or a full-screen canvas. Exclude sites that use their own shortcuts if needed.

Click a key in Shortcuts and press a replacement. Escape cancels, Backspace restores the default. Duplicate assignments are rejected. Mode and preferences are shared, movement is local to the active tab. Wheel movement, focus loss, changing tabs and pointer presses stop auto-scroll. Opening the toolbar popup can also stop it. Use Z/X to adjust speed while moving.

![Remapping keyboard shortcuts](docs/shortcuts.png)

## Typing and Reddit

The toolbar W turns mint with a play symbol during automatic movement. Escape stops it. Focusing an editor also stops motion. Leave the editor to resume shortcuts. While editing on Reddit, ordinary character presses stay inside the editor instead of bubbling to page shortcuts. Modified keys and IME composition remain available. If another extension uses the same keys, disable it or remap the shortcuts.

## Site rules and privacy

The header switch pauses or resumes GlideWASD across all tabs. Select **Block site** on the current page or open **Blocked** to enter a domain or URL. Select **Unblock** to remove an exception.

Paste a URL to block its registrable domain, including subdomains. For example, news.bbc.co.uk adds bbc.co.uk. Select **Only this hostname** to restrict a rule. The local Public Suffix List includes private hosting rules. Paths, credentials and queries are not stored. Localhost and IP rules apply to that host, across ports. An exported backup includes site names and shortcuts.

Storage holds preferences locally. The popup uses website access to identify the current site. Firefox loads the extension on HTTP(S) top-level pages. The extension leaves keyboard handlers detached on blocked sites and while paused. No analytics or keystroke history. Browser UI, protected pages, local files and embedded frames are outside scope. Some sites ignore simulated arrow events.

![Blocking a site by domain or hostname](docs/sites.png)

Read the [privacy policy](PRIVACY.md) and [source audit](AUDIT.md). Screenshots show the actual popup with sample settings in a preview harness.

## Development

Load extension/manifest.json from **Load Temporary Add-on** in about:debugging#/runtime/this-firefox. Temporary installs disappear on restart.

Extract the source archive and open its root directory on Windows with PowerShell 7. Run pwsh ./build.ps1 to produce both packages without dependencies. The script copies the included static domain list as-is. Only manifest formatting and channel metadata are processed. The Node.js tests are optional.

    node tests/check.cjs
    node tests/worker.cjs
    node tests/reddit.cjs
    pwsh ./build.ps1

The script writes unsigned ZIPs and updates.json into dist. Submit the base version as listed and the following patch as self-distributed for Mozilla signing. Publish the signed GitHub XPI and updates.json together on the matching stable release tag. Advance beyond both versions for the next pair.

## License

Original code is [MIT licensed](LICENSE). The bundled domain rules in extension/suffixes.txt come from the [Public Suffix List](https://publicsuffix.org/list/) and remain under [MPL 2.0](https://mozilla.org/MPL/2.0/).
