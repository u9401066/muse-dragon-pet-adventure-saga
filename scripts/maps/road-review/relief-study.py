"""獨立選址試算。讀取 survey-grid 與 star-pass 的暫存檔，不改遊戲地形。"""
import os, sys, json, heapq
from pathlib import Path
os.environ.setdefault('MPLCONFIGDIR','/tmp/roads074-mpl')
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter, distance_transform_edt
import matplotlib as mpl
mpl.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.patheffects as pe
from matplotlib.font_manager import FontProperties
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib.colors import LinearSegmentedColormap
from fontTools.ttLib import TTFont

base=Path(sys.argv[1])
root=Path(__file__).resolve().parent
out=root/'../../../assets/map/roads074/audit'
trial=json.loads((base/'trial.json').read_text())
sites=json.loads((base/'sites.json').read_text())
routes=json.loads((root/'draft.json').read_text())
z=np.fromfile(base/'z','<f4').reshape(1680,1200)
points={p['name']:p['at'] for p in trial['stops']}
# 沿主稜走向以距離控制高度和左右坡寬。不同側的谷口位置錯開，切溝往下游展寬。
def ridge(x,y,controls,phase=0):
    t,c,h,w=np.array(controls).T
    u=np.clip(y,t[0],t[-1])
    axis,rise,width=PchipInterpolator(t,np.stack([c,h,w],axis=1))(u).transpose(2,0,1)
    a=x-axis
    s=(u+phase)*.29+.57*np.sin(.37*u)+.105*a
    d=np.abs(a)/(width*(1+.12*np.sin(s*.6)*np.sign(a)))
    fan=np.sin(s+.8*np.sin(s*.45))+.55*np.sin(s*2.36+.1*a)+.23*np.cos(4*s+.1*a)
    cross=d*(1-.17*fan*np.minimum(1,d*2.4))
    return rise*np.maximum(0,1-cross**1.55)**2
def soft(t):
    t=t.clip(0,1)
    return t*t*(3-2*t)
def shield(x,y,paths,limit):
    seeds=np.ones(x.shape,bool)
    for line in paths:
        for a,b in zip(line,line[1:]):
            if max(a[0],b[0])<x.min()-2 or min(a[0],b[0])>x.max()+2 or max(a[1],b[1])<y.min()-2 or min(a[1],b[1])>y.max()+2:continue
            p=np.linspace(a,b,2+int(2*np.hypot(a[0]-b[0],a[1]-b[1])))
            i,j=np.floor(p-[x[0,0]-.5,y[0,0]-.5]).astype(int).T
            m=(i>=0)&(i<x.shape[1])&(j>=0)&(j<x.shape[0])
            seeds[j[m],i[m]]=False
    return soft((distance_transform_edt(seeds)-2)/limit) if not seeds.all() else 1
def flood(a,parents=None):
    # 除了圖框和負高程水域，沒有另挖出水孔。
    seen=a<0
    seen[[0,-1],:]=True
    seen[:,[0,-1]]=True
    q=[(a[j,i],j,i) for j,i in np.argwhere(seen)]
    heapq.heapify(q)
    b=a.copy()
    while q:
        h,j,i=heapq.heappop(q)
        for r in range(max(0,j-1),min(j+2,len(a))):
            for k in range(max(i-1,0),min(i+2,a.shape[1])):
                if seen[r,k]:continue
                if parents is not None:parents.append((r,k,j,i))
                seen[r,k]=True
                b[r,k]=max(h,a[r,k])
                heapq.heappush(q,(b[r,k],r,k))
    return b
def change(i,x,y,h):
    if i==0:
        # 主稜西南西往東北東。避開舊河原與西北來路，東南支稜伸入現有岬端。
        main=ridge(y,x,[(982,1246,0,9),(1003,1240,190,15),(1017,1233,365,21),
          (1028,1232,285,20),(1043,1224,651,25),(1052,1220,418,19),
          (1061,1220,463,18),(1077,1217,219,15),(1097,1224,0,7)])
        arm=ridge(x,y,[(1229,999,0,6),(1247,1002,177,12),(1255,1010,133,14),
          (1261,1020,211,15),(1269,1034,138,13),(1280,1040,262,12),
          (1288,1046,230,10),(1297,1048,425,9),(1302,1048,404,8)],4)
        spur=ridge(x,y,[(1220,1043,0,8),(1238,1054,196,14),(1250,1059,138,13),
          (1264,1064,163,11),(1287,1074,0,6)],7)
        dh=np.maximum(main,spur)+.3*np.minimum(main,spur)
    if i==1:
        # 紙坊對岸東麓，書庫對岸兩河間的低稜，西北側保留原來的坡腳。
        dh=ridge(x,y,[(612,408,0,14),(641,404,218,21),(664,393,345,23),(675,394,229,24),
          (691,383,250,20),(711,375,0,10)])
        dh+=ridge(x,y,[(757,315,0,5),(775,308,115,9),(791,299,175,15),
          (801,300,138,14),(814,290,185,18),(831,285,0,10)],9)
        dh+=ridge(x,y,[(633,239,0,14),(662,257,130,24),(675,253,88,23),
          (704,230,209,32),(725,214,137,31),(748,190,167,27),(790,161,0,12)],14)
    if i==2:
        # 牧場以北保留風切河，東側接回環谷山肩，西南留通道。
        dh=ridge(x,y,[(532,936,0,14),(550,948,72,15),(571,950,157,15),
          (590,939,105,14),(599,944,65,15),(612,944,0,10)])
        dh+=ridge(y,x,[(857,625,0,6),(878,635,100,11),(910,631,180,14),
          (932,637,145,15),(951,646,0,10)],13)
    corridor=shield(x,y,trial['water']+trial['roads']+[r['path'] for r in routes],7)
    shore=soft((distance_transform_edt(h>0)-2)/9)
    add=gaussian_filter(dh,1)*corridor*shore
    if i==0:
        # 岬端的海崖用海岸格線收坡，陸側接低鞍。避免沿用一般海灘數公里的緩降。
        cx,cy=sites['coast'][1]['at']
        cliff=soft((distance_transform_edt(h>=0)-.5)/2.5)
        prom=np.maximum(0,gaussian_filter(arm,.78)*cliff)
        add=np.maximum(add,prom*corridor)
        crown=soft((4-np.hypot(x-cx,y-cy))/3)*cliff*corridor
        add+=crown*np.maximum(0,425-h-add)
    # 道路、水道的原排水出口不可被新稜封住。沿原溢流路徑往下游傳遞水位上限。
    parents=[]
    spill=flood(h,parents)
    original=spill-h
    cap=np.where((corridor==0)|(h<0),spill,np.inf)
    for r,k,j,l in reversed(parents):
        cap[j,l]=min(cap[j,l],cap[r,k])
    add=np.minimum(add,cap-h)
    a=h+add
    # 其他區域只填因試算增加的窪深，原有窪地保留。
    filled=np.maximum(a,flood(a)-original)
    after=flood(filled)-filled
    assert (after-original).max()<.001 and np.abs(filled-h)[corridor==0].max()<.001
    print(i,'原最高、試算最高、抬高最多、試算新增最大窪深、保護帶最高變動',*[round(v,2) for v in (h.max(),filled.max(),(filled-h).max(),(after-original).max(),np.abs(filled-h)[corridor==0].max())])
    if i==0:
        from scipy.ndimage import map_coordinates
        def profile(a,b):
            u,v=np.linspace(a,b,501).T
            return map_coordinates(filled,[v-y.min(),u-x.min()],order=1)
        print('岬角塔基四格',filled[(np.abs(x-cx)<1)&(np.abs(y-cy)<1)])
        summit=np.unravel_index(np.argmax(filled),filled.shape)
        print('主峰',x[summit],y[summit],'岬端往北 4 km 高程',profile([cx,cy],[cx,cy-16])[::100])
    return filled

fontfile=base/'serif.otf'
TTFont('/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc',fontNumber=3).save(fontfile)
f=FontProperties(fname=fontfile)
ink='#23423e';paper='#fbf6e8';rust='#903818'
ramp=LinearSegmentedColormap.from_list('earth',['#adc9ab','#e3deb0','#eac79c','#c79673','#a06851','#f3ecdc'])
outline=[pe.withStroke(linewidth=3,foreground=paper)]
def text(ax,x,y,s,n=11,**kw):
    ax.text(x,y,s,fontproperties=f,fontsize=n,color=ink,path_effects=outline,**kw)
def label(fig,x,y,s,n=12,col=ink):
    fig.text(x,y,s,fontproperties=f,fontsize=n,color=col)
def terrain(ax,v,h,step,ran,labels):
    a,b,c,d=v
    gy,gx=np.gradient(h)
    rgb=ramp(((h-ran[0])/(ran[1]-ran[0])).clip(0,1))[:,:,:3]
    rgb=(rgb*(1+.24*np.tanh((gx+gy)/step*2))[:,:,None]).clip(0,1)
    rgb[h<0]=[.59,.77,.8]
    ax.imshow(rgb,extent=(a,b,d,c),interpolation='bilinear')
    levels=np.arange(step,ran[1]+step,step)
    major=levels[levels%(step*5)==0]
    cs=ax.contour(np.arange(a,b)+.5,np.arange(c,d)+.5,np.ma.masked_less(h,0),levels,colors='#694528',alpha=.68,linewidths=[1.15 if k in major else .52 for k in levels])
    if len(major):ax.clabel(cs,levels=major,fontsize=8,fmt='%d')
    for line in trial['water']:ax.plot(*zip(*line),color='#1b6578',lw=1.4)
    for name in labels:
        x,y=points[name]
        ax.scatter(x,y,s=35,color=rust,edgecolors=paper,zorder=8)
        text(ax,x+2,y-2,name,12,ha='left')
    ax.set(xlim=(a,b),ylim=(d,c),xticks=[],yticks=[])
    for spine in ax.spines.values():spine.set_color(ink)
    dist=5 if b-a<200 else 10
    ax.plot([a+4,a+4+4*dist],[d-5]*2,color=ink,lw=3,path_effects=outline)
    text(ax,a+4,d-8,str(dist)+' 公里',10)
def region(v):
    a,b,c,d=v
    y,x=np.mgrid[c:d,a:b]+.5
    return x,y,z[c:d,a:b].astype(float)

cases=[
 ('路塔所在的海角',(935,1115,1140,1320),50,[],'沿舊河原南緣往東北東找主稜。從西端岔出的支稜往東南，越過低鞍，走到海角才是路塔。'),
 ('紙坊、書庫與墨水河',(140,440,585,885),50,['羊皮紙坊','封印書庫'],'紙坊對岸接出支稜，書庫對岸的低丘留在兩條水道之間。等高線伸向河谷的是山嘴，往山裡折的是溪谷。'),
 ('風切高原上的牧場',(810,978,500,668),100,['雲上牧場'],'牧場仍在海拔約 2,123 公尺的緩坡上。東側和南側的山肩把草地圍起來，西南側保持開口。')]
with PdfPages(out/'relief-study.pdf') as pdf:
    for i,(name,v,step,pins,note) in enumerate(cases):
        x,y,h=region(v)
        trial_h=change(i,x,y,h)
        fig,axes=plt.subplots(1,2,figsize=(15,9.5),facecolor=paper)
        fig.subplots_adjust(left=.04,right=.96,top=.85,bottom=.14,wspace=.07)
        label(fig,.04,.925,name,23);label(fig,.745,.93,f'等高距 {step} 公尺　　↑ 北　　0{i+1}',12)
        for j,ax in enumerate(axes):
            terrain(ax,v,[h,trial_h][j],step,(max(0,h.min()),trial_h.max()),pins)
            if i==0:
                for k,pt in enumerate(sites['coast'][:j+1]):
                    xx,yy=pt['at']
                    ax.scatter(xx,yy,s=65,color=rust if k==j else ink,edgecolors=paper,zorder=10)
                    text(ax,xx+3,yy-3,['路塔現址','岬端塔址'][k] if k==j else '山路舊址',12)
                if j:
                    text(ax,1052,1210,'主稜',12)
                    text(ax,1018,1283,'支稜',11,ha='right')
                    text(ax,946,1180,'舊河原',12)
            label(fig,.04+.475*j,.866,['原地形','支稜試算'][j],14,rust)
        label(fig,.04,.084,note,14);label(fig,.04,.036,'現址離岸 10.78 公里。岬端試址離岸約 747 公尺。海岸線不動，塔前山路和海上視線另查。' if i==0 else '250 公尺格心。河道及道路附近保留原高，試算僅供選形。水道為既有測線，新增坡面尚須複算分水。',10)
        fig.savefig(base/f'view{i}.jpg',dpi=132)
        pdf.savefig(fig,dpi=135);plt.close(fig)
    fig,axes=plt.subplots(2,1,figsize=(15,10),facecolor=paper,gridspec_kw={'height_ratios':[2,1]})
    fig.subplots_adjust(left=.065,right=.95,top=.89,bottom=.13,hspace=.22)
    label(fig,.06,.935,'從星塔走回無聲穀窖',23)
    label(fig,.60,.945,'棕色虛線　原交會走法　　　深綠　南岸試線',13,rust)
    v=(600,1050,325,510)
    x,y,h=region(v)
    terrain(axes[0],v,h,200,(h.min(),h.max()),['無聲穀窖','星塔'])
    for j,plan in enumerate(trial['plans']):
        col=[rust,'#01493e'][j]
        style=['--','-'][j]
        axes[0].plot(*zip(*plan['line']),lw=2.5,ls=style,color=col,path_effects=outline)
        axes[1].plot(*zip(*plan['section']),lw=2.2,ls=style,color=col)
    for km,xx,yy,_ in trial['crossings'][1]:
        axes[0].scatter(xx,yy,marker='s',s=27,edgecolors=paper,color='#245389',zorder=9)
    axes[1].grid(alpha=.24)
    axes[1].set_facecolor('#fffdf7')
    axes[1].set_xlabel('離星塔的路程（公里）',fontproperties=f)
    axes[1].set_ylabel('海拔（公尺）',fontproperties=f)
    label(fig,.065,.04,'上方是北，等高距 200 公尺。藍方塊是試線過水處。下圖沿路逐段比較，兩線均從星塔出發。',12)
    fig.savefig(base/'view3.jpg',dpi=132)
    pdf.savefig(fig,dpi=135);plt.close(fig)
    fig,axes=plt.subplots(1,2,figsize=(15,9.5),facecolor=paper)
    fig.subplots_adjust(left=.04,right=.96,top=.85,bottom=.14,wspace=.07)
    label(fig,.04,.925,'早課在城裡，操練到城外',23)
    label(fig,.74,.93,'學徒庭與騎士校場試址　　↑ 北　　05',11)
    label(fig,.04,.866,'長明城東南郊　等高距 10 公尺',14,rust)
    label(fig,.515,.866,'沿南下的路回看原址　等高距 50 公尺',14,rust)
    for j,v in enumerate([(575,653,770,848),(510,902,744,1136)]):
        ax=axes[j]
        _,_,h=region(v)
        terrain(ax,v,h,[10,50][j],(max(0,h.min()),h.max()),[])
        for line in trial['roads']:
            ax.plot(*zip(*line),color='#90613b',lw=1.25)
        ax.plot(*zip(*sites['access']),color='#075c4a',lw=3,path_effects=outline)
        pins=[(points['長明城'],'長明城・學徒庭' if not j else '長明城')]
        if j:
            pins += [(sites['sites'][0]['at'],'青瓦驛（原學徒庭）'),(sites['sites'][1]['at'],'南原馬場（原校場）')]
        else:
            pins += [(sites['sites'][2]['at'],'騎士校場')]
        for (xx,yy),name in pins:
            pad=[1.2,6][j]
            ax.scatter(xx,yy,s=55,color=rust,edgecolors=paper,zorder=10)
            text(ax,xx+pad,yy-pad,name,11,ha='left')
    label(fig,.04,.084,'學徒庭沿用城內入口。綠線沿大路接一段約 625 公尺的支路，到校場全程約 7.50 公里。',14)
    label(fig,.04,.036,'右圖兩個舊址暫擬作驛站與馬場。棕線為現行道路。校場用地和兩地新名稱都還沒套入任務。',11)
    fig.savefig(base/'view4.jpg',dpi=132)
    pdf.savefig(fig,dpi=135);plt.close(fig)
