"""Produce optimized derivatives of existing user-owned images; preserves originals."""
from pathlib import Path
from PIL import Image
from json import dumps
root=Path(__file__).resolve().parents[1]
sources={'hills':'v14_hero_hills_1798197389087.jpg','cbam':'v14_topic_cbam_1798197387055.jpg','brsr':'v14_topic_brsr_1798197389668.jpg','ghg':'v14_topic_ghg_1798197388074.jpg','carbon':'v14_topic_carbon_1798197390313.jpg','academy':'v14_topic_academy_1798197391807.jpg'}
dest=root/'public/media';dest.mkdir(exist_ok=True,parents=True)
stats={}
for key,filename in sources.items():
 p=root/'src/assets/images'/filename
 with Image.open(p) as im:
  im=im.convert('RGB'); stats[key]={'original_bytes':p.stat().st_size,'variants':{}}
  for w in (320,640,828,1280):
   actual=min(w,im.width);size=(actual,round(im.height*actual/im.width))
   out=dest/f'{key}-{w}.webp';im.resize(size,Image.Resampling.LANCZOS).save(out,'WEBP',quality=78,method=6)
   stats[key]['variants'][str(w)]={'bytes':out.stat().st_size,'dimensions':list(size)}
logo=root/'public/assets/aistudio/Gemini_Generated_Image_k4gci8k4gci8k4gc_180c18ea.png'
with Image.open(logo) as im:
 im=im.convert('RGBA');im.thumbnail((256,256),Image.Resampling.LANCZOS)
 out=dest/'logo-256.webp';im.save(out,'WEBP',quality=90,method=6)
 stats['logo']={'original_bytes':logo.stat().st_size,'webp_bytes':out.stat().st_size,'dimensions':list(im.size)}
print(dumps(stats,indent=2))
