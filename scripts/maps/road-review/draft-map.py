"""離線選線圖。用法見 python3 draft-map.py --help。"""
import argparse
import csv
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory

os.environ.setdefault("MPLCONFIGDIR", "/tmp/roads074-mpl")
os.environ.setdefault("XDG_CACHE_HOME", "/tmp/roads074-cache")
import matplotlib as mpl
mpl.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patheffects as pe
import numpy as np
from fontTools.ttLib import TTFont
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib.colors import LinearSegmentedColormap, to_rgb
from matplotlib.font_manager import FontProperties
from matplotlib.lines import Line2D
from matplotlib.ticker import MaxNLocator

HERE = Path(__file__).resolve().parent
INK, PAPER, WATER = "#253c38", "#f8f3e6", "#206483"
ROUTES = {
    "主路": ("#992f18", 1.75, "-"),
    "支路與小徑": ("#6a4531", .95, (0, (3, 1.6))),
    "船程": ("#344d94", 2.5, (0, (4, 2))),
    "沿海路": ("#006559", 1.85, "-"),
    "運糧線": ("#96205c", 2.35, "-"),
    "封閉舊路": ("#493379", 2.4, (0, (2, 1.45))),
}
MARKS = {"橋": ("s", "#163c54"), "渡船": ("D", "#157fb2"),
         "踏石": ("o", "#186358"), "待查": ("^", "#c76212")}


def kind(i, name):
    if i == 32:
        return "封閉舊路"
    if i in (5, 15, 31, 33, 34) or "運糧" in name:
        return "運糧線"
    if i == 93:
        return "船程"
    if i in (21, 22, 23, 24, 36) or "海岸" in name:
        return "沿海路"
    if 37 <= i <= 90 or "小徑" in name or "聯絡" in name:
        return "支路與小徑"
    return "主路"


def relief(path):
    z = np.fromfile(path, dtype="<f4").reshape(1680, 1200)
    ramp = LinearSegmentedColormap.from_list("山色", [
        (h/6200, c) for h, c in [(0, "#c8d6ae"), (300, "#95af81"), (850, "#779572"),
        (1650, "#cebc8c"), (2400, "#bf966c"), (3600, "#977662"), (5200, "#dcdbd9"),
        (6200, "#ffffff")]], N=1024)
    rgb = ramp(np.clip(z/6200, 0, 1))[:, :, :3]
    sy, sx = np.gradient(np.maximum(z, 0), 250)
    # 西北光，抬亮背陰坡以便核對路線。
    light = (1+3*(sy+sx))/np.sqrt(1+18*(sx*sx+sy*sy))
    rgb = np.clip(rgb * (.72+.31*light[:, :, None]), 0, 1)
    rgb[z == -2] = to_rgb("#bad4d9")
    rgb[z == -1] = to_rgb("#74adbd")
    return np.uint8(rgb*255)


def label(ax, x, y, text, **kw):
    return ax.text(x, y, text, fontproperties=FONT, **kw)


def border(fig, title, caption, foot, page):
    for x, y, text, size, align in [
        (.042, .965, title, 24, "left"), (.958, .962, caption, 12, "right"),
        (.042, .024, foot, 10.5, "left"), (.958, .024, f"道路選線稿   /   {page:02d}", 10.5, "right")]:
        fig.text(x, y, text, fontproperties=FONT, fontsize=size, color=INK, va="center", ha=align)


def map_page(pdf, folder, grid, drafts, crossings):
    fig = plt.figure(figsize=(13, 19), facecolor=PAPER)
    border(fig, "王國全境道路", f"{len(drafts)} 條選線與縱剖面    /    250 公尺地形格",
           "過水點為初選。共用路段疊繪，路線編號對照後頁。海拔採王國模擬地形。", 1)
    ax = fig.add_axes([.042, .057, .916, .879])
    ax.imshow(relief(grid/"z"), extent=(0,1200,1680,0), interpolation="bilinear")
    rivers = json.loads((grid/"rivers.json").read_text())
    rivers.extend(r["path"] for r in json.loads((HERE/"north-flows.json").read_text()))
    for i, path in enumerate(rivers):
        ax.plot(*zip(*path), color=WATER, lw=1.45 if i < 5 else 1.05, zorder=1)
    order = ["支路與小徑", "主路", "沿海路", "運糧線", "封閉舊路", "船程"]
    z = np.fromfile(grid/"z", dtype="<f4").reshape(1680, 1200)
    for r in sorted(drafts, key=lambda r: order.index(r["kind"])):
        c, w, dash = ROUTES[r["kind"]]
        x, y = zip(*r["path"])
        ax.plot(x, y, color=PAPER, lw=w+1.55, solid_capstyle="round")
        if r["kind"] == "船程":
            c,w,dash=ROUTES["沿海路"]
        ax.plot(x, y, color=c, lw=w, ls=dash, solid_capstyle="round")
        if r["id"] in (21,93):
            # 依格心海岸分開陸段、船程。海面不以道路實線表示。
            vertices=np.asarray(r["path"])
            km=np.r_[0,np.cumsum(np.linalg.norm(np.diff(vertices,axis=0),axis=1))]
            d=np.linspace(0,km[-1],int(km[-1]*2)+1)
            u,v=np.interp(d,km,x),np.interp(d,km,y)
            sea=z[v.astype(int),u.astype(int)]==-2
            u[~sea]=np.nan
            ax.plot(u,v,color=PAPER,lw=3.9)
            c,w,dash=ROUTES["船程"]
            ax.plot(u,v,color=c,lw=w,ls=dash)
    for x, y, mark in sorted(set((float(m["X"]), float(m["Y"]), m["mark"]) for m in crossings)):
        marker, c = MARKS[mark]
        ax.scatter(x, y, marker=marker, color=c, s=17, edgecolor=PAPER, linewidth=.65, zorder=4)
    stops = json.loads((grid/"stops.json").read_text())
    occupied = []
    for s in stops:
        x, y = s["at"]
        name = s["name"]
        side = -1 if name in ("梨坡關", "衡塔", "石磨鎮", "風鈴哨塔", "路塔", "三燈港", "東橋遺址", "雲上牧場") else 1
        dy = {"舊渡口":-14, "晚梨村":-17, "長明城":-17, "灰渡":14, "衡塔":-11, "七井礦場":-17}.get(name, 0)
        ax.scatter(x, y, s=60, facecolor="#763419", edgecolor=PAPER, linewidth=1.45, zorder=6)
        label(ax, x+side*10, y+dy, name, fontsize=14, va="center", ha="left" if side > 0 else "right",
              color=INK, zorder=7, path_effects=[pe.withStroke(linewidth=3.9, foreground=PAPER)])
        occupied.extend([(x, y), (x+side*40, y+dy), (x+side*72, y+dy)])
    for r in drafts:
        if r["id"] > 40 and r["id"]<91:
            continue
        path = np.array(r["path"])
        for f in (.5, .34, .66, .25, .75, .16, .84):
            x, y = path[int(f*(len(path)-1))]
            if all(np.hypot(x-a,y-b)>30 for a,b in occupied):
                ax.text(x, y, str(r["id"]), fontsize=8.4, color=PAPER, ha="center", va="center", zorder=5,
                        bbox=dict(boxstyle="circle,pad=.24", fc=ROUTES[r["kind"]][0], ec=PAPER, lw=.6))
                occupied.append((x,y))
                break
    ax.set(xlim=(0,1200), ylim=(1680,0), xticks=[], yticks=[])
    for spine in ax.spines.values():
        spine.set_color(INK)
    ax.annotate("", (1128,48), (1128,110), arrowprops=dict(arrowstyle="-|>", color=INK, lw=2, mutation_scale=19))
    label(ax,1128,37,"北",ha="center",fontsize=14,color=INK)
    for i in range(4):
        ax.plot([40+i*50,90+i*50], [1620,1620], color=INK if i%2==0 else PAPER, lw=5, solid_capstyle="butt")
    for x, s in [(40,"0"), (140,"25"), (240,"50 公里")]:
        label(ax,x,1648,s,fontsize=12,color=INK,ha="center")
    badges = [Line2D([],[],color=c,lw=w+.75,ls=ls,label=k) for k,(c,w,ls) in ROUTES.items()]
    badges += [Line2D([],[],color=WATER,lw=1.4,label="主要水系")]
    badges += [Line2D([],[],marker=marker,color=c,ls="",label=k) for k,(marker,c) in MARKS.items()]
    fig.legend(handles=badges, loc="lower center", ncol=11, bbox_to_anchor=(.5,.032), frameon=False,
               prop=FontProperties(fname=FONT.get_file(), size=10.5), columnspacing=.92, handlelength=2)
    fig.savefig(folder/"draft-map.jpg", dpi=175, pil_kwargs={"quality":93})
    pdf.savefig(fig, dpi=140)
    plt.close(fig)


def profiles(pdf, drafts, crossings):
    for start in range(0,len(drafts),8):
        fig, axes = plt.subplots(4, 2, figsize=(13,17.8), facecolor=PAPER)
        fig.subplots_adjust(left=.078,right=.955,top=.889,bottom=.072,hspace=.66,wspace=.25)
        border(fig, "道路縱剖面", "橫軸   累計公里      /      縱軸   海拔公尺",
               "各圖依路長及高差分別縮放。坡度以距離和高差換算，線條斜角無法直接比較。過水符號同首頁。", start//8+2)
        for j, ax in enumerate(axes.flat):
            if start+j >= len(drafts):
                ax.axis("off")
                continue
            r=drafts[start+j]
            c=ROUTES[r["kind"]][0]
            x,y=np.asarray(r["section"], dtype=float).T
            hi,lo=y.max(), y.min()
            pad=max(3.,(hi-lo)*.12)
            ax.set_facecolor("#fffdf6")
            ax.fill_between(x,lo-pad,y,color=c,alpha=.12)
            ax.plot(x,y,color=c,lw=1.55)
            for k,(marker,color) in MARKS.items():
                pts=[float(row["距起點公里"]) for row in crossings if int(row["故事序"])==r["id"] and row["mark"]==k]
                if pts:
                    ax.scatter(pts,np.interp(pts,x,y),color=color,marker=marker,s=26,zorder=3,edgecolor=PAPER,linewidth=.5)
            ax.set(xlim=(0,max(x[-1],.01)),ylim=(max(0,lo-pad),hi+pad))
            ax.xaxis.set_major_locator(MaxNLocator(6))
            ax.yaxis.set_major_locator(MaxNLocator(5))
            ax.tick_params(labelsize=9, colors=INK)
            for spine in ax.spines.values():
                spine.set_color("#bcb6a4")
            ax.grid(color="#918975",alpha=.24,lw=.62)
            title=f'{r["id"]:02d}   {r["name"]}'
            label(ax,0,1.24,title,transform=ax.transAxes,fontsize=min(16,248/max(1,len(title))),color=INK)
            if "grade" in r:
                extra=f'含船程 {r["sea"]:.1f} 公里' if r["sea"]>0 else f'最大縱坡 {r["grade"]:.1f}%'
                label(ax,1,1.24,extra,transform=ax.transAxes,fontsize=10.5,color=INK,ha="right")
            label(ax,0,1.075,f'{r["kind"]}    /    {x[-1]:.2f} 公里    /    最低 {lo:.0f} 公尺    最高 {hi:.0f} 公尺',
                  transform=ax.transAxes,fontsize=11,color=c)
        pdf.savefig(fig)
        plt.close(fig)


def render(grid, folder):
    drafts=sorted(json.loads((HERE/"draft.json").read_text()),key=lambda r:r["id"])
    for r in drafts:
        r["kind"]=kind(r["id"],r["name"])
    if (folder/"draft.csv").exists():
        with (folder/"draft.csv").open(encoding="utf-8-sig") as f:
            summary={int(row["序"]): row for row in csv.DictReader(f)}
        for r in drafts:
            row=summary[r["id"]]
            if row["路線"]!=r["name"] or abs(float(row["總公里"])-r["section"][-1][0])>.01:
                raise ValueError(f'路線與里程表不符 {r["name"]}')
            r["grade"]=float(row["最大縱坡%"])
            r["sea"]=float(row["海公里"])
    with (folder/"draft-water.csv").open(encoding="utf-8-sig") as f:
        crossings=list(csv.DictReader(f))
    for row in crossings:
        value=row["方案"]
        row["mark"]="橋" if "橋" in value else value if value in MARKS else "待查"
    with PdfPages(folder/"draft-map.pdf",metadata={"Title":"王國道路選線與縱剖面"}) as pdf:
        map_page(pdf,folder,grid,drafts,crossings)
        profiles(pdf,drafts,crossings)


if __name__=="__main__":
    parser=argparse.ArgumentParser(description="由離線格網及選線 JSON、過水 CSV 繪製全境圖與道路縱剖面")
    parser.add_argument("grid",type=Path,nargs="?",default=Path("/tmp/roadgrid2"))
    parser.add_argument("folder",type=Path,nargs="?",default=HERE/"../../../assets/map/roads074/audit")
    args=parser.parse_args()
    with TemporaryDirectory() as tmp:
        face=Path(tmp)/"serif.otf"
        TTFont("/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc",fontNumber=3).save(face)
        FONT=FontProperties(fname=face)
        render(args.grid,args.folder)
