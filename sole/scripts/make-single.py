import base64, io, json, re, sys, glob, os
from PIL import Image
root, out = sys.argv[1], sys.argv[2]
d = os.path.join(root, "dist-single")
html = open(os.path.join(d, "index.html")).read()
imgs = {}
for f in sorted(glob.glob(os.path.join(root, "public/assets/**/*.webp"), recursive=True)):
    rel = os.path.relpath(f, os.path.join(root, "public"))
    name = os.path.basename(f)[:-5]
    if name in ("side", "front", "back", "top"):
        im = Image.open(f)
        if im.width > 1100:
            im = im.resize((1100, round(im.height * 1100 / im.width)), Image.LANCZOS)
        b = io.BytesIO(); im.save(b, "WEBP", quality=74, method=6); data = b.getvalue()
    else:
        data = open(f, "rb").read()
    imgs[rel] = "data:image/webp;base64," + base64.b64encode(data).decode()
def inline_css(m):
    href = m.group(1); return "<style>" + open(os.path.join(d, href)).read() + "</style>"
html = re.sub(r'<link rel="stylesheet"[^>]*href="\./([^"]+)"[^>]*>', inline_css, html)
html = re.sub(r'<link rel="preload" as="image"[^>]*>\n?', "", html)
def inline_js(m):
    js = open(os.path.join(d, m.group(1))).read().replace("</script", "<\\/script")
    return '<script type="module">' + js + "</script>"
html = re.sub(r'<script type="module" crossorigin src="\./([^"]+)"></script>', inline_js, html)
data = "<script>window.__SOLE_IMG=" + json.dumps(imgs, separators=(",", ":")) + "</script>"
html = html.replace("</head>", data + "\n</head>", 1)
assert "src=\"./assets" not in html and "href=\"./assets" not in html, "unresolved asset"
open(out, "w").write(html)
print(len(imgs), "images", round(len(html) / 1e6, 1), "MB")
