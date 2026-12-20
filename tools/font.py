"""Subset the OFL display font for this game. Does not touch any bitmap assets."""
import os
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

# Keep the v1.0 subset timestamp (2026-12-20 13:03:54 UTC) on repeat builds.
# A release pipeline can set its own SOURCE_DATE_EPOCH.
os.environ.setdefault('SOURCE_DATE_EPOCH', '1797771834')
root = Path(__file__).resolve().parents[1]
sources = [root / 'index.html', *(root / 'src').glob('*.js'), *(root / 'src').glob('*.css')]
text = ''.join(p.read_text(encoding='utf8') for p in sources)
font = TTFont(root / 'art/font/MaShanZheng-Regular.ttf')
sub = subset.Subsetter()
sub.populate(text=''.join(sorted(set(text))))
sub.subset(font)
font.flavor = 'woff2'
font.save(root / 'assets/brush.woff2')
print('Display typeface', len(font.getBestCmap()), 'characters')
