from contraste import lum, cr
import re
from base import *
with sync_playwright() as pw:
    nav,page,err=debut(pw)
    q=page.evaluate("Object.values(AG.objets.QUALITES).map(q=>[q.nom,q.couleur])"); print(q)
    for fond,nom in [((227,204,160),'parchemin'),((200,175,130),'parchemin foncé'),((60,40,28),'bois sombre')]:
        for n,c in q:
            m=re.findall(r'[0-9a-fA-F]{2}',c.lstrip('#')) if c.startswith('#') else None
            col=tuple(int(x,16) for x in m[:3]) if m else None
            print(nom,n,c,'%.2f'%cr(col,fond))
    nav.close()
