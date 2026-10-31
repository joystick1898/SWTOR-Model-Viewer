# SWTOR Model Viewer 0.2.6 — Native dyes and NPC animation pages

## Download and update

Download **SWTOR-Model-Viewer-0.2.6-Windows-x64.zip**, extract the entire folder,
and run **SWTOR Model Viewer.exe**. Close the previous viewer before updating;
extract this release into its own folder. Existing settings and presets remain
usable. Blender, Python and the GR2 importer are bundled. Supply your own SWTOR
installation and extracted Resources. The portable executable is unsigned.

The Windows ZIP and its SHA-256 checksum are the initial release assets. The
separate **0.2.6 Sources ZIP will follow later**. The Windows package retains its
embedded viewer source snapshot, GR2 Python source, upstream notices and source
links in SOURCE-CODE.txt.

## What's changed

- **Native Dye slot picker:** open a piece's Primary/Secondary color menu,
  expand **Dye slot**, search installed in-game dye names, and select a dye.
  Both-channel dyes update both wheel colors; single-channel dyes preserve the
  other channel and its fine-tuning. Commit with **Apply appearance** or
  **Apply equipment**. Manual wheel and hex editing remain available.
- **NPC animation pagination:** NPC Browser now uses the same resizable,
  scrollable animation grid as Character Designer, with 100 clips per page,
  Previous/Next buttons, and range/page counts. Search returns to page one
  without changing playback. Rest pose remains available; unsupported clips
  remain disabled. Selecting another NPC resets the page.
- **Windows Blender startup fix:** preview and export workers use the standard
  memory allocator to avoid the `Failed to replace function free in module
  ucrtbase.dll` startup failure. This setting applies only to worker processes.

## Behavior and limits

Dye names and swatches come from the user's installed game; the catalog is built
on first use. Swatches are approximate color targets, not full native shader
settings: metallic finishes are not applied. Presets store resulting colors,
not a separate dye-item identity. An affected channel's native fine-tuning is
cleared just as with a manual wheel edit. Catalog contents depend on game data.

FBX exports the selected pose, not an entire animation. Existing equipment
availability and ZG compatibility limits still apply. No game assets are shipped.

See the [user guide](https://github.com/joystick1898/SWTOR-Model-Viewer/blob/main/docs/USER-GUIDE.md)
and [changelog](https://github.com/joystick1898/SWTOR-Model-Viewer/blob/main/CHANGELOG.md).
