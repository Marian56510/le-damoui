import bpy,math,random,sys,numpy as np
from mathutils import Vector,noise
R=random.Random(7)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
reset();S=bpy.context.scene
def nt(m):
    m.use_nodes=True;return m.node_tree
def mat(name,col,rough=.6,metal=0,**k):
    m=bpy.data.materials.new(name);t=nt(m);b=t.nodes.get('Principled BSDF')
    if b is None:
        b=t.nodes.new('ShaderNodeBsdfPrincipled');o=t.nodes.new('ShaderNodeOutputMaterial');t.links.new(b.outputs[0],o.inputs[0])
    b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m
def P(m): return next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
def noisecol(m,scale,c1,c2,stretch=(1,1,1),bump=0,detail=8,dist=0,bscale=None):
    t=m.node_tree;L=t.links;tc=t.nodes.new('ShaderNodeTexCoord');mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=stretch
    n=t.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=detail;n.inputs['Distortion'].default_value=dist
    r=t.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=(*c1,1);r.color_ramp.elements[1].color=(*c2,1);r.color_ramp.elements[0].position=.32;r.color_ramp.elements[1].position=.7
    L.new(tc.outputs['Object'],mp.inputs[0]);L.new(mp.outputs[0],n.inputs['Vector']);L.new(n.outputs[0],r.inputs[0]);L.new(r.outputs[0],P(m).inputs['Base Color'])
    if bump:
        b=t.nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=bump;b.inputs['Distance'].default_value=.01
        src=n
        if bscale:
            src=t.nodes.new('ShaderNodeTexNoise');src.inputs['Scale'].default_value=bscale;src.inputs['Detail'].default_value=6;L.new(mp.outputs[0],src.inputs['Vector'])
        L.new(src.outputs[0],b.inputs['Height']);L.new(b.outputs[0],P(m).inputs['Normal'])
def obj(name,data,m=None,layer='bg'):
    o=bpy.data.objects.new(name,data);S.collection.objects.link(o);o['L']=layer
    if m:data.materials.append(m)
    return o
def curves(name,lines,depth,m,layer,res=1,radii=None):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=depth;c.bevel_resolution=res
    for l in lines:
        s=c.splines.new('POLY');s.points.add(len(l)-1);a=np.ones((len(l),4),'f');a[:,:3]=l;s.points.foreach_set('co',a.ravel())
        n=len(l);s.points.foreach_set('radius',np.linspace(1,.45,n).astype('f') if radii else np.ones(n,'f'))
    return obj(name,c,m,layer)
def mesh(name,v,f,m,layer='bg',smooth=True):
    d=bpy.data.meshes.new(name);d.from_pydata(v,[],f);d.update()
    if smooth:d.polygons.foreach_set('use_smooth',[True]*len(d.polygons))
    return obj(name,d,m,layer)
def lathe(name,prof,m,loc,layer='bg',n=64):
    v=[];f=[]
    for r,z in prof:
        for i in range(n):a=2*math.pi*i/n;v.append((r*math.cos(a),r*math.sin(a),z))
    for j in range(len(prof)-1):
        for i in range(n):k=(i+1)%n;f.append((j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i))
    o=mesh(name,v,f,m,layer);o.location=loc;return o
def emit(name,col,st):
    m=bpy.data.materials.new(name);t=nt(m);t.nodes.clear();e=t.nodes.new('ShaderNodeEmission');o=t.nodes.new('ShaderNodeOutputMaterial');e.inputs[0].default_value=(*col,1);e.inputs[1].default_value=st;t.links.new(e.outputs[0],o.inputs[0]);return m
vl=S.view_layers[0]
for g in('day','lamp','niche'):
    vl.lightgroups.add(name=g) if hasattr(vl.lightgroups,'add') else None
# --- mur, niche
AX,AZ,AW,AH=1.18,.86,.30,1.02   # centre x, base, demi-largeur, hauteur du départ de l'arc depuis la base-> haut droit
plaster=mat('plaster',(.72,.56,.44),.9);noisecol(plaster,1.3,(.74,.55,.38),(.84,.67,.49),bump=.35,bscale=38)
def arch(w,h,z0,cx,n=40):
    return [(cx-w,z0),(cx+w,z0)]+[(cx+w*math.cos(a),z0+h+w*math.sin(a)) for a in np.linspace(0,math.pi,n)]
c=bpy.data.curves.new('wall','CURVE');c.dimensions='2D';c.fill_mode='BOTH';c.extrude=.05
for pts in([(-5,-.2),(5,-.2),(5,3.6),(-5,3.6)],arch(AW,AH-AW,AZ,AX)):
    s=c.splines.new('POLY');s.points.add(len(pts)-1);s.use_cyclic_u=True
    for p,q in zip(s.points,pts):p.co=(*q,0,1)
w=obj('wall',c,plaster);w.rotation_euler=(math.pi/2,0,0);w.location=(0,.05,0)
# pierres
rng=np.random.default_rng(4);nx,nz=230,520;xs=np.linspace(-.42,.42,nx);zs=np.linspace(-.08,1.16,nz);H=np.zeros((nz,nx));C=np.zeros((nz,nx,3));z=-.1
pal=np.array([[.50,.36,.23],[.60,.46,.31],[.44,.33,.23],[.66,.54,.40],[.52,.42,.32],[.40,.29,.19]])
XX,ZZ=np.meshgrid(xs,zs);C[:]=(.62,.51,.38)
wob=np.array([[noise.noise((x*7,q*7,1)) for x in xs] for q in zs])
fine=np.array([[noise.fractal((x*26,q*26,3),1,2,5) for x in xs] for q in zs])
while z<1.2:
    h=rng.uniform(.065,.13);x=-.5+rng.uniform(0,.1)
    while x<.5:
        l=rng.uniform(.1,.27);hh=h*rng.uniform(.8,1);cx,cz=x+l/2,z+h/2+rng.uniform(-.008,.008)
        dx=np.abs(XX+wob*.018-cx)/(l/2-.008);dz=np.abs(ZZ+wob.T.T*.014-cz)/(hh/2-.006);d=(dx**4+dz**4)**.25
        k=np.clip((1-d)*5,0,1);k=k*k*(3-2*k);ht=k*rng.uniform(.028,.055);M=ht>H;H=np.where(M,ht,H);col=pal[rng.integers(6)]*rng.uniform(.8,1.15);C=np.where(M[...,None],C*(1-k[...,None])+col*k[...,None],C);x+=l
    z+=h
H+=fine*.010;C=np.clip(C*(1+fine[...,None]*.35),0,1)
v=[(AX+xs[i],.17-H[j,i],AZ+zs[j]) for j in range(nz) for i in range(nx)];f=[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(nz-1) for i in range(nx-1)]
stone=mat('stone',(.5,.4,.3),.92);so=mesh('stone',v,f,stone);at=so.data.color_attributes.new('C','FLOAT_COLOR','POINT');a=np.ones((nz*nx,4),'f');a[:,:3]=C.reshape(-1,3);at.data.foreach_set('color',a.ravel())
an=stone.node_tree.nodes.new('ShaderNodeAttribute');an.attribute_name='C';stone.node_tree.links.new(an.outputs[0],P(stone).inputs['Base Color'])
al=[(p[0],.105,p[1]) for p in arch(AW+.012,AH-AW,AZ-.012,AX)];al.append(al[0])
led=curves('led',[al],.0075,emit('led',(1,.70,.38),42),'bg');led.lightgroup='niche'
# --- miroir laiton
brass=mat('brass',(.62,.41,.17),.26,1);mir=mat('mirror',(.86,.82,.77),.03,1);MX,MZ,MR=2.12,1.60,.42
bpy.ops.mesh.primitive_torus_add(major_radius=MR,minor_radius=.013,major_segments=160,minor_segments=16,location=(MX,-.03,MZ),rotation=(math.pi/2,0,0));o=bpy.context.object;o.data.materials.append(brass);o['L']='bg'
bpy.ops.mesh.primitive_cylinder_add(radius=MR,depth=.01,vertices=160,location=(MX,-.02,MZ),rotation=(math.pi/2,0,0));o=bpy.context.object;o.data.materials.append(mir);o['L']='bg'
# --- pièce derrière la caméra (reflets, rebonds)
room=mat('room',(.62,.47,.36),.9);mesh('back',[(-6,-6.5,0),(6,-6.5,0),(6,-6.5,3.4),(-6,-6.5,3.4)],[(0,1,2,3)],room);mesh('ceil',[(-6,-6.5,2.95),(6,-6.5,2.95),(6,.1,2.95),(-6,.1,2.95)],[(0,1,2,3)],mat('ceil',(.75,.66,.57),.9))
floor=mat('floor',(.3,.22,.16),.5);mesh('floor',[(-6,-6.5,0),(6,-6.5,0),(6,.1,0),(-6,.1,0)],[(0,1,2,3)],floor)
# --- banquette, coussins
oak=mat('oak',(.5,.31,.16),.42);noisecol(oak,3.2,(.34,.19,.09),(.60,.39,.21),stretch=(.55,9,9),bump=.12,dist=.6)
leather=mat('bench',(.30,.22,.16),.7);bpy.ops.mesh.primitive_cube_add(size=1,location=(0,-.32,.40),scale=(9,.55,.12));o=bpy.context.object;o.data.materials.append(leather);o['L']='bg'
def pillow(x,y,z,sx,sz,rz,ry,col,weave):
    n=60;v=[];f=[]
    for s in(1,-1):
        b=len(v)
        for j in range(n+1):
            for i in range(n+1):
                u,q=i/n*2-1,j/n*2-1;t=((1-u**4)*(1-q**4))**.55;pin=1-.09*(1-u*u)*(abs(q)**3);pin2=1-.09*(1-q*q)*(abs(u)**3)
                v.append((u*sx*pin2,s*t*.085+.004*noise.noise((u*3+x,q*3,s)),q*sz*pin))
        for j in range(n):
            for i in range(n):f.append((b+j*(n+1)+i,b+j*(n+1)+i+1,b+(j+1)*(n+1)+i+1,b+(j+1)*(n+1)+i))
    m=mat('linen',col,.95,Sheen_Weight=.3);t=m.node_tree;wv=t.nodes.new('ShaderNodeTexWave');wv.inputs['Scale'].default_value=weave;wv.inputs['Distortion'].default_value=1.5;tc=t.nodes.new('ShaderNodeTexCoord');b=t.nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=.5;b.inputs['Distance'].default_value=.01;t.links.new(tc.outputs['Object'],wv.inputs[0]);t.links.new(wv.outputs[0],b.inputs['Height']);t.links.new(b.outputs[0],P(m).inputs['Normal'])
    o=mesh('pillow',v,f,m);o.location=(x,y,z);o.rotation_euler=(-.22,ry,rz)
for a in[(-2.7,-.17,.70,.25,.25,.1,.05,(.78,.70,.60),30),(-2.25,-.27,.65,.21,.2,-.2,-.1,(.28,.24,.21),40),(-1.55,-.17,.69,.25,.24,.05,.06,(.80,.72,.62),55),(-.4,-.18,.68,.24,.23,.1,-.05,(.62,.47,.33),34),(.0,-.26,.64,.2,.19,-.2,.1,(.80,.73,.64),46),(1.75,-.18,.69,.25,.24,.1,.08,(.78,.70,.60),30),(2.15,-.27,.65,.21,.2,-.15,-.08,(.30,.26,.22),40),(2.65,-.18,.69,.25,.24,0,.04,(.80,.72,.62),50)]:pillow(*a)
# --- suspension tressée
straw=bpy.data.materials.new('straw');t=nt(straw);t.nodes.clear();o_=t.nodes.new('ShaderNodeOutputMaterial');mx=t.nodes.new('ShaderNodeMixShader');mx.inputs[0].default_value=.38;d1=t.nodes.new('ShaderNodeBsdfDiffuse');d2=t.nodes.new('ShaderNodeBsdfTranslucent');oi=t.nodes.new('ShaderNodeTexNoise');oi.inputs['Scale'].default_value=14;tc=t.nodes.new('ShaderNodeTexCoord');rp=t.nodes.new('ShaderNodeValToRGB');rp.color_ramp.elements[0].color=(.42,.25,.10,1);rp.color_ramp.elements[1].color=(.78,.55,.29,1);rp.color_ramp.elements[0].position=.35;rp.color_ramp.elements[1].position=.65
L=t.links;L.new(tc.outputs['Object'],oi.inputs['Vector']);L.new(oi.outputs[0],rp.inputs[0]);L.new(rp.outputs[0],d1.inputs[0]);L.new(rp.outputs[0],d2.inputs[0]);L.new(d1.outputs[0],mx.inputs[1]);L.new(d2.outputs[0],mx.inputs[2]);L.new(mx.outputs[0],o_.inputs[0])
bulbm=emit('bulb',(1,.66,.33),60);cordm=mat('cord',(.12,.08,.05),.8)
def lamp(x,y,z,s,seed,layer,power):
    r=random.Random(seed);prof=lambda t:s*(.085+.40*math.sin(min(1,t)*math.pi/2)**.85);hz=lambda t:-s*.44*t**1.25
    br=[];
    for k in range(13):
        t=.06+k/12*.94
        for ph in range(3):
            pts=[];n=260;amp=.0125*s;w=26+k*3
            for i in range(n+1):
                a=2*math.pi*i/n;p=w*a+ph*2*math.pi/3;wob=.012*s*noise.noise((math.cos(a)*1.5+seed,math.sin(a)*1.5,k*.9));rr=prof(t)+amp*.8*math.cos(2*p)+wob;pts.append((rr*math.cos(a),rr*math.sin(a),hz(t)+amp*math.sin(p)+wob))
            br.append(pts)
    root=curves('braid',br,.0052*s,straw,layer);root.location=(x,y,z)
    ribs=[]
    for k in range(150):
        a0=2*math.pi*k/150+r.uniform(-.02,.02);tw=r.uniform(-.22,.22)
        ribs.append([((prof(q)-.004*s)*math.cos(a0+tw*q),(prof(q)-.004*s)*math.sin(a0+tw*q),hz(q)) for q in np.linspace(.03,1,16)])
    o=curves('ribs',ribs,.0021*s,straw,layer);o.location=(x,y,z)
    fr=[]
    for k in range(620):
        a0=r.uniform(0,2*math.pi);q=r.choice([1,1,1,.92,.84]);ln=s*r.uniform(.05,.30)*(1 if r.random()<.8 else 1.45);p=Vector((prof(q)*math.cos(a0),prof(q)*math.sin(a0),hz(q)));dr=Vector((math.cos(a0)*r.uniform(.1,1.0),math.sin(a0)*r.uniform(.1,1.0),r.uniform(-.6,.2)));sd=Vector((r.uniform(-.6,.6),r.uniform(-.6,.6),0));pts=[];n=12
        for i in range(n+1):pts.append(tuple(p));dr=(dr+sd*.05+Vector((0,0,-.17))).normalized();p=p+dr*ln/n
        fr.append(pts)
    o=curves('fringe',fr,.0014*s,straw,layer,res=0);o.location=(x,y,z)
    o=curves('cord',[[(0,0,-.13*s),(0,0,4-z)]],.004,cordm,layer);o.location=(x,y,z)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.042*s,location=(x,y,z-.21*s));o=bpy.context.object;o.data.materials.append(bulbm);o['L']=layer;o.lightgroup='lamp'
    l=bpy.data.lights.new('pl','POINT');l.energy=power;l.color=(1,.67,.36);l.shadow_soft_size=.045;o=bpy.data.objects.new('pl',l);S.collection.objects.link(o);o.location=(x,y,z-.24*s);o['L']='light';o.lightgroup='lamp'
LAMP=(.62,-1.05,2.40)
lamp(*LAMP,.98,3,'lamp',46);lamp(2.45,-1.0,2.52,.72,5,'bg',18);lamp(-2.75,-.8,2.60,.62,9,'bg',11);lamp(-.8,-4.2,2.3,1,11,'bg',22);lamp(3.95,-4.0,2.12,.8,12,'bg',22)
# --- lierre
def leafmesh(name,var):
    out=[(0,-.02),(.10,-.16),(.34,-.20),(.30,.02),(.52,.16),(.28,.28),(.20,.46),(0,.92)];pts=out+[(-x,y) for x,y in reversed(out[1:-1])]
    v=[(0,.18,.03)];col=[(.035,.10,.03)];n=len(pts)
    for k,(sc,cl) in enumerate(((.62,(.05,.14,.04)),(.86,(.09,.20,.06)),(1,(.55,.58,.34) if var else (.10,.20,.07)))):
        for x,y in pts:v.append((x*sc,.18+(y-.18)*sc,.03+abs(x)*.22*sc-.12*sc*sc*max(0,y)));col.append(cl)
    f=[(0,1+i,1+(i+1)%n) for i in range(n)]
    for k in range(2):
        for i in range(n):j=(i+1)%n;f.append((1+k*n+i,1+(k+1)*n+i,1+(k+1)*n+j,1+k*n+j))
    d=bpy.data.meshes.new(name);d.from_pydata(v,[],f);d.update();d.polygons.foreach_set('use_smooth',[True]*len(d.polygons));a=d.color_attributes.new('C','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.array([(*c,1) for c in col],'f').ravel());return d
leafm=bpy.data.materials.new('leaf');t=nt(leafm);t.nodes.clear();L=t.links;o_=t.nodes.new('ShaderNodeOutputMaterial');mx=t.nodes.new('ShaderNodeMixShader');mx.inputs[0].default_value=.28;b=t.nodes.new('ShaderNodeBsdfPrincipled');b.inputs['Roughness'].default_value=.42;tr=t.nodes.new('ShaderNodeBsdfTranslucent');at=t.nodes.new('ShaderNodeAttribute');at.attribute_name='C';hs=t.nodes.new('ShaderNodeHueSaturation');ob=t.nodes.new('ShaderNodeObjectInfo');mr=t.nodes.new('ShaderNodeMapRange');mr.inputs['To Min'].default_value=.65;mr.inputs['To Max'].default_value=1.5
L.new(at.outputs[0],hs.inputs['Color']);L.new(ob.outputs['Random'],mr.inputs[0]);L.new(mr.outputs[0],hs.inputs['Value']);L.new(hs.outputs[0],b.inputs['Base Color']);L.new(hs.outputs[0],tr.inputs[0]);L.new(b.outputs[0],mx.inputs[1]);L.new(tr.outputs[0],mx.inputs[2]);L.new(mx.outputs[0],o_.inputs[0])
LM=[leafmesh('lv',1),leafmesh('lg',0)]
for d in LM:d.materials.append(leafm)
bead=bpy.data.meshes.new('bead');bpy.ops.mesh.primitive_uv_sphere_add(segments=10,ring_count=7,radius=.5);bo=bpy.context.object;bead=bo.data;bpy.data.objects.remove(bo);bead.materials.append(mat('beadm',(.16,.27,.07),.5));bead.polygons.foreach_set('use_smooth',[True]*len(bead.polygons))
stem=mat('stem',(.10,.13,.05),.8)
def inst(d,p,rot,sc,layer):
    o=bpy.data.objects.new('i',d);S.collection.objects.link(o);o.location=p;o.rotation_euler=rot;o.scale=(sc,)*3 if not isinstance(sc,tuple) else sc;o['L']=layer
def vine(x,y,z,ln,seed,layer,kind=0,size=.075):
    r=random.Random(seed);p=Vector((x,y,z));d=Vector((r.uniform(-.5,.5),r.uniform(-.4,.05),-.5));n=int(ln/.022);pts=[]
    for i in range(n):
        pts.append(tuple(p));d=(d+Vector((noise.noise((seed,i*.13,0))*.22,noise.noise((seed,i*.13,5))*.1,-.16))).normalized();p=p+d*.022;p.y=min(p.y,-.03)
        if kind==0 and i%2==0:
            s=size*r.uniform(.55,1.1)*(1-.45*i/n);inst(LM[r.random()<.45],p+Vector((r.uniform(-.03,.03),r.uniform(-.03,.0),r.uniform(-.01,.01))),(r.uniform(1.1,1.9)+math.pi*0,r.uniform(-.7,.7)+math.pi,r.uniform(-.8,.8)),s,layer)
        if kind==1:
            for q in range(5):a=r.uniform(0,6.28);inst(bead,p+Vector((math.cos(a)*.016,math.sin(a)*.016,r.uniform(-.01,.01))),(r.uniform(0,3),r.uniform(0,3),0),(.011,.011,.017),layer)
    curves('stem',[pts],.0016,stem,layer,res=0)
def clump(x0,x1,y,z,n,seed,layer,lmin,lmax,size=.075):
    r=random.Random(seed)
    for k in range(n):vine(r.uniform(x0,x1),y+r.uniform(-.22,.05),z+r.uniform(-.05,.1),r.uniform(lmin,lmax)*(1 if r.random()<.7 else 1.5),seed*100+k,layer,1 if r.random()<.24 else 0,size)
clump(-.25,1.15,-.55,2.95,44,2,'ivy',.45,.95);clump(1.5,3.0,-.25,2.95,60,3,'ivb',.5,1.15);clump(-3.2,-1.5,-.25,2.95,44,4,'ivb',.35,.85);clump(-1.5,-.2,-.2,2.95,20,14,'ivb',.25,.6)
clump(-2.1,-1.35,-1.75,2.62,20,6,'near',.35,.75,.085);clump(1.75,2.3,-1.7,2.62,22,8,'near',.4,.95,.085)
# --- table
TZ=.80
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,-2.35,TZ-.022),scale=(1,1,1));o=bpy.context.object;o.data.materials.append(oak);o['L']='table';bv=o.modifiers.new('b','BEVEL');bv.width=.006;bv.segments=3
o.data.transform(__import__('mathutils').Matrix.Diagonal((6.4,2.2,.044,1)));o.scale=(1,1,1)
def mat_round(x,y,r,layer='table'):
    ln=[]
    for ph in range(3):
        pts=[];turns=int(r/.0125);n=turns*70
        for i in range(n+1):a=2*math.pi*i/70;rr=.006+r*i/n;p=a*max(3,rr*95)+ph*2.094;pts.append((rr*math.cos(a)+.0028*math.cos(p)*math.cos(a),rr*math.sin(a)+.0028*math.cos(p)*math.sin(a),.006+.0028*math.sin(p)))
        ln.append(pts)
    o=curves('mat',ln,.0036,straw,layer);o.location=(x,y,TZ)
cer=mat('ceramic',(.74,.66,.56),.38);noisecol(cer,60,(.45,.36,.27),(.78,.70,.60));cer2=mat('ceramic2',(.80,.75,.68),.3)
plate=[(0,.004),(.075,.004),(.082,0),(.088,.004),(.128,.022),(.135,.026),(.133,.029),(.124,.025),(.086,.010),(0,.009)]
def setting(x,y,s=1):
    mat_round(x,y,.19*s);lathe('plate',[(a*s,b*s+.012) for a,b in plate],cer2,(x,y,TZ),'table',96)
def cup(x,y):lathe('cup',[(0,0),(.028,0),(.036,.012),(.040,.045),(.037,.075),(.034,.075),(.036,.045),(.032,.014),(0,.01)],cer,(x,y,TZ),'table')
amber=mat('amber',(.55,.19,.03),.04,Transmission_Weight=1,IOR=1.47);amber.use_raytrace_refraction=True if hasattr(amber,'use_raytrace_refraction') else None
def bottle(x,y,s=1):
    out=[(0,0),(.036,0),(.040,.006),(.040,.115),(.036,.132),(.020,.150),(.0155,.158),(.0155,.190),(.0185,.192),(.0185,.201),(.014,.202)];inn=[(.0125,.196),(.0125,.158),(.032,.130),(.0365,.112),(.0365,.010),(.030,.005),(0,.005)]
    lathe('bottle',[(a*s,b*s) for a,b in out+inn],amber,(x,y,TZ),'table')
dry=[mat('d1',(.62,.43,.24),.9),mat('d2',(.72,.56,.38),.9),mat('d3',(.55,.27,.13),.9)];dstem=mat('ds',(.48,.33,.17),.9)
ball=bead.copy();ball.materials.clear();balls=[]
for m in dry:q=ball.copy();q.materials.append(m);balls.append(q)
def bouquet(x,y,z0,seed,h=.34,n=15):
    r=random.Random(seed);st=[];thin=[]
    for k in range(n):
        a=r.uniform(0,6.28);sp=r.uniform(.05,.5);p=Vector((x,y,z0-.12));d=Vector((math.cos(a)*sp*.25,math.sin(a)*sp*.25,1)).normalized();pts=[];N=22;H_=h*r.uniform(.75,1.15)+.12;kind=r.choice([0,0,0,1,2])
        for i in range(N+1):
            pts.append(tuple(p))
            if i>7:d=(d+Vector((math.cos(a)*sp*.075,math.sin(a)*sp*.075,-.012))).normalized()
            p=p+d*H_/N
            if i>10 and kind==0:
                for _ in range(4):
                    b=(d+Vector((r.uniform(-1,1),r.uniform(-1,1),r.uniform(0,.8)))*.7).normalized();e=p+b*r.uniform(.02,.055);thin.append([tuple(p),tuple(p+b*.012+Vector((0,0,.002))),tuple(e)]);inst(balls[seed%2+(r.random()<.2)*(1 if seed%2==0 else 1)],e,(0,0,0),r.uniform(.003,.0065),'table')
        st.append(pts)
        if kind==1:
            for q in range(420):
                u=r.uniform(-1,1);b=r.uniform(0,6.28);rad=.011*math.sqrt(1-u*u*.9);c0=p+d*(u*.024);o1=Vector((math.cos(b),math.sin(b),.5)).normalized();thin.append([tuple(c0),tuple(c0+o1*rad),tuple(c0+o1*rad*1.6+d*.008)])
        if kind==2:
            for q in range(26):
                u=q/26;c0=Vector(pts[int(N*.55+u*N*.42)]);b=r.uniform(0,6.28);thin.append([tuple(c0),tuple(c0+Vector((math.cos(b)*.012,math.sin(b)*.012,.018))),tuple(c0+Vector((math.cos(b)*.02,math.sin(b)*.02,.040)))])
    curves('st',st,.0011,dstem,'table',res=0);curves('th',thin,.00055,dry[1],'table',res=0)
for i,(x,y,s) in enumerate([(-1.33,-1.55,1.12),(1.42,-1.52,1.0)]):bottle(x,y,s);bouquet(x,y,TZ+.2*s,i+1,.33,20)
setting(-.72,-1.74);setting(.52,-1.76);setting(1.95,-1.7);cup(-1.08,-1.66);cup(1.16,-1.68);cup(-.30,-1.56)
gold=mat('gold',(.72,.48,.20),.25,1);nap=mat('nap',(.20,.17,.14),.95)
def cutl(x,y):
    v=[];n=24
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,TZ+.006));o=bpy.context.object;o.data.transform(__import__('mathutils').Matrix.Diagonal((.095,.2,.01,1)));o.data.materials.append(nap);o['L']='table';m=o.modifiers.new('b','BEVEL');m.width=.004;m.segments=3;o.rotation_euler=(0,0,-.06)
    for dx in(-.02,.015):
        c=curves('cu',[[(0,-.085+.17*i/n,.0) for i in range(n+1)]],.004,gold,'table',res=3);c.location=(x+dx,y,TZ+.015);c.rotation_euler=(0,0,-.06)
cutl(.82,-1.76);cutl(-.42,-1.74);cutl(2.22,-1.7)
# --- lumières
def area(n,loc,rot,size,e,col,g):
    l=bpy.data.lights.new(n,'AREA');l.shape='RECTANGLE';l.size,l.size_y=size;l.energy=e;l.color=col;o=bpy.data.objects.new(n,l);S.collection.objects.link(o);o.location=loc;o.rotation_euler=rot;o['L']='light';o.lightgroup=g;o.visible_camera=False;return o
area('win',(-4.6,-2.6,1.7),(0,-math.pi/2,0),(1.8,2.6),70,(.62,.72,1),'day');area('fill',(0,-5.6,2.4),(math.radians(62),0,0),(4,1.5),16,(1,.76,.58),'day')
W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True
bg=next((n for n in W.node_tree.nodes if n.type=='BACKGROUND'),None)
if bg:bg.inputs[1].default_value=0
# --- caméras
def cam(n,loc,look,lens,foc,fst):
    c=bpy.data.cameras.new(n);c.lens=lens;c.dof.use_dof=True;c.dof.focus_distance=foc;c.dof.aperture_fstop=fst;o=bpy.data.objects.new(n,c);S.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler();o['L']='light';return o
CAM={'wide':cam('wide',(.10,-4.45,1.44),(.10,0,1.53),33,3.6,4),'tall':cam('tall',(.78,-4.7,1.42),(.78,0,1.62),40,3.8,4),
 'niche':cam('niche',(.55,-2.25,1.30),(1.2,0,1.36),50,2.3,2.4),'table':cam('table',(-1.62,-2.9,1.30),(-1.18,-1.55,.95),52,1.5,1.8),'lamp':cam('lampc',(-.15,-2.75,1.62),(.42,-1.0,2.16),46,1.85,2.0)}
S.render.engine='CYCLES';cy=S.cycles;cy.device='CPU';cy.use_denoising=True;cy.max_bounces=8;cy.transmission_bounces=8;cy.caustics_reflective=False;cy.caustics_refractive=False;cy.sample_clamp_indirect=6;cy.use_adaptive_sampling=True;cy.adaptive_threshold=.03
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast' if 'AgX - Medium High Contrast' in [l.name for l in type(S.view_settings).bl_rna.properties['look'].enum_items] else 'None'
S.render.use_persistent_data=True
def setlayers(show):
    for o in S.objects:
        l=o.get('L')
        if l and l!='light':o.visible_camera=show is None or l in show
def onoff(lampf,nichef,dayf):
    for o in S.objects:
        if o.type=='LIGHT':
            if 'e0' not in o:o['e0']=o.data.energy
            o.data.energy=o['e0']*(dayf if o.lightgroup=='day' else lampf)
    next(n for n in bulbm.node_tree.nodes if n.type=='EMISSION').inputs[1].default_value=60*lampf+.0
    next(n for n in bpy.data.materials['led'].node_tree.nodes if n.type=='EMISSION').inputs[1].default_value=20*nichef
def shot(camn,show,out,w,h,spp,exp=0):
    S.camera=CAM[camn];S.render.resolution_x,S.render.resolution_y,S.render.resolution_percentage=w,h,100;cy.samples=spp;S.view_settings.exposure=exp;setlayers(show)
    tr=show is not None and 'bg' not in show;S.render.film_transparent=tr;S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGBA' if tr else 'RGB';S.render.filepath=out;bpy.ops.render.render(write_still=True)
