# Privacy review · December 28, 2026

Scope covers the extension scripts, popup, background worker, content scripts, permissions and packaged assets. This is a source review with simulated tests, not an independent certification or live network trace.

| Area | Finding and action |
| --- | --- |
| Permissions | Removed activeTab because the declared HTTP(S) host access already permits site identification. Storage remains necessary for preferences. No history, clipboard, cookies or downloads permissions. |
| Input | Verified shortcut matching, focus guards, modifier handling and composition paths. Reddit's printable-key guard stops bubbling without cancelling insertion. No website form values or key logs are saved. |
| Page isolation | Switched hints to a closed shadow root. The host page can still detect the hint element. |
| Networking | The sole fetch loads the packaged suffix list via runtime.getURL. No analytics, external font loading, remote code or extension-controlled update polling. Firefox handles update checks. |
| Import and export | The importer limits file size and validates settings, keys and domains. Added profile-domain validation and an explicit backup warning. Backups are readable plaintext. |
| Test limits | Tests exercise simulated focus, timing, scrolling, exclusions, toolbar changes and settings. No claim of universal editor compatibility. No live upgrade across signed releases tested. |

A site block is a shortcut preference, not a Firefox permission boundary. Restrict website permissions in Firefox if you need that boundary. The GitHub update manifest is public. Only install signed packages from the intended channel.
