"""Extract English dye item names and UI RGB swatches from the installed game.

Appearance color IDs are ONE-based indexes, not scheme asset IDs. RGB values
are UI swatches, not a complete description of the native material shader.
"""
import json
from build_local_npcs import Builder
from runtime_paths import DATA


def swatch(row, secondary=False):
    if row.get('4611686298195974007' if secondary else '4611686298195974006'):
        return None
    color = row.get('4611686298195974005' if secondary else '4611686298195974004', {})
    return '#' + ''.join(f'{round(max(0, min(1, color.get(str(k), 0))) * 255):02X}' for k in range(3775000026, 3775000029))


def build():
    b = Builder()
    rows = b.node(b.g.names['itmAppearanceColorsPrototype'])['4611686348119567000']
    items, unresolved = {}, []
    for ref, ident in b.g.names.items():
        if not ref.startswith('itm.'):
            continue
        d = b.node(ident)
        index = d.get('4611686298240174001')
        if not isinstance(index, int) or not 1 <= index <= len(rows):
            continue
        row = rows[index - 1]
        scheme = b.assets.get(row.get('4611686298203904005'))
        if scheme is None or 'dye' not in scheme.findtext('ArtName', '').lower():
            continue
        name = b.name(d)
        if not name:
            unresolved.append(ref)
            continue
        # Crystals can reuse an appearance-color row; they are not armor dyes.
        if 'dye module' not in name.lower():
            continue
        key = (index, name)
        entry = items.setdefault(key, dict(id=f'{index}:{name}', name=name, colorId=index,
            primary=swatch(row), secondary=swatch(row, True),
            scheme=scheme.findtext('ArtName'), references=[]))
        entry['references'].append(ref)
    result = dict(version=1, source='Installed game: English STB + itmAppearanceColorsPrototype',
                  items=sorted(items.values(), key=lambda r: r['name']), unresolved=unresolved)
    if not result['items']:
        raise ValueError('No named dye colors found in the selected game data')
    target = DATA / 'dyes/catalog.json'
    target.parent.mkdir(parents=True, exist_ok=True)
    temporary = target.with_suffix('.tmp')
    temporary.write_text(json.dumps(result, indent=2), encoding='utf-8')
    temporary.replace(target)
    print(json.dumps(dict(dyes=len(items), unresolved=len(unresolved))))


if __name__ == '__main__':
    build()
