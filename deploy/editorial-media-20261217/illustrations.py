"""Original landscape illustrations. Only internal symbol names and bounded numeric
variants enter the SVG. No article text, remote resources or scripts are used."""
import re
from functools import lru_cache

def group(body,x=0,y=0,s=1,a=0):
    return f'<g transform="translate({x} {y}) rotate({a}) scale({s})">{body}</g>'

def path(d,c):
    return f'<path fill="{c}" d="{d}"/>'

def line(d,c,w=5):
    return f'<path fill="none" stroke="{c}" stroke-width="{w}" d="{d}"/>'

def circle(x,y,r,c):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>'

def rect(x,y,w,h,r,c):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}"/>'

def label(text,x,y,size,color):
    return f'<text x="{x}" y="{y}" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="{size}" fill="{color}">{text}</text>'

def pair(half):
    return half+'<g transform="scale(-1 1)">'+half+'</g>'

def bloom(x,y,r,c):
    return group(''.join(group(path('M0 0 Q-16 -16 0 -32 Q16 -16 0 0',c),a=i*45) for i in range(8))+circle(0,0,7,G),x,y,r)

W,G,R,K,T,B,L,F = '#fff5d9','#ffbc49','#e55937','#17283b','#238c83','#0c535a','#a5dfce','#ffdf8f'
sun='url(#sun)'
gold='url(#gold)'
paper='url(#paper)'
spark=path('M0 -21 Q2 -2 16 0 Q2 2 0 21 Q-2 2 -16 0 Q-2 -2 0 -21',W)
star=path('M0 -78L22 -26 80 -23 35 14 47 72 0 42 -47 72 -35 14 -80 -23 -22 -26Z',gold)
gem=path('M-100 -25L-57 -74H57L100 -25 0 87Z',K)+path('M-92 -24L-52 -68H52L92 -24 0 77Z',T)+path('M-92 -24L-52 -68H52L92 -24Z',L)+path('M-45 -24L0 -68 45 -24 0 77Z',W)+path('M-45 -24H45L0 77',L)+path('M0 77L45 -24H92Z',B)+group(spark,46,-58,1.25)
coin=circle(0,4,68,'#ad4c24')+circle(0,0,68,gold)+circle(0,0,56,'#c77722')+circle(0,3,53,G)+group(star,0,3,.51)+group(spark,-40,-44,.8)
eyes=pair(circle(31,3,9,K)+circle(34,0,3,W))
snout=pair(circle(14,28,22,W)+line('M0 25Q5 41 18 33',K,3))+path('M-12 17Q0 11 12 17Q0 38 -12 17',K)
whiskers=pair(line('M42 20L91 13M43 29L90 37',K,3))
def animal(kind):
    coat={'wolf':'#70969e','mouse':'#8cbfc2','ox':'#b05d36','pig':'#f38e78','dog':'#c17332','buffalo':'#6b4b43','tiger':G,'cat':W,'lion':G,'panda':W,'rabbit':W}.get(kind,F)
    ears=pair(path('M29 -39 Q46 -92 74 -92 L70 -8Z',coat)+path('M44 -39L68 -78 60 -25Z',R))
    head=path('M-74 -10Q-71 -66 0 -66Q71 -66 74 -10C105 80 -105 80 -74 -10',coat)
    detail=pair(path('M0 44Q37 -37 73 -19L78 11Q64 55 0 56',W))
    mouth=snout
    outside=''
    if kind=='rabbit':
        ears=pair(path('M18 -33C-4 -144 86 -180 52 -32',W)+path('M32 -40Q24 -102 54 -116L43 -41',R))
    if kind in ('mouse','pig','panda','tiger','lion'):
        ears=pair(circle(58,-47,44 if kind=='mouse' else 29,K if kind=='panda' else coat)+circle(58,-47,31 if kind=='mouse' else 18,K if kind in ('tiger','panda','lion') else R))
    if kind in ('tiger','cat','lion','mouse'):
        outside=whiskers
    if kind=='lion':
        ears=circle(0,-2,106,R)+ears
    if kind=='cat':
        detail=path('M-72 -13Q-64 -63 -7 -65Q-16 -17 -72 -13',G)+path('M31 -58Q68 -50 71 -18Q32 -22 31 -58',K)
    if kind=='panda':
        detail=pair(circle(34,3,22,K))
    if kind=='tiger':
        detail+=pair(path('M0 -66L7 -66 0 -28M17 -65L34 -61 16 -33M72 -19L71 -6 44 -12M76 6L76 17 51 11',K))
    if kind in ('ox','buffalo'):
        ears=pair(path('M44 -33Q107 -26 98 -95Q73 -53 33 -70',gold)+path('M49 -19Q122 -48 105 -23Q92 8 62 4',coat))
        detail=pair(path('M0 30L-17 -25 0 -41',F))
    if kind in ('pig','ox','buffalo'):
        mouth=rect(-38,12,76,44,22,'#ffab89')+pair(circle(16,35,6,K))
    if kind=='dog':
        outside=pair(path('M46 -47Q113 -64 99 38Q79 59 60 9Z',K))
    if kind=='wolf':
        head=path('M0 -68Q61 -69 88 21L67 18 74 40 0 69 -74 40 -67 18 -88 21Q-61 -69 0 -68',coat)
        detail=pair(path('M0 62L0 -19 14 7 60 -13 46 12 67 31Z',W))
    collar=rect(-45,39,90,19,9,R)+circle(0,60,16,gold)+circle(0,64,4,K)
    face=ears+head+detail+eyes+mouth+outside
    return group(collar+face,0,19 if kind=='rabbit' else 0,1.24 if kind=='rabbit' else 1.42)

horn=path('M35 -38Q83 -75 64 -115Q92 -93 86 -77L111 -86Q103 -51 56 -26',gold)
dragon=pair(horn+path('M28 -23L105 -51 82 -16 109 -18 81 12 93 34 33 53',R))+path('M-63 18Q-78 -82 0 -65Q78 -82 63 18L0 88Z',T)+pair(path('M-7 -11Q-35 -33 -61 -19Q-51 20 -10 13',W)+circle(30,-4,9,K)+path('M6 -16Q48 -57 75 -37Q53 -38 7 -8',G))+rect(-39,12,78,46,22,L)+pair(circle(18,27,6,B)+line('M25 33C91 64 98 -19 134 20Q148 48 118 44',F,5))+path('M-27 57L0 95 27 57',gold)+group(spark,0,-41,.78)
snake=line('M-86 61C-15 85 114 57 49 37C-45 6 -21 -27 -8 -47',B,44)+line('M-84 55C-15 79 114 51 49 31C-45 0 -21 -33 -8 -53',T,34)+path('M-67 -54Q-65 -110 -1 -101C94 -91 60 -25 0 -26Q-65 -28 -67 -54',L)+pair(circle(31,-65,10,K)+circle(34,-69,3,W))+line('M0 -43V-19L-12 -12M0 -19L11 -10',R,5)+line('M-22 10l15 -15M1 22l13 -15M26 33l10 -15',F,7)
tile=rect(-65,-87,130,189,15,B)+rect(-65,-93,130,178,15,paper)+rect(-55,-84,110,160,10,W)+label('發',0,28,96,B)
crown=path('M-91 -45L-44 -7 0 -76 44 -7 91 -45 68 51H-68Z',gold)+path('M0 -76L33 41H-33Z',F)+rect(-71,37,142,20,10,G)+pair(circle(91,-45,10,W))+circle(0,-76,12,W)+group(gem,0,7,.31)
planet=circle(0,0,107,'#403666')+circle(0,0,96,'#79569c')+circle(12,-10,82,'#55417c')+line('M-82 -25C-203 47 -110 90 41 34Q172 -17 103 -42',F,8)
princess=planet+group(crown,0,-10,.94,-9)+group(spark,68,-78,1.6)+group(spark,-83,54)
mount=path('M-155 78L-169 49H-140V27H-115V4H-89V-20H-63V-59H-40V-78H40V-59H63V-20H89V4H115V27H140V49H169L155 78Z',gold)+path('M-33 78L-19 -36H19L33 78Z',K)+''.join(rect(-22-i,-30+i*10,44+2*i,5,0,F) for i in range(11))+rect(-15,-68,30,20,0,K)
cards=rect(-64,-95,128,190,12,W)+label('A',-41,-56,26,R)+path('M0 47C-120 -35 -14 -77 0 -29C14 -77 120 -35 0 47',R)
bolt=path('M22 -105L-71 18H-10L-34 108 77 -28H17Z',gold)+path('M22 -105L-71 18H-10L19 -12H-20Z',W)
fish=path('M-126 0Q-44 -102 58 -9L112 -55V55L58 9Q-44 102 -126 0',gold)+circle(-79,-9,7,K)+line('M-45 -35Q-20 0 -45 35M-16 -24Q3 0 -16 24M10 -15Q29 0 10 15',R,5)
candy=pair(path('M44 -14L112 -54 102 -19 122 4 102 20 113 52 44 14',R))+circle(0,0,64,W)+''.join(group(path('M0 0Q0 -49 58 -27A64 64 0 0 0 32 -55Q-15 -42 0 0',R),a=i*60) for i in range(6))
cherry=line('M-48 26Q-1 7 21 -81Q56 -36 49 30',B,8)+path('M21 -81Q-46 -103 -73 -49Q-11 -36 21 -81',T)+pair(circle(47,39,46,'#ac2843')+circle(42,31,39,R)+circle(30,15,10,W))
basket=circle(0,0,100,K)+circle(0,0,94,'#ef7b38')+line('M0 -96V96M-96 0H96M68 -73Q-8 0 68 73M-68 -73Q8 0 -68 73',K,7)
ball=circle(0,0,99,W)+path('M0 -35L35 -11 22 32H-22L-35 -11Z',K)+''.join(group(path('M0 -84L30 -92Q0 -108 -30 -92Z',K)+line('M0 -35V-84',K,4),a=i*72) for i in range(5))
book=pair(path('M0 -42Q-62 -73 -119 -54V74Q-41 56 0 87',R)+path('M0 -45Q-50 -87 -110 -68V64Q-46 48 0 79',paper)+''.join(line(f'M-91 {i}q36 -9 75 14',B,4) for i in range(-40,49,19)))+path('M48 -69V-8L63 -24 78 -14V-74',R)
shield=path('M0 -101Q34 -73 88 -68Q98 46 0 104Q-98 46 -88 -68Q-34 -73 0 -101',gold)+path('M0 -86Q31 -61 75 -55Q79 39 0 87Q-79 39 -75 -55Q-31 -61 0 -86',B)+path('M0 -86Q31 -61 75 -55Q79 39 0 87',T)+line('M-33 -1L-9 25 38 -27',W,14)
lock=line('M-41 2V-36A41 41 0 0 1 41 -36V2',K,17)+rect(-64,-14,128,99,13,gold)+circle(0,23,13,K)+rect(-6,29,12,27,4,K)
lens=circle(0,0,72,K)+circle(0,0,62,L)+circle(0,0,52,'#deeee2')+line('M-38 -7Q-33 -32 -11 -38',W,9)+line('M46 49L108 111',K,23)+line('M57 61L99 103',R,23)
pencil=rect(-10,-91,20,167,5,G)+rect(-10,-91,20,26,4,R)+rect(-10,-70,20,8,1,K)+path('M-10 73H10L0 102Z',W)+path('M-4 91H4L0 102Z',K)
sheet=rect(-87,-109,174,225,5,'#cf9649')+rect(-87,-115,174,225,5,paper)+rect(-68,-89,74,11,2,R)+''.join(rect(-68,i,w,5,2,B) for i,w in zip(range(-58,90,18),[135,132,75,130,130,108,133,61,101]))
archive=path('M-125 -49V-90H-28L-11 -68H120V78H-124Z',R)+group(sheet,1,-11,.92,8)+path('M-125 91L-138 -32H128L115 91Z',gold)+rect(-54,-1,108,53,6,W)+rect(-32,17,64,8,4,K)
watch=circle(0,0,79,G)+circle(0,0,67,W)+''.join(group(rect(-3,-60,6,13,2,B),a=i*30) for i in range(12))+line('M-29 -15L0 0V-32',K,8)+circle(0,0,7,R)
phone=rect(-66,-120,132,249,21,K)+rect(-59,-113,118,232,16,L)+rect(-25,-114,50,13,6,K)+rect(-23,103,46,6,3,B)+path('M-59 -40L59 -91V-11L-59 43Z',W)+line('M0 -43V27M-24 4L0 27 24 4M-32 36V49H32V36',B,10)
mail=rect(-109,-67,218,140,7,gold)+path('M-109 66L0 -12 109 66V73H-109',F)+path('M-109 -67H109L0 23Z',paper)+circle(0,20,20,R)
chat=path('M-101 70L-81 24C-177 -119 141 -132 107 -4Q87 60 -42 48Z',W)+''.join(circle(i,-12,11,B) for i in [-39,0,39])
wallet=rect(-110,-66,203,153,19,K)+group(rect(-90,-55,180,110,8,T)+rect(-90,-33,180,17,0,L),-6,-37,1,-12)+rect(-110,-40,210,132,16,'#a03629')+rect(-110,-46,210,131,16,R)+rect(24,-7,93,52,12,K)+circle(46,19,9,G)+line('M-88 -21V62H-16',F,3)
ticket=path('M-117 -67H117V-17A17 17 0 0 0 117 17V67H-117V17A17 17 0 0 0 -117 -17Z',gold)+line('M63 -57V57',K,4)+label('%',-23,32,98,K)+''.join(rect(77,i,24,4,0,K) for i in range(-45,53,9))
check=rect(-89,-112,178,229,9,B)+rect(-78,-101,156,204,4,W)+rect(-36,-121,72,34,9,G)+''.join(group(line('M-58 0l10 10 18 -21',T,7)+rect(-13,-6,72,8,4,K),0,i) for i in [-47,3,53])
chart=rect(-110,-82,220,166,6,W)+''.join(rect(i,61-j,24,j,2,T) for i,j in zip(range(-87,76,38),[25,40,34,65,91]))+line('M-82 12L-38 -10 -1 -5 76 -58M47 -59H76V-35',R,7)
news=rect(-119,-89,238,182,5,paper)+rect(-100,-70,200,21,1,K)+rect(-100,-35,90,62,2,T)+circle(-69,-10,14,F)+path('M-100 27L-79 5 -61 14 -36 -18 -10 27',B)+''.join(rect(3,i,95,5,1,K) for i in range(-34,32,14))+''.join(rect(-100,i,198,5,1,K) for i in (42,55,68))
reels=rect(-133,-81,266,172,22,K)+rect(-133,-89,266,170,22,gold)+rect(-122,-78,244,148,14,R)+''.join(rect(x-36,-60,72,110,8,paper) for x in (-78,0,78))+group(cherry,-78,-4,.31)+group(star,0,-7,.39)+group(gem,78,-5,.32)+''.join(circle(x,61,4,F) for x in range(-90,91,18))
hat=path('M-120 5Q-82 43 -74 -16L-51 -87Q0 -61 51 -87L74 -16Q82 43 120 5Q99 83 0 59Q-99 83 -120 5',gold)+path('M-72 -16Q0 7 72 -16L77 10Q0 36 -77 10',R)+group(star,0,5,.34)
elephant=pair(circle(70,-13,54,'#8599ac')+circle(74,-10,35,'#efa887')+path('M25 -8Q66 41 88 24Q62 66 25 30',W))+circle(0,-11,68,'#afbdd6')+line('M0 15Q-14 103 53 72', '#afbdd6',36)+eyes+group(crown,0,-62,.62)
pegs=''.join(circle((2*j-i)*21,i*34-80,7,W) for i in range(6) for j in range(i+1))+circle(21,3,15,R)+rect(-123,103,246,8,3,G)
grid=''.join(rect(x-31,y-31,62,62,8,B)+group(gem,x,y,.27) for x in (-70,0,70) for y in (-70,0,70))+rect(-31,-31,62,62,8,G)+group(star,0,0,.28)
wing=pair(path('M0 0C147 -167 136 -5 62 4C121 32 58 128 0 0',G)+path('M18 -8Q100 -95 93 -36Q80 -17 18 -8M14 11Q91 16 54 48Z',R))+line('M0 -28V39M-23 -53L0 -28 23 -53',K,7)
plane=path('M-135 -43L-117 -48 -87 -20H-34L-72 -108H-42L33 -20Q112 -26 131 0Q112 26 33 20L-42 108H-72L-34 20H-87L-117 48 -135 43 -117 0',paper)+rect(-84,-6,176,12,5,R)
pinata=''.join(group(path('M-29 -36L0 -108 29 -36',c)+line('M-6 -111L-12 -131M4 -110L12 -128',F,4),a=i*45) for i,c in enumerate([R,G,L,T]*2))+circle(0,0,64,K)+circle(0,0,56,G)+circle(0,0,45,R)+group(star,0,0,.46)
anchor=line('M0 -54V84M-81 8Q-72 73 0 84Q72 73 81 8M-45 -33H45',F,17)+circle(0,-77,29,F)+circle(0,-77,14,B)+pair(path('M53 19L83 -10 107 23',G))
wave=path('M-143 65Q-99 46 -76 -43C-54 -128 98 -134 108 -21C34 -98 -45 58 139 62Q-10 114 -143 65',L)+path('M-142 66C-12 25 -93 -126 74 -63C-12 -94 -61 74 135 63Q-31 126 -142 66',T)+line('M-64 58Q-16 26 -30 -14',W,9)
drink=path('M-97 -68H97L0 39Z',W)+path('M-72 -55H72L0 28Z',R)+line('M0 33V89M-53 90H53',W,10)+circle(72,-68,42,G)+circle(72,-68,32,F)+line('M-22 -9L-66 -104H-101',K,7)
glove=rect(-55,-99,110,143,48,R)+rect(-79,-30,46,75,23,'#ae3435')+rect(-54,24,108,61,12,K)+rect(-31,36,62,34,5,W)+line('M-34 -56Q-34 -80 -12 -80',F,8)
race=rect(-112,-102,12,219,6,W)+''.join(rect(-101+j*36,-94+i*36,36,36,0,[W,K][(i+j)%2]) for j in range(6) for i in range(4))
symbols=dict(pinata=group(pinata,0,0,1.05,10),pirate=group(anchor,0,0,1.24,-10),splash=group(wave,0,0,1.3),
    boxing=group(glove,-64,15,1.13,-24)+group(glove,62,-10,1.13,22),cocktail=group(drink,0,0,1.22,9),
    race=group(race,0,0,1.1,-15),fireworks=group(pinata,-65,14,.74)+group(pinata,67,-47,.62,21),
    wolf=animal('wolf'),ox=animal('ox'),rabbit=animal('rabbit'),tiger=animal('tiger'),pig=animal('pig'),
    mouse=animal('mouse'),lion=animal('lion'),cat=animal('cat'),dog=animal('dog'),buffalo=animal('buffalo'),panda=animal('panda'),
    dragon=group(dragon,0,18,1.14),qilin=group(dragon.replace(T,'#ea8035').replace(R,'#b23728'),0,16,1.08),
    snake=group(snake,0,15,1.38),mahjong=group(tile,-48,4,1.07,-12)+group(tile,46,0,1.1,12),
    fish=group(fish,0,0,1.25,-24),candy=group(candy,0,0,1.28,-21),fruit=group(cherry,0,0,1.42),
    crown=group(princess,0,0,1.11),temple=group(mount,0,23)+group(gem,0,-74,.53),plane=group(plane,0,0,1,-23),
    flower=group(bloom(0,0,3.8,R),0,0)+group(wing,54,-51,.76),elephant=group(elephant,0,15,1.12),
    gems=group(gem,0,0,1.49),cards=group(cards,-54,3,1.18,-14)+group(cards,40,0,1.14,12),
    thunder=group(bolt,0,0,1.34),gold=group(coin,-62,23,1.14)+group(coin,46,-20,1.35),
    soccer=group(ball,0,0,1.23,-12),basket=group(basket,0,0,1.22,26),cowboy=group(hat,0,10,1.35,-8),
    plinko=group(pegs,0,-8,1.22),mines=group(grid,0,0,1.17,-6),book=group(book,0,0,1.2),
    tale=group(book,0,41,1.1)+group(star,0,-61,.78),reels=group(reels,0,0,1.14))
# A second object gives each reading desk its own silhouette and function.
desks={
    'archive':(archive,watch),'compare':(group(sheet,-56,0,.9,-11)+group(sheet,56,0,.9,11),lens),
    'guide':(book,lens),'review':(reels,lens),'library':(book,group(cards,0,0,.96,12)),
    'glossary':(book,pencil),'contract':(sheet,pencil),'privacy':(sheet,lock),'account':(shield,lock),
    'safer':(shield,watch),'join':(check,pencil),'mobile':(phone,shield),'install':(phone,check),
    'contact':(mail,chat),'help':(chat,mail),'feedback':(mail,pencil),'faq':(chat,group(chat.replace(W,G),0,0,.93)),
    'payment':(wallet,coin),'cashback':(wallet,ticket),'offers':(ticket,check),'vip':(ticket,crown),
    'stats':(chart,lens),'finance':(chart,coin),'press':(news,lens),'report':(news,pencil),'source':(news,watch),
    'calendar':(sheet,watch),'sport':(basket,watch),'ranking':(basket,crown),'rules':(check,lens),'bonus':(reels,ticket)
}
# Sky, hills, foreground and deep shadow. Dusk and daylight variants share inks.
palettes=[
 ('#28747b','#73bdb0','#196270','#0a3c49','#102d3b'),
 ('#2d415d','#8e91a5','#586080','#333557','#17253d'),
 ('#ba5443','#f6ad65','#ad4b39','#703346','#382840'),
 ('#21566a','#6da1bb','#396789','#214061','#132840'),
 ('#297362','#95c49c','#347863','#0a504c','#112f38'),
 ('#844955','#db8980','#93485e','#61334f','#2e2741')]
def gradient(name,a,b):
    return f'<linearGradient id="{name}" x2="0" y2="1"><stop stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>'

def sprig(c):
    leaves=line('M0 36Q-17 -83 -148 -171',c,4)
    for i in range(5):
        leaves+=group(path('M0 0Q-73 -4 -98 -58Q-37 -59 0 0M0 0Q-4 -66 32 -85Q45 -34 0 0',c),-i*16-i*i*3,-i*31,1-.106*i,7-i*8)
    return leaves

def calendar(month,year):
    names='JAN FEV MAR ABR MAI JUN JUL AGO SET OUT NOV DEZ'.split()
    return (rect(-115,-95,230,198,11,K)+rect(-115,-104,230,198,11,W)+rect(-115,-104,230,56,9,R)
            +pair(rect(-74,-118,14,36,7,K))+label(names[month-1],0,19,66,B)+label(year,0,69,41,K))

def landscape(tone,v,desk):
    hi,mid,sea,dark,deep=palettes[tone]
    sunx=[498,237,418,290,532,201][v%6]
    sky=rect(0,0,720,450,0,'url(#sky)')+circle(sunx,165,146,'#ffffff15')+circle(sunx,165,118,sun)
    hills=path('M0 240L68 158 113 182 198 101 348 257 526 200 609 120 720 189V450H0',sea)
    hills+=path('M0 240L68 158 112 182 96 185 72 178 56 196 62 177ZM132 164L198 101 253 158 207 132 190 140 197 118ZM567 160L609 120 660 151 613 140 603 151 605 133Z','#ffffff70')
    hills+=path('M0 211Q131 218 262 313Q379 332 499 262T720 210V450H0',dark)
    hills+=path('M0 305Q230 260 412 324T720 282V450H0',deep)
    clouds=''.join(group(path('M-93 0H103Q102 -9 52 -9Q23 -60 -16 -16Q-35 -33 -56 -9Q-93 -8 -93 0', '#fff4cb94'),x,y,s) for x,y,s in [(75,114,.83),(568,157,.58),(675,91,1),(152,215,.53)])
    if v%3==1:
        hills=path('M0 176Q76 135 172 209T366 220T541 182T720 160V450H0',sea)
        hills+=path('M0 233Q119 143 316 292Q561 333 720 169V450H0',dark)
        hills+=path('M0 279H720V450H0',deep)+''.join(rect((i*197)%710,284+i*8,54+i%4*18,3,2,sea) for i in range(20))
    if v%3==2:
        hills=path('M0 223Q130 79 261 217T518 188T720 178V450H0',sea)
        hills+=path('M0 192Q159 243 272 301T720 219V450H0',dark)
        hills+=path('M0 324Q440 238 720 315V450H0',deep)
        hills+=''.join(group(path('M0 -169L-30 -87H-17L-50 -44H-32L-64 0H64L32 -44H50L17 -87H30Z',deep),x,332,s) for x,s in [(10,1.07),(53,.84),(108,.53),(682,1.18),(640,.67),(581,.49)])
    if v%2:hills='<g transform="translate(720 0) scale(-1 1)">'+hills+'</g>'
    if desk:
        sky=rect(0,0,720,450,0,'url(#sky)')+path('M-24 0H227L-14 420ZM262 0H508L243 450H0Z','#fff2c426')
        hills=path('M0 268H720V450H0',dark)+path('M0 268H720V281H0',deep)+path('M0 282H720L0 408Z','#ffffff0a')
        clouds=''.join(line(f'M{i} 450l140 -169',deep,2) for i in range(-120,720,154))
    sky+=clouds+hills
    for i in range(9):
        sky+=group(spark,76+(i*157+v*51)%582,28+(i*61+v*13)%195,.27+i%4*.1)
    return sky

def border(tone,v):
    hi,mid,sea,dark,deep=palettes[tone]
    if v%3==2:
        return path('M0 371Q109 376 254 450H0M720 349Q572 416 460 450H720',sea)+path('M0 320Q57 401 319 450H0M720 381Q624 379 525 450H720',deep)
    if v%3==1:
        return group(sprig(hi),60,465,1.24,18)+'<g transform="translate(720 0) scale(-1 1)">'+group(sprig(hi),112,487,1.18,-12)+'</g>'
    sides=''
    for n in range(2):
        side=group(sprig(sea),72,414,1.01,20+n*14)+group(sprig(deep),160,489,1.13,-18+n*15)
        side+=group(sprig(hi),122,505,.92,7+n*12)
        side+=bloom(87,368,.86,G if v%2 else R)+bloom(146,418,.6,F)+bloom(37,408,.5,W)
        sides+=side if not n else '<g transform="translate(720 0) scale(-1 1)">'+side+'</g>'
    return sides

@lru_cache(maxsize=320)
def draw(key,tone,v):
    hi,mid,sea,dark,deep=palettes[tone]
    date=re.fullmatch(r'm(0[1-9]|1[0-2])(20[0-9]{2})',key)
    desk=key in desks or date
    defns=gradient('sky',hi,mid)+gradient('sun',W,G)+gradient('gold',F,'#f29627')+gradient('paper',W,'#f2ddac')
    content=landscape(tone,v,desk)
    content+='<ellipse cx="360" cy="365" rx="200" ry="20" fill="#08182a61"/>'
    if desk:
        a,b=(calendar(int(date[1]),date[2]),pencil) if date else desks[key]
        tilt=(-1 if v%2 else 1)
        ang=tilt*(5+v%4)
        content+=group(a,360+tilt*41,218,1.23,ang)
        if b==pencil:content+=group(b,360-tilt*181,236,1.19,-tilt*22)
        else:content+=group(b,360-tilt*119,268,.87 if b==lens else .96,-ang*1.45)
    else:
        parts=key.split('_')
        for item,x,y,size,angle in zip(parts,*{
            1:([360],[231],[1.10],[0]),
            2:([230,490],[221,235],[.85,.85],[-8,8]),
            3:([173,360,547],[234,202,234],[.61,.68,.61],[-9,0,9])}[len(parts)]):
            content+=group(symbols[item],x,y,size,angle)
    content+=border(tone,v)+group(spark,182,137,.93)+group(spark,546,296,.94)+group(spark,575,263,.49)
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="720" height="450" viewBox="0 0 720 450" stroke-linecap="round" stroke-linejoin="round"><defs>'+defns+'</defs>'+content+'</svg>').encode()

def render(filename):
    m=re.fullmatch(r'([a-z0-9]{1,14}(?:_[a-z]{1,12}){0,2})-([0-5])-([0-9]|1[01])\.svg',filename)
    if m:
        key=m[1]
        if key in desks or re.fullmatch(r'm(0[1-9]|1[0-2])20[0-9]{2}',key) or all(x in symbols for x in key.split('_')):
            return draw(key,int(m[2]),int(m[3]))
