"""주문서의 조경 · 건축 · 앞으로 필요할 것 · 손과 고개 — tools/order_sheet.py 가 부름

지금 모습이 있는 것은 tools/order_sheet.cjs 가 사옥에서 뽑은 물건.json 의 land · build · more 를 쓰고,
사옥에 아직 없는 것은 tools/order/things_more.json 의 목록을 씀. 그림체 · 실제 크기 · 바탕 문장(INK · REAL · END · PAT)은 order_sheet.py 의 것을 그대로 받음.
글 속의 [주문 이름표]는 그 주문의 번호로, [@물건 id]는 그 물건이 든 주문의 번호로 바뀜
"""
import json,math,os,re
NEW={o['id']:o for o in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'order','things_more.json'),encoding='utf-8'))}
GLASS="Glass and water are painted as an opaque very pale grey green #DCE6E2, never see-through and never pink, because the program makes them clear later. "
KEEP="Redraw every {one} in the same cell, at the same position, the same size, the same angle and the same proportions as in image 1, because each drawing replaces that {one} in our 3D office. "
CUT="A part marked as one piece of a run is a cut section: both cut ends are straight and plain, so that sections join end to end. "
WORD={'w':('가로','width','wide'),'d':('깊이','depth','deep'),'h':('높이','height','high')}
sides=lambda L:[k for k in'wdh' if any(o[k] for o in L)] # 0 은 재지 않는 쪽
def head(L):return ' × '.join(WORD[k][0] for k in sides(L))+' cm'
def cells(o,L):return ' × '.join(str(o[k]) if o[k] else '–' for k in sides(L))
def use(o):return ', '.join(x for x in(o.get('use',''),f"전체 {o['long']}cm에 이어 붙임" if o.get('long') else '') if x)
def listed(L):
    K=sides(L);same=all(o[k] for o in L for k in K)
    size=lambda o:' x '.join(str(o[k]) if same else f'{o[k]} {WORD[k][2]}' for k in K if o[k])+(f" (one piece of a {o['long']} cm run)" if o.get('long') else '')
    lead=f"Real sizes, {' x '.join(WORD[k][1] for k in K)} in cm" if same else 'Real sizes in cm';one=len({size(o) for o in L})==1
    return (f"Every one is {size(L[0])} cm, {' x '.join(WORD[k][1] for k in K)}. In this order" if one else lead)+', from left to right and top to bottom: '+'; '.join(f"{i} {o.get('en') or o['n']}"+('' if one else f', {size(o)}') for i,o in enumerate(L,1))+'. '
def shape(x): # 붙이는 그림과 가장 가까운 비율
    R={'정사각형':1,'5:4 가로':1.25,'4:3 가로':4/3,'3:2 가로':1.5,'16:9 가로':16/9,'21:9 가로':21/9};a=x['cols']*x['cw']/x['rows']/x['ch']
    return min(R,key=lambda k:abs(math.log(R[k]/a)))+f", {x['cols']}칸 {x['rows']}줄"
def redraw(S,id,name,why,x,text,refs=None,glass=False,sized=True):
    """지금 모습을 붙이고 같은 칸에 다시 그려 달라는 주문 한 장. text 의 {c} {r} {n} {empty} 는 칸 수"""
    L=x['items'];n=len(L);gap=['','the last cell','the last two cells','the last three cells'][x['cols']*x['rows']-n]
    t=text.format(c=x['cols'],r=x['rows'],n=n,empty=f', {gap} empty' if gap else '')+(listed(L) if sized else '')
    return (id,f'{name} {n}점',why,shape(x),refs or[x['file']],t+(CUT if any(o.get('long') for o in L) else '')+(GLASS if glass else '')+S['INK']+' '+S['END'],x)
row=lambda i:dict(zip(('n','en','w','d','h','use'),i))
def fresh(k,S):
    """사옥에 아직 없는 물건 한 장. 크기는 실제 물건의 크기"""
    o=NEW[k];L=[row(i) for i in o['items']];n=len(L);c=o['cols'];r=-(-n//c)
    return (k,o['name'],o['why'],{16:'정사각형',12:'4:3 가로',8:'16:9 가로'}[n]+f', {c}칸 {r}줄',[o['ref']],
        f"Image 1 defines the drawing style, the line weight and the angle, nothing else. Draw {n} {o['lead']}, {c} columns by {r} rows, one per cell in the order below. Unless written otherwise, everything is seen from the same high three quarter angle as in image 1 and rests on the same invisible floor. {o['look']} "+listed(L)+"Each one fills its own cell as large as the margins allow, but keeps its own real proportions. "+(GLASS if o.get('glass') else '')+S['INK']+' '+S['END'],{'items':L})
def numbered(G):
    """글 속의 [이름표]를 주문 번호로. 같은 물건이 두 장에 있으면 앞 장의 번호"""
    order=[o for g in G for o in g[2]];num={o[0]:i for i,o in enumerate(order,1)}
    at={**{'@'+x['id']:num[o[0]] for o in reversed(order) if len(o)>6 for x in o[6]['items'] if 'id' in x},**num}
    f=lambda s:re.sub(r'\[(@?\w+)\]',lambda m:str(at[m[1]]),s)
    return [(t,f(s),[(o[0],o[1],f(o[2]),o[3],[f(r) for r in o[4]],*o[5:]) for o in L]) for t,s,L in G],num
def more(J,REF,S):
    """묶음 넷"""
    PAT=S['PAT'];land,build,etc=J['land'],J['build'],J['more']
    for x in land+build+etc:REF[x['file']]=(x['file'],x['name']+' 지금 모습')
    REF[etc[0]['file']]=(etc[0]['file'],'모습이 바뀔 물건 지금 모습')
    sheet=lambda *a,**k:redraw(S,*a,**k)
    # ── 조경 ──
    tree,spring,autumn,winter,low,fall,view,ground=land
    TREE="Broadleaf trees only. Never a conifer, never a cone like a Christmas tree, never a round lollipop crown. Front view at eye level, the background shows through every gap in the crown. "
    SNOW='. 눈은 프로그램이 덮으니 눈 없이 받습니다'
    green=lambda x:[{**o,'en':re.sub(r' in [a-z ]*green|(?<=sparse )[a-z ]*green ','',o['en'])} for o in x['items']] # 여름 빛깔을 뺀 이름
    def season(x,ko,en,what):
        return sheet('land_tree_'+en,'나무, '+ko,'여름 그림을 붙여야 달이 바뀌어도 같은 나무로 이어집니다'+(SNOW if en=='winter' else ''),{**x,'items':green(tree)},
            f"Image 1 is the finished summer sheet of our ten trees, {{c}} columns by {{r}} rows{{empty}}. Draw exactly the same ten trees in {en}, in the same cells. Keep every stem, every branch, the outline of the crown, the size and the position exactly as in image 1, because the program swaps the two pictures when the month changes and no tree may jump. Only leaves and flowers change, and every tree stays the same species all year: {what}. Image 2 shows the {en} we use now: take only its colours, not its shapes, and where it differs from this list, follow the list. "+TREE,['[land_tree_summer]번에서 받은 그림',x['file']])
    def lows(ko,en,what):
        return sheet('land_low_'+en,'낮은 나무 · 풀 · 돌, '+ko,'여름 그림을 붙여야 같은 자리에서 철만 바뀝니다'+(SNOW if en=='winter' else ''),{**low,'items':green(low)},
            f"Image 1 is the finished summer sheet of the low plants, rocks, hedges and slabs around our office, {{c}} columns by {{r}} rows{{empty}}. Draw exactly the same things in {en}, in the same cells, with the same outline, size, position and angle as in image 1. Only this changes: {what}. ",['[land_low_summer]번에서 받은 그림'])
    def tiles(id,name,why,refs,L,x=None,size='정사각형 1:1'):
        return (id,f'{name} {len(L)}가지',why,size+', 한 장에 한 가지',refs,L,*([x] if x else []))
    NOW=" Image 1 shows our present ground in six cells: cell {k} is this one. Stay close to its colour and brightness and draw it far better."
    CALM=" Image 1 shows our present ground, only so that you see how calm and even the colours are."
    # k: 지금 땅 사진(land-08)에서 닮아야 할 칸. 0 이면 빛깔의 차분함만, 없으면 붙이는 사진 이야기를 하지 않음
    def pat(name,kind,what,cm,k=None,side='straight above'):
        return (name,PAT.format(kind=kind,what=what,cm=cm).replace('straight above',side)+('' if k is None else NOW.format(k=k) if k else CALM))
    lawn=[pat('여름 잔디','lawn','dense short grass in calm green #A9BF8C, blades 3 to 6 cm long, very even, no bare spots',200,1),
        pat('여름 잔디, 깎은 결','lawn','the same calm green grass #A9BF8C freshly mown in two bands, each exactly 100 cm wide, one slightly lighter, one slightly darker, both running from bottom to top',200,1),
        pat('봄 잔디','lawn','young grass in fresh light green #B9CC93 with a few tiny clover leaves and four or five single pale petals of 1.5 cm',200,0),
        pat('가을 잔디','lawn','grass turning from green to straw with six or seven fallen broad leaves in ochre and rust, each 5 to 9 cm long',200,0),
        pat('겨울 잔디','lawn','dormant winter grass in pale straw #CDBF95, fine dry blades lying flat',200,0),
        pat('눈 덮인 잔디','lawn','grass under 5 cm of fresh snow with soft shallow hollows, only a few blade tips showing',200,0),
        pat('여름 숲 바닥','broadleaf forest floor','deep shade green #7D9468 with moss, low herbs, small ferns, a few old leaves and thin twigs',300,2),
        pat('봄 숲 바닥','broadleaf forest floor','brown leaves of last year with fresh green shoots and a few small white and violet wildflowers',300,0),
        pat('가을 숲 바닥','broadleaf forest floor','a full cover of fallen broad leaves in ochre #D99A4A, rust #C06F45 and dull gold #CDA95A, each 5 to 12 cm long',300,0),
        pat('겨울 숲 바닥','broadleaf forest floor','flattened grey brown leaves, bare thin twigs and a little moss',300,0),
        pat('눈 덮인 숲 바닥','broadleaf forest floor','thin snow with old leaves and twigs showing through in places',300,0)]
    bed=[pat('화단 자갈','gravel band','loose rounded pale stones 2 to 5 cm across in #DCDACF, some lighter, some greyer',100,3),
        pat('화단 낮은 풀','planted bed','dense low ground cover in green #6F8A55, fine arching leaves 10 to 20 cm long',150,3),
        pat('흙','planted bed','dark garden soil in fine crumbs with a few small stones',100,0),
        pat('이끼','shaded ground','soft cushion moss in two quiet greens',80,0),
        pat('잔자갈 길','garden path','compacted pale gravel, grains 0.5 to 1.5 cm across',100,0),
        pat('디딤 판석','stepping slab','honed pale natural stone #EFEEE9 with very faint veins and tiny pores, no joints',200,5),
        *[pat('생울타리 잎, '+n,'clipped hedge',w,150,k,'the front') for n,w,k in[('여름','small overlapping leaves 4 to 6 cm long in greens #4D7440 to #96B963 over deep green #3F6234',4),('봄','small overlapping leaves 4 to 6 cm long in the same greens with many fresh light green shoots',0),('가을','small overlapping leaves 4 to 6 cm long in deeper muted green with a few bronze ones',0),('겨울','small overlapping leaves 4 to 6 cm long in quiet dark olive with a few bare twigs showing',0)]]]
    wide=lambda what:f"One very wide 21:9 strip of the far distance seen from our garden at eye level: {what}. In front a soft row of distant broadleaf crowns, trees about 10 m high standing 300 m away. Behind them three or four layers of low rounded Korean mountains, about 400 m high and 3 to 6 km away, each layer paler than the one in front. The left edge continues into the right edge with no visible seam, so the strip can run all the way around. No tree looks near, no cone shaped conifers, no houses, no roads, no towers, no people. Everything above the mountain line is solid flat magenta #FF00FF, because the sky is added later. No text, no logo, no border. "+S['REAL']+S['INK']+" At this distance the outlines are very thin and pale."
    sky=lambda what:f"One very wide 21:9 picture of nothing but the sky above a quiet broadleaf forest: {what}. The bottom edge is the far horizon, the top edge looks 60 degrees up. The left edge continues into the right edge with no visible seam, so the sky can run all the way around. In true scale a fair weather cloud is about 300 m wide and 2 km away, and the moon is only half a degree wide. Very large calm empty areas. No ground, no trees, no mountains, no buildings, no birds, no text, no logo, no border. Fill the whole image. "+S['REAL']+S['INK']+" For the sky only, one tone may melt slowly into the next, and nothing has an outline."
    G1=('조경과 바깥','지금 마당과 숲에 그려진 것 모두입니다. 여름을 먼저 받고, 그 그림을 붙여 다른 철을 받습니다. 정원 등, 모닥불, 선베드, 파라솔, 야외 탁자는 [@post]번, 벤치는 [@bench]번에 있습니다.',[
        sheet('land_tree_summer','나무, 여름','숲과 마당의 나무입니다. 다른 철의 바탕이 되니 먼저 받습니다',tree,"Image 1 is a sheet of the ten real trees that make the forest and the garden around our office, {c} columns by {r} rows{empty}. Redraw every tree in the same cell with the same height, the same crown width, the same number of stems and the foot of the trunk on the same line, because each drawing replaces that tree in our 3D office. Raise the quality and stay true to nature: stems that taper, believable branching, airy layered crowns, leaves in a believable size for the height of the tree, calm summer greens, every tree its own green. "+TREE),
        season(spring,'봄','spring','trees 1, 4, 7 and 8 are cherry trees in full blossom, pale pink #F6CCD4 to near white, with small visible flowers about 3 cm wide and a few fresh leaves; all the others carry light new leaves in #C9D89A and their crowns are a little thinner'),
        season(autumn,'가을','autumn','trees 1, 4, 8 and 10 turn ochre #D99A4A, trees 2, 5 and 7 soft rust #C06F45, tree 6 dull gold #CDA95A, trees 3 and 9 are evergreen and stay quiet olive green; a few leaves have fallen, so the crowns have small gaps'),
        season(winter,'겨울','winter','trees 1, 2, 4, 5, 7 and 8 are bare and their fine natural twigs fill the same outline; trees 6 and 10 keep a thin cover of dry pale brown leaves; trees 3 and 9 are evergreen and stay quiet grey green. No snow anywhere, because the program adds it on snowy days'),
        sheet('land_low_summer','낮은 나무 · 풀 · 돌, 여름','다른 철의 바탕이 되니 먼저 받습니다',low,"Image 1 is a sheet of the low plants, rocks, hedges and stepping slabs around our office, {c} columns by {r} rows{empty}. "+KEEP.format(one='piece')+"Plants and rocks are seen from the front at eye level, hedges and slabs from the high three quarter angle of image 1. Stay true to nature: loosely clipped boxwood with a slightly uneven outline, never a perfect ball; grass and broad leaves that bend under their own weight; granite with natural broken faces and a little moss, never a polygon; hedges of small real leaves; pale stone slabs with softly worn edges. "),
        lows('봄','spring','fresh light green shoots on shrubs and hedges, short new blades in the grass, young half open leaves on the broad leaved plant, clean dry stone'),
        lows('가을','autumn','shrubs and hedges in deeper muted green with a few bronze tips, grass turning straw gold, broad leaves yellowing at their edges, one or two small fallen leaves on the rock and on each slab'),
        lows('겨울','winter','shrubs and hedges in quiet dark olive green, grass dry and straw coloured, the broad leaved plant reduced to a few dry pale brown leaves near the ground, cold grey stone. No snow, because the program adds it on snowy days'),
        sheet('land_fall','구름 · 눈 · 비 · 날리는 잎','하늘에 떠 있거나 내리는 것입니다',fall,"Image 1 is a sheet of what floats and falls outside our office, {c} columns by {r} rows{empty}. Redraw each one in the same cell and at the same size as in image 1, but true to nature: soft layered clouds with a flat base; delicate snowflakes; one fine streak of rain; a thin splash ring; two real cherry petals with a small notch at the tip; five different fallen broad leaves, in this order zelkova, maple, oak, cherry and ginkgo, slightly curled, with fine veins. Keep the colour written for every petal and leaf. Clouds, snow and water are white with a thin quiet grey edge, so that they stay visible on a pale sky. The two clouds drift low and close, so they are small in centimetres. "),
        tiles('land_sky','하늘빛','지금은 한 가지 색만 칠해져 있습니다. 이름을 누르면 그 하늘의 글이 복사됩니다',['scene'],[('맑은 낮 하늘',sky('late morning, very pale blue easing into #DFE8DA near the horizon, two or three small soft clouds, no sun disc')),('이른 아침 하늘',sky('early morning, cream and pale green, a thin layer of mist on the horizon')),('해 질 녘 하늘',sky('just before sunset, soft apricot #F2DCC0 on the horizon easing into pale blue, a few thin low clouds lit from below')),('흐린 날 하늘',sky('even overcast light in quiet layers of grey #D6DCDA')),('눈 오는 날 하늘',sky('snow light, almost white #ECEFF0, without any flakes')),('맑은 밤 하늘',sky('deep blue night #1C2838, a little lighter near the horizon, sparse tiny stars and one small moon'))],size='21:9 가로'),
        tiles('land_far','먼 숲과 산','지금은 숲이 하늘빛으로 흐려지며 끝납니다. 산은 아직 없습니다',['scene'],[('먼 산, 여름',wide('summer, calm greens')),('먼 산, 봄',wide('spring, fresh light green with a few pale pink wild cherry trees')),('먼 산, 가을',wide('autumn, muted ochre, rust and olive')),('먼 산, 겨울',wide('winter, bare grey brown woods with a little evergreen, no snow')),('먼 산, 눈 온 뒤',wide('after snowfall, white slopes with grey brown woods showing through'))],size='21:9 가로'),
        sheet('land_view','집 창밖 풍경','직원 집의 창으로 보이는 바다, 산, 도시, 숲입니다',view,f"Image 1 shows the four views from the windows of our homes, {{c}} columns by {{r}} rows. People see them through windows up to {view['items'][0]['w']} cm wide and {view['items'][0]['h']} cm high, from an eye height of 160 cm. Redraw each picture in the same cell with the same place, the same horizon height and the same composition, quieter and truer to life: 1 the Korean east coast with a small white lighthouse, 2 soft green hills with a few low Korean country houses with dark tiled roofs, 3 a low rise Korean city with trees between the buildings and a mountain behind, 4 a deep broadleaf forest in morning light. Houses, trees and waves keep their true size for their distance. Muted natural colours, large quiet areas, few details. Every picture is 3:2 and filled edge to edge, with solid flat magenta between and around the pictures. No window frame, no people. ",sized=False),
        tiles('land_lawn','까는 무늬, 잔디와 숲 바닥','이음매 없이 이어지는 땅입니다. 이름을 누르면 그 글이 복사됩니다',[ground['file']],lawn,ground),
        tiles('land_bed','까는 무늬, 화단 · 길 · 생울타리','이음매 없이 이어지는 땅과 잎입니다. 이름을 누르면 그 글이 복사됩니다',[ground['file']],bed),
        fresh('land_flower',S),fresh('land_water',S),fresh('land_yard',S)])
    # ── 건축 ──
    _,door,out,inn,stair,wc,base,home=build
    part=lambda id,name,why,x,what,extra='':sheet(id,name,why,x,f"Image 1 is a sheet of {what}, {{c}} columns by {{r}} rows{{empty}}. "+KEEP.format(one='part')+"Raise the quality: true materials, believable joints, edges and thickness, but keep it simple, quiet and mostly white, light oak, clear glass and aluminium. "+extra+"No people and no extra objects. ",glass=True)
    step=stair['items'][1];up,go=round(step['h']/10),round(step['d']/10) # 아래 열 칸
    floor=[]
    for f in J['floors']:
        k=max(1,round(180/f['dz']));grid=abs(f['dx']-f['dz'])<2;cm=f['dz']*k
        floor.append(pat(f['n'],'floor',f"{f['en']} in {f['c']}, "+(f"one slab of exactly {cm} x {cm} cm, its thin joint in {f['line']} runs along the left edge and the top edge" if grid and k==1 else f"exactly {k} by {k} square tiles of {f['dz']} x {f['dz']} cm with thin joints in {f['line']}" if grid else f"boards run from left to right, each exactly {f['dz']} cm wide, exactly {k} boards from top to bottom, staggered board ends, thin joints in {f['line']}"),cm))
    wall=[pat(n,kind,w,cm,side='the front' if 'wall' in kind else 'straight below' if kind=='ceiling' else 'straight above') for n,kind,w,cm in[
        ('바깥 흰 벽','white outside wall','smooth mineral plaster with very faint trowel marks',240),('안쪽 흰 벽','wall','matt white painted plaster with a barely visible roller texture',200),('지하 벽','wall','warm white lime plaster #EFE9DE with soft clouding',200),
        ('나무 살 벽','wall','vertical light oak battens #C6A377, each exactly 6 cm wide, one every 16 cm, exactly 10 battens across the image, on a warm white wall #EFE9DE',160),
        ('지붕 윗면','flat roof','pale fine gravel, grains 0.5 to 1.5 cm across',200),('앞 데크','front deck','large pale stone pavers #F3F2EE, each exactly 100 x 100 cm, with thin joints',200),('계단 디딤판','stair tread','fine white stone with very small pale chips, no joints',120),
        ('흰 천장 판','ceiling','white panels of exactly 60 x 60 cm with hairline joints',120),('천장 나무 살','ceiling','light oak slats, each exactly 4 cm wide with gaps of 4 cm, exactly 12 slats across the image',96)]]
    G2=('건물 자세히','벽, 창, 문, 계단을 종류마다 받습니다. 크기는 건물을 그리는 수치에서 잰 것입니다. 벽에 붙이는 큰 선반은 [@v1]번, [@v3]번, [@vitsoe]번에 있습니다.',[
        part('b_door','문, 닫힌 것과 열린 것','둘씩 짝을 지어 앞이 닫힌 문, 뒤가 열린 문입니다',door,'the doors of our real building',"Cells come in pairs: first the door closed, then the same door open. Frame, leaf, handle and material are identical in both. "),
        part('b_out','바깥벽과 지붕','통유리, 창틀, 기둥, 처마, 데크입니다',out,'the outside walls, windows and roof parts of our real building',"White mineral plaster, very large panes, slim white mullions. "),
        part('b_in','안쪽 벽과 유리벽','벽, 유리벽, 바닥판의 앞턱입니다',inn,'the inside walls, glass walls and floor pieces of our real building'),
        part('b_stair','계단과 난간',f'한 칸 높이 {up}cm, 깊이 {go}cm입니다',stair,'the stairs and railings of our real building',f"Every step rises exactly {up} cm and is {go} cm deep, ten steps in each flight, because people walk on them step by step. "),
        part('b_wc','화장실','칸막이, 가림벽, 세면대 벽입니다',wc,'the restroom walls and partitions of our real building'),
        part('b_base','지하와 객실','벽난로 벽, 객실, 바닥입니다',base,'the basement and guest room parts of our real building',"Some walls are cut low on purpose so that we can look inside: keep them cut. "),
        part('b_home','집의 창과 벽','커튼, 걸레받이, 천장 몰딩은 지금 직원 집에만 있습니다',home,'window and wall parts from the homes of our people'),
        tiles('b_floor','까는 무늬, 지금 바닥','지금 깔린 바닥을 같은 너비로 다시 그립니다. 이름을 누르면 그 글이 복사됩니다',['지금 바닥이나 원하는 사진(있으면)'],floor),
        tiles('b_wall','까는 무늬, 벽 · 지붕 · 천장','이름을 누르면 그 글이 복사됩니다',['지금 벽이나 원하는 사진(있으면)'],wall),
        fresh('b_light',S),fresh('b_small',S)])
    # ── 앞으로 ──
    state,hold=etc;old=len(hold['items']);hold={**hold,'items':hold['items']+[row(i) for i in NEW['hold_new']['items']]}
    G3=('앞으로 필요할 것','사무실이 돌아갈 때 곧 쓰게 될 물건과 상태입니다. 지금 목록에 있는 것과 겹치지 않습니다.',[
        sheet('n_state','물건의 다른 모습','열고, 켜고, 물이 나올 때의 모습입니다. 쓰는 동안 그림이 바뀝니다',state,"Image 1 is a sheet of {n} real objects from our office as they look now, {c} columns by {r} rows. Redraw every object in the same cell, at the same position, the same size, the same angle and the same proportions as in image 1, but in the new state written here, because the program swaps the two pictures while somebody uses the object. Every part that does not move stays exactly where it is. No people. ",glass=True),
        sheet('n_hold','손에 드는 것',f'앞의 {old}점은 지금 손에 드는 것, 나머지는 새로 넣을 것입니다',hold,f"Image 1 shows {old} things our people carry, in cells 1 to {old} of a sheet with {{c}} columns by {{r}} rows. Redraw them in the same cells at the same size and angle but better made, then add the new things in cells {old+1} to {{n}} in the same way. No hands and no people in the picture. Screens stay empty, lines on paper are plain strokes and never letters. ",glass=True),
        *[fresh(k,S) for k in('n_office','n_entry','n_wall','n_dog','n_season')]])
    # ── 손과 고개 ── 몸이 입체라 받은 그림을 보고 손의 굽힘과 고개의 방향을 맞춤
    HAND="True anatomy: five fingers, three joints in each finger that bend one after the other and never backwards, the thumb set low on the side of the palm and facing the fingers, the middle finger a little shorter than the palm, the wrist narrower than the hand. The skin never passes through the object it holds and every fingertip that holds something really touches it. Small plain nails, two or three fine lines at the joints, no veins, no hair, no ring, no watch. "
    LONG={'w':"A woman's hand is 17 cm long and 7.5 cm wide with slim tapering fingers. ",'m':"A man's hand is 19 cm long and 8.5 cm wide with thicker straighter fingers and broader knuckles. "}
    DO=['hanging relaxed beside the body, the fingers slightly curled','swinging lightly while walking, looser than cell 1','typing: the palm floats a little above the desk, the bent fingertips stand on the keys','on a computer mouse: the palm rests on its back, the index finger on the left button, the middle finger on the right button, the thumb along its left side, the last two fingers along its right side','holding a small cup without a handle, the thumb on the near side and four fingers around the far side','holding a phone in one hand to read it, the phone lying on the bent fingers, the thumb along its edge','drawing with a marker held between thumb, index and middle finger, the last two fingers curled under','holding a sheet of paper at its lower corner, the thumb in front, the fingers flat behind','an open hand while explaining something, the palm up, the fingers easy','closed around a round handle, the thumb over the index finger','tapping with the index finger, the other three folded','lying flat and at ease on a lap']
    def hand(k,ko,en):
        return ('hand_'+k,f'{ko} 손 열두 동작','칸마다 지금 손이 있습니다. 같은 자리에 같은 동작으로 받습니다','4:3 가로, 4칸 3줄',['hand'+k,'[hand_base]번에서 받은 그림'],
            f"Image 1 is a sheet of twelve hand poses from our 3D office, all the right hand of a {en}, 4 columns by 3 rows. Image 2 is the finished pattern of our hands: use its {en}'s hand. Redraw every hand in the same cell, at the same position, the same size and the same angle as in image 1, but drawn like image 2 and with a pose that looks completely natural and unforced: "+'; '.join(f'{i} {x}' for i,x in enumerate(DO,1))+". Keep the short piece of bare forearm, cut straight. Keyboard, mouse, cup, phone, marker, paper and handle keep their real size. "+LONG[k]+HAND+S['INK']+' '+S['END'])
    WAY="Cells 1 to 5 turn the head step by step to the viewer's right with open calm eyes: 1 straight from the front, 2 three quarters to the right exactly as in image 1, 3 exact side view, 4 three quarters from behind, 5 straight from behind. Cells 6, 7 and 8 are cells 1, 2 and 3 again with only the eyes closed. Cells 9 to 12 are cell 2 again with only the face changed: 9 a small warm smile, 10 talking with the mouth a little open, 11 laughing, 12 concentrating with the eyes looking down. "
    spot=lambda i:f"column {i%5+1}, row {i//5+1}"
    G4=('손과 고개','손은 바탕을 먼저 받고 열두 동작을 받습니다. 고개는 한 장에 한 사람입니다.',[
        ('hand_base','손 바탕, 남녀 네 쪽','손등, 손바닥, 엄지 쪽, 새끼손가락 쪽입니다. 다른 손 그림의 기준이 되니 먼저 받습니다','2:1 가로, 4칸 2줄',['handw','handm'],
            "Images 1 and 2 show the hands of our 3D office, a woman's and a man's. Draw one relaxed right hand with a short piece of bare forearm, cut straight, 4 columns by 2 rows. Row 1 a woman's hand, row 2 a man's hand. Columns: 1 the back of the hand, 2 the palm, 3 seen from the thumb side, 4 seen from the little finger side. The fingers point down and are slightly curled, the way a hand hangs when nobody thinks about it. The wrist is at the same height in every cell. "+LONG['w']+LONG['m']+"Both hands are drawn in the same scale. Skin #ECC09A with one shadow step #D39C74. "+HAND+S['INK']+' '+S['END']),
        hand('w','여자','woman'),hand('m','남자','man'),
        ('hand_two','두 손으로 하는 동작 8가지','책 읽기, 상자 들기, 손 맞대기처럼 두 손이 함께 움직이는 것입니다','2:1 가로, 4칸 2줄',['handw','handm','[hand_base]번에서 받은 그림'],
            "Images 1 and 2 show the hands of our 3D office, image 3 is the finished pattern of our hands. Draw eight poses with two hands and short pieces of bare forearm, cut straight, 4 columns by 2 rows, seen from slightly above. Cells 1 to 4 a woman's hands, cells 5 to 8 a man's hands, except where two people meet. 1 typing with both hands on a flat keyboard; 2 holding an open book from below, the thumbs at its outer edges; 3 warming both hands around a cup; 4 stroking the back of a small curly brown poodle, only its back is visible; 5 carrying a cardboard box of 40 x 30 x 25 cm from below; 6 handing over one sheet of paper to another person's hand; 7 a handshake between a man and a woman; 8 a high five between a man and a woman, the palms just touching. "+LONG['w']+LONG['m']+HAND+S['INK']+' '+S['END']),
        ('turn_head',f"고개 방향 · 깜박임 · 표정, {len(J['staff'])}명",'지금은 앞모습과 뒷모습 두 장으로 고개를 돌립니다. 이 그림을 받으면 앞, 옆, 뒤가 이어져 천천히 돌아갑니다. 이름을 누르면 그 사람의 글이 복사됩니다','4:3 가로, 4칸 3줄, 한 장에 한 사람',['staff'],
            [(p['n'],f"Image 1 is a sheet of our people, 5 columns by 3 rows. Take only the {'woman' if p['f'] else 'man'} in {spot(i)} and draw this one person's head twelve times, 4 columns by 3 rows. The same person in every cell: same face shape, eyes, nose, mouth, skin colour, hair colour, hairstyle and glasses if any. "+WAY+"The hair is one real hairstyle seen from all sides, with a believable back. Every head has exactly the same size, the eyes are on the same height in every cell, the head stands upright and never tilts to the side. The neck is visible to its base, no shoulders, no clothes. A real adult head, about 22 cm high and 15 cm wide: the eyes sit at half the height. Nothing enlarged, eyes with whites, iris and eyelid lines, never dots, never chibi. "+S['INK']+' '+S['END']) for i,p in enumerate(J['staff'])])])
    return [G1,G2,G3,G4]
