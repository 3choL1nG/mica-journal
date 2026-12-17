#!/usr/bin/env python3
"""Render original app stamps for catalog brands lacking a verified mark."""
import argparse
import hashlib
import json
import subprocess
import unicodedata
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
PALETTES = [
    ('#F3E2C8', '#643B24', '#C98858'),
    ('#DFE9D5', '#365238', '#809A60'),
    ('#F0DDD9', '#703944', '#C17D83'),
    ('#DEE8EC', '#314F68', '#738FAD'),
    ('#E9E0EE', '#554068', '#9C81AD'),
    ('#F4E9C5', '#615126', '#B1954D'),
]


def stamp_label(name, used):
    text = unicodedata.normalize('NFKC', name).strip()
    han = [letter for letter in text if '\u3400' <= letter <= '\u9fff']
    tokens = ''.join(letter for letter in text if letter.isascii() and letter.isalnum()).upper()
    choices = []
    if text[:1].isascii() and len(tokens) >= 2:
        choices.extend((tokens[:3], tokens[:4]))
    if han:
        choices.extend((''.join(han[:2]), han[0] + han[-1], ''.join(han[:3])))
    if tokens:
        choices.extend((tokens[:2], tokens[:3], tokens[:4]))
    choices.extend((''.join(char for char in text if char.isalnum())[:3], text[:2]))
    for label in choices:
        if label and label not in used:
            used.add(label)
            return label
    return next(label for label in choices if label)


def brand_sources():
    command = ['node', '--input-type=module', '-e',
               "import { brandStamps } from './server/catalog.js'; console.log(JSON.stringify(brandStamps));"]
    return json.loads(subprocess.check_output(command, cwd=ROOT, encoding='utf-8'))


def draw_stamp(name, label, ornament, font_path, font_index):
    size = 192
    palette = PALETTES[hashlib.sha256(name.encode()).digest()[0] % len(PALETTES)]
    paper, ink, accent = palette
    image = Image.new('RGBA', (size * 2, size * 2))
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((17, 17, 366, 366), radius=109, fill=paper, outline=accent, width=6)
    draw.rounded_rectangle((34, 34, 349, 349), radius=92, outline=accent, width=2)
    for points in ((49, 275, 140, 275), (244, 275, 335, 275)):
        draw.line(points, fill=accent, width=4)
    font_size = 131 if len(label) <= 2 else 108
    font = ImageFont.truetype(font_path, font_size, index=font_index)
    while draw.textlength(label, font=font) > 278:
        font_size -= 4
        font = ImageFont.truetype(font_path, font_size, index=font_index)
    left, top, right, bottom = draw.textbbox((0, 0), label, font=font)
    draw.text((192 - (left + right) / 2, 158 - (top + bottom) / 2), label, font=font, fill=ink, stroke_width=1)
    icon = Image.new('RGBA', ornament.size, ink)
    icon.putalpha(ornament)
    image.alpha_composite(icon, (192 - icon.width // 2, 276 - icon.height // 2))
    return image.resize((size, size), Image.Resampling.LANCZOS)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--font', default='/System/Library/Fonts/Hiragino Sans GB.ttc')
    parser.add_argument('--font-index', type=int, default=1)
    args = parser.parse_args()
    source = ROOT / 'design/assets/brand-stamp-cup.png'
    ornament = Image.open(source).convert('RGBA').getchannel('A')
    ornament.thumbnail((60, 60), Image.Resampling.LANCZOS)
    directory = ROOT / 'web/assets/brands'
    expected = set()
    used = set()
    for name, file in sorted(brand_sources()):
        label = stamp_label(name, used)
        path = directory / file
        path.parent.mkdir(parents=True, exist_ok=True)
        expected.add(path)
        stamp = draw_stamp(name, label, ornament, args.font, args.font_index)
        stamp.quantize(colors=64, method=Image.Quantize.FASTOCTREE).save(path, 'PNG', optimize=True)
    for old in directory.glob('stamps/brand-*.png'):
        if old not in expected:
            old.unlink()
    print(f'Built {len(expected)} brand stamps')


if __name__ == '__main__':
    main()
