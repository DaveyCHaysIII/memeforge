# QA: M3 Scissors tool  (PR #7)

Build: install the latest `dev-<sha>` pre-release from GitHub Releases. Have a photo of a person or a pet, and a second photo to use as a background.

**Drawing a shape**
- [x] Open both photos; double-click the person photo in the Files panel to place it over the background; press **S** → the Scissors button is highlighted, the cursor is a crosshair, and a hint at the bottom of the canvas says what to do
- [x] Click 6–10 points around the person's face → a line joins the points and a dashed line follows the mouse from the last point
- [x] Move the mouse back to the first point → the first point grows and lights up; click it → everything outside the shape disappears and the background shows through; the layer shows ✂ in the Layers panel
- [x] Ctrl+Z → the whole photo is back; Ctrl+Y → the cut-out returns
- [x] Start a new shape with 3 clicks, then press **Enter** → the shape closes. Try again and **double-click** the last point instead → it closes too
- [x] Start a shape, click a few points, press **Backspace** twice → the last two points go away (the layer is not deleted); press **Esc** → the shape is cancelled and the previous cut-out stays as it was
- [x] Hold the mouse button and drag around the face like a lasso, ending near where you started → it closes by itself when you let go, and the edge follows your drawing smoothly
- [x] Mix the two: click a few points, then hold and drag for a curved part, let go, click a few more points, press Enter → one shape with both straight and curved parts
- [x] Hold **Shift** and draw a second shape elsewhere on the photo → that part is kept as well; hold **Alt** and draw a small shape inside the face → it cuts a hole you can see through
- [x] Draw a plain new shape (no Shift or Alt) away from the existing points → it replaces the whole cut-out

**Fixing a cut-out**
- [x] With a cut-out on the layer, drag one of its small square points → the edge follows the mouse live; let go → it stays; Ctrl+Z → it goes back in one step
- [x] Press on an edge between two points and drag → a new point appears there and moves with the mouse
- [x] While dragging a point, press Esc → it jumps back to where it was

**Options in the tool bar**
- [x] Drag the **Feather** slider to about 20 → the cut edge becomes soft; it updates as you drag and doesn't stutter; Ctrl+Z → back to a hard edge in one step
- [x] Tick **Invert** → now the face is hidden and the rest of the photo is kept; untick → back to normal
- [x] Click **Crop to cut-out** → nothing moves on the canvas, but the selection frame (press V to see the handles) now hugs the face instead of the whole photo; Ctrl+Z → the full photo frame is back
- [x] Click **Remove cut-out** → the whole photo is visible again and ✂ disappears from the Layers panel

**With other tools**
- [x] Press **V**, then move, scale and rotate the cut-out layer → the cut stays on the face
- [x] With the Move tool, click a part of the photo that the cut-out hides → it does not select or move the photo (it selects what is underneath)
- [x] With Scissors, click the background layer in the Layers panel, then click on the canvas → the shape is drawn on the background layer, not the person
- [x] Zoom in (mouse wheel) to 400% and place points precisely along an edge; pan with Space-drag while a shape is in progress → the shape stays and you can keep clicking
