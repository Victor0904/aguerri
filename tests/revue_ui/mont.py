import sys,glob,os
from PIL import Image, ImageDraw
tag=sys.argv[1]; noms=sys.argv[2].split(','); out=sys.argv[3]
ims=[]
for n in noms:
    f='captures/t_%s_%s.png'%(tag,n)
    if os.path.exists(f): ims.append((n,Image.open(f)))
h=max(i.height for _,i in ims); w=sum(i.width for _,i in ims)+10*len(ims)
M=Image.new('RGB',(w,h+16),(60,60,60)); x=0; d=ImageDraw.Draw(M)
for n,i in ims: M.paste(i,(x,16)); d.text((x+2,2),n,fill=(255,255,0)); x+=i.width+10
M.save('captures/'+out)
