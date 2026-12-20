# Draws every catalog image (needs: pip install pillow). Output is already included.
import re, math, random, shutil, os
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
W='#eef1f4'; K='#2b2f36'; B='#1667b7'; S='#aab4bd'; R='#d23b3b'; C='#b87333'; G='#2f8f6b'; BR='#c9a227'
def rgb(c): return tuple(int(c[i:i+2],16) for i in (1,3,5))
def box(x0,y0,x1,y1,c,r=18,flat=False,a=255):
    w,h=x1-x0,y1-y0; horiz=w<h or not flat
    n=w if horiz else h
    g=Image.new('RGB',(n,1))
    for i in range(n):
        t=i/n; k=.62+.55*math.sin(math.pi*(t*.85+.05)); g.putpixel((i,0),tuple(min(255,int(v*k+(40 if .25<t<.33 else 0))) for v in rgb(c)))
    g=g.resize((w,h)) if horiz else g.transpose(Image.ROTATE_270).resize((w,h))
    m=Image.new('L',(w,h)); ImageDraw.Draw(m).rounded_rectangle((0,0,w-1,h-1),min(r,w//2,h//2),fill=a)
    im.paste(g,(x0,y0),m)
def hcyl(x0,y0,x1,y1,c,r=20): box(x0,y0,x1,y1,c,r,flat=True)
def line(p,c,w=14): d.line(p,fill=c,width=w,joint='curve')
def dot(x,y,r,c): d.ellipse((x-r,y-r,x+r,y+r),fill=c)
def text(x,y,t,s=30,c=K): d.text((x,y),t,font=ImageFont.load_default(size=s),fill=c,anchor='mm')
def tap(x,y,c): box(x-18,y,x+18,y+26,c,6); box(x-7,y+22,x+7,y+52,S,3)
def bottle(x,y,w,h):
    box(x-w//2,y,x+w//2,y+h,'#8cc8f0',40,a=215); box(x-25,y+h-5,x+25,y+h+25,B,5)
    for k in (.3,.55,.8): line([(x-w//2+5,y+int(h*k)),(x+w//2-5,y+int(h*k))],'#d9f0ff',5)
def purifier(n):
    c=C if 'Copper' in n else '#dfe8f2' if 'UF+' in n or 'UV+UF' in n else K if 'Alkaline' in n or 'UV Purifier' in n else W
    box(165,70,435,500,c,40); box(195,100,405,270,'#9fd3f5' if 'UV Wall' not in n else '#26344a',25)
    if 'UV Wall' in n: box(285,120,315,250,'#8a6cff',14)
    else: box(200,185,400,265,B,15,a=170)
    lab=re.search(r'(RO\+UV\+UF|RO\+UV|Alkaline|Copper|UV|RO)',n)[0]; lit=K if c in (W,'#dfe8f2') else 'white'
    text(300,305,lab,38,lit); m=re.search(r'\d+L',n); text(300,350,m[0] if m else '',30,lit)
    tap(300,380,B); box(200,460,400,490,S,8)
def gravity(n):
    box(190,60,410,100,B); box(200,95,400,290,'#bfe3fa',15,a=220); box(180,285,420,315,B); box(190,310,410,510,'#8cc8f0',20,a=230)
    box(260,110,295,240,W); box(310,110,345,240,W); tap(300,430,K); text(300,350,'UF 18L',34)
def undersink(n):
    box(90,110,400,160,K)
    for i,c in enumerate((W,'#8cc8f0',W)): box(105+i*100,155,185+i*100,430,c,30)
    box(420,240,540,470,W,60); line([(390,135),(480,135),(480,240)],B); tap(60,120,S)
def plant(n):
    q=int(re.search(r'(\d+) LPH',n)[1]); k={25:2,50:3,100:4}[q]
    for x in (80,510): box(x,70,x+16,520,S,4)
    for y in (90,470): hcyl(80,y,526,y+18,S,4)
    for i in range(k): x=115+i*75; box(x,130,x+55,390,B if i%2 else W,25); line([(x+27,130),(x+27,105),(x+100,105)],K,9)
    box(420,130,500,250,K,10); dot(445,165,12,'#3ecf6a'); dot(478,165,12,R)
    motor(180,410,.5,B); text(410,430,f'{q} LPH',36)
def dispenser(n):
    top=230 if re.search('Tabletop|Compact',n) else 190
    if 'Bottom' not in n: bottle(300,top-175,170,160)
    bottom=470 if top==230 else 545
    if 'Bottom' in n: top=80
    box(195,top,405,bottom,K if 'Compact' in n else W,25)
    cols=[R,W,B] if '3 Tap' in n else [R,B] if 'Cold' in n else [R,W] if 'Hot' in n else [B]
    box(215,top+25,385,top+130,'#3b4350',12)
    for i,c in enumerate(cols): tap(300+int((i-(len(cols)-1)/2)*58),top+50,c)
    if 'Bottom' in n: box(225,330,375,510,'#3b4350'); bottle(300,350,100,130)
    if 'Cooling' in n: box(225,370,375,520,'#cfd8e0'); box(350,420,362,470,K,4)
def manual(n):
    bottle(300,230,230,280)
    if 'USB' in n: box(255,140,345,240,W,30); dot(300,175,18,B); text(300,215,'USB',22)
    else: box(235,150,365,235,B,60); box(285,100,315,155,W,8)
    line([(300,145),(300,80),(390,80),(390,130)],S,16)
def cooler(n):
    big='80L' in n; x=110 if big else 170
    box(x,90,600-x,460,'#c6ced6',20); box(x+25,120,575-x,200,K,8); text(300,160,'80 L' if big else '40 L',40,'white')
    for t in ([220,300,380] if big else [260,340]): tap(t,270,K)
    hcyl(x+20,390,580-x,420,S,6)
    for a in (x+20,560-x): box(a,455,a+20,520,K,4)
def motor(x,y,z,c):
    s=lambda a,b,e,f:(int(x+a*z),int(y+b*z),int(x+e*z),int(y+f*z))
    hcyl(*s(0,0,230,160),c)
    for i in range(7): d.rectangle(s(20+i*28,5,27+i*28,155),fill=K)
    box(*s(220,-20,330,180),c,int(70*z)); box(*s(255,-70,300,-15),S,4); hcyl(*s(325,55,375,105),S,4); hcyl(*s(10,160,310,190),K,4)
def pump(n):
    if 'RO Booster' in n:
        big='400' in n; hcyl(140,240,400,370,S); box(380,215,470,395,K); 
        for y in (235,335): hcyl(465,y,520,y+40,W,6)
        if big: box(100,225,160,385,K)
        text(270,430,re.search(r'\d+ GPD',n)[0],38)
    elif 'Openwell' in n:
        hcyl(100,230,500,390,'#c6ced6'); box(80,220,140,400,B); box(460,220,520,400,B); box(470,170,510,230,S); hcyl(130,390,470,420,K)
    elif 'Submersible' in n:
        box(250,110,350,520,'#c6ced6',30); box(245,330,355,370,K); box(275,60,325,115,S); line([(340,120),(390,90),(400,30)],K,10)
    else:
        col=G if 'Raw' in n else R if 'Jet' in n else B if 'Self' in n or 'Booster' in n else '#4b6a88'
        z=1.15 if '1 HP' in n else .85 if '0.5' in n else 1
        motor(100,250,z,col)
        if 'Pressure' in n: box(130,80,270,240,R,70); line([(270,160),(385,160),(385,200)],S)
        if 'Jet' in n: line([(460,300),(530,300),(530,480),(380,480)],S,26)
        if 'Self' in n: dot(390,int(250-45*z),22,BR)
        if 'Centrifugal' in n: dot(int(100+275*z),int(250+80*z),int(75*z),col); dot(int(100+275*z),int(250+80*z),28,S)
        m=re.search(r'[\d.]+ HP',n); text(300,530,m[0] if m else '',36)
def membrane(n):
    big='400' in n; w=70 if big else 52
    box(300-w,110,300+w,490,W,14); box(280,60,320,115,W,6); box(270,485,330,530,W,6)
    for y in (75,95,505): hcyl(274,y,326,y+9,K,3)
    box(300-w,220,300+w,380,B,2); text(300,280,re.search(r'\d+',n)[0],44,'white'); text(300,325,'GPD',30,'white')
def cartridge(n):
    if 'Inline' in n or 'Alkaline' in n:
        hcyl(120,230,480,370,'#cde6f7' if 'Alkaline' in n else W,55)
        for x in (75,475): hcyl(x,275,x+50,325,W,5); box(x+5,215,x+45,285,W,8)
        if 'Alkaline' in n:
            for _ in range(130): dot(random.randint(160,440),random.randint(255,345),10,random.choice((G,C,W,S)))
        else: box(215,232,385,368,K if 'Carbon' in n else B,3)
        text(300,430,'Alkaline' if 'Alk' in n else 'Post carbon' if 'Carbon' in n else 'Sediment',34); return
    big='20' in n; y0=40 if big else 130
    box(215,y0,385,540 if big else 500,K if 'Block' in n else W,12)
    y1=540 if big else 500
    if 'Spun' in n:
        for y in range(y0+25,y1,18): line([(220,y),(380,y)],'#c9d0d7',5)
    if 'Wound' in n:
        for y in range(y0,y1-80,34): line([(218,y),(382,y+80)],S,4); line([(382,y),(218,y+80)],S,4)
    if 'Granular' in n:
        for _ in range(900): dot(random.randint(230,370),random.randint(y0+30,y1-30),5,K)
    if 'UF' in n:
        for x in range(230,375,12): line([(x,y0+25),(x,y1-25)],'#9fb4c6',3)
        text(300,315,'UF',54,B)
    for y in (y0-15,y1-10): box(210,y,390,y+25,B if 'Block' not in n else W,8)
    d.ellipse((270,y0-20,330,y0),fill=K)
def part(n):
    if 'UV Lamp' in n:
        a=60 if '16' in n else 120
        hcyl(a,275,600-a,325,'#cbb8ff',22)
        for x in (a-30,570-a): box(x,268,x+60,332,W,6); line([(x+10,285),(x-5,285)],S,7); line([(x+10,315),(x-5,315)],S,7)
        text(300,390,re.search(r'\d+W',n)[0],44)
    elif 'SMPS' in n:
        box(170,200,400,340,K); text(285,270,'24V DC',38,'white'); line([(400,270),(500,270),(520,400),(300,430),(120,400)],K,12); box(80,380,130,420,S,6)
    elif 'Solenoid' in n:
        hcyl(150,320,450,400,W); box(230,160,370,330,K); box(270,120,330,165,S,6); text(300,245,'24V',34,'white')
    elif 'Float Valve' in n:
        hcyl(80,200,260,260,W); box(140,160,200,205,B); line([(250,240),(420,380)],S,12); dot(440,400,75,'#3f8fd8'); dot(415,375,18,'#a8d4f7')
    elif 'Restrictor' in n:
        hcyl(160,270,440,330,W)
        for x in (110,430): hcyl(x,260,x+60,340,B,10)
        text(300,390,'300 ml',40)
    elif 'Membrane Housing' in n:
        box(215,110,385,500,W,40); box(205,90,395,160,W,15)
        for x in (150,385): hcyl(x,105,x+65,140,B,6)
    elif 'Pre-Filter' in n:
        box(190,80,410,180,W,20); box(205,175,395,510,'#5cb3e8',50,a=200); box(255,200,345,470,W,10); hcyl(120,105,195,150,K,5); hcyl(405,105,480,150,K,5)
    elif 'Tank' in n:
        box(160,130,440,480,W,100); hcyl(162,285,438,330,B,2); box(275,80,325,135,S,5); hcyl(250,70,350,92,B,5); box(215,475,385,520,K,8); text(300,230,'12 L',48)
    elif 'Faucet' in n:
        box(190,450,310,490,S,10); line([(250,460),(250,190),(285,130),(350,120),(405,160),(410,230)],'#8d99a5',36); line([(250,455),(250,190),(285,135),(350,126)],'#e8eef3',9); hcyl(250,350,350,378,K,8)
    else:
        for i in range(6): d.ellipse((110+i*9,130+i*7,450+i*9,430+i*7),outline='#3b82c4' if i%2 else '#7db8ea',width=17)
        text(300,540,'1/4 inch, 10 m',34)

names=re.findall(r"\['([^']+)',\d+\]",open('seed.js').read())
M='../water-purifier-mobile/assets/products'; A='../water-purifier-admin/public/products'
os.makedirs(M,exist_ok=True); os.makedirs(A,exist_ok=True)
for i,n in enumerate(names):
    random.seed(i); im=Image.new('RGB',(600,600),'#f6f9fc')
    sh=Image.new('L',(600,600)); ImageDraw.Draw(sh).ellipse((130,505,470,555),fill=60)
    im.paste((90,110,135),(0,0),sh.filter(ImageFilter.GaussianBlur(14))); d=ImageDraw.Draw(im)
    f=(gravity if 'Gravity' in n else undersink if 'Under-Sink' in n else plant if 'Plant' in n else purifier if i<11
       else manual if 'Bottle' in n else cooler if 'Cooler' in n else dispenser if i<22 else pump if i<33
       else membrane if 'RO Membrane ' in n and 'GPD' in n else cartridge if i<44 else part)
    f(n); name=f'p{i+1:03}.jpg'; im.save(f'{M}/{name}',quality=88); shutil.copy(f'{M}/{name}',f'{A}/{name}')
for k,(t,ids,col) in enumerate((('Pure water at home',(1,8),B),('Time to change filters?',(37,36),'#0b7f8c'),('Better water pressure',(26,23),'#0b2f57'))):
    im=Image.new('RGB',(900,300),col); d=ImageDraw.Draw(im)
    for j,p in enumerate(ids): im.paste(Image.open(f'{M}/p{p:03}.jpg').resize((230,230)),(410+j*245,35))
    for j,w in enumerate((t.rsplit(' ',2)[0],' '.join(t.rsplit(' ',2)[1:]))): d.text((35,100+j*50),w,font=ImageFont.load_default(size=36),fill='white')
    im.save(f'{M}/banner{k+1}.jpg',quality=90)
with open('../water-purifier-mobile/src/images.js','w') as f:
    f.write('export const productImages = {\n'+''.join(f"  p{i+1:03}: require('../assets/products/p{i+1:03}.jpg'),\n" for i in range(len(names)))+'};\nexport const banners = [\n'+''.join(f"  require('../assets/products/banner{k}.jpg'),\n" for k in (1,2,3))+'];\n')
sheet=Image.new('RGB',(1650,750),'white')
for i in range(len(names)): sheet.paste(Image.open(f'{M}/p{i+1:03}.jpg').resize((150,150)),(i%11*150,i//11*150))
sheet.save('/home/claude/sheet.jpg'); print(len(names),'images')
