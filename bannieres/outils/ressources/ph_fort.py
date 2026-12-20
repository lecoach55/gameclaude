import json,urllib.request,os,sys
o=urllib.request.build_opener();o.addheaders=[('User-Agent','valdragon-asset-tool/1.0')];urllib.request.install_opener(o)
def files(i): return json.load(urllib.request.urlopen('https://api.polyhaven.com/files/'+i,timeout=60))
out=sys.argv[1]
for mid in (sys.argv[2].split(',') if len(sys.argv)>2 else ['modular_fort_01']):
    f=files(mid)['gltf']['1k']['gltf'];d=os.path.join(out,mid);os.makedirs(d,exist_ok=True)
    urllib.request.urlretrieve(f['url'],os.path.join(d,mid+'.gltf'))
    for rel,v in f['include'].items():
        p=os.path.join(d,rel);os.makedirs(os.path.dirname(p),exist_ok=True);urllib.request.urlretrieve(v['url'],p)
sys.path.insert(0,'/home/claude/gameclaude/outils-communs');import phget
for t in ['roof_slates_02','rocky_terrain_02','aerial_grass_rock']:
    phget.get(t,'1k',('Diffuse','nor_gl'),out)
print(os.listdir(out))
