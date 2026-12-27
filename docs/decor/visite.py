exec(open('scene.py').read())
from mathutils import Matrix
# --- étiquettes fines pour les nouveaux cadrages
base=lambda o:o.name.split('.')[0]
for o in S.objects:
    n=base(o)
    if n in('braid','ribs','fringe','cord','Sphere'):o['L']='susp'
    elif n=='wall':o['L']='murn'
    elif n in('stone','led'):o['L']='niche'
    elif n in('Torus','Cylinder'):o['L']='mir'
    elif n=='pillow' or(n=='Cube' and o.get('L')=='bg'):o['L']='banc'
    elif n in('back','ceil','floor'):o['L']='piece'
old=list(S.objects)
# mur plein (sans niche), utilisé seul
pw=mesh('plein',[(-7,0,-.2),(7,0,-.2),(7,0,3.6),(-7,0,3.6)],[(0,1,2,3)],plaster,'plein');pw.hide_render=True
for a in[(3.2,-.18,.69,.25,.24,-.05,.05,(.62,.47,.33),34),(3.62,-.27,.65,.21,.2,.15,-.08,(.80,.73,.64),46),(-3.25,-.18,.69,.25,.24,.1,.05,(.62,.47,.33),34),(-3.65,-.27,.65,.21,.2,-.1,.08,(.30,.26,.22),40)]:pillow(*a);S.objects[-1]
for o in S.objects:
    if base(o)=='pillow':o['L']='banc'
def plein(on):
    pw.hide_render=not on
    for o in S.objects:
        if o.get('L') in('murn','niche','mir'):o.hide_render=on
# --- couverts vus de dessus
def tag(before,l):
    for o in S.objects:
        if o not in before and o.get('L')!='light':o['L']=l
b0=set(S.objects)
setting(-.68,-2.36,1.1);cutl(-.36,-2.34);bottle(1.02,-2.34,1.1);bouquet(1.02,-2.34,TZ+.22,3,.33,22);cup(-.60,-3.12);cup(.86,-2.24);cutl(1.08,-3.10);mat_round(1.30,-3.12,.21)
setting(-2.42,-2.24,1.05);cutl(-2.12,-2.26);cup(-1.96,-3.16);bottle(-1.93,-2.25,1);bouquet(-1.93,-2.25,TZ+.2,5,.3,16)
tag(b0,'table')
l=bpy.data.lights.new('dt','AREA');l.size=.35;l.energy=26;l.color=(1,.70,.42);dt=bpy.data.objects.new('dt',l);S.collection.objects.link(dt);dt.location=(1.9,-1.55,2.0);dt.rotation_euler=(Vector((.1,-2.8,.8))-dt.location).to_track_quat('-Z','Y').to_euler();dt['L']='light';dt.lightgroup='lamp';dt.hide_render=True
# --- arche ouverte sur la terrasse, loin du reste
OX=40;b0=set(S.objects)
c=bpy.data.curves.new('ar','CURVE');c.dimensions='2D';c.fill_mode='BOTH';c.extrude=.14
for pts in([(-6,-.2),(6,-.2),(6,6.5),(-6,6.5)],arch(.86,1.62,.0,1.15,64)):
    s=c.splines.new('POLY');s.points.add(len(pts)-1);s.use_cyclic_u=True
    for p,q in zip(s.points,pts):p.co=(*q,0,1)
w=obj('ar',c,plaster,'ter');w.rotation_euler=(math.pi/2,0,0);w.location=(OX,.14,0)
mesh('fin',[(OX-6,-5,0),(OX+6,-5,0),(OX+6,.3,0),(OX-6,.3,0)],[(0,1,2,3)],floor,'ter')
deck=mat('deck',(.42,.27,.15),.55);noisecol(deck,3,(.30,.18,.09),(.52,.34,.19),stretch=(9,.6,9),bump=.2)
for i in range(60):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(OX-3.5+i*.145,2.6,-.03),scale=(.137,4.7,.04));o=bpy.context.object;o.data.materials.append(deck)
# muret de pierre et mer
wallst=mat('wst',(.45,.36,.27),.95);noisecol(wallst,9,(.30,.23,.17),(.60,.49,.37),bump=.9,bscale=11)
bpy.ops.mesh.primitive_cube_add(size=1,location=(OX+1,5.1,.28),scale=(12,.32,.62));o=bpy.context.object;o.data.materials.append(wallst)
sea=mat('sea',(.02,.045,.06),.2);t=sea.node_tree;L=t.links;tc=t.nodes.new('ShaderNodeTexCoord');mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(.35,1.1,1);n1=t.nodes.new('ShaderNodeTexNoise');n1.inputs['Scale'].default_value=1.1;n1.inputs['Detail'].default_value=9;bp=t.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.55;bp.inputs['Distance'].default_value=1.1
L.new(tc.outputs['Object'],mp.inputs[0]);L.new(mp.outputs[0],n1.inputs['Vector']);L.new(n1.outputs[0],bp.inputs['Height']);L.new(bp.outputs[0],P(sea).inputs['Normal'])
mesh('sea',[(OX-700,14,-3.2),(OX+700,14,-3.2),(OX+700,900,-3.2),(OX-700,900,-3.2)],[(0,1,2,3)],sea,'ter')
# ciel du couchant (dégradé + nuages fins) sur un grand plan
sky=bpy.data.materials.new('sky');t=nt(sky);t.nodes.clear();L=t.links;tc=t.nodes.new('ShaderNodeTexCoord');sp=t.nodes.new('ShaderNodeSeparateXYZ');mr=t.nodes.new('ShaderNodeMapRange');mr.inputs['From Min'].default_value=0;mr.inputs['From Max'].default_value=330
rp=t.nodes.new('ShaderNodeValToRGB');E_=rp.color_ramp.elements;E_[0].position=0;E_[0].color=(1,.27,.05,1);E_[1].position=1;E_[1].color=(.13,.17,.30,1)
for q,cl in((.10,(1,.40,.12,1)),(.28,(.92,.42,.24,1)),(.52,(.42,.27,.34,1))):e=E_.new(q);e.color=cl
mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(.0045,1,.028);nz_=t.nodes.new('ShaderNodeTexNoise');nz_.inputs['Scale'].default_value=1;nz_.inputs['Detail'].default_value=9;cr=t.nodes.new('ShaderNodeValToRGB');cr.color_ramp.elements[0].position=.50;cr.color_ramp.elements[1].position=.72;cr.color_ramp.elements[1].color=(.55,.55,.55,1)
mix=t.nodes.new('ShaderNodeMix');mix.data_type='RGBA';em=t.nodes.new('ShaderNodeEmission');em.inputs[1].default_value=1.25;out=t.nodes.new('ShaderNodeOutputMaterial')
L.new(tc.outputs['Object'],sp.inputs[0]);L.new(sp.outputs[2],mr.inputs[0]);L.new(mr.outputs[0],rp.inputs[0]);L.new(tc.outputs['Object'],mp.inputs[0]);L.new(mp.outputs[0],nz_.inputs['Vector']);L.new(nz_.outputs[0],cr.inputs[0])
ci=[i for i in mix.inputs if i.type=='RGBA'];L.new(cr.outputs[0],[i for i in mix.inputs if i.name=='Factor'][0]);L.new(rp.outputs[0],ci[0]);ci[1].default_value=(1,.62,.40,1);L.new([o for o in mix.outputs if o.type=='RGBA'][0],em.inputs[0]);L.new(em.outputs[0],out.inputs[0])
sk=mesh('sky',[(-900,0,-20),(900,0,-20),(900,0,600),(-900,0,600)],[(0,1,2,3)],sky,'ter');sk.location=(OX,880,-3)
bpy.ops.mesh.primitive_uv_sphere_add(radius=11,location=(OX+95,860,30));o=bpy.context.object;SOL=o;o.data.materials.append(emit('sun',(1,.62,.28),26))
# une table en terrasse
def ttable(x,y):
    bpy.ops.mesh.primitive_cylinder_add(radius=.40,depth=.035,vertices=96,location=(x,y,.76));o=bpy.context.object;o.data.materials.append(oak);m=o.modifiers.new('b','BEVEL');m.width=.008;m.segments=3
    for a in(0,2.1,4.2):
        curves('leg',[[(x+.06*math.cos(a),y+.06*math.sin(a),.75),(x+.27*math.cos(a),y+.27*math.sin(a),0)]],.014,cordm,'ter',res=3)
ttable(OX+1.35,2.5)
TZ0=TZ;TZ=.778;bottle(OX+1.42,2.62,1.1);bouquet(OX+1.42,2.62,TZ+.22,1,.32,20);cup(OX+1.18,2.40);cup(OX+1.55,2.34);TZ=TZ0
clump(OX+.25,OX+.95,-.12,2.62,16,21,'ter',.3,.7);clump(OX+1.55,OX+2.5,-.12,2.7,26,23,'ter',.4,1.2);clump(OX-1.6,OX+.2,-.1,3.0,18,25,'ter',.25,.6)
sl=bpy.data.lights.new('sol','SUN');sl.energy=6;sl.angle=.02;sl.color=(1,.52,.24);so_=bpy.data.objects.new('sol',sl);S.collection.objects.link(so_);so_.rotation_euler=(Vector((OX,0,0))-Vector((OX+42,300,58))).to_track_quat('-Z','Y').to_euler();so_['L']='light'
pl=bpy.data.lights.new('int','POINT');pl.energy=34;pl.color=(1,.63,.40);pl.shadow_soft_size=.08;pi_=bpy.data.objects.new('int',pl);S.collection.objects.link(pi_);pi_.location=(OX-1.3,-1.7,2.5);pi_['L']='light'
lamp(OX-1.5,-.95,2.62,.8,31,'ter',26)
fa=area('fa',(OX-.5,-4.9,2.2),(math.radians(68),0,0),(4,2),20,(.86,.66,.72),'day');b0.add(fa) if 0 else None
tag(b0,'ter');TER=[o for o in S.objects if o not in b0]
def scene(ter):
    for o in S.objects:
        if o in TERS:o.hide_render=not ter
        elif ter:
            if 'h0' not in o:o['h0']=o.hide_render
            o.hide_render=True
        elif 'h0' in o:o.hide_render=o['h0'];del o['h0']
TERS=set(TER)
for o in TER:o.hide_render=True
# --- caméras
def ortho(n,loc,look,scale):
    o=cam(n,loc,look,50,3,64);o.data.type='ORTHO';o.data.ortho_scale=scale;o.data.dof.use_dof=False;CAM[n]=o
ortho('pano',(0,-5,1.42),(0,0,1.42),7.3);ortho('nich',(AX,-3,AZ+.51),(AX,0,AZ+.51),1.02)
CAM['mur']=cam('mur',(-.1,-4.45,1.62),(-.1,0,1.62),37,4.4,8)
CAM['mirr']=cam('mirr',(MX-.35,-2.6,MZ-.12),(MX,0,MZ),90,2.6,8)
def down(n,x,y,h,lens):
    o=cam(n,(x,y,TZ+h),(x,y,TZ),lens,h,5.6);o.rotation_euler=(0,0,0);CAM[n]=o
down('des',.22,-2.74,1.8,33);down('dest',-2.2,-2.72,1.8,59)
CAM['sus']=cam('sus',(.62,-3.35,1.98),(.62,-1.05,2.20),56,2.3,5.6)
CAM['ter']=cam('ter',(OX-.15,-4.3,1.50),(OX-.15,0,1.55),30,6,8);CAM['tert']=cam('tert',(OX+1.0,-4.6,1.45),(OX+1.05,0,1.62),43,6,8)
LS={'mur':['plein'],'pano':['plein','banc'],'nich':['murn','niche'],'mirr':['mir'],'des':['table'],'dest':['table'],'sus':['susp'],'ter':['ter'],'tert':['ter']}
def go(n,out,w,h,spp,exp=.55):
    scene(n in('ter','tert'))
    if n not in('ter','tert'):plein(n in('mur','pano'));dt.hide_render=n not in('des','dest')
    if n=='sus':
        for o in S.objects:
            if o.get('L')=='susp' and o.type!='LIGHT':
                x=o.location.x;o['L']='susp' if abs(x-.62)<.01 else 'susx'
    for o in S.objects:
        if o.get('L')=='banc':o.hide_render=n=='mur' or n in('ter','tert')
    SOL.location.x=OX+(222 if n=='ter' else 62)
    S.camera=CAM[n];S.render.resolution_x,S.render.resolution_y,S.render.resolution_percentage=w,h,100;cy.samples=spp;S.view_settings.exposure=exp
    setlayers(LS[n] if n not in('ter','tert') else None)
    tr=n in('mirr','sus');S.render.film_transparent=tr;S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGBA' if tr else 'RGB';S.render.filepath=out;bpy.ops.render.render(write_still=True)
