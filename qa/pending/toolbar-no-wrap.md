# QA: Tool bar fits on one line at any window width  (issue #12)

Build: install the latest `dev-<sha>` pre-release from GitHub Releases. Have any photo ready and open it.

- [ ] Launch MemeForge at its default size (or maximize it) and press **S** → the tool bar shows the tool names next to their icons, and "Crop to cut-out" and "Remove cut-out" each sit on one line
- [ ] Make the window a bit narrower than its default size, about 1100 px wide (a little more than half of a 1920 px screen), with Scissors still active → the tool buttons become icons only, and every Scissors option ("Feather", "Invert", "Crop to cut-out", "Remove cut-out") is fully visible on one line, nothing cut off at the top or right
- [ ] Press **Tab** until a Scissors option (e.g. "Crop to cut-out") has keyboard focus → its focus ring is fully visible, not cut off at the top or bottom
- [ ] Hover over each icon-only tool button → its tooltip still says the tool's name and key (e.g. "Scissors (S)")
- [ ] Shrink the window to its smallest width → the "MemeForge" name at the left disappears, the Feather slider gets shorter, and every option is still fully visible
- [ ] At the smallest width, press **V** and click the photo → the Move options (the layer name, flip and reset buttons) fit on one line too
- [ ] Widen the window back to full size → the tool names and the "MemeForge" name come back
