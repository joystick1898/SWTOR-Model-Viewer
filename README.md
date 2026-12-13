# SWTOR Model Viewer

A free, open-source Windows workbench for viewing **Star Wars: The Old Republic**
models, customizing characters, posing animations, editing equipment and
lightsabers, and exporting textured FBX files for modding.

**[Download the latest Windows release](https://github.com/joystick1898/SWTOR-Model-Viewer/releases/latest)** ·
[User guide](docs/USER-GUIDE.md) ·
[Report a bug](https://github.com/joystick1898/SWTOR-Model-Viewer/issues/new/choose)

<img width="1423" height="933" alt="image" src="https://github.com/user-attachments/assets/c839f572-369b-4c67-9e8d-1d624289e0e3" />

## Windows 1.0.0

[Download the portable viewer](https://github.com/joystick1898/SWTOR-Model-Viewer/releases/download/v1.0.0/SWTOR-Model-Viewer-1.0.0-Windows-x64.zip) · [Checksums and sources](https://github.com/joystick1898/SWTOR-Model-Viewer/releases/tag/v1.0.0) · [Previous releases](https://github.com/joystick1898/SWTOR-Model-Viewer/releases)

Use the arrow keys to compare faces and complexions. Click a blade in the
viewer to adjust its position, rotation, length or width. Press Ctrl+Z to
undo an equipment adjustment.

**Upgrading from 0.2.x?** Extract 1.0.0 into a new folder. It uses separate
settings, so select your game and Resources folders again on first launch.
Keep your saved characters and exports.

## Get started

1. Download the **Windows-x64.zip** from Releases and extract the entire folder.
2. Run **SWTOR Model Viewer.exe**.
3. Select your extracted SWTOR **Resources** folder and installed game folder.
4. Let the first setup build its catalogs, then choose Character Designer,
   NPC Browser, or Asset Browser.

The portable package includes Blender, Python and the GR2 importer. No separate
runtime installation is needed. The executable is unsigned. You supply your own
game installation and extracted resources; no game assets are distributed here.
See [SWTOR Slicers' guides](https://github.com/SWTOR-Slicers/WikiPedia/wiki) for
community extraction and asset workflows.

## What it does

- Browse local models, named NPCs and available animations.
- Customize supported characters, appearance choices and piece colors.
- Add equipment and independent attachments, with viewport transform controls.
- Edit lightsaber blades, crossguards, colors and supported persistent effects.
- Scrub animations and apply supported facial expressions to create a pose.
- Save character presets and export posed FBX with textures and optional bones.
- Export legacy `paths.json` character packages for ZG Tools, with native colors and skeleton metadata.
- Generate companion Unity Built-in materials and preserve their import metadata.

**Version 1.0.0** brings live character customization, viewport blade controls,
faster catalog searches and automatic game update detection.
Read the [release notes](release/RELEASE-NOTES-1.0.0.md).

Download the Windows x64 ZIP and its SHA-256 checksum from Releases.
The companion Sources ZIP provides upstream sources. The Windows ZIP includes
the viewer source snapshot and upstream source links.
See the [changelog](CHANGELOG.md) for history and the
[ZG compatibility guide](docs/ZG-COMPATIBILITY.md) for the existing ZG export workflow.

## Export and update

For the ZG workflow, apply appearance and equipment changes, choose
**Export for ZG Tools**, then select the exported `assets/paths.json` in Blender
using **Character Assembler**. Configure ZG with matching extracted Resources.
The package includes skeleton and known gear-name metadata; recovered dependencies
include a minimal Resources tree and import instructions. Weapons, bone attachments,
saber effects and the selected pose are outside this legacy character handoff.
Conflicting per-piece colors in a shared legacy material are reported before export.
See the [compatibility guide](docs/ZG-COMPATIBILITY.md) for the tested scope.

Keep an exported FBX together with its `.textures` and `.materials` folders and
all companion files. Follow `UNITY_IMPORT.txt` next to the export. Full animation
export and cloth physics are not implemented. Game materials and some effects
are approximations; URP/HDRP and Tabletop Simulator are not fully validated.

To update, close the app and extract the new version into its own folder.
Settings and caches stay in `%APPDATA%/SWTOR Model Viewer Realtime`. Source folders can be
changed in Settings. The app reads game resources and keeps recovered files in
its own cache without modifying the installed game or extraction.

Settings includes storage usage, a generated-data folder picker, **Clear preview
cache**, and a configurable preview/material cache limit (default **2 GiB**).
Previews unused for **14 days** expire by default; least recently used previews
are removed sooner when the limit is reached. Set the limit to **0 GiB** to retain
no previews between requests, or enable clearing previews on exit. Catalogs and
recovered game resources require additional space, and conversions temporarily
need extra working space. Smaller caches mean slower repeat previews. Successful
setup removes obsolete snapshots; completed export intermediates are discarded.
Saved exports and presets are kept. See the [storage guide](docs/USER-GUIDE.md#storage-and-cache).

## Development

Use Windows x64 and Node.js 24. Packaging tools require Node.js 22.12 or newer.

```powershell
npm ci
Copy-Item development.example.json development.local.json
# Configure your runtime, game and resource paths in development.local.json.
npm start
```

Build-time dependencies are Blender 5.2.2, Python 3.14.7 and the SWTOR Slicers GR2
importer 4.2.1. These are bundled for users of the portable release.

```powershell
npm run bundle:windows
```

This creates the Windows ZIP, companion Sources ZIP and checksums, with notices
and credits included automatically. Keep the source download available alongside
the Windows download when sharing a release. Users need only the Windows ZIP to
run the viewer.

See [contributing](CONTRIBUTING.md) for checks that work without game data and
[release build instructions](release/README.md) for packaging and integration tests.
The full test suite uses local game/resource fixtures and is not a game-free CI job.

## AI, credits and license

This application was generated with AI using **OpenAI Codex**, under the direction
of **Joystick1898**. It is a free community project and is not sold or monetized.

Special thanks to **ZeroGravitas and SWTOR Slicers** for their tools and community
work. See [contributors](CONTRIBUTORS.md) and
[third-party notices](THIRD-PARTY-NOTICES.txt) for credits and upstream licenses.

The viewer's original code is licensed under **[GPL-3.0-or-later](LICENSE)**.
Third-party software retains its own authorship and licenses. Star Wars and SWTOR
names and game content belong to their respective rights holders; the software
license does not grant rights to game content. This is an independent community
project and is not an official game product.
