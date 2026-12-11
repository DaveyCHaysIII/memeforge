# QA: Scissors shows the hidden part while editing  (issue #8)

Build: install the latest `dev-<sha>` pre-release from GitHub Releases. Have a photo of a person or a pet, and a second photo to use as a background.

- [ ] Place the person photo over the background, press **S** and cut out the face → while Scissors is still active, the rest of the person photo shows faintly (about 30%) over the background, and the face is at full strength
- [ ] Press **V** → the faint part disappears and only the cut-out face shows; press **S** again → it comes back
- [ ] With Scissors active, hold **Shift** and draw a second shape around a part you can only see faintly (e.g. a shoulder) → after closing it, that part shows at full strength
- [ ] Hold **Alt** and draw a small shape inside the face → the hole shows the photo faintly while Scissors is active, and you see straight through to the background after pressing **V**
- [ ] Tick **Invert** → now the face shows faintly and the rest at full strength; untick → back to normal
- [ ] With Scissors active, click the background layer in the Layers panel → the faint part of the person photo disappears; click the person layer again → it comes back
- [ ] Drag the **Feather** slider while Scissors is active → the soft edge still shows clearly between the faint and full-strength parts
