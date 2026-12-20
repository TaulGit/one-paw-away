"""Subset the OFL display font for this game. Does not touch any bitmap assets."""
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

root=Path(__file__).resolve().parents[1]
text=''.join(p.read_text(encoding='utf8') for p in [
    root/'index.html', *(root/'src').glob('*.js'), *(root/'src').glob('*.css')
])
font=TTFont(root/'art/font/MaShanZheng-Regular.ttf')
sub=subset.Subsetter()
sub.populate(text=''.join(sorted(set(text))))
sub.subset(font)
font.flavor='woff2'
font.save(root/'assets/brush.woff2')
print('Display typeface',len(font.getBestCmap()),'characters')
