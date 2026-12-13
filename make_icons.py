from PIL import Image, ImageDraw, ImageFont

FONT = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf"

def rounded_bg(size, radius_ratio=0.22, bg=(11,11,13)):
    img = Image.new("RGBA", (size, size), (0,0,0,0))
    d = ImageDraw.Draw(img)
    r = int(size*radius_ratio)
    d.rounded_rectangle([0,0,size-1,size-1], radius=r, fill=bg+(255,))
    return img, d

def draw_glyph(size, scale=1.0, full_bleed=False):
    if full_bleed:
        img = Image.new("RGBA", (size,size), (11,11,13,255))
    else:
        img,_ = rounded_bg(size)
    d = ImageDraw.Draw(img)

    cx = size/2
    # phone body (rounded rect) representing the vertical preview
    w = size*0.42*scale
    h = size*0.66*scale
    t = size*0.018*scale
    x0, y0 = cx-w/2, size/2-h/2
    x1, y1 = cx+w/2, size/2+h/2
    rad = size*0.085*scale
    d.rounded_rectangle([x0,y0,x1,y1], radius=rad, outline=(255,255,255,235), width=int(max(2,t)))

    # script lines inside
    lines = [(0.62,), (0.78,), (0.70,), (0.84,), (0.55,)]
    lh = size*0.038*scale
    gap = size*0.058*scale
    total = gap*(len(lines)-1)
    sy = size/2 - total/2 + size*0.01*scale
    for i,(frac,) in enumerate(lines):
        lw = w*frac*0.92
        alpha = 245 if i in (1,2) else 150
        d.rounded_rectangle(
            [cx-lw/2, sy+i*gap-lh/2, cx+lw/2, sy+i*gap+lh/2],
            radius=lh/2, fill=(255,255,255,alpha)
        )

    # rec dot (top-right of the phone) : red accent
    dr = size*0.052*scale
    dcx, dcy = x1 - w*0.145, y0 + h*0.075
    d.ellipse([dcx-dr, dcy-dr, dcx+dr, dcy+dr], fill=(255,59,48,255))

    return img

# 192 / 512 (any)
for s in (192, 512):
    draw_glyph(s).save(f"work/teleprompter-web/icons/icon-{s}.png")

# maskable: full bleed, glyph shrunk to ~62% safe zone
draw_glyph(512, scale=0.62, full_bleed=True).save("work/teleprompter-web/icons/icon-maskable-512.png")

# apple touch icon : opaque bg, no transparency
a = Image.new("RGBA", (180,180), (11,11,13,255))
g = draw_glyph(180, scale=0.92)
a.alpha_composite(g)
a.convert("RGB").save("work/teleprompter-web/icons/apple-touch-icon.png")

print("ok")
