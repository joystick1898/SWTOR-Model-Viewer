"""Scan extracted, cached and archived equipment without changing game data."""
import json, math, os, struct
from pathlib import Path
from collections import Counter
from local_tor import Archives

project=Path(__file__).resolve().parents[1]
config=json.loads((project/'development.local.json').read_text())
data=Path(os.getenv('SWTOR_DATA',project/'output'))
root=Path(os.getenv('SWTOR_RESOURCES',config['resources']))
archive=Archives(Path(os.getenv('SWTOR_GAME',config['game']))/'Assets')
catalog=json.loads((data/'equipment/catalog.json').read_text(encoding='utf8'))
cache={}
def inspect(path):
    for folder in [root,data/'npc-resources']:
        if (folder/path).is_file():
            b=(folder/path).read_bytes()
            break
    else:
        try:b=archive.read(path)
        except FileNotFoundError:return {'error':'missing'}
    magic,v=struct.unpack_from('<II',b)
    meshes,materials,_,count=struct.unpack_from('<4H',b,24)
    if magic!=1113014599 or not meshes:return {'error':'invalid or empty mesh'}
    wide=v==5
    ptr='<Q' if wide else '<I'
    off=struct.unpack_from(ptr,b,112 if wide else 100)[0]
    sockets=[]
    for i in range(count):
        p=off+i*(80 if wide else 72)
        n=struct.unpack_from(ptr,b,p)[0]
        name=b[n:b.index(0,n)].decode('ascii')
        matrix=struct.unpack_from('<16f',b,p+(16 if wide else 8))
        if not all(map(math.isfinite,matrix)):return {'error':'invalid socket'}
        sockets.append(name)
    return dict(meshes=meshes,materials=materials,sockets=sockets)
def check(path):
    if path not in cache:
        try:cache[path]=inspect(path)
        except Exception as e:cache[path]={'error':str(e)}
    return cache[path]
issues=[]
counts=Counter()
for item in catalog['items']:
    armor=item['kind']=='armor'
    for body in ('bma bmn bms bmf bfa bfn bfs bfb'.split() if armor else ['rigid']):
        counts['variants']+=1
        for i,template in enumerate(item['models']):
            path=template.replace('[bt]',body).replace('[gen]','f' if body.startswith('bf') else 'm')
            info=check(path)
            if info.get('error')=='missing' and '/head/model/face_' in path:
                info=check(path.replace('/head/model/','/face/model/'))
            reason=info.get('error')
            if reason=='missing':reason='missing attachment' if i else 'missing base'
            if not armor and not reason:
                saber=item['category'] in ('saber','dualsaber')
                emitters=[s for s in info['sockets'] if s.startswith('fx_saber')]
                if emitters and not saber:reason='unexpected saber sockets'
                if saber and not emitters:reason='no saber sockets'
            if reason:
                counts[reason]+=1
                issues.append(dict(id=item['id'],body=body,path=path,reason=reason))
counts.update(items=len(catalog['items']),files=len(cache),multipart=sum(x.get('meshes',0)>1 or x.get('materials',0)>1 for x in cache.values()))
report=data/'catalog-scan.json'
report.parent.mkdir(exist_ok=True)
report.write_text(json.dumps(dict(counts=counts,issues=issues,models=cache)),encoding='utf8')
print(counts)
