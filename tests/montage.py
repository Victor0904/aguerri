"""Planche de contact : python3 tests/montage.py prefixe i0 i1 ... -> captures/_m_<prefixe>.png (scène seulement, recadrée)"""
import sys, os
from PIL import Image
CAP = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'captures')
pre = sys.argv[1]; idx = [int(x) for x in sys.argv[2:]]
box = (0, int(os.environ.get("Y0", 140)), 390, int(os.environ.get("Y1", 580)))
ims = [Image.open(os.path.join(CAP, '%s_%02d.png' % (pre, i))).crop(box) for i in idx]
cols = min(4, len(ims)); rows = (len(ims) + cols - 1) // cols
w, h = ims[0].size
sheet = Image.new('RGB', (w * cols, h * rows))
for n, im in enumerate(ims): sheet.paste(im, ((n % cols) * w, (n // cols) * h))
sheet.save(os.path.join(CAP, '_m_%s.png' % pre))
print(sheet.size)
