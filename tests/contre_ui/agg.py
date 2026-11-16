import json,glob,sys,collections
files=glob.glob('mes_*_*_*_*.json')
data=[]
for f in files:
    if 'chambre_tour' in f: continue
    data+=json.load(open(f))
print(len(data),'mesures')
def grp(key, filt=lambda x:True, fmt=None):
    g=collections.OrderedDict()
    for d in data:
        for it in d[key]:
            if not filt(it): continue
            k=fmt(it)
            g.setdefault(k,set()).add('%s/%d/%s'%(d['etat'],d['w'],d['scene'].rstrip('+')))
    return g
which=sys.argv[1]
if which=='cibles':
    g=grp('petites',lambda x:not x.get('terme'),lambda x:(x['t'],x['w'],x['h']))
    for k,v in sorted(g.items(),key=lambda kv:-len(kv[1])): print(k,len(v),sorted(v)[:3])
elif which=='termes':
    g=grp('petites',lambda x:x.get('terme'),lambda x:(x['h']))
    for k,v in g.items(): print(k,len(v))
elif which=='texte':
    g=grp('texte',lambda x:True,lambda x:(x['t'][:28],x['fs'],x['cls']))
    for k,v in sorted(g.items(),key=lambda kv:-len(kv[1]))[:50]: print(k,len(v),sorted(v)[:2])
elif which=='contraste':
    g=grp('contraste',lambda x:True,lambda x:(x['t'][:26],x['cr'],x['fg'],x['bg']))
    for k,v in sorted(g.items(),key=lambda kv:kv[0][1])[:70]: print(k,len(v),sorted(v)[:2])
elif which=='tronque':
    g=grp('tronque',lambda x:True,lambda x:(x['t'][:34],x['sw'],x['cw']))
    for k,v in g.items(): print(k,sorted(v)[:3])
elif which=='debord':
    g=grp('debord',lambda x:True,lambda x:(x['t'][:40],x.get('l'),x.get('r')))
    for k,v in g.items(): print(k,sorted(v)[:3])
elif which=='couvert':
    g=grp('couvert',lambda x:True,lambda x:(x['t'],x['par']))
    for k,v in g.items(): print(k,sorted(v)[:3])
elif which=='haut':
    for d in sorted(data,key=lambda d:-d['haut'])[:40]:
        if d['scene'].endswith('+'): print(d['etat'],d['w'],d['scene'],d['haut'],'x%.1f'%(d['haut']/d['hautFenetre']))
elif which=='hautg':
    for d in data:
        if d['scene'].endswith('+'): print(d['etat'],d['w'],d['scene'],d['haut'])
