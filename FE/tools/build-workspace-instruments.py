"""Build six kinetic workspace instruments and their transparent still portraits."""
import math
import runpy
import sys
from pathlib import Path

studio = runpy.run_path(str(Path(__file__).with_name("build-workbench.py")))
Part = studio["Part"]
tau = math.tau


def polar(r, a, z):
    return (r * math.cos(a), r * math.sin(a), z)


def band(part, inner, outer, z, height, material, start=0, sweep=tau):
    steps = max(6, math.ceil(64 * sweep / tau))
    part.strip([[polar(r, start + sweep*i/steps, level) for r, level in
                 [(inner,z), (inner,z+height), (outer,z+height), (outer,z)]]
                for i in range(steps+1)], material)


def ticks(part, radius, z, count):
    for i in range(count):
        a = tau*i/count
        part.rod([polar(radius,a,z), polar(radius + (.12 if i%4==0 else .055),a,z)], .014, 1)


def vault():
    frame = Part()
    band(frame, 1.50, 1.90, -.28, .32, 0)
    band(frame, 1.83, 1.88, .04, .07, 2)
    ticks(frame, 1.62, .055, 80)
    for i in range(8):
        band(frame, 1.87, 2.00, -.24, .23, 1, tau*i/8, .23)
        a = tau*i/8
        frame.rod([polar(1.85,a,-.20),polar(1.52,a-.18,-.62)],.072,1,10)
    band(frame,1.37,1.64,-.69,.11,0)
    frame.save("Dial")
    for j in range(12):
        a = j*tau/12
        blade = Part()
        blade.strip([[polar(r, a+angle, h+.11*t) for r, angle, h in
                      [(1.57-.99*t, .03+.88*t, .10), (1.58-.85*t,.44+.90*t,.10),
                       (1.58-.85*t,.44+.90*t,.17), (1.57-.99*t,.03+.88*t,.17)]]
                     for t in [i/16 for i in range(17)]], 3 if j%3 else 1)
        blade.save("Blade%02d"%j)
    core=Part()
    for i in range(3):
        band(core,.16+i*.105,.21+i*.105,-.24+i*.07,.06,2 if i%2==0 else 1)
    for i in range(6):
        core.rod([polar(.19,tau*i/6,-.21),polar(.43,tau*i/6+.24,-.10)],.025,1)
    core.save("Keyway")
    drum=Part()
    band(drum,1.20,1.36,-.57,.21,0)
    for i in range(40):
        a=tau*i/40
        drum.rod([polar(1.39,a,-.60),polar(1.49,a+.10,-.28)],.045,2 if i%3 else 3,8)
    drum.save("Encoder")


def synthesizer():
    cage = Part()
    rotor = Part()
    for i in range(24):
        path=[]
        for k in range(49):
            t=k/48
            a=tau*(i/24+.9*t)
            r=.32+.53*math.sin(math.pi*t)**2+.18*math.cos(tau*t*2)
            path.append((-1.85+3.7*t,r*math.cos(a),r*math.sin(a)))
        rotor.rod(path,.031,2 if i%4==0 else 3 if i%2 else 1)
    for x in (-1.75,1.75):
        for dx in (-.11,.11):
            cage.rod([(x+dx,.73*math.cos(tau*i/64),.73*math.sin(tau*i/64)) for i in range(65)],.072,1,10)
        for i in range(20):
            a=tau*i/20
            cage.rod([(x-.11,.73*math.cos(a),.73*math.sin(a)),(x+.11,.73*math.cos(a),.73*math.sin(a))],.045,2)
        cage.plate(x,0,-1.02,.52,1.35,.13,0)
        for y in (-.45,.45): cage.rod([(x,y,-.94),(x,y,-.52)],.08,0)
    cage.save("Bearings")
    rotor.save("Rotor")


def library():
    bed=Part()
    bed.plate(0,0,-.85,3.95,2.45,.15,0)
    for j in range(18):
        y=(j-8.5)*.12
        rings=[]
        for k in range(42):
            x=(k-20.5)*.085
            z=-.28+.74*math.exp(-2.9*(x-.7*math.sin(2*y))**2)+.27*math.cos(2.8*x+y)**2
            rings.append([(x,y-.034,-.66),(x,y+.034,-.66),(x,y+.034,z),(x,y-.034,z)])
        bed.strip(rings,3 if j%4 else 1)
    bed.save("Slices")
    gate=Part()
    gate.rod([(0,-1.12,-.62),(0,-1.12,.76),(0,-.98,.92),(0,.98,.92),(0,1.12,.76),(0,1.12,-.62)],.044,2,10)
    for y in (-1.13,1.13): gate.plate(0,y,-.67,.38,.18,.13,1)
    gate.save("Probe")


def runs():
    def track(a):
        return (1.55*math.cos(a),.93*math.sin(a))
    bed=Part()
    for r in (.89,1.13):
        bed.rod([(*[v*r for v in track(tau*i/72)],-.12) for i in range(73)],.056,1,10)
    for i in range(44):
        a=i*tau/44
        x,y=track(a)
        bed.rod([(x*.83,y*.83,-.08),(x*1.19,y*1.19,-.08)],.054,3 if i%4 else 2)
    for r in (.28,.48):
        band(bed,r,r+.08,-.35,.23,0)
    bed.save("Timeline")
    hand=Part()
    hand.rod([(0,0,-.04),(1.49,0,.12)],.048,2,10)
    hand.plate(1.50,0,.10,.37,.30,.16,2)
    band(hand,.08,.21,-.06,.22,1)
    hand.save("Index")


def reports():
    scale=Part()
    scale.plate(0,0,-.85,3.96,2.22,.15,0)
    for j in range(12):
        y=(j-5.5)*.14
        line=[]
        for k in range(49):
            x=(k-24)/14
            center=(-.4 if j<6 else .28)+y*.15
            z=-.58+1.13*math.exp(-2.3*(x-center)**2)+.15*math.exp(-7*(x+1)**2)
            line.append((x,y,z))
        scale.rod(line,.035,2 if j<6 else 3,8)
        for x,yy,z in (line[0],line[-1]): scale.rod([(x,yy,-.70),(x,yy,z)],.03,1)
    for i in range(35):
        x=(i-17)*.10
        scale.rod([(x,-1,-.68),(x,-.91+(i%5==0)*.08,-.68)],.013,1)
    scale.save("Curves")
    caliper=Part()
    for y in (-.90,.90):
        caliper.rod([(0,y,-.62),(0,y,.65)],.032,1)
    caliper.rod([(0,-.9,.65),(0,.9,.65)],.037,1)
    caliper.plate(0,0,.62,.24,.27,.12,2)
    caliper.save("Caliper")


def exports():
    chassis=Part()
    for y in (-.91,.91):
        chassis.plate(0,y,-.74,3.62,.24,.16,0)
        chassis.rod([(-.90,y,-.62),(-.90,y,.32)],.085,1)
    chassis.save("Feedbed")
    roller=Part()
    for i in range(24):
        a=tau*i/24
        roller.rod([(.56*math.cos(a),-.84,.56*math.sin(a)),(.56*math.cos(a+.23),.84,.56*math.sin(a+.23))],.077,2 if i%4==0 else 1,8)
    roller.save("Roller").location=(-.9,0,.32)
    forms=Part()
    rings=[]
    for i in range(43):
        t=i/42
        x=-.90+2.64*t
        z=.91-1.22*t+.18*math.sin(t*tau*1.4)
        rings.append([(x,-.72,z),(x,.72,z),(x,.72,z+.046),(x,-.72,z+.046)])
        if i%3==1:
            forms.rod([(x,-.58,z+.07),(x,.20+.34*math.cos(i),z+.07)],.019,1)
    forms.strip(rings,3)
    forms.save("Ribbon")


for name, build in [("vault",vault), ("spindle",synthesizer), ("atlas",library),
                    ("chronograph",runs), ("comparator",reports), ("feed",exports)]:
    if "--" not in sys.argv or name in sys.argv[sys.argv.index("--")+1:]:
        studio["render_station"]("desk-"+name,build)
