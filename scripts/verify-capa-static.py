"""Static built HTML audit, not a substitute for real browser/mobile QA."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit
import re,json
root=Path('dist')
routes={x.strip().split()[0] for x in (root/'_redirects').read_text().splitlines() if x.strip() and not x.startswith('#') and x.strip().split()[-1]=='200'}
public=routes-{'/admin','/admin-login'}|{'/'}
class Scan(HTMLParser):
 def __init__(self): super().__init__(convert_charrefs=True);self.tags=[];self.text=[];self.skip=0
 def handle_starttag(self,t,a):
  self.tags.append((t,dict(a)))
  if t in ('script','style'):self.skip+=1
 def handle_endtag(self,t):
  if t in ('script','style') and self.skip:self.skip-=1
 def handle_data(self,d):
  if not self.skip:self.text.append(d)
summary={}
for path in sorted(public):
 fn=root/('index.html' if path=='/' else '_kp-seo/'+path[1:].replace('/','-')+'.html')
 src=fn.read_text();p=Scan();p.feed(src)
 tags=p.tags;text=' '.join(p.text)
 assert len([1 for t,a in tags if t=='h1'])==1,(path,'H1')
 assert any(t=='a' and 'kp-nav-whatsapp' in a.get('class','').split() and a.get('href')=='https://wa.me/918077256498' and a.get('aria-label') for t,a in tags),(path,'mobile direct WhatsApp link')
 assert any(t=='a' and 'kp-launch-banner' in a.get('class','').split() and a.get('href')=='/academy/cbam#cbam-interest' for t,a in tags),(path,'launch banner CTA')
 assert 'CBAM Practical Masterclass launching soon' in text,(path,'launch banner copy')
 assert 'operations@kaiprakriti.com' in src and '918077256498' in src,(path,'new contact details')
 assert not re.search(r'kaiprakriti@gmail\.com|7300513512',src,re.I),(path,'stale contact')
 assert not any(t=='form' for t,a in tags),(path,'no JS fallback form')
 assert all('disabled' in a for t,a in tags if t=='button'),(path,'non-inert button')
 assert not any(t=='script' and 'accounts.google.com/gsi' in a.get('src','') for t,a in tags),(path,'active GIS')
 for t,a in tags:
  if t=='a':
   href=a.get('href','')
   if href.startswith('/') and not href.startswith('//'):
    clean=urlsplit(href).path.rstrip('/') or '/'
    assert clean in public or (root/clean.lstrip('/')).is_file(),(path,'link',href)
  if t in ('img','script'):
   u=a.get('src','')
   if u.startswith('/'):assert (root/u.lstrip('/')).is_file(),(path,'asset',u)
   if t=='img':
    assert 'alt' in a,(path,'alt missing')
    for part in a.get('srcset','').split(','):
     u=part.strip().split()[0] if part.strip() else ''
     if u.startswith('/'):assert (root/u.lstrip('/')).is_file(),(path,'srcset',u)
 assert len(text.split())>90,(path,'substantive body')
 summary[path]={'html_bytes':fn.stat().st_size,'words':len(text.split()),'h1':1,'internal_links':sum(t=='a' and a.get('href','').startswith('/') for t,a in tags),'images':sum(t=='img' for t,a in tags)}
 if path=='/':
  assert sum(t=='article' and 'challenge-card' in a.get('class','') for t,a in tags)==4
  assert '2025/2083' in text and '2025/2547' in text
  assert '2023/1773' not in text
 if path in ('/','/academy','/academy/cbam','/contact'): assert 'Online enquiry and course interest forms need JavaScript' in text
 if path=='/academy/cbam': assert any(a.get('id')=='cbam-interest' for t,a in tags),(path,'form anchor')
 assert 'noindex, nofollow' in src
print(json.dumps({'public_routes':len(public),'passed':True,'checks':summary},indent=2))
