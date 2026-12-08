# -*- coding: utf-8 -*-
"""生成京东仿站所需的本地 SVG 图片资源（资源本地化，符合试题要求）"""
import os

BASE = r'C:\Users\aaa66\WorkBuddy\2026-12-02-15-27-55\assets\images'
os.makedirs(BASE, exist_ok=True)

IMAGES = {}

# ---- 白色纸巾 ----
IMAGES['tissue.svg'] = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
<rect width="200" height="200" fill="#f6f6f4"/>
<g transform="translate(28,42)">
<rect x="5" y="8" width="142" height="118" rx="12" fill="#e2e2df"/>
<rect x="0" y="0" width="142" height="118" rx="12" fill="#fff" stroke="#ececea" stroke-width="2"/>
<path d="M58 2 Q64 -16 72 -10 Q80 -16 86 2" fill="#fff" stroke="#e3e3e0" stroke-width="2"/>
<rect x="14" y="24" width="114" height="70" rx="8" fill="#f3f6ee"/>
<circle cx="40" cy="46" r="10" fill="#9dc45c"/>
<path d="M35 46 q5 -8 10 0" fill="none" stroke="#fff" stroke-width="2"/>
<rect x="56" y="38" width="62" height="7" rx="3.5" fill="#7ba33d"/>
<rect x="56" y="52" width="46" height="5" rx="2.5" fill="#b7ce8e"/>
<rect x="22" y="72" width="98" height="4" rx="2" fill="#d6e3c2"/>
<rect x="22" y="82" width="70" height="4" rx="2" fill="#e3ebd6"/>
</g>
</svg>'''

# ---- 绿色纸巾 ----
IMAGES['tissue-green.svg'] = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
<rect width="200" height="200" fill="#eef5e7"/>
<g transform="translate(28,42)">
<rect x="5" y="8" width="142" height="118" rx="12" fill="#5c9e2e"/>
<rect x="0" y="0" width="142" height="118" rx="12" fill="#8cc63f" stroke="#6faa30" stroke-width="2"/>
<path d="M58 2 Q64 -14 72 -9 Q80 -14 86 2" fill="#dff3c5" stroke="#6faa30" stroke-width="2"/>
<rect x="12" y="20" width="118" height="78" rx="9" fill="#a8d86a"/>
<circle cx="38" cy="44" r="11" fill="#fff" opacity=".9"/>
<path d="M32 44 q6 -10 12 0" fill="none" stroke="#7ba33d" stroke-width="2"/>
<rect x="56" y="36" width="62" height="8" rx="4" fill="#3f7a18"/>
<rect x="56" y="52" width="48" height="5" rx="2.5" fill="#eaf6d8"/>
<rect x="20" y="70" width="102" height="5" rx="2.5" fill="#c4e695"/>
<rect x="20" y="82" width="74" height="4" rx="2" fill="#d5edb3"/>
</g>
</svg>'''

# ---- 卡诗精油（黑金瓶）----
IMAGES['kerastase.svg'] = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
<rect width="200" height="200" fill="#f2f0ed"/>
<defs><linearGradient id="kg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1a1a1a"/><stop offset=".5" stop-color="#3a3a3a"/><stop offset="1" stop-color="#111"/></linearGradient></defs>
<g transform="translate(62,22)">
<rect x="24" y="0" width="30" height="26" rx="4" fill="#c9a227"/>
<rect x="18" y="24" width="42" height="16" rx="4" fill="#2b2b2b"/>
<rect x="8" y="38" width="62" height="118" rx="16" fill="url(#kg)"/>
<rect x="14" y="60" width="50" height="64" rx="4" fill="#d4af37" opacity=".92"/>
<rect x="22" y="70" width="34" height="4" rx="2" fill="#3b2f0b"/>
<rect x="22" y="82" width="26" height="3" rx="1.5" fill="#6b5a20"/>
<rect x="22" y="92" width="30" height="3" rx="1.5" fill="#6b5a20"/>
<rect x="22" y="106" width="20" height="3" rx="1.5" fill="#6b5a20"/>
<rect x="16" y="130" width="46" height="3" rx="1.5" fill="#666" opacity=".6"/>
</g>
</svg>'''

# ---- 南孚电池 ----
IMAGES['battery.svg'] = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
<rect width="200" height="200" fill="#f5f5f2"/>
<g transform="translate(50,40)">
<rect x="14" y="0" width="26" height="14" rx="3" fill="#bbb"/>
<rect x="0" y="12" width="54" height="128" rx="8" fill="#1b1b1b"/>
<path d="M0 40 h54 v60 h-54 z" fill="#ffd400"/>
<path d="M0 100 h54 v40 h-54 z" fill="#e4342b"/>
<rect x="8" y="52" width="38" height="36" rx="4" fill="#fff" opacity=".22"/>
<text x="27" y="76" font-size="20" fill="#1b1b1b" text-anchor="middle" font-family="Arial" font-weight="bold">+</text>
<text x="27" y="128" font-size="11" fill="#fff" text-anchor="middle" font-family="Arial">NANFU</text>
</g>
</svg>'''

# ---- 关东煮 ----
IMAGES['food.svg'] = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
<rect width="200" height="200" fill="#f7f3ee"/>
<g transform="translate(30,40)">
<ellipse cx="70" cy="70" rx="66" ry="20" fill="#d9d2c8"/>
<path d="M6 70 q0 78 64 78 q64 0 64 -78 z" fill="#fff" stroke="#e0d9cf" stroke-width="3"/>
<ellipse cx="70" cy="70" rx="64" ry="18" fill="#e8c98c"/>
<ellipse cx="70" cy="70" rx="58" ry="14" fill="#d9a75b"/>
<circle cx="45" cy="66" r="12" fill="#f2dfb8"/>
<circle cx="70" cy="60" r="13" fill="#f6e7c6"/>
<circle cx="96" cy="68" r="11" fill="#efd9a8"/>
<path d="M52 74 l10 12 M82 72 l-8 14 M100 76 l-6 8" stroke="#c98f43" stroke-width="3" stroke-linecap="round"/>
<path d="M42 48 l14 40" stroke="#b9864f" stroke-width="3" stroke-linecap="round"/>
<path d="M92 42 l-8 46" stroke="#b9864f" stroke-width="3" stroke-linecap="round"/>
</g>
</svg>'''

# ---- 洗发水 ----
IMAGES['shampoo.svg'] = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
<rect width="200" height="200" fill="#eef4f6"/>
<g transform="translate(58,18)">
<rect x="26" y="0" width="30" height="20" rx="4" fill="#2b7fb8"/>
<rect x="10" y="18" width="62" height="146" rx="18" fill="#fff" stroke="#e2e8ea" stroke-width="2"/>
<rect x="16" y="60" width="50" height="70" rx="8" fill="#2b8fc4"/>
<rect x="24" y="70" width="34" height="5" rx="2.5" fill="#fff"/>
<rect x="24" y="84" width="26" height="4" rx="2" fill="#cfe8f5"/>
<rect x="24" y="96" width="30" height="4" rx="2" fill="#cfe8f5"/>
<path d="M16 140 q25 -12 50 0" fill="none" stroke="#8fc7e0" stroke-width="3"/>
</g>
</svg>'''

# ---- 京东 Joy 狗头 ----
IMAGES['joy.svg'] = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
<circle cx="100" cy="100" r="96" fill="#e1251b"/>
<path d="M46 62 q-14 -34 14 -30 q14 2 20 22" fill="#fff"/>
<path d="M154 62 q14 -34 -14 -30 q-14 2 -20 22" fill="#fff"/>
<ellipse cx="100" cy="108" rx="66" ry="60" fill="#fff"/>
<ellipse cx="76" cy="98" rx="9" ry="12" fill="#222"/>
<ellipse cx="124" cy="98" rx="9" ry="12" fill="#222"/>
<circle cx="79" cy="94" r="3" fill="#fff"/>
<circle cx="127" cy="94" r="3" fill="#fff"/>
<ellipse cx="100" cy="124" rx="14" ry="9" fill="#222"/>
<path d="M86 134 q14 16 28 0" fill="#e1251b"/>
<path d="M100 134 v8" stroke="#222" stroke-width="2"/>
<path d="M40 148 q-16 8 -10 24 q10 10 22 -2" fill="#fff" opacity=".85"/>
</svg>'''

# ---- 直播横幅 ----
IMAGES['banner.svg'] = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200">
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff7a45"/><stop offset=".55" stop-color="#ff3b30"/><stop offset="1" stop-color="#c81e1e"/></linearGradient></defs>
<rect width="300" height="200" fill="url(#bg)"/>
<circle cx="250" cy="30" r="70" fill="#ff9a52" opacity=".45"/>
<circle cx="40" cy="180" r="60" fill="#a81212" opacity=".35"/>
<text x="22" y="62" font-size="30" fill="#fff" font-family="sans-serif" font-weight="bold">客服甄选好物</text>
<text x="22" y="108" font-size="24" fill="#ffe08a" font-family="sans-serif" font-weight="bold">海量京豆疯狂送</text>
<rect x="22" y="128" width="92" height="30" rx="15" fill="#fff" opacity=".92"/>
<text x="68" y="149" font-size="15" fill="#d3231a" text-anchor="middle" font-family="sans-serif" font-weight="bold">抢红包雨</text>
<circle cx="252" cy="150" r="26" fill="#ffd400" opacity=".9"/>
<text x="252" y="157" font-size="14" fill="#a86a00" text-anchor="middle" font-family="sans-serif" font-weight="bold">福利</text>
</svg>'''

# ---- 视频花卉背景 ----
IMAGES['video-bg.svg'] = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 720" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="vb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e6c8"/><stop offset=".55" stop-color="#f3ddb4"/><stop offset="1" stop-color="#c8b07a"/></linearGradient>
<radialGradient id="petal"><stop offset="0" stop-color="#fffdf5"/><stop offset="1" stop-color="#f2dcae"/></radialGradient>
</defs>
<rect width="400" height="720" fill="url(#vb)"/>
<g opacity=".92">
<circle cx="120" cy="120" r="70" fill="url(#petal)"/>
<circle cx="120" cy="120" r="48" fill="#f7c94b"/>
<circle cx="120" cy="120" r="22" fill="#fff3c4"/>
<circle cx="300" cy="70" r="52" fill="#fff8e8"/>
<circle cx="300" cy="70" r="34" fill="#f3b33d"/>
<circle cx="330" cy="200" r="40" fill="#e8632a"/>
<circle cx="330" cy="200" r="20" fill="#ffb15c"/>
<circle cx="60" cy="240" r="46" fill="#fff5e0"/>
<circle cx="60" cy="240" r="28" fill="#f0c04a"/>
</g>
<g stroke="#4a7a2b" stroke-width="4" fill="none" opacity=".7">
<path d="M0 420 q80 -60 160 -20 q80 40 240 -30"/>
<path d="M20 500 q120 -70 220 -20 q80 40 180 -10"/>
</g>
<g fill="#7a3a86" opacity=".75">
<circle cx="350" cy="300" r="9"/><circle cx="368" cy="316" r="7"/><circle cx="334" cy="320" r="6"/>
</g>
<rect y="430" width="400" height="290" fill="#cbb384"/>
</svg>'''

# ---- 用户头像（粉色 Joy）----
IMAGES['avatar.svg'] = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<circle cx="60" cy="60" r="60" fill="#f7c8d8"/>
<ellipse cx="60" cy="66" rx="40" ry="36" fill="#fff"/>
<path d="M22 36 q-8 -20 8 -18 q9 1 12 13" fill="#fff"/>
<path d="M98 36 q8 -20 -8 -18 q-9 1 -12 13" fill="#fff"/>
<circle cx="46" cy="58" r="5" fill="#333"/>
<circle cx="74" cy="58" r="5" fill="#333"/>
<ellipse cx="60" cy="76" rx="8" ry="5" fill="#333"/>
<path d="M52 84 q8 8 16 0" fill="#e1251b"/>
</svg>'''

for name, content in IMAGES.items():
    with open(os.path.join(BASE, name), 'w', encoding='utf-8') as f:
        f.write(content)

print('generated', len(IMAGES), 'images')
for name in IMAGES:
    print(' -', name)
