from pathlib import Path
Path('dist/server').mkdir(parents=True,exist_ok=True)
from pathlib import Path
import base64,json
w=Path('web')
files={('/' if x=='index.html' else '/'+x):[t,base64.b64encode((w/x).read_bytes()).decode() if x=='art.webp' else (w/x).read_text()] for x,t in [('index.html','text/html; charset=utf-8'),('art.webp','image/webp'),('style.css','text/css'),('app.js','text/javascript'),('exposure.js', 'text/javascript'),('studio.js', 'text/javascript'),('conversation.js', 'text/javascript'),('chat.js', 'text/javascript'),('model.js', 'text/javascript'),('sw.js', 'text/javascript')]}
Path('dist/server/index.js').write_text(Path('worker.js').read_text()+'\nconst files='+json.dumps(files))
