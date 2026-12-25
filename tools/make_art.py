"""Draws the Apne Games logo, favicon, hero and game thumbnails as SVG.
Usage: python3 make_art.py <BricolageGrotesque-800.ttf> <output dir>   (developer tool, not part of the site ZIP)"""
import sys, os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
F = TTFont(sys.argv[1]); OUT = sys.argv[2]
GS, CM, HM = F.getGlyphSet(), F.getBestCmap(), F['hmtx']
CAP = F['OS/2'].sCapHeight or 620

def text(s, x, y, size, fill, extra=''):
    """Text as a path, centred on x,y. size = cap height."""
    k = size / CAP; w = sum(HM[CM[ord(c)]][0] for c in s) * k
    pen = SVGPathPen(GS, ntos=lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')); cx = x - w / 2
    for c in s:
        g = CM[ord(c)]; GS[g].draw(TransformPen(pen, (k, 0, 0, -k, cx, y + size / 2))); cx += HM[g][0] * k
    return f'<path fill="{fill}" {extra}d="{pen.getCommands()}"/>'

def g(body, x=0, y=0, s=1, r=0): return f'<g transform="translate({x} {y}) rotate({r}) scale({s})">{body}</g>'
SUIT = {
 'h': '<path d="M0 44C-62 2-54-42-26-42-10-42 0-31 0-20 0-31 10-42 26-42 54-42 62 2 0 44Z"/>',
 's': '<path d="M0-48C10-26 47-8 47 16 47 37 18 41 6 25 8 36 14 43 21 47H-21C-14 43-8 36-6 25-18 41-47 37-47 16-47-8-10-26 0-48Z"/>',
 'd': '<path d="M0-48C10-28 22-12 37 0 22 12 10 28 0 48-10 28-22 12-37 0-22-12-10-28 0-48Z"/>',
 'c': '<path d="M-7 20C-20 40-48 30-46 8-44-10-26-16-16-8-30-26-20-48 0-48S30-26 16-8C26-16 44-10 46 8 48 30 20 40 7 20 8 34 14 42 21 47H-21C-14 42-8 34-7 20Z"/>'}
def suit(k, x, y, s, fill): return f'<g fill="{fill}">{g(SUIT[k], x, y, s)}</g>'
RED, INK = '#e62e4d', '#1b1646'
def card(rank, k, x, y, s=1, r=0):
    c = RED if k in 'hd' else INK
    b = '<rect x="-72" y="-96" width="150" height="206" rx="17" fill="#0a0630" opacity=".28"/><rect x="-75" y="-105" width="150" height="210" rx="17" fill="#fff"/><path d="M75-10V88A17 17 0 0 1 58 105H-58A17 17 0 0 1-75 88V70Q30 70 75-10Z" fill="#e4e2f5"/>'
    b += text(rank, -48, -76, 30, c) + suit(k, -48, -38, .3, c) + suit(k, 12, 26, .92, c)
    return g(b, x, y, s, r)
def pawn(x, y, s, col, dark, hi='#fff'):
    b = f'<ellipse cx="12" cy="56" rx="50" ry="13" fill="#0a0630" opacity=".28"/><path d="M-37 46C-36 24-15 8-12-20H12C15 8 36 24 37 46 37 66-37 66-37 46Z" fill="{col}"/><path d="M4-20H12C15 8 36 24 37 46 37 57 18 61 2 61 20 40 12 6 4-20Z" fill="{dark}"/><ellipse cy="-19" rx="19" ry="6" fill="{dark}"/><circle cy="-42" r="25" fill="{col}"/><path d="M12-64A25 25 0 0 1-8-18.300 30 30 0 0 0 12-64Z" fill="{dark}"/><ellipse cx="-9" cy="-51" rx="7" ry="5" fill="{hi}" opacity=".85" transform="rotate(-30 -9 -51)"/>'
    return g(b, x, y, s)
PIP = {1: [(0,0)], 2: [(-1,-1),(1,1)], 3: [(-1,-1),(0,0),(1,1)], 5: [(-1,-1),(1,-1),(0,0),(-1,1),(1,1)], 6: [(-1,-1),(-1,0),(-1,1),(1,-1),(1,0),(1,1)]}
def die(x, y, s, faces=(5,3,6), cols=('#fff','#e3e0f6','#c3bee6')):
    b = '<ellipse cx="14" cy="50" rx="66" ry="24" fill="#0a0630" opacity=".25"/>'
    for n, m, c in zip(faces, ('.866 .5 -.866 .5 0 -50', '.866 .5 0 1 -43.300 0', '.866 -.5 0 1 43.300 0'), cols):
        m = {0:'.866 .5 -.866 .5 0 -25', 1:'.866 .5 0 1 -21.650 12.500', 2:'.866 -.5 0 1 21.650 12.500'}[('#fff','#e3e0f6','#c3bee6').index(c)]
        b += f'<g transform="matrix({m})"><rect x="-25.300" y="-25.300" width="50.600" height="50.600" rx="5" fill="{c}"/>' + ''.join(f'<circle cx="{px*13}" cy="{py*13}" r="5" fill="{RED if n == 1 else INK}"/>' for px, py in PIP[n]) + '</g>'
    return g(b, x, y, s)
def knight(x, y, s, col, dark, eye=INK, flip=1):
    b = f'<ellipse cx="125" cy="246" rx="104" ry="16" fill="#0a0630" opacity=".28"/><path d="M58 204C58 164 94 146 97 112 84 122 74 122 62 134 50 146 30 144 23 130 17 116 24 104 34 92 45 78 46 60 62 46 65 32 65 18 71 6 85 12 93 21 99 30 154 34 186 82 181 142 180 168 173 188 171 204Z" fill="{col}"/><path d="M99 30C154 34 186 82 181 142 180 168 173 188 171 204H132C158 160 160 78 99 30Z" fill="{dark}"/><path d="M126 58L148 52M144 88L168 82M152 120L178 118M149 152L176 154" stroke="{col}" stroke-width="7" stroke-linecap="round"/><circle cx="79" cy="68" r="7.500" fill="{eye}"/><path d="M30 122Q38 126 44 119" stroke="{eye}" stroke-width="5" stroke-linecap="round" fill="none"/><rect x="42" y="198" width="146" height="22" rx="11" fill="{col}"/><path d="M130 198H177A11 11 0 0 1 177 220H120Z" fill="{dark}"/><path d="M28 246C28 224 40 218 56 218H174C190 218 202 224 202 246 202 254 28 254 28 246Z" fill="{col}"/><path d="M130 218H174C190 218 202 224 202 246 202 251 160 252 112 252 126 242 132 230 130 218Z" fill="{dark}"/>'
    return f'<g transform="translate({x} {y}) scale({s*flip} {s})">{b}</g>'
def tile(t, x, y, w, col, dark, ink='#fff', h=None, r=0, d=14):
    return g(f'<rect x="{-w/2}" y="{-w/2+d}" width="{w}" height="{w}" rx="{w*.16}" fill="{dark}"/><rect x="{-w/2}" y="{-w/2}" width="{w}" height="{w}" rx="{w*.16}" fill="{col}"/>' + (text(t, 0, 0, h or w*.4, ink) if t else ''), x, y, 1, r)
def out(name, body, w=400, h=400, bg=None, extra=''):
    p = os.path.join(OUT, name); os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{extra}' + (f'<path fill="{bg}" d="M0 0H{w}V{h}H0Z"/>' if bg else '') + body.replace('.300', '.3').replace('.500', '.5').replace('.650', '.65') + '</svg>')

def thumb(name, body, css, **k):
    """thumb.svg is still. play.svg is the same picture with a small loop, loaded only when a mouse rests on the card."""
    out(f'thumbs/{name}.svg', body, **k)
    out(f'thumbs/{name}-play.svg', body, extra='<style>.a,.b,.n{transform-box:fill-box;transform-origin:50% 50%}' + css + '@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>', **k)
def cls(c, body, st=''): return f'<g class="{c}"' + (f' style="{st}"' if st else '') + f'>{body}</g>'
def back(x, y, s, r): return g('<rect x="-75" y="-105" width="150" height="210" rx="17" fill="#fff"/><rect x="-64" y="-94" width="128" height="188" rx="11" fill="#c7363b"/><path d="M0-52L34 0 0 52-34 0Z" fill="#ffb52e"/>', x, y, s, r)
# --- thumbnails ---
rays = lambda c, o=1: f'<circle cx="200" cy="215" r="165" fill="{c}" opacity="{o}"/>'
thumb('solitaire', rays('#ff6b74') + '<path d="M0 330Q200 270 400 330V400H0Z" fill="#b81c47"/>' + card('Q','d',118,232,1.18,-19) + card('K','s',205,205,1.18,-2) + cls('b', back(292,236,1.18,16), 'opacity:0') + cls('a', card('A','h',292,236,1.18,16)), '.a{animation:f 2.4s infinite}.b{animation:k 2.4s infinite}@keyframes f{0%,100%{transform:none}12%{transform:scaleX(.02)}13%{opacity:0}50%{opacity:0;transform:scaleX(.02)}51%{opacity:1}63%{transform:translateY(-14px)}75%{transform:none}}@keyframes k{0%,12%{transform:scaleX(.02);opacity:0}13%{opacity:1}26%,38%{transform:none;opacity:1}50%{transform:scaleX(.02);opacity:1}51%,100%{opacity:0}}', bg='#ec3f5c')

b = '<g transform="translate(200 236) rotate(-14)">'
for x, y, c in ((-260,-260,'#e8384f'), (60,-260,'#1fa971'), (-260,60,'#2c6bed'), (60,60,'#ffb800')):
    b += f'<rect x="{x}" y="{y}" width="200" height="200" rx="26" fill="{c}"/><rect x="{x+34}" y="{y+34}" width="132" height="132" rx="20" fill="#fff"/>'
b += '<path d="M-52-260H52V260H-52ZM-260-52H260V52H-260Z" fill="#fff8e4"/>'
for i in range(-5, 6):
    if abs(i) > 1:
        for j in (-1, 0, 1):
            c = '#fff8e4' if j else ('#2c6bed' if 0 else {True:'#1fa971', False:'#2c6bed'}[i < 0])
            b += f'<rect x="{j*34-15}" y="{i*34-15}" width="30" height="30" rx="6" fill="{c}" stroke="#e5d5a8" stroke-width="2"/>'
            c = '#fff8e4' if j else ('#e8384f' if i < 0 else '#ffb800')
            b += f'<rect x="{i*34-15}" y="{j*34-15}" width="30" height="30" rx="6" fill="{c}" stroke="#e5d5a8" stroke-width="2"/>'
b += '<path d="M-52-52L0 0-52 52Z" fill="#e8384f"/><path d="M-52-52H52L0 0Z" fill="#1fa971"/><path d="M52-52V52L0 0Z" fill="#ffb800"/><path d="M-52 52H52L0 0Z" fill="#2c6bed"/></g>'
thumb('ludo', b + cls('n', pawn(112,212,1.55,'#ff4d63','#b81c3b')) + pawn(292,170,1.25,'#3d85ff','#1a4fc0') + cls('a', die(262,300,1.5)), '.a{animation:r 2.2s infinite}.n{animation:h 2.2s infinite}@keyframes r{0%,8%{transform:none}28%{transform:translateY(-70px) rotate(200deg)}48%{transform:rotate(360deg)}56%{transform:translateY(-12px) rotate(360deg)}64%,100%{transform:rotate(360deg)}}@keyframes h{0%,62%,100%{transform:none}76%{transform:translateY(-34px)}88%{transform:none}}', bg='#ffd257')

b = '<g transform="translate(206 208) rotate(-9)"><rect x="-158" y="-146" width="330" height="330" rx="34" fill="#0d3aa8"/><rect x="-165" y="-165" width="330" height="330" rx="34" fill="#fff"/>'
for i, v in enumerate('5 7 164 9'.ljust(9)):
    cx, cy = (i%3-1)*102, (i//3-1)*102; hl = i == 4
    b += f'<rect x="{cx-47}" y="{cy-47}" width="94" height="94" rx="14" fill="{"#ffc93c" if hl else "#dce8ff" if i%2 else "#eef3ff"}"/>'
    if v != ' ': b += cls('a', text(v, cx, cy, 52, INK)) if hl else text(v, cx, cy, 52, '#1746c9')
    else:
        for n, (px,py) in zip('238', ((-24,-22),(4,-22),(-24,10))): b += text(n, cx+px, cy+py, 17, '#7b93cf')
thumb('sudoku', rays('#4b94ff') + b + '</g>', '.a{animation:p 1.8s infinite}@keyframes p{0%{transform:scale(0) rotate(-40deg)}25%{transform:scale(1.35)}40%,85%{transform:none}100%{transform:scale(0)}}', bg='#2473f5')

pic = ['0110110','1111111','1111111','0111110','0011100','0001000']
pic = ['0100010','0110110','0111110','1101011','1111111','0110110']  # a cat face
runs = lambda s: [len(r) for r in s.split('0') if r] or [0]
b = '<g transform="translate(222 226) rotate(6)"><rect x="-184" y="-172" width="352" height="352" rx="30" fill="#6b1487"/><rect x="-190" y="-190" width="352" height="352" rx="30" fill="#fff"/>'
S = 37; ox, oy = -112, -88
for r, row in enumerate(pic):
    for c, v in enumerate(row):
        b += f'<rect x="{ox+c*S}" y="{oy+r*S}" width="{S-4}" height="{S-4}" rx="7" fill="#f1e2f8"/>' + (f'<rect class="a" style="animation-delay:{(r+c)*.07:.2f}s" x="{ox+c*S}" y="{oy+r*S}" width="{S-4}" height="{S-4}" rx="7" fill="#a42bc9"/>' if v == '1' else '')
    rr = runs(row)
    for i, n in enumerate(reversed(rr)): b += text(str(n), ox-16-i*24, oy+r*S+S/2-2, 16, '#6b1487')
for c in range(7):
    for i, n in enumerate(reversed(runs(''.join(r[c] for r in pic)))): b += text(str(n), ox+c*S+S/2-2, oy-18-i*25, 16, '#6b1487')
thumb('nonogram', rays('#cf59ea') + b + '</g>', '.a{animation:p 2.6s infinite both}@keyframes p{0%,8%{transform:scale(0)}24%{transform:scale(1.12)}30%,92%{transform:none}100%{transform:scale(0)}}', bg='#b638d8')

b = '<path d="M0 352Q200 316 400 352V400H0Z" fill="#c9420c"/>'
for t, x, y, w, c, d, ink, h, r in (('8',86,274,104,'#ffe3a3','#d99a3c',INK,46,-8), ('64',320,280,112,'#ffc93c','#cf8a12',INK,44,9), ('2048',204,196,196,'#fff','#e0b9a4','#e84e10',41,-4), ('2',122,72,72,'#ffd9c2','#d98a5e',INK,32,10), ('16',318,92,84,'#7a2fd0','#4c178c','#fff',34,8)):
    b += cls({'2048': 'a', '2': 'b', '16': 'n'}.get(t, 's'), tile(t, x, y, w, c, d, ink, h, r))
thumb('2048', rays('#ff9047') + b, '.a{animation:p 2.2s infinite}.b{animation:l 2.2s infinite}.n{animation:m 2.2s infinite}@keyframes l{0%,10%{transform:none;opacity:1}30%{transform:translate(70px,104px);opacity:1}31%,80%{transform:none;opacity:0}100%{opacity:1}}@keyframes m{0%,10%{transform:none;opacity:1}30%{transform:translate(-90px,88px);opacity:1}31%,80%{transform:none;opacity:0}100%{opacity:1}}@keyframes p{0%,28%{transform:none}40%{transform:scale(1.16)}54%,100%{transform:none}}', bg='#f8691f')

b = ''
def pt(u, v): z = 1/(1+v*.55); return 200+(u*150)*z*1.0, 262+150*(1-z)*-1*1.7+138*0+138*z-0
for v in range(6):
    for u in range(-6, 6):
        q = [pt(u,v), pt(u+1,v), pt(u+1,v+1), pt(u,v+1)]
        b += f'<path fill="{"#e9fff6" if (u+v)%2 else "#0b7a5e"}" d="M' + 'L'.join(f'{a:.0f} {c:.0f}' for a, c in q) + 'Z"/>'
thumb('chess', '<circle cx="215" cy="150" r="140" fill="#3cd7ab"/>' + b + pawn(326,232,1.05,'#2b2466','#17123f') + cls('a', knight(52,62,1.13,'#fff','#c9d6e8')), '.a{animation:h 2.2s infinite}@keyframes h{0%,10%{transform:none}28%{transform:translate(26px,-54px) rotate(6deg)}44%{transform:translate(52px,0)}50%,64%{transform:translate(52px,0) scaleY(.97)}82%{transform:translate(26px,-54px) rotate(-6deg)}100%{transform:none}}', bg='#19b88c')

# --- brand: a game pawn that is also a letter A ---
MARK = '<circle cx="32" cy="17" r="9.500" fill="{0}"/><path fill="{0}" fill-rule="evenodd" d="M27 27H37C38 37 43 44 48.500 50.500 50.500 53 49 56 46 56H42C40.500 56 39.300 55.300 38.500 54L36.600 50.500H27.400L25.500 54C24.700 55.300 23.500 56 22 56H18C15 56 13.500 53 15.500 50.500 21 44 26 37 27 27ZM32 35.500L28.800 43.500H35.200Z"/>'
logo = '<rect width="64" height="64" rx="17" fill="#ffb52e"/><g transform="translate(-3.2 -3.2) scale(1.1)">' + MARK.format('#17231f') + '</g>'
out('assets/logo.svg', logo, 64, 64)
out('assets/mark.svg', MARK.format('#ffb52e'), 64, 64)

# --- share picture: game pieces on a table in evening light ---
import random; random.seed(4)
b = '<g fill="#ffe3b0">' + ''.join(f'<circle cx="{random.randint(0,1200)}" cy="{random.randint(0,300)}" r="{random.choice((1.5,2,3))}" opacity="{random.choice((.4,.6,.9))}"/>' for _ in range(70)) + '</g>'
b += '<circle cx="790" cy="225" r="190" fill="#ffb52e" opacity=".16"/><circle cx="790" cy="225" r="142" fill="#ffe7a6"/><path d="M845 94A142 142 0 1 1 700 335 165 165 0 0 0 845 94Z" fill="#ffd36b"/><circle cx="738" cy="182" r="17" fill="#ffd97f"/><circle cx="792" cy="150" r="9" fill="#ffd97f"/><circle cx="722" cy="246" r="10" fill="#ffd97f"/>'
b += '<path d="M0 420C140 330 270 350 400 400S640 330 800 372 1060 300 1200 350V640H0Z" fill="#24544a"/>'
b += tile('2048', 548, 318, 118, '#ff7a2f', '#b84409', '#fff', 25, -7, 16) + tile('8', 1110, 300, 96, '#2f86ff', '#174fb5', '#fff', 44, 8, 14)
b += '<path d="M0 470C200 400 380 470 560 452S900 390 1200 440V640H0Z" fill="#1b4139"/>'
b += card('K','s',930,330,1.12,-13) + card('A','h',1020,344,1.12,9) + knight(596,214,1.12,'#23c99b','#0f8768')
b += '<path d="M0 540C260 470 520 520 760 508S1080 500 1200 490V640H0Z" fill="#14221f"/>'
b += pawn(885,470,1.25,'#ff4d63','#b81c3b') + die(1080,500,1.35) + pawn(560,492,1.05,'#ffc93c','#cf8a12')
out('assets/hero.svg', b, 1200, 600, extra='<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#0e1916"/><stop offset="1" stop-color="#2b5c50"/></linearGradient></defs><path fill="url(#s)" d="M0 0H1200V600H0Z"/>')

# --- avatars, 404 picture, chess pieces ---
tilebg = lambda c: f'<rect width="100" height="100" fill="{c}"/>'
AV = {'pawn': ('#ffd257', pawn(47,54,.62,'#ff4d63','#b81c3b')), 'knight': ('#17a27c', knight(10,8,.33,'#fff','#c9d6e8')), 'heart': ('#ec3f5c', suit('h',50,51,.72,'#fff')), 'die': ('#7a2fd0', die(50,50,.78)), 'tile': ('#f8691f', tile('8',50,47,56,'#fff','#e0b9a4','#e84e10',28,-6,7)), 'moon': ('#1b4139', '<circle cx="50" cy="50" r="30" fill="#ffe7a6"/><path d="M62 23A30 30 0 1 1 31 73 36 36 0 0 0 62 23Z" fill="#ffd36b"/><circle cx="40" cy="42" r="5" fill="#ffd97f"/>')}
for k, (c, b) in AV.items(): out(f'assets/avatars/{k}.svg', b, 100, 100, bg=c)
b = '<rect width="600" height="400" rx="28" fill="#14221f"/><path d="M0 260Q200 190 600 250V372A28 28 0 0 1 572 400H28A28 28 0 0 1 0 372Z" fill="#1b4139"/><path d="M0 330Q280 280 600 320V372A28 28 0 0 1 572 400H28A28 28 0 0 1 0 372Z" fill="#24544a"/><circle cx="430" cy="110" r="70" fill="#ffe7a6"/><path d="M457 45A70 70 0 1 1 385 164 84 84 0 0 0 457 45Z" fill="#ffd36b"/>'
b += text('4', 150, 215, 130, '#fff') + text('4', 452, 215, 130, '#fff') + '<ellipse cx="318" cy="300" rx="120" ry="16" fill="#0a0630" opacity=".3"/>' + g(pawn(0,0,2.1,'#ff4d63','#b81c3b'), 300, 210, 1, 74)
out('assets/404.svg', b, 600, 400)
CH = {'w': ('#fffdf6', '#cfc8e6', '#2a2266'), 'b': ('#3a2f86', '#231b5c', '#120c3a')}
def piece(kind, side):
    c, d, ln = CH[side]; hi = ln if side == 'w' else '#a99fe8'; st = f'stroke="{ln}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"'
    base = f'<path d="M22 88C22 78 28 75 36 74H64C72 75 78 78 78 88 78 92 22 92 22 88Z" fill="{c}" {st}/>'
    P = {
     'p': f'<path d="M36 75C38 62 44 56 45 46H55C56 56 62 62 64 75Z" fill="{c}" {st}/><circle cx="50" cy="35" r="13.500" fill="{c}" {st}/>',
     'r': f'<path d="M34 75 37 42H63L66 75Z" fill="{c}" {st}/><path d="M29 20H38V27H45.500V20H54.500V27H62V20H71V36L64 43H36L29 36Z" fill="{c}" {st}/><path d="M37 50H63" {st.replace(ln, hi)} fill="none"/>',
     'b': f'<path d="M37 75C40 66 44 62 44 56H56C56 62 60 66 63 75Z" fill="{c}" {st}/><path d="M50 18C62 27 67 36 65 45 64 52 58 56 50 56S36 52 35 45C33 36 38 27 50 18Z" fill="{c}" {st}/><circle cx="50" cy="14.500" r="5" fill="{c}" {st}/><path d="M53 30 45 42" {st.replace(ln, hi)} fill="none"/>',
     'q': f'<path d="M35 75C34 64 30 56 24 35L37 47 40 26 50 44 60 26 63 47 76 35C70 56 66 64 65 75Z" fill="{c}" {st}/><g fill="{c}" {st}><circle cx="23" cy="31" r="4.500"/><circle cx="39.500" cy="21" r="4.500"/><circle cx="60.500" cy="21" r="4.500"/><circle cx="77" cy="31" r="4.500"/></g><path d="M35 65Q50 60 65 65" {st.replace(ln, hi)} fill="none"/>',
     'k': f'<path d="M50 8V26M42.500 15.500H57.500" {st.replace("3", "5", 1)} fill="none"/><path d="M35 75C35 67 22 58 22 45 22 34 38 29 50 42 62 29 78 34 78 45 78 58 65 67 65 75Z" fill="{c}" {st}/><path d="M50 42C44 34 45 29 50 25 55 29 56 34 50 42Z" fill="{c}" {st}/><path d="M35 66Q50 61 65 66" {st.replace(ln, hi)} fill="none"/>',
     'n': f'<path d="M36 75C35 62 48 57 49 46 44 50 40 50 36 54 31 58 24 57 22 51 20 46 23 42 27 37 31 32 31 26 37 21 38 16 38 12 40 8 45 10 48 13 50 16 69 18 79 36 76 57 75 65 71 70 69 75Z" fill="{c}" {st}/><path d="M59 24C67 32 69 46 65 60" {st.replace(ln, hi)} fill="none"/><circle cx="42.500" cy="28" r="3" fill="{hi}"/>'}
    return base + P[kind]
import re
for s in 'wb':
    for k in 'prnbqk':
        out(f'gamefiles/chess/{s}{k}.svg', re.sub(r'(\d)\.500', r'\1.5', piece(k, s)), 100, 100)
import shutil
for k in ('solitaire','ludo','sudoku','nonogram','2048','chess'):
    os.makedirs(f'{OUT}/gamefiles/{k}', exist_ok=True); shutil.move(f'{OUT}/thumbs/{k}.svg', f'{OUT}/gamefiles/{k}/thumb.svg'); shutil.move(f'{OUT}/thumbs/{k}-play.svg', f'{OUT}/gamefiles/{k}/play.svg')
os.rmdir(f'{OUT}/thumbs')
