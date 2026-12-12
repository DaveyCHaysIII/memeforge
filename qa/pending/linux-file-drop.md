# QA: Drag-and-drop from the desktop, including Linux  (PR #<number>)

Build: install the latest `dev-<sha>` pre-release from GitHub Releases. Have two photos in a folder.

Tested on: <Windows version, machine, GPU>

- [ ] Drag a photo from Explorer onto the empty canvas → it opens as the canvas, as before
- [ ] Drag a second photo from Explorer onto the canvas → it's placed as a new layer where you let go
- [ ] Drag a photo from Explorer onto the Files panel → it's added to the Files panel
- [ ] In a web browser, drag a link or an image from a page onto MemeForge and let go → nothing happens; MemeForge stays as it was (before, this could replace the whole app with the page)

## Linux (optional)

Doesn't block a release. Leave it unticked if you didn't check Linux; the release notes will
say "not tested".

Tested on: <distro and version, X11 or Wayland, GPU>

- [ ] Run the `.AppImage` and drag a photo from the file manager onto the empty canvas → it opens as the canvas; the app is not replaced by the bare image
- [ ] Drag a second photo onto the canvas → it's placed as a new layer where you let go; while dragging over the canvas, the drop highlight shows
- [ ] Drag a photo onto the Files panel → it's added to the Files panel
- [ ] Drag an entry from the Files panel onto the canvas → it's placed as a layer (dragging inside the app still works)
- [ ] With two layers, drag one above the other in the Layers panel → their order changes
