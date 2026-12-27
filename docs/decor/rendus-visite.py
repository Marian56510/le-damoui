import time;T0=time.time();exec(open('visite.py').read());print('construit',round(time.time()-T0),flush=True);onoff(1.25,1,.45)
O='./rendus/'
for n,w,h,s in(('sus',1400,1000,40),('mirr',1000,1000,40),('nich',720,1224,40),('des',1920,1080,40),('ter',1920,1080,48),('tert',900,1600,48),('dest',900,1600,40),('mur',1920,1080,40),('pano',2560,960,40)):
    go(n,O+n+'.png',w,h,s);print(n,round(time.time()-T0),flush=True)
print('FINI',flush=True)
