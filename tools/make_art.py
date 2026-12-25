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

# --- stage 2 games ---
disc = lambda x, y, r, f, ring, shade='#0003': f'<circle cx="{x}" cy="{y+r*.16:.1f}" r="{r}" fill="{shade}"/><circle cx="{x}" cy="{y}" r="{r}" fill="{f}"/><circle cx="{x}" cy="{y}" r="{r*.64:.1f}" fill="none" stroke="{ring}" stroke-width="{r*.11:.1f}"/>'
cb = '<path d="M-20 60L340-20 440 400 40 480Z" fill="#f3d6a0"/><path d="M-60 40L352-52 470 440 -10 520" fill="none" stroke="#7b431d" stroke-width="52" stroke-linejoin="round"/><circle cx="318" cy="24" r="0"/><circle cx="322" cy="44" r="40" fill="#1b0f08"/><path d="M262 104L176 190" stroke="#5a2d12" stroke-width="6" stroke-linecap="round"/><circle cx="118" cy="268" r="96" fill="none" stroke="#5a2d12" stroke-width="6"/>'
thumb('carrom', cb + disc(88,200,33,'#2a2320','#8d7a70') + disc(154,186,33,'#fffaf0','#c9a56b') + disc(66,268,33,'#fffaf0','#c9a56b') + disc(118,330,33,'#2a2320','#8d7a70') + disc(124,258,33,'#e5484d','#ffd23c') + cls('b', disc(214,226,33,'#fffaf0','#c9a56b')) + cls('a', disc(262,326,47,'#3f7cf5','#fff')), '.a{animation:s 2.4s infinite}.b{animation:p 2.4s infinite}@keyframes s{0%,12%{transform:none}22%{transform:translate(8px,14px)}32%,72%{transform:translate(-24px,-42px)}100%{transform:none}}@keyframes p{0%,31%{transform:none;opacity:1}52%{transform:translate(108px,-182px) scale(.9);opacity:1}56%,86%{transform:translate(108px,-182px) scale(.3);opacity:0}87%{transform:none;opacity:0}100%{opacity:1}}', bg='#d99a4e')
sq = ''.join(f'<path d="M{x*110-40} {y*110-30}h104v104h-104Z" fill="{["#fff6d8","#ffe39b","#c9ec9f"][(x+y*2)%3]}"/>' for x in range(5) for y in range(5))
thumb('snakes-ladders', g(sq + text('97', 6, 60, 34, '#6b5316') + text('98', 116, 60, 34, '#6b5316') + text('99', 226, 60, 34, '#6b5316') + '<g stroke-linecap="round" fill="none"><path d="M60 392L128 90M118 404L186 102" stroke="#7a4313" stroke-width="17"/><path d="M69 350L127 363M82 292L140 305M95 234L153 247M108 176L166 189M121 118L179 131" stroke="#c98a3a" stroke-width="14"/><path d="M318 92C230 150 400 210 300 268S240 350 300 396" stroke="#0002" stroke-width="46" transform="translate(6 9)"/><path d="M318 92C230 150 400 210 300 268S240 350 300 396" stroke="#e0662f" stroke-width="46"/><path d="M318 92C230 150 400 210 300 268S240 350 300 396" stroke="#ffd257" stroke-width="15" stroke-dasharray=".1 40"/></g>' + cls('b', '<path d="M318 108V146M318 146l-10 12M318 146l10 12" stroke="#d7263d" stroke-width="7" stroke-linecap="round" fill="none"/><ellipse cx="318" cy="84" rx="43" ry="36" fill="#e0662f"/><circle cx="302" cy="76" r="12" fill="#fff"/><circle cx="334" cy="76" r="12" fill="#fff"/><circle cx="302" cy="79" r="6" fill="#1b1450"/><circle cx="334" cy="79" r="6" fill="#1b1450"/>'), 0, 0, 1, -4) + cls('a', pawn(66,268,.86,'#2c6bed','#1743a8')), '.a{animation:c 2.6s infinite}.b{animation:h 1.3s infinite}@keyframes c{0%,14%{transform:none}50%,72%{transform:translate(68px,-196px)}100%{transform:none}}@keyframes h{50%{transform:rotate(8deg)}}', bg='#8fcf4a')
def mc(x, y, t='', o=1, c='#1746c9'): return (f'<rect x="{x}" y="{y}" width="104" height="104" rx="14" fill="{"#f3f7fa" if o else "#9fd0f0"}"/>' + ('' if o else f'<path d="M{x} {y+88}v2a14 14 0 0 0 14 14h76a14 14 0 0 0 14-14v-2Z" fill="#5d97bf"/>') + (text(t, x+36, y+68, 74, c) if t else ''))
flag = lambda x, y: g('<path d="M-16-34V36M-30 36H4" stroke="#17231f" stroke-width="9" stroke-linecap="round"/><path d="M-14-36L34-13-14 10Z" fill="#d7263d"/>', x, y)
mine = lambda x, y, s: g('<g stroke="#17231f" stroke-width="13" stroke-linecap="round"><path d="M0-62V62M-62 0H62M-44-44L44 44M44-44L-44 44"/></g><circle r="44" fill="#17231f"/><circle cx="-15" cy="-15" r="11" fill="#fff"/>', x, y, s)
thumb('minesweeper', g(mc(-20,-30) + mc(94,-30,'1') + mc(208,-30,'1') + mc(322,-30,'',0) + mc(-20,84,'1') + mc(94,84,'2',1,'#0b6b41') + mc(208,84,'',0) + flag(258,132) + mc(322,84,'',0) + mc(-20,198,'',0) + mc(94,198,'',0) + mc(208,198,'3',1,'#c4122f') + mc(322,198,'',0) + mc(-20,312,'',0) + mc(94,312,'',0) + mc(208,312,'',0) + mc(322,312,'',0), 10, 10, 1, -6) + cls('a', mine(120, 292, 1.12)), '.a{animation:m 1.8s infinite}@keyframes m{0%,55%,100%{transform:none}62%,78%{transform:rotate(-9deg) scale(1.06)}70%,86%{transform:rotate(9deg) scale(1.06)}}', bg='#4f86ab')
kite = '<path d="M50 8 82 44 50 74 18 44Z" fill="#e5484d"/><path d="M50 8V74M18 44H82" stroke="#fff" stroke-width="4"/><path d="M50 74q-10 8 0 13t-4 10" fill="none" stroke="#17231f" stroke-width="4"/>'
lamp = '<path d="M50 14q17 20 8 31a10 10 0 0 1-16 0q-8-11 8-31Z" fill="#ffb52e"/><path d="M10 54H90Q82 86 50 86T10 54Z" fill="#b8521a"/><path d="M10 54H90" stroke="#7a2f08" stroke-width="7" stroke-linecap="round"/>'
mface = lambda p: '<rect x="-74" y="-82" width="148" height="172" rx="22" fill="#0002"/><rect x="-74" y="-86" width="148" height="168" rx="22" fill="#fff"/>' + g(p, -62, -64, 1.24)
mback = '<rect x="-74" y="-82" width="148" height="172" rx="22" fill="#0002"/><rect x="-74" y="-86" width="148" height="168" rx="22" fill="#ffd9e6"/><circle cy="-2" r="24" fill="#b03a68"/><circle cy="-2" r="46" fill="none" stroke="#b03a68" stroke-width="9"/>'
thumb('memory-match', '<circle cx="200" cy="200" r="170" fill="#ffa9c9"/>' + g(mback,108,110,1,-7) + g(mface(kite),284,104,1,6) + g(mface(lamp),112,296,1,5) + cls('b', g(mface(kite),288,292,1,-5), 'opacity:0') + cls('a', g(mback,288,292,1,-5)), '.a{animation:f 2.6s infinite}.b{animation:k 2.6s infinite}@keyframes f{0%,14%{transform:none;opacity:1}26%{transform:scaleX(.02);opacity:1}27%,86%{opacity:0;transform:scaleX(.02)}87%{opacity:1}100%{transform:none}}@keyframes k{0%,26%{opacity:0;transform:scaleX(.02)}27%{opacity:1}39%,60%{opacity:1;transform:none}50%{opacity:1;transform:scale(1.07)}74%{opacity:1;transform:none}86%{transform:scaleX(.02);opacity:1}87%,100%{opacity:0}}', bg='#ff8fb8')
ws = ['KSBIR', 'MANGO', 'OLTRE', 'EDHUP', 'NTSAW']
thumb('word-search', '<g transform="rotate(-5 200 200)"><rect x="16" y="22" width="368" height="374" rx="30" fill="#07525c"/><rect x="16" y="12" width="368" height="368" rx="30" fill="#f2fbfb"/>' + cls('a', '<rect x="28" y="92" width="344" height="60" rx="30" fill="#ffb52e"/>', 'transform-origin:0 50%') + ''.join(text(c, 62+i*68-6+(6 if c=='I' else 0), 78+j*70, 56, '#17231f' if j==1 else '#4c7378') for j, r in enumerate(ws) for i, c in enumerate(r)) + '</g>', '.a{transform-origin:0 50%!important;animation:w 2.4s infinite}@keyframes w{0%{transform:scaleX(0)}45%,85%{transform:none;opacity:1}100%{transform:none;opacity:0}}', bg='#3cc4d1')
thumb('rummy', '<circle cx="200" cy="230" r="170" fill="#7c94ee"/><path d="M0 340Q200 285 400 340V400H0Z" fill="#1c2d6e"/>' + card('5','h',96,232,1.12,-22) + card('6','h',172,204,1.12,-8) + cls('a', card('7','h',248,206,1.12,7)) + card('8','h',318,238,1.12,21), '.a{animation:l 2.2s infinite}@keyframes l{0%,20%,90%,100%{transform:none}40%,66%{transform:translate(8px,-46px)}}', bg='#5b78e0')
ck = lambda x, y, f, ring, r=50: f'<circle cx="{x}" cy="{y+13}" r="{r}" fill="#0004"/><circle cx="{x}" cy="{y+8}" r="{r}" fill="{ring}"/><circle cx="{x}" cy="{y}" r="{r}" fill="{f}"/><circle cx="{x}" cy="{y}" r="{r*.66:.0f}" fill="none" stroke="{ring}" stroke-width="7"/>'
cq = ''.join(f'<path d="M{x*126-30} {y*126-30}h126v126h-126Z" fill="{"#8a3a22" if (x+y)%2 else "#ffe3c4"}"/>' for x in range(-1,4) for y in range(-1,4))
crown = '<path d="M-26 16L-30-14-12 0 0-22 12 0 30-14 26 16Z" fill="#ffd23c"/>'
thumb('checkers', g(cq + ck(159,33,'#fff4dc','#c9a468') + cls('b', ck(159,285,'#fff4dc','#c9a468')) + ck(285,159,'#ff5a50','#8f1f2c') + g(crown,285,160) + cls('a', ck(33,159,'#ff5a50','#8f1f2c')), 40, 0, .98, 4), '.a{animation:j 2.6s infinite}.b{animation:o 2.6s infinite}@keyframes j{0%,16%{transform:none}32%{transform:translate(126px,60px) scale(1.2)}48%,82%{transform:translate(252px,252px)}83%{opacity:0;transform:translate(252px,252px)}84%{opacity:0;transform:none}100%{opacity:1}}@keyframes o{0%,34%{opacity:1;transform:none}46%,84%{opacity:0;transform:scale(.4)}100%{opacity:1;transform:none}}', bg='#e08a68')
hl = ''.join(f'<circle cx="{46+i*104}" cy="{126+j*104}" r="40"/>' for i in range(4) for j in range(3))
fd = lambda i, j, k: g(('<circle r="41" fill="#ffd23c"/><circle r="26" fill="none" stroke="#c98a00" stroke-width="7"/>' if k else '<circle r="41" fill="#ff5a6b"/><path d="M-15-15L15 15M15-15L-15 15" stroke="#a5132b" stroke-width="8" stroke-linecap="round"/>'), 46+i*104, 126+j*104)
thumb('four-in-a-row', g(cls('a', fd(3,0,1)) + fd(0,2,0) + fd(1,2,1) + fd(2,2,0) + fd(3,2,0) + fd(1,1,0) + fd(2,1,1) + fd(3,1,0) + fd(0,1,0) + '<path fill-rule="evenodd" fill="#3b2aa8" d="M-40 70H440V480H-40Z' + ''.join(f'M{46+i*104-39} {126+j*104}a39 39 0 1 0 78 0a39 39 0 1 0-78 0Z' for i in range(4) for j in range(3)) + '"/><path d="M-40 70H440V86H-40Z" fill="#6a56e0"/>', 0, 0, 1, -3), '.a{animation:d 2.2s infinite}@keyframes d{0%{transform:translateY(-190px)}34%{transform:none}44%{transform:translateY(-22px)}54%,88%{transform:none;opacity:1}100%{opacity:0}}', bg='#8b78f0')
bl = lambda i, j, c, d: f'<rect x="{i*74+21}" y="{j*74+21}" width="68" height="68" rx="13" fill="{d}"/><rect x="{i*74+21}" y="{j*74+21}" width="68" height="58" rx="13" fill="{c}"/>'
thumb('block-puzzle', g('<rect x="6" y="6" width="466" height="466" rx="30" fill="#04443d"/>' + ''.join(f'<rect x="{i*74+21}" y="{j*74+21}" width="68" height="68" rx="13" fill="#0a5f56"/>' for i in range(6) for j in range(6)) + ''.join(bl(i,4,*c) for i, c in ((0,('#ff8fb3','#c94a77')),(1,('#ff8fb3','#c94a77')),(2,('#5b9bff','#2560c4')),(4,('#c56bf0','#8733b5')))) + bl(0,3,'#ff8fb3','#c94a77') + bl(2,3,'#5b9bff','#2560c4') + bl(4,3,'#c56bf0','#8733b5') + bl(1,3,'#ff8a3c','#c04f08') + cls('a', bl(3,2,'#ffb52e','#c07800') + bl(3,3,'#ffb52e','#c07800') + bl(3,4,'#ffb52e','#c07800') + bl(4,2,'#ffb52e','#c07800')), -14, -8, 1, -5), '.a{animation:b 2.4s infinite}@keyframes b{0%,8%{transform:translate(40px,-120px) rotate(7deg)}44%,84%{transform:none;opacity:1}96%{opacity:0;transform:none}97%{transform:translate(40px,-120px) rotate(7deg)}100%{transform:translate(40px,-120px) rotate(7deg);opacity:1}}', bg='#2fcbb8')
def tube(x, y, cs, r=0, w=84, c='', only=''):
    h, L = 262, 58; body = ''.join(f'<rect x="{-w/2}" y="{h/2-(i+1)*L}" width="{w}" height="{L+1}" fill="{q}"/>' for i, q in enumerate(cs)); i = f't{int(x)}'
    return g(f'<clipPath id="{i}"><path d="M{-w/2}-{h/2}H{w/2}V{h/2-w/2}A{w/2} {w/2} 0 0 1 {-w/2} {h/2-w/2}Z"/></clipPath><path d="M{-w/2}-{h/2}H{w/2}V{h/2-w/2}A{w/2} {w/2} 0 0 1 {-w/2} {h/2-w/2}Z" fill="#0b3557"/><g clip-path="url(#{i})">{body}{only}</g><path d="M{-w/2}-{h/2}V{h/2-w/2}A{w/2} {w/2} 0 0 0 {w/2} {h/2-w/2}V-{h/2}" fill="none" stroke="#e6f4ff" stroke-width="9"/><path d="M{-w/2-12}-{h/2}H{w/2+12}" stroke="#e6f4ff" stroke-width="16" stroke-linecap="round"/><path d="M{-w/2+17}-{h/2-34}V{h/2-70}" stroke="#fff" stroke-opacity=".35" stroke-width="9" stroke-linecap="round"/>', x, y, 1, r)
thumb('water-sort', '<circle cx="200" cy="205" r="172" fill="#79bff6"/><path d="M0 352Q200 330 400 352V400H0Z" fill="#134672"/>' + tube(74,268,['#ff8a1f','#1f9d5b','#ff8a1f']) + tube(330,268,['#1f9d5b','#ffd23c','#ff8a1f','#1f9d5b']) + tube(202,268,['#e8384f','#e8384f'], only='<rect class="b" x="-42" y="-43" width="84" height="59" fill="#e8384f"/>') + cls('a', '<path d="M193 100Q204 104 204 124V290H188V118Z" fill="#e8384f"/>' + tube(66,62,['#ffd23c','#ffd23c','#e8384f','#e8384f'],104)), '.b{transform-origin:50% 100%!important;animation:r 2.6s infinite}.a{animation:t 2.6s infinite}@keyframes r{0%,22%{transform:scaleY(0)}58%,88%{transform:none}100%{transform:scaleY(0)}}@keyframes t{0%,8%,92%,100%{transform:translate(-60px,-90px) rotate(-14deg);opacity:0}22%,66%{transform:none;opacity:1}}', bg='#4fa6ee')

# --- brand: a game pawn that is also a letter A ---
MARK = '<circle cx="32" cy="17" r="9.500" fill="{0}"/><path fill="{0}" fill-rule="evenodd" d="M27 27H37C38 37 43 44 48.500 50.500 50.500 53 49 56 46 56H42C40.500 56 39.300 55.300 38.500 54L36.600 50.500H27.400L25.500 54C24.700 55.300 23.500 56 22 56H18C15 56 13.500 53 15.500 50.500 21 44 26 37 27 27ZM32 35.500L28.800 43.500H35.200Z"/>'
logo = '<rect width="64" height="64" rx="17" fill="#ffb52e"/><g transform="translate(-3.2 -3.2) scale(1.1)">' + MARK.format('#17231f') + '</g>'
out('assets/logo.svg', logo, 64, 64)
out('assets/mark.svg', MARK.format('#ffb52e'), 64, 64)

# --- loose pieces for the home page scene ---
out('assets/pieces/knight.svg', knight(0, 0, 1.2, '#23c99b', '#0f8768'), 280, 316)
out('assets/pieces/cards.svg', card('K', 's', 112, 142, 1.12, -13) + card('A', 'h', 206, 152, 1.12, 10), 330, 300)
out('assets/pieces/pawn-red.svg', pawn(62, 90, 1.25, '#ff4d63', '#b81c3b'), 150, 180)
out('assets/pieces/pawn-blue.svg', pawn(62, 90, 1.25, '#3d85ff', '#1a4fc0'), 150, 180)
out('assets/pieces/die.svg', die(74, 62, 1.15), 170, 150)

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
for k in ('solitaire','ludo','sudoku','nonogram','2048','chess','carrom','snakes-ladders','minesweeper','memory-match','word-search','rummy','checkers','four-in-a-row','block-puzzle','water-sort'):
    os.makedirs(f'{OUT}/gamefiles/{k}', exist_ok=True); shutil.move(f'{OUT}/thumbs/{k}.svg', f'{OUT}/gamefiles/{k}/thumb.svg'); shutil.move(f'{OUT}/thumbs/{k}-play.svg', f'{OUT}/gamefiles/{k}/play.svg')
os.rmdir(f'{OUT}/thumbs')
