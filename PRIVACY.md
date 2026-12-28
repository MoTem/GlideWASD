# GlideWASD privacy policy

Effective December 28, 2026 · [Contact the maintainer](https://github.com/MoTem/GlideWASD/issues)

GlideWASD does not send your keystrokes, browsing activity, site preferences or page content to the developer or an analytics service. There are no accounts, ads, tracking pixels or remote scripts.

## What happens on your device

- **Website access.** Firefox grants access to regular HTTP and HTTPS pages so shortcuts can work without opening the popup first. The extension checks the hostname, focus and scrollable elements locally. It reads the active page address to display the site in the popup. It does not keep a browsing history.
- **Keyboard input.** GlideWASD checks key events to match shortcuts. It does not record what you type or read the values of website forms. On Reddit it also checks printable key events in editors to stop them from reaching page shortcuts. In supported galleries Q/E send a simulated arrow key to the page.
- **Local storage.** Firefox stores settings, shortcut assignments, blocklist domains and site-specific speeds in your profile. Adding an address saves a domain or hostname. The domain rules are bundled locally. Pausing the extension or blocking a site disables its scrolling handlers but does not revoke Firefox's access permission.
- **On-page hints.** A site may observe scrolling, synthetic arrow events or the presence of a hint. Turn off hints in Controls if you prefer.
- **Backups.** Export creates a local JSON file containing settings and site names. Anyone with that file can read them. Import only backups you trust.

Use **Settings & backup → Reset all** to reset stored preferences. Delete exported files separately. Firefox handles extension downloads and update requests through Mozilla or GitHub according to the installed build. Those services receive normal network request information. GlideWASD does not add tracking identifiers to update URLs.
