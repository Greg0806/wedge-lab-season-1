from pathlib import Path
p=Path(__file__).resolve().parent
(p/'Wedge_Render_39.html').write_text((p/'interface.html').read_text(encoding='utf8').replace('/*CORE*/','\n'.join((p/f).read_text(encoding='utf8') for f in ('wedge.js','render.js'))),encoding='utf8')
