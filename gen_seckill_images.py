# -*- coding: utf-8 -*-
"""生成秒杀页新增本地 SVG 图片"""
import os
BASE = r'C:\Users\aaa66\WorkBuddy\2026-12-02-15-27-55\assets\images'
os.makedirs(BASE, exist_ok=True)

IMAGES = {}

# 湿疹膏（白蓝药膏管）
IMAGES['medicine.svg'] = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 200">
<rect width="160" height="200" fill="#f4f6f8"/>
<g transform="translate(42,14)">
<rect x="22" y="0" width="34" height="18" rx="3" fill="#2b6fb8"/>
<path d="M8 18 h62 l8 150 q-39 10 -78 0 z" fill="#fff" stroke="#dfe5ea" stroke-width="2"/>
<rect x="12" y="52" width="54" height="62" rx="4" fill="#eaf2fb"/>
<rect x="18" y="62" width="42" height="6" rx="3" fill="#2b6fb8"/>
<rect x="18" y="76" width="32" height="4" rx="2" fill="#7fa8d0"/>
<rect x="18" y="88" width="38" height="4" rx="2" fill="#7fa8d0"/>
<path d="M12 130 q27 8 54 0" fill="none" stroke="#9fc0e0" stroke-width="2"/>
<rect x="20" y="140" width="38" height="5" rx="2.5" fill="#c8d9e8"/>
</g>
</svg>'''

# 欧莱雅面膜（紫色包装）
IMAGES['mask.svg'] = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 200">
<rect width="160" height="200" fill="#f5f1f7"/>
<g transform="translate(24,36)">
<rect x="6" y="8" width="106" height="124" rx="6" fill="#5b2a7a"/>
<rect x="0" y="0" width="106" height="124" rx="6" fill="#7b3fa0" stroke="#5b2a7a" stroke-width="2"/>
<rect x="10" y="12" width="86" height="100" rx="4" fill="#d9c6e8"/>
<rect x="18" y="24" width="70" height="8" rx="4" fill="#5b2a7a"/>
<rect x="18" y="40" width="52" height="5" rx="2.5" fill="#8b6aa8"/>
<rect x="18" y="52" width="60" height="4" rx="2" fill="#a98cc0"/>
<ellipse cx="54" cy="86" rx="30" ry="18" fill="#fff" opacity=".55"/>
<path d="M34 86 q20 -16 40 0 q-20 16 -40 0z" fill="#e8dcf0" opacity=".8"/>
</g>
</svg>'''

# 维达手帕纸（蓝色包装）
IMAGES['tissue-vinda.svg'] = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 200">
<rect width="160" height="200" fill="#eef5fb"/>
<g transform="translate(20,44)">
<rect x="5" y="7" width="120" height="100" rx="10" fill="#1f6fb5"/>
<rect x="0" y="0" width="120" height="100" rx="10" fill="#3a90d6" stroke="#1f6fb5" stroke-width="2"/>
<rect x="10" y="10" width="100" height="80" rx="7" fill="#d9ecfa"/>
<circle cx="34" cy="34" r="14" fill="#fff"/>
<path d="M26 34 q8 -12 16 0" fill="none" stroke="#3a90d6" stroke-width="2"/>
<rect x="54" y="26" width="50" height="7" rx="3.5" fill="#1f6fb5"/>
<rect x="54" y="40" width="34" height="5" rx="2.5" fill="#6aa9d8"/>
<rect x="16" y="64" width="88" height="5" rx="2.5" fill="#9cc6e5"/>
<rect x="16" y="76" width="60" height="4" rx="2" fill="#bcd9ee"/>
</g>
</svg>'''

# 清风抽纸（绿色包装）
IMAGES['tissue-qingfeng.svg'] = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 200">
<rect width="160" height="200" fill="#eef7ee"/>
<g transform="translate(20,44)">
<rect x="5" y="7" width="120" height="100" rx="10" fill="#2f8f5b"/>
<rect x="0" y="0" width="120" height="100" rx="10" fill="#57b87c" stroke="#2f8f5b" stroke-width="2"/>
<rect x="10" y="10" width="100" height="80" rx="7" fill="#e4f4e8"/>
<circle cx="34" cy="34" r="14" fill="#fff"/>
<path d="M26 34 q8 -12 16 0" fill="none" stroke="#57b87c" stroke-width="2"/>
<rect x="54" y="26" width="50" height="7" rx="3.5" fill="#2f8f5b"/>
<rect x="54" y="40" width="34" height="5" rx="2.5" fill="#8fd2a6"/>
<rect x="16" y="64" width="88" height="5" rx="2.5" fill="#b6e2c3"/>
<rect x="16" y="76" width="60" height="4" rx="2" fill="#cdeed6"/>
</g>
</svg>'''

# 寻宝礼盒（右侧悬浮）
IMAGES['treasure.svg'] = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<rect width="120" height="120" rx="20" fill="#e1251b"/>
<rect x="18" y="42" width="84" height="58" rx="6" fill="#ff5a4d" stroke="#fff" stroke-width="2"/>
<rect x="14" y="34" width="92" height="16" rx="5" fill="#ffd400" stroke="#fff" stroke-width="2"/>
<path d="M60 34 v66" stroke="#fff" stroke-width="5" opacity=".8"/>
<path d="M60 34 q-22 -22 -30 -4 q10 8 30 4 M60 34 q22 -22 30 -4 q-10 8 -30 4" fill="#ffd400" stroke="#fff" stroke-width="2"/>
</svg>'''

for name, content in IMAGES.items():
    with open(os.path.join(BASE, name), 'w', encoding='utf-8') as f:
        f.write(content)
print('generated', len(IMAGES), 'seckill images')
