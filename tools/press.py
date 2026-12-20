"""Assemble already rendered material without transcoding any image or video."""
import json
import zipfile
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
release = ROOT / 'release'
release.mkdir(exist_ok=True)
config = json.loads((ROOT / 'star-letter.json').read_text(encoding='utf-8'))
names = ['玩法短片', '空中转向', '云鼓反弹', '双环传送', '轻爪试炼', '月光手札', '每日九跳', '轻爪挑战片']
items = config['promoMedia']
if len(items) != len(names):
    raise ValueError('Check the promoMedia order')

files = {}
for i, (name, item) in enumerate(zip(names, items), 1):
    source = ROOT / 'promo' / Path(urlsplit(item['url']).path).name
    if source.suffix != ('.mp4' if item['type'] == 'video' else '.jpg'):
        raise ValueError(name)
    files[f'01-神游详情页/{i:02d}-{name}{source.suffix}'] = source
files['02-封面与图标/封面-1600x900.jpg'] = ROOT / config['cover']
files['02-封面与图标/图标-480x480.png'] = ROOT / config['entryIcon']
files['03-竖版短片/就差一爪-轻爪试炼-1080x1920.mp4'] = release / '就差一爪-轻爪试炼-竖版.mp4'
files['宣传素材总览.jpg'] = ROOT / 'docs/promo.jpg'
copy = f"""《{config['title']}》

{config['summary']}

关于游戏
{config['description']}

操作说明
{config['controls']}

游戏标签
{'、'.join(config['tags'])}

短视频配文

1. 小满睡着了。撞到它会把它吵醒，离得太远又够不着。擦过金环的时候，记得替阿团点一下。

2. 一只白猫、一条红围巾和差半爪的距离。空中还能改一次方向，你会先摘星，还是直奔月牙？

3. 今天的九条路，每条只能跳一次。过关、摘星、擦过乌云都有分。约个朋友，看看谁能把九跳连起来。

素材说明

神游详情页共 8 项，按文件名前两位数字排列。第一段为 21.8 秒玩法短片，六张图依次展示转向、反弹、传送、伸爪、收集和每日挑战。最后一段为 23 秒的轻爪试炼。八项均为 1024 × 556。

封面、游戏图标单独使用。另附 1080 × 1920 竖屏短片，适合手机全屏播放。宣传素材总览仅供选片。

视频使用游戏实际物理与渲染程序重演。手势、镜头、文字和音乐为宣传制作。每日九跳示例取自 2026 年 12 月 20 日的本地路线，未提交线上成绩。
"""
output = release / '就差一爪-神游宣传包.zip'
data = {name: path.read_bytes() for name, path in files.items()}
data['作品资料与配文.txt'] = copy.replace('\n','\r\n').encode('utf-8-sig')
with zipfile.ZipFile(output, 'w') as archive:
    for name, b in data.items():
        info = zipfile.ZipInfo(name, date_time=(2026,12,20,0,0,0))
        info.external_attr = 0o100644 << 16
        archive.writestr(info, b, compress_type=zipfile.ZIP_DEFLATED if name.endswith('txt') else zipfile.ZIP_STORED)
with zipfile.ZipFile(output) as archive:
    if archive.testzip() is not None or archive.namelist() != list(data):
        raise RuntimeError('Archive failed integrity check')
    for name, b in data.items():
        if archive.read(name) != b:
            raise RuntimeError(name + ' differs')
print(f'Press kit: {len(data)} files, {output.stat().st_size:,} bytes')
