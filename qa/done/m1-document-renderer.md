# QA: M1 document, undo and compositor  (PR #3)

Build: install the latest `dev-<sha>` pre-release from GitHub Releases.

- [x] Launch the app → the grey surface shows "Drop images here / or press Ctrl+O to open files", and the status bar reads "No image"
- [x] Press Ctrl+O and pick one JPEG photo → the photo appears centred and fits inside the window, and the status bar shows its size, the zoom % and "1 layer"
- [x] Ctrl+O again, pick a PNG with a transparent background (e.g. a sticker or logo), then double-click it in the Files panel (since M2, Ctrl+O only adds to the Files panel) → it appears centred on top of the photo, its transparent parts show the photo underneath, with no dark or white fringe around the edges
- [x] Undo with Ctrl+Z, then start over with only the transparent PNG → its transparent parts show a grey-and-white checkerboard
- [x] Drag three image files from File Explorer onto the canvas at once → a blue dashed "Drop to add as layers" outline appears while dragging, and all three are added
- [x] Drag a .txt file onto the window together with an image → only the image is added, and the status bar says "Couldn't open: <name>.txt"
- [x] Open a large phone photo (12 MP or more) → it opens within a second or two, and it isn't rotated sideways
- [x] Open a tiny image (e.g. 16×16) first → it is shown at 100% (not blown up), centred _(waived by owner: not tested on dev-f049c71)_
- [x] After a drag of several images, press Ctrl+Z once → all images from that drop are removed together; Ctrl+Y brings them back; Ctrl+Shift+Z also redoes
- [x] Undo until empty → the "Drop images here" hint comes back
- [x] Resize and maximize the window → the image stays centred and re-fits without flicker
- [x] Open a large photo (e.g. 4000×3000) that is shown well below 100% → fine detail (hair, fabric, text) looks smooth, with no shimmering or moiré patterns
- [x] With an image open, put the PC to sleep and wake it (or switch graphics settings) → the image is still shown; if it briefly says "Graphics reset, restoring…" it recovers on its own
- [x] Hold Ctrl+O down for a second → only one file dialog opens; cancel it → no second dialog appears
