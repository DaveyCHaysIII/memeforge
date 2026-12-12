# QA: Linux builds and optional Linux QA  (PR #<number>)

Build: the first `dev-<sha>` pre-release published after this PR merges.

Tested on: <Windows version, machine, GPU>

- [ ] Open the newest dev build on the GitHub Releases page → it lists four files: a `.exe`, a `.msi`, a `.AppImage` and a `.deb`; the notes say Windows QA is required and Linux QA is optional
- [ ] Install the `.exe` on Windows and start MemeForge → it opens as before; open an image and it shows on the canvas
- [ ] Open `qa/TEMPLATE.md` on the dev branch → it has a `Tested on:` line and a `## Linux (optional)` section

## Linux (optional)

Doesn't block a release. Leave it unticked if you didn't check Linux; the release notes will
say "not tested".

Tested on: <distro and version, X11 or Wayland, GPU>

- [ ] Download the `.AppImage`, run `chmod +x` on it, then run it → the MemeForge window opens
- [ ] Open an image (Ctrl+O or drag it in from the file manager) → it shows on the canvas; zoom with the wheel and cut part out with the Scissors (S) → both work as on Windows
- [ ] Install the `.deb` with `sudo apt install ./MemeForge_*.deb` → MemeForge appears in the app menu and opens from there
