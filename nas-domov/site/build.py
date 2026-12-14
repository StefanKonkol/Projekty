from pathlib import Path
import base64,json,mimetypes
src=Path('src')
data={}
for item in sorted((src/'assets').iterdir()):
    content_type={'webmanifest':'application/manifest+json','js':'text/javascript; charset=utf-8','html':'text/html; charset=utf-8','css':'text/css; charset=utf-8'}.get(item.suffix[1:],mimetypes.guess_type(item.name)[0])
    data['/'+item.name]=[content_type,base64.b64encode(item.read_bytes()).decode()]
Path('dist/.openai').mkdir(parents=True,exist_ok=True)
Path('dist/server').mkdir(parents=True,exist_ok=True)
Path('dist/.openai/hosting.json').write_bytes(Path('.openai/hosting.json').read_bytes())
Path('dist/server/index.js').write_text('const assets='+json.dumps(data,separators=(',',':'))+';\n'+(src/'worker.mjs').read_text())
