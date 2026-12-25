"""Tanam font lalu potret lembar adegan. argumen: root, lalu tiap lembar 'nama:awal,akhir,n,kolom,skala'"""
import base64, subprocess, sys, os, pathlib
P = os.path.dirname(os.path.abspath(__file__)); root = sys.argv[1]
f = lambda p: base64.b64encode(open(root + '/node_modules/@expo-google-fonts/' + p, 'rb').read()).decode()
s = open(P + '/story_src.html', encoding='utf-8').read()
s = s.replace('__POP__', f('poppins/600SemiBold/Poppins_600SemiBold.ttf')).replace('__DM__', f('dm-sans/600SemiBold/DMSans_600SemiBold.ttf'))
w = lambda n: base64.b64encode(open(P + '/suara-' + n + '.wav', 'rb').read()).decode()
s = s.replace('__SA__', w('pertama')).replace('__SB__', w('cerita'))
out = P + '/cerita-pembuka-kawal.html'; open(out, 'w', encoding='utf-8').write(s)
ps = []
for sheet in sys.argv[2:]:
    name, g = sheet.split(':'); a, b, n, c, z = map(float, g.split(','))
    w, h = int(c * 390 * z), int(-(-n // c) * 700 * z)
    ps.append((name, subprocess.Popen([r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', '--headless=new', '--disable-gpu', '--hide-scrollbars', f'--user-data-dir={P}/edge_{name}', '--virtual-time-budget=3000', '--enable-logging=stderr', f'--window-size={w},{h}', f'--screenshot={P}/{name}.png', pathlib.Path(out).as_uri() + ('#grid2=' if name[0] == 'f' else '#grid=') + g], stderr=subprocess.PIPE)))
for name, p in ps:
    e = p.communicate(timeout=50)[1].decode('utf-8', 'replace'); print(name, [l for l in e.splitlines() if 'CONSOLE' in l][:3])
