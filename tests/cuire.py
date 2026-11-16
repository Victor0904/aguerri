"""Recopie dans src/competences.js les valeurs réglées par tests/accorder.js (/tmp/fx.json)."""
import json, re, os
ICI = os.path.dirname(os.path.abspath(__file__)); P = os.path.join(ICI, '..', 'src', 'competences.js')
fx = json.load(open('/tmp/fx.json', encoding='utf-8'))
def js(v):
    if isinstance(v, dict): return '{ ' + ', '.join(k + ': ' + js(x) for k, x in v.items()) + ' }'
    if isinstance(v, str): return "'" + v + "'"
    if isinstance(v, bool): return 'true' if v else 'false'
    if isinstance(v, float):
        s = ('%.3f' % v).rstrip('0').rstrip('.'); return s
    return str(v)
s = open(P, encoding='utf-8').read(); n = 0
def rempl(m):
    global n
    ident = m.group(2); d = fx.get(ident)
    if not d: return m.group(0)
    n += 1
    return m.group(1) + js(d['mana']) + ', ' + js(d['recharge']) + ', ' + js(d['fx']) + ')'
s = re.sub(r"(def\('\w+', \d, '(\w+)', (?:'(?:[^'\\]|\\.)*'), '\w+', '\w+', )[\d.]+, [\d.]+, \{.*\}\)", rempl, s)
open(P, 'w', encoding='utf-8').write(s); print(n, 'compétences recopiées')
