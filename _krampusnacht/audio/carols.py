# The tunes, all in the public domain, as (note, beats). Used to render the music box and to check that a recording really plays the carol.
N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def seq(s):
    out=[]
    for w in s.split():
        p,d=w.split(':'); 
        if p=='r': out.append((None,float(d))); continue
        n=N[p[0]]; i=1
        while p[i] in '#b': n+=1 if p[i]=='#' else -1; i+=1
        out.append((n+12*(int(p[i:])+1),float(d)))
    return out
SILENT=seq("G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3 C5:1.5 G4:.5 E4:1 G4:1.5 F4:.5 D4:1 C4:3 r:3")
TANN=seq("C4:1 F4:.75 F4:.25 F4:1.5 G4:.5 A4:.75 A4:.25 A4:1.5 A4:.5 G4:.5 A4:.5 Bb4:1 E4:1 G4:1 F4:1 r:.5 C5:.5 C5:.5 A4:.5 D5:1.5 C5:.5 C5:.5 Bb4:.5 Bb4:1.5 Bb4:.5 Bb4:.5 G4:.5 C5:1.5 Bb4:.5 Bb4:.5 A4:.5 A4:1 C4:1 F4:.75 F4:.25 F4:1.5 G4:.5 A4:.75 A4:.25 A4:1.5 A4:.5 G4:.5 A4:.5 Bb4:1 E4:1 G4:1 F4:2")
REST=seq("E4:1 E4:1 B4:1 B4:1 A4:1 G4:1 F#4:1 E4:1 D4:1 E4:1 F#4:1 G4:1 A4:1 B4:3 E4:1 E4:1 B4:1 B4:1 A4:1 G4:1 F#4:1 E4:1 D4:1 E4:1 F#4:1 G4:1 A4:1 B4:3 B4:1 C5:1 A4:1 B4:1 C5:1 D5:1 E5:1 B4:1 A4:1 G4:1 E4:1 F#4:1 G4:1 A4:2 G4:1 A4:1 B4:2 C5:1 B4:1 B4:1 A4:1 G4:1 F#4:1 E4:2 G4:.5 F#4:.5 E4:1 A4:2 G4:1 A4:1 B4:1 C5:1 D5:1 E5:1 B4:1 A4:1 G4:1 F#4:1 E4:3")
BELLS=seq(' '.join(["Bb4:1 A4:.5 Bb4:.5 G4:1"]*8+["D5:1 C5:.5 D5:.5 Bb4:1"]*4+["G5:.5 G5:.5 G5:.5 F5:.5 Eb5:.5 D5:.5 C5:.5 C5:.5 C5:.5 D5:.5 C5:.5 Bb4:.5 A4:.5 A4:.5 A4:.5 Bb4:.5 A4:.5 G4:.5"]*1+["Bb4:1 A4:.5 Bb4:.5 G4:1"]*4))
WISH=seq("D4:1 G4:1 G4:.5 A4:.5 G4:.5 F#4:.5 E4:1 E4:1 E4:1 A4:1 A4:.5 B4:.5 A4:.5 G4:.5 F#4:1 D4:1 D4:1 B4:1 B4:.5 C5:.5 B4:.5 A4:.5 G4:1 E4:1 D4:.5 D4:.5 E4:1 A4:1 F#4:1 G4:2")
