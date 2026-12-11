# QA: M0 scaffold

Build: install the latest `dev-<sha>` pre-release from GitHub Releases (the `-setup.exe`).

- [x] Run the installer on Windows → it installs without errors and adds MemeForge to the Start menu
- [x] Launch MemeForge from the Start menu → a window titled "MemeForge" opens in under a second, with the MemeForge icon in the taskbar
- [x] Look at the window → a grey working surface fills the window and the status bar at the bottom reads "No image" (since M1; the M0 "WebGL2 ready" text was replaced)
- [x] Resize and maximize the window → the grey surface fills it with no flicker or black areas
- [x] Uninstall from Settings → Apps → MemeForge is removed
