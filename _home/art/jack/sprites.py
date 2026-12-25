"""Small hand-drawn sprites, as text maps. Each letter is a colour."""
import numpy as np, cv2
def hx(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (4,2,0))+(255,)
def bake(rows,leg):
    w=max(map(len,rows)); a=np.zeros((len(rows),w,4),np.uint8)
    for y,r in enumerate(rows):
        for x,c in enumerate(r):
            if c in leg: a[y,x]=hx(leg[c])
    return a
# ---- the dog from the Uh-Oh Log icon: black and white, long ears, enormous worried eyes
DL={'k':'#120e14','d':'#2b2530','m':'#4d4652','g':'#8d8792','l':'#c9c5cb','w':'#f3f1ee','e':'#07060a','s':'#ffffff','n':'#1a1418','p':'#d98a94','c':'#d8402c','y':'#f2c33a'}
def dog(eye=0,tail=0):
    R=['..........kkkkkkkkk.................',
       '........kkggglllggkkk..............',
       '......kkdglllllllllgdkk............',
       '.....kdmgllllwwwllllgmdk...........',
       '....kdmgllllwwwwwllllgmdk..........',
       '...kddmlllllwwwwwlllllmddk.........',
       '..kdddmllkkkkwwwkkkkllmdddk........',
       '..kdddmlkeeeekwkeeeeklmdddk........',
       '.kddddmkeeeeeekeeeeeekmddddk.......',
       '.kddddmkeseeeekeseeeekmddddk.......',
       '.kddddmkesseeekesseeekmddddk.......',
       '.kddddmkeeeeeekeeeeeekmddddk.......',
       '.kddddmlkeeeekwkeeeeklmddddk.......',
       '.kddddmllkkkkwwwkkkkllmddddk.......',
       '.kddddmlllwwwkkkwwwlllmddddk.......',
       '.kdddkglllwwknnnkwwlllgkdddk.......',
       '.kdddkglllwwknnnkwwlllgkdddk.......',
       '.kdddk.gllwwwkkkwwwllg.kdddk.......',
       '..kddk..gllwwwkwwwllg..kddk........',
       '..kddk...glkkkwkkklg...kddk........',
       '...kk....kgllwwwllgk....kk.........',
       '........kdccccccccdk...............',
       '.......kdmgccyyccgmdkkkkk..........',
       '.......kdmllwyywllmmdddddkk........',
       '......kdmgllwwwwllgmdddddddk.......',
       '......kdmglwwwwwwlgmmdddddddk......',
       '......kdmglwwwwwwlgmmddddddddk.....',
       '......kdmglwwwwwwlgmmmdddddddk.....',
       '......kdmgllwwwwllgmkmmddddddk.....',
       '......kdmgllwkkwllgmkkmmdddddk.....',
       '......kdmgllk..kllgmkkkmmddddk.....',
       '......kdmgllk..kllgmkgmkmmdddk.....',
       '.....kkmgwwlk..klwwgkkwlgkkddkk....',
       '.....kwwwwwwk..kwwwwwwkwwwwkkkk....',
       '.....kkkkkkkk..kkkkkkkkkkkkkkk.....']
    R=[list(r) for r in R]
    if eye==1:      # looking up at whoever is passing
        for y,r in enumerate(R):
            for x,c in enumerate(r):
                if c=='s': r[x]='e'
        for bx in (8,15):
            for (x,y) in ((bx,8),(bx+1,8),(bx,9),(bx+3,11)): R[y][x]='s'
    if eye==2:      # blink
        for y in range(7,13):
            for x in list(range(7,14))+list(range(14,22)):
                if R[y][x] in 'es': R[y][x]='l'
        for x in list(range(8,13))+list(range(15,20)): R[10][x]='k'
    T=[[(29,31),(30,30),(31,29),(32,28),(32,27)],[(30,31),(31,31),(32,30),(33,30),(34,29)]][tail]
    for x,y in T:
        for dx,dy in ((0,0),(0,1),(1,0)):
            if y+dy<len(R): 
                while len(R[y+dy])<=x+dx: R[y+dy].append('.')
                R[y+dy][x+dx]='k' if dx+dy else 'd'
    return bake([''.join(r) for r in R],DL)
# ---- the Doomscroller: foil hat, bathrobe, bunny slippers, a stack of printouts
ML={'k':'#0c0a12','a':'#8b93a6','A':'#cfd6e4','h':'#ffffff','H':'#4a3326','S':'#e9b98f','s':'#c98f66','E':'#ffffff','e':'#14121c','m':'#8d3a3f','b':'#6a4a38','R':'#4a6cc4','r':'#33509c','d':'#24397a','Y':'#e2bd54','y':'#b08c32','P':'#9ec5ea','p':'#7aa3cf','W':'#f6f2f4','w':'#d9cdd6','q':'#f0a5b8','N':'#f4f0dc','n':'#cfc9ae','t':'#5b5b5b','L':'#6f8ce0'}
def man(arm=0,bob=0):
    head=['..............kk............',
          '.............kAhk...........',
          '............kaAAhk..........',
          '...........kaAhAAhk.........',
          '..........kaAAAhAAhk........',
          '.........kaAhAAAAAAAk.......',
          '........kaAAAAhAAAAhAk......',
          '.......kaAAAAAAAAhAAAhk.....',
          '......kaaAAhAAAAAAAAAAAk....',
          '.....kaaaaaaaaaaaaaaaaaak...',
          '......kkHHkSSSSSSSSSkkkk....',
          '.......kHHSSSSSSSSSSSk......',
          '.......kHHSkkkSSSkkkSk......',
          '.......kHsSEEeSSEEeSSk......',
          '.......kHsSEEeSSEEeSSk......',
          '.......kSsSSSSSSSSSSSSk.....',
          '.......ksSSSSSSsSSSSSk......',
          '........ksSbbbbbbbSSk.......',
          '........kssbbmmmmbbSk.......',
          '.........ksbbbbbbbbk........',
          '..........ksbbbbbbk.........',
          '...........kssSSsk..........']
    body=[ '.........kkRRWSSWRRkk.......',
           '.......kkrRRRLWWLRRRRkk.....',
           '......krrRRRRRLLRRRRRRrk....',
           '.....krrRRRRRRLLRRRRRRRrk...',
           '.....krrRRRRRLLRRRRRRRRrk...',
           '....krrkRRRRRLLRRRRRRkRRrk..',
           '....krrkRRRRRLRRRRRRRkRRrk..',
           '....krrkRRRRLLRRRRRRRkRRrk..',
           '....krrkRRRRLRRRRRRRRkRRrk..',
           '....krrkyYYYYYYYYYYYykRRrk..',
           '....krrkyYYYYkYYYYYYykRRrk..',
           '....ksSkrRRkYkRRRRRRrkSSsk..',
           '....kSSkrRRkYkRRRRRRrkSSSk..',
           '.....kkkrRRRkRRRRRRRrkkkk...',
           '.......kdrRRRRLRRRRRrk......',
           '.......kdrRRRRLRRRRRrk......',
           '.......kdrRRRRLRRRRRrk......',
           '.......kdrRRRRLRRRRRrk......',
           '......kdrRRRRRLRRRRRRrk.....',
           '......kdrRRRRRLRRRRRRrk.....',
           '......kddrrRRRLRRRRrrdk.....',
           '......kkkkkkkkkkkkkkkkk.....']
    legs=[ '.........kPPpk.kPPpk........',
           '.........kPPpk.kPPpk........',
           '.........kPPpk.kPPpk........',
           '.........kPPpk.kPPpk........',
           '......k.kkPPpk.kkPPpk.......',
           '.....kWkWkWWWk.kWWWWkk......',
           '.....kWWWWWWWWkkWWWWWWk.....',
           '....kWeWWWWWWwkWWWWWWWwk....',
           '....kqWWWWWWWwkWWWWWWWwk....',
           '....kkkkkkkkkkkkkkkkkkkk....']
    rows=head[:]
    b=[list(r) for r in body]
    if arm:       # pointing at the sky with a rolled-up printout
        for y in range(5,14):
            for x in range(21,27): 
                if x<len(b[y]): b[y][x]='.'
            b[y][21]='k' if y<14 else b[y][21]
    rows=rows+[''.join(r) for r in b]+legs
    a=bake(rows,ML)
    if arm:
        c=np.zeros((a.shape[0],a.shape[1]+12,4),np.uint8); c[:,:a.shape[1]]=a; a=c
        def line(p,q,w,col,edge='k'):
            n=int(max(abs(q[0]-p[0]),abs(q[1]-p[1]))*2)+1
            for pas,(ww,cc) in enumerate(((w+2,edge),(w,col))):
                for i in range(n+1):
                    x=p[0]+(q[0]-p[0])*i/n; y=p[1]+(q[1]-p[1])*i/n; r=ww/2
                    for yy in range(int(y-r),int(y+r+1)):
                        for xx in range(int(x-r),int(x+r+1)):
                            if (xx+.5-x)**2+(yy+.5-y)**2<=r*r and 0<=yy<a.shape[0] and 0<=xx<a.shape[1]: a[yy,xx]=hx(ML[cc])
        line((22,27),(28,21),4,'R'); line((28,21),(32,13),3.6,'r'); line((32,12),(33,10),3,'S'); line((33,10),(37,2),2.2,'N')
    return a
# ---- trail map marks, 16 by 16
IL={'o':'#ffb43a','r':'#e8432a','w':'#f1ecff','l':'#b9b2ea','b':'#4d8fea','g':'#5fd08a','k':'#0b0a22','n':'#8a5a34','y':'#ffe28a','v':'#7a6fd0','t':'#c98a4a'}
ICONS={
'start':['.l..l.....l..l..','.l..ll...ll..l..','.ll..l...l..ll..','..ll.l...l.ll...','ro.llll.llll.or.','rro..ll.ll..orr.','.rro.oolloo.orr.','.rrrooooooorrr..','..rroooooooorr..','....oookoooko...','....ooooooooo...','....oooooookyy..','.....ooooooyyy..','......ooooowy...','.......oooo.....','................'],
'vr':['................','................','................','...llllllllll...','.oollllllllllo..','.ollkkkkkkkkllo.','oollkbbkkkkkkloo','oollkkkkkkkkkloo','oollkkkkkkbbkloo','oollkkkkkkkkkloo','.ollkkkkkkkkllo.','..lllllkklllll..','...llll..llll...','................','................','................'],
'krampusnacht':['.ll..........ll.','ll............ll','ll............ll','ll............ll','.ll..........ll.','.lll........lll.','..lll.rrrr.lll..','...llrrrrrrll...','....rrrrrrrr....','....ryyrryyr....','....rrrrrrrr....','.....rrrrrr.....','.....rwrrwr.....','......rrrr......','.......r........','.......rr.......'],
'fliegenpilz':['................','......rrrrr.....','....rrrrrrrrr...','...rrrrrrrrrrr..','...rrrrrrrrrrrr.','..rrrrrrrrrrrrr.','..rrrrrrrrrr.rr.','..rrrrrrrrrr.rr.','.rrrrrrrrrrr.rr.','.rrrrrrrrrrr.ww.','.rrrrrrrrrrrrwww','wwwwwwwwwwwww.ww','wwwwwwwwwwwwww..','wwwwwwwwwwwwww..','.llllllllllll...','................'],
'doomscroller':['................','.......ww.......','......wwww......','.....wwlwww.....','....wwwwwlww....','...wwlwwwwwww...','..lllllllllllll.','....tttttttt....','....tkkttkkt....','....tttttttt....','....ttttttt.....','.....tkkkt......','.....ttttt......','....bbbbbbb.....','...bbbbwbbbb....','................'],
'pdoom':['................','.......oo.......','..o....oo....o..','...o........o...','.....rrryyy.....','....rrrryyyy....','...rrrrryyyyy...','...rkkrryykky...','oo.rkkrryykky.oo','...rrrrkkyyyy...','....rrrryyyy....','.....rkrkyky....','.....rrrryyy....','................','..rrrrrryyyyyy..','................'],
'foraging-with-friends':['................','.....rrrrrr.....','...rrwwrrrrrr...','..rrrwwrrrwwrr..','..rrrrrrrrwwrr..','.rrwwrrrrrrrrrr.','.rrwwrrrwwrrrrr.','.rrrrrrrwwrrwwr.','..rrrrrrrrrrrr..','.....wwwwww.....','.....wwwlww.....','.....wwwlww.....','.....wwwlww.....','....wwwwwlww....','..g.wwwwwwww.g..','..gg.gg..gg.gg..'],
'uh-oh-log':['................','....ww....ww....','...wwww..wwww...','...wwww..wwww...','...wwww..wwww...','.ww.ww....ww.ww.','wwww..........ww','wwww...ww...wwww','.ww...wwww...ww.','.....wwwwww.....','....wwwwwwww....','...wwwwwwwwww...','...wwwwwwwwww...','...wwwwwwwwww...','....www..www....','................'],
'duereview':['................','.....oooooo.....','...oowwwwwwoo...','..oowwwwkwwwoo..','..owwwwkkwwwwo..','.oowwwwkkwwwwoo.','.owwwwwkkwwwwwo.','.owwwwwkkwwwwwo.','.owwwwwkkkkwwwo.','.owwwwwwwwwwwwo.','.oowwwwwwwwwwoo.','..owwwwwwwwwwo..','..oowwwwwwwwoo..','...oowwwwwwoo...','.....oooooo.....','................'],
'the-narrowing':['................','.....oooooooooo.','.....oooooooooo.','.....oo......oo.','.....oo......oo.','.....oo......oo.','.....oo......oo.','.....oo......oo.','.....oo......oo.','.....oo...oooo..','..oooo...ooooo..','.ooooo...oooo...','.oooo....oooo...','..oo............','................','................'],
'emojitap':['................','.....oooooo.....','...oooooooooo...','..ooyyyyyyyyoo..','..oyyyyyyyyyyo..','.ooyykyyyykyyoo.','.oyyykyyyykyyyo.','.oyyykyyyykyyyo.','.oyyyyyyyyyyyyo.','.oyykyyyyyykyyo.','.ooyykyyyykyyoo.','..oyyykkkkyyyo..','..ooyyyyyyyyoo..','...oooooooooo...','.....oooooo.....','................'],
'camp':['................','........o.......','.......oo.......','......ooo..o....','......oroo.oo...','.....oorrooo....','....oorrrroo....','....orrryrroo...','...oorryyyrro...','...orryyyyrro...','...oorryyrroo...','....oorrrroo....','..nn.oooooo.nn..','...nnnn..nnnn...','.....nnnnnn.....','..nnnnn..nnnnn..'],
}
if __name__=='__main__':
    t=[dog(0,0),dog(1,1),dog(2,0),man(0),man(1)]; h=max(a.shape[0] for a in t); W=sum(a.shape[1]+4 for a in t); c=np.full((h,W,3),(110,80,60),np.uint8); x=0
    for a in t:
        y=h-a.shape[0]; m=a[...,3:]>0; c[y:y+a.shape[0],x:x+a.shape[1]]=np.where(m,a[...,:3],c[y:y+a.shape[0],x:x+a.shape[1]]); x+=a.shape[1]+4
    i=np.full((18,18*len(ICONS),3),(34,10,8),np.uint8)
    for k,(n,r) in enumerate(ICONS.items()): a=bake(r,IL); m=a[...,3:]>0; i[1:17,k*18+1:k*18+17]=np.where(m,a[...,:3],i[1:17,k*18+1:k*18+17]); assert a.shape[:2]==(16,16),(n,a.shape)
    c=cv2.resize(c,None,fx=6,fy=6,interpolation=cv2.INTER_NEAREST); i=cv2.resize(i,None,fx=6,fy=6,interpolation=cv2.INTER_NEAREST); w=max(c.shape[1],i.shape[1]); f=lambda q:np.pad(q,((0,0),(0,w-q.shape[1]),(0,0))); cv2.imwrite('sprites.png',np.vstack([f(c),f(i)]))
