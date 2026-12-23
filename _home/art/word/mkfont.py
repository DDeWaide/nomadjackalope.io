import numpy as np
from font import G,tight,HANG,SB,H
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
PX=25; BASE=34     # one pixel is 25 of 1000 units, so 40px type puts one art pixel on one screen pixel
from trace import contours
names={}; order=['.notdef','space','nonbreakingspace']; glyphs={}; metrics={}
def empty(w): return TTGlyphPen(None).glyph(),(w,0)
p=TTGlyphPen(None); 
for c in ([(50,0),(50,700),(350,700),(350,0)],[(100,50),(300,50),(300,650),(100,650)]): p.moveTo(c[0]); [p.lineTo(q) for q in c[1:]]; p.closePath()
glyphs['.notdef']=p.glyph(); metrics['.notdef']=(400,50)
for n in ('space','nonbreakingspace'): glyphs[n],metrics[n]=empty(10*PX)
cmap={32:'space',160:'nonbreakingspace'}
for ch,q in G.items():
    n='u%04X'%ord(ch); a,_,_=tight(q); l,r=HANG.get(ch,(0,0)); p=TTGlyphPen(None); lsb=SB/2-l
    for c in contours(a):
        pts=[(round((x+lsb)*PX),(BASE-y)*PX) for x,y in c]; p.moveTo(pts[0]); [p.lineTo(t) for t in pts[1:]]; p.closePath()
    glyphs[n]=p.glyph(); metrics[n]=(round((a.shape[1]-l-r+SB)*PX),round(lsb*PX)); order.append(n); cmap[ord(ch)]=n
fb=FontBuilder(1000,isTTF=True); fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap); fb.setupGlyf(glyphs); fb.setupHorizontalMetrics(metrics); fb.setupHorizontalHeader(ascent=800,descent=-250)
fb.setupNameTable(dict(familyName='Jackalope',styleName='Regular',uniqueFontIdentifier='NomadJackalope:Jackalope:2026',fullName='Jackalope Regular',psName='Jackalope-Regular',version='Version 1.0',copyright='Drawn for NomadJackalope from its own lettering, 2026'))
fb.setupOS2(sTypoAscender=800,sTypoDescender=-250,sTypoLineGap=0,usWinAscent=850,usWinDescent=300,sxHeight=475,sCapHeight=725); fb.setupPost()
fb.save('jackalope.ttf'); fb.font.flavor='woff2'; fb.save('jackalope.woff2')
if __name__=="__main__":
    import os; print(os.path.getsize('jackalope.ttf'),os.path.getsize('jackalope.woff2'),len(order))
