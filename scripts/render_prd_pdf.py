import markdown,sys
src=open('docs/resquemyweb/PRD_ResqueMyWeb_v3.md',encoding='utf-8').read()
body=markdown.markdown(src,extensions=['tables','fenced_code','sane_lists','toc'])
css="""@page{size:A4;margin:16mm 14mm}body{font-family:'Noto Sans','Liberation Sans',Arial,sans-serif;font-size:10.5pt;line-height:1.45;color:#1d1d1f}
h1{font-size:19pt;border-bottom:2px solid #2b59c3;padding-bottom:4px;margin-top:26px;page-break-after:avoid;color:#14213d}
h2{font-size:14pt;margin-top:18px;color:#2b59c3;page-break-after:avoid}h3{font-size:12pt;page-break-after:avoid}
table{border-collapse:collapse;width:100%;margin:8px 0;font-size:9.5pt}th,td{border:1px solid #ccd;padding:4px 6px;vertical-align:top;text-align:left}
th{background:#eef2fb}tr{page-break-inside:avoid}code{font-family:'Liberation Mono',monospace;font-size:9pt;background:#f3f4f6;padding:0 3px;border-radius:3px}
pre{background:#f6f8fa;border:1px solid #e1e4e8;padding:8px;font-size:8.3pt;white-space:pre-wrap;word-break:break-word}pre code{background:none;padding:0}
hr{border:none;border-top:1px solid #ddd}"""
open('/tmp/prd.html','w',encoding='utf-8').write(f"<!doctype html><html><head><meta charset='utf-8'><title>ResqueMyWeb PRD v3</title><style>{css}</style></head><body>{body}</body></html>")
