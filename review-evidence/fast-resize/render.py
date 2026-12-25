from PIL import Image, ImageDraw, ImageFont, ImageChops
from pathlib import Path
import sys, json
root = Path(sys.argv[2] if len(sys.argv)>2 else '.')
font_path = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
bold_path = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def font(size, bold=False):
    return ImageFont.truetype(bold_path if bold else font_path, size)
def title(draw, xy, text, size=24):
    draw.text(xy, text, font=font(size,True), fill='#192534')
def label(draw, xy, text, size=18, fill='#415267'):
    draw.text(xy, text, font=font(size), fill=fill)
def cover_source(wide):
    w,h = (600,300) if wide else (300,600)
    im = Image.new('RGB',(w,h))
    d=ImageDraw.Draw(im)
    zones=['#446b91','#126b66','#a6504b']
    for i in range(3):
        box=(i*200,0,(i+1)*200-1,h-1) if wide else (0,i*200,w-1,(i+1)*200-1)
        d.rectangle(box, fill=zones[i])
        pos=(i*200+100,35) if wide else (w//2,i*200+30)
        d.text(pos, ['LEFT','CENTER','RIGHT'][i] if wide else ['TOP','CENTER','BOTTOM'][i], anchor='mm', font=font(20,True),fill='white')
    cx,cy=w//2,h//2
    d.ellipse((cx-82,cy-82,cx+82,cy+82),fill='#ffd56c',outline='white',width=3)
    d.ellipse((cx-49,cy-49,cx+49,cy+49),outline='#183b42',width=5)
    d.line((cx-33,cy,cx+33,cy),fill='#183b42',width=5)
    d.line((cx,cy-33,cx,cy+33),fill='#183b42',width=5)
    d.text((cx,cy+105),'SUBJECT',anchor='mm',font=font(17,True),fill='white')
    return im
if sys.argv[1]=='inputs':
    for name in ['wide','tall']:
        cover_source(name=='wide').save(root/f'cover-{name}-input.png')
    sys.exit()
def alpha_img(name):
    size=(512,256) if name=='input' else (128,64)
    return Image.frombytes('RGBA',size,(root/f'alpha-{name}.rgba').read_bytes())
def composite(im,bg):
    canvas=Image.new('RGBA',im.size,bg)
    canvas.alpha_composite(im)
    return canvas.convert('RGB')
alpha=Image.new('RGB',(1120,580),'#f6f8fb')
d=ImageDraw.Draw(alpha)
title(d,(32,24),'Alpha-weighted resize | Box 4:1',28)
label(d,(32,62),'Same synthetic RGBA input and filter. Output pixels shown at 2.5× on light and dark backgrounds.')
for j,(name,heading) in enumerate([('before','Before'),('after','After'),('reference','Float reference')]):
    x=32+j*360
    title(d,(x,108),heading)
    im=alpha_img(name).resize((320,160),Image.Resampling.NEAREST)
    alpha.paste(composite(im,'#ffffff'),(x,148))
    alpha.paste(composite(im,'#172335'),(x,324))
    label(d,(x,493),{'before':'Two Alpha round trips','after':'One Alpha round trip','reference':'Analytical box average'}[name],16)
metrics=json.loads((root/'alpha-metrics.json').read_text())
label(d,(32,535),f"Mean straight RGB error vs reference: {metrics['before']['meanStraightRgbError']:.2f} → {metrics['after']['meanStraightRgbError']:.2f} (8-bit channels, reference alpha > 0).",18)
alpha.save(root/'alpha-comparison.png',optimize=True)
cover=Image.new('RGB',(1100,680),'#f6f8fb')
d=ImageDraw.Draw(cover)
title(d,(32,22),'Cover | Center crop on both axes',28)
label(d,(32,61),'300 × 300 output from 600 × 300 or 300 × 600 synthetic input')
for i,(name,heading) in enumerate([('wide','Landscape'),('tall','Portrait')]):
    y=105+i*275
    label(d,(32,y),heading,20)
    original=Image.open(root/f'cover-{name}-input.png').convert('RGB')
    orig=original.copy()
    # Show the expected centered crop as a thin rectangle on the original.
    box=(150,0,449,299) if name=='wide' else (0,150,299,449)
    ImageDraw.Draw(orig).rectangle(box,outline='#fff4aa',width=4)
    orig.thumbnail((320,230),Image.Resampling.LANCZOS)
    cover.paste(orig,(32+(320-orig.width)//2,y+37+(230-orig.height)//2))
    expected=original.crop((150,0,450,300) if name=='wide' else (0,150,300,450))
    before=Image.open(root/f'cover-{name}-before.png').convert('RGB')
    after=Image.open(root/f'cover-{name}-after.png').convert('RGB')
    for j,(im,heading) in enumerate([(before,'Before'),(after,'After')]):
        x=395+j*315
        label(d,(x,y),heading,20)
        cover.paste(im.resize((230,230),Image.Resampling.NEAREST),(x,y+37))
    before_diff=sum(p!=(0,0,0) for p in ImageChops.difference(before,expected).getdata())
    after_diff=sum(p!=(0,0,0) for p in ImageChops.difference(after,expected).getdata())
    label(d,(895,y+6),f'{before_diff:,} → {after_diff:,} pixels differ',14)
    print(name,before_diff,after_diff)
cover.save(root/'cover-comparison.png',optimize=True)
