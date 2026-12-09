"""Build the account entrance's registration plates in a separate Blender scene."""
import math
import runpy
from pathlib import Path
import bpy

studio = runpy.run_path(str(Path(__file__).with_name("build-workbench.py")))
previous = bpy.context.window.scene


def aperture():
    stack = studio["Part"]()
    for layer in range(9):
        z = (layer-4)*.18
        for j in range(8):
            rings=[]
            for k in range(22):
                a=j*math.tau/8+k*.030+layer*.089
                inner=.58+.12*math.cos(3*a+layer*.24)
                outer=1.43+.22*math.cos(4*a-layer*.13)
                rings.append([(r*math.cos(a),r*math.sin(a),z+h)
                    for r,h in [(inner,0),(inner,.07),(outer,.07),(outer,0)]])
            stack.strip(rings,2 if layer in (2,6) else 1 if j%3 else 3)
    stack.save("Registration aperture")


try:
    studio["render_station"]("access", aperture)
finally:
    bpy.context.window.scene=previous
