"""Extract isolated instrument samples. Requires numpy, libfluidsynth 2, FluidR3 GM and ffmpeg."""
from ctypes import CDLL, c_void_p, c_char_p, c_int
import numpy as np
import subprocess, sys
from pathlib import Path
lib=CDLL('libfluidsynth.so.3')
lib.new_fluid_settings.restype=lib.new_fluid_synth.restype=c_void_p
settings=c_void_p(lib.new_fluid_settings())
for name in [b'synth.chorus.active',b'synth.reverb.active']:
    lib.fluid_settings_setint(settings,name,0)
s=c_void_p(lib.new_fluid_synth(settings))
bank=lib.fluid_synth_sfload(s,c_char_p(sys.argv[1].encode()),1)
assert bank>=0
out=Path('public/bank')
out.mkdir(parents=True,exist_ok=True)
size=44100*3
# Each cell is one independent sample. Index by sounding pitch (GM ID for kit).
for name,program,low,high in [('steel',25,45,84),('clean',27,45,84),('drive',30,45,84),
                               ('piano',0,48,87),('tines',4,48,87),('finger',33,24,57),
                               ('slap',36,24,57),('drums',0,0,0)]:
    drums=name=='drums'
    assert lib.fluid_synth_program_select(s,0,bank,128 if drums else 0,program)==0
    cells=[]
    for key in ([36,38,42,45,49,60,61] if drums else range(low,high+1,3)):
        lib.fluid_synth_all_sounds_off(s,0)
        lib.fluid_synth_noteon(s,0,key,103)
        x=np.zeros((size,2),np.float32)
        ptr=c_void_p(x.ctypes.data)
        lib.fluid_synth_write_float(s,size,ptr,0,2,ptr,1,2)
        x=x.mean(axis=1)
        assert np.max(abs(x))>0
        start=max(0,np.argmax(abs(x)>np.max(abs(x))*.025)-120)
        x=np.pad(x[start:],(0,start))
        x[-8820:]*=np.linspace(1,0,8820)
        cells.append(x*min(.88/np.max(abs(x)),.18/np.std(x[:8000])))
    subprocess.run(['ffmpeg','-loglevel','error','-f','f32le','-ar','44100','-ac','1','-i','-','-ar','32000','-b:a','80k','-y',str(out/(name+'.mp3'))],input=np.concatenate(cells).tobytes(),check=True)
