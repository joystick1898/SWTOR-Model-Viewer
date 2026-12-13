# SWTOR Model Viewer for Windows x64

## What changed in 1.0.0

- Cycle through appearance choices with the arrow keys. Character changes return the preview to rest pose.
- Click an attachment or blade to move or rotate it. Adjust blade length, width and colors live. Ctrl+Z undoes live equipment edits.
- Search equipment by in-game name, filename or global ID. Improved multipart attachments, model availability checks and search performance.
- Refresh catalogs from installed archives and use Blender 5.2.2 LTS with GR2 4.2.1 for conversion.
- Fixed animated Asset Browser previews on Blender 5, including the AT-ST walker.

## Install or upgrade

Download **SWTOR-Model-Viewer-1.0.0-Windows-x64.zip**. Blender, Python and the GR2 importer are bundled. The Sources ZIP is optional for users.

Extract the complete Windows ZIP to a new folder. This build uses a separate
SWTOR Model Viewer Realtime settings folder. Select Resources and your game
installation on first launch. Keep your previous presets and exports.
The app is unsigned. Game data is not included. FBX exports a pose, not an
animation. Some game records lack usable models, names or effects.

## Verify your download

Run the following in PowerShell from your download folder and compare the result with the matching .sha256 file.

```powershell
Get-FileHash .\SWTOR-Model-Viewer-1.0.0-Windows-x64.zip -Algorithm SHA256
```

[User guide](https://github.com/joystick1898/SWTOR-Model-Viewer/blob/v1.0.0/docs/USER-GUIDE.md) · [All releases](https://github.com/joystick1898/SWTOR-Model-Viewer/releases)
