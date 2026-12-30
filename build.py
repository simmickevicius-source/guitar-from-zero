"""Builds index.html from src/. Run: python3 build.py"""
import re,datetime,pathlib
R=pathlib.Path(__file__).parent;s=(R/'src/app.html').read_text()
U={'latin':'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD','latin-ext':'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20AB,U+20AD-20C0'}
ff=''.join(f"@font-face{{font-family:{n};font-weight:{w};font-display:swap;src:url(fonts/{n.lower()}-{u}-{w}-normal.woff2) format('woff2');unicode-range:{r}}}" for n,ws in(('Rubik',(400,500,700)),('Shrikhand',(400,))) for w in ws for u,r in U.items())
s,n=re.subn(r'<link rel="stylesheet" href="https://fonts[^>]*>','',s);assert n==1
s,n=re.subn(r'<meta name="claude:search"[^>]*>','<meta name="description" content="Step-by-step guitar lessons, songs and a tuner for a short-scale electric guitar."><meta name="robots" content="noindex"><meta name="theme-color" content="#d93a24"><link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icons/icon-192.png"><link rel="apple-touch-icon" href="icons/icon-192.png">',s);assert n==1
v=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M')+' UTC'
s=s.replace('<style>',f"<style>{ff}",1)
s=s.replace('</body>','<style>'+(R/'src/extra.css').read_text()+'</style><script>'+(R/'src/extra.js').read_text().replace('__VERSION__',v)+'</script></body>')
# the app has its own tuner, so say so
a='<li>Easiest of all is your ET-40 clip tuner in mode C. The Tune page has the steps.</li>';assert a in s
s=s.replace(a,'<li>Easiest of all: press Start tuner on the Tune page. The app listens and tells you to tighten or loosen. Your ET-40 clip tuner in mode C works too, and is better in a noisy room.</li>')
a='A number is the fret, and 0 means open, with no finger pressed.</li>';assert a in s
s=s.replace(a,a+'<li>Press <b>Wait for me</b> under the tab. The app listens and moves on only when you play the right note, so you can go as slowly as you like.</li>')
(R/'index.html').write_text(s);print(v,len(s))
