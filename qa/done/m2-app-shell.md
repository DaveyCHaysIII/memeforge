# QA: M2 layout, zoom/pan and Move/Transform tool  (PR #5)

Build: install the latest `dev-<sha>` pre-release from GitHub Releases. Have a photo and a PNG sticker (transparent background) ready.

**Layout**
- [x] Launch → a tool bar across the top (Move, Scissors, Brush, Eraser, Text, Crop, Eyedropper), Files panel on the left, Layers panel on the right, the canvas in the middle, a status bar at the bottom
- [x] Hover over Brush → the tooltip says it's coming in M3b; click it → the status bar says "Brush arrives in M3b" and the current tool stays selected
- [x] Drag the thin dividers next to each side panel → the panels get wider and narrower; close and reopen the app → the widths are remembered
- [x] Click the canvas, then press Tab → both side panels disappear and the canvas fills the window; Tab again → they come back

**Files panel**
- [x] Ctrl+O and pick a photo and the sticker → both appear in the Files panel with thumbnails; the photo becomes the canvas, the sticker is not placed yet
- [x] Double-click the sticker in the Files panel → it is placed in the centre and selected (handles around it); double-click it again → a second copy is placed
- [x] Drag the sticker from the Files panel onto a corner of the canvas → it is placed where you let go
- [x] Drag an image from File Explorer onto the canvas → it is added to the Files panel and placed where you let go
- [x] Drag an image from File Explorer onto the Files panel → it is only added to the panel

**Zoom and pan**
- [x] Scroll the mouse wheel over the sticker → zooms in and out around the mouse pointer (the spot under the pointer stays put); it feels smooth, not jumpy
- [x] On a laptop trackpad, pinch and two-finger scroll → zooms smoothly at a sensible speed _(waived by owner: no trackpad to test on)_
- [x] Zoom far in → pixels look crisp and square, not blurry; zoom far out → the status bar stops at 5%, far in at 3200%
- [x] Hold Space and drag, and drag with the middle mouse button → the canvas pans; the cursor shows a hand
- [x] Ctrl+0 / the "Fit" button → the whole image fits the window; Ctrl+1 / "100%" → actual size

**Move / Transform**
- [x] Click the sticker → it is selected; drag it → it moves smoothly with the mouse; Ctrl+Z → it jumps back in one step
- [x] Click the photo outside the sticker → the photo gets selected instead; click the grey area outside the image → nothing is selected
- [x] Drag a corner handle → the sticker resizes from the opposite corner; hold Shift while dragging → it keeps its proportions
- [x] Drag a side handle → it stretches in one direction only
- [x] Drag the round handle above the sticker → it rotates; with Shift → it snaps in 15° steps; the angle shows under Properties
- [x] Press the arrow keys → the sticker moves 1 px per press, 10 px with Shift; Ctrl+Z undoes the whole run of presses at once
- [x] The flip buttons in the top right mirror the sticker; the reset button restores its original size and rotation
- [x] Start dragging the sticker and press Esc before letting go → it snaps back

**Layers panel**
- [x] The topmost layer is listed first; click the eye → the layer hides and shows
- [x] Double-click a layer name, type a new name, Enter → renamed; while typing, letters and Delete don't trigger tools or delete the layer
- [x] Drag a layer row above or below another → the stacking order on the canvas changes
- [x] Duplicate button / Ctrl+J → a copy appears above and slightly offset; Delete button / Delete key → the selected layer is removed
- [x] Drag the Opacity slider → the layer fades live; change Blend to Multiply → the layer darkens what's under it, and a "multiply" badge shows; then Ctrl+Z → undoes the blend change, even while the dropdown still has focus
