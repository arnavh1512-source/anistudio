#!/bin/bash
# Half Landing A07 foley, synthesised with ffmpeg (original sounds, no licence needed). Phone rule: real energy above 150 Hz.
set -e; cd "$(dirname "$0")"; S="-ar 48000 -ac 1"
g(){ ffmpeg -v error -y -f lavfi -i "aevalsrc='$2':s=48000:d=$3" -af "$4" $S "$1.wav"; }
g ding "0.45*sin(2*PI*1320*t)*exp(-6*t)+0.25*sin(2*PI*1980*t)*exp(-8*t)" 0.6 "highpass=f=300"
g step "0.6*(random(1)*2-1)*exp(-60*t)+0.35*sin(2*PI*220*t)*exp(-40*t)" 0.12 "bandpass=f=900:width_type=h:w=1400"
g tink "0.5*sin(2*PI*2600*t)*exp(-28*t)+0.3*sin(2*PI*3900*t)*exp(-35*t)" 0.3 "highpass=f=800"
g smack "0.7*(random(2)*2-1)*exp(-45*t)+0.35*sin(2*PI*(700-300*t)*t)*exp(-30*t)" 0.2 "bandpass=f=1600:width_type=h:w=2600"
g rattle "0.30*sin(2*PI*2400*t)*exp(-12*t)*abs(sin(2*PI*11*t))+0.22*sin(2*PI*3150*t)*exp(-10*t)*abs(sin(2*PI*13*t))+0.06*(random(3)*2-1)*exp(-6*t)" 0.9 "highpass=f=700"
g thud "0.6*sin(2*PI*(160-60*t)*t)*exp(-14*t)+0.4*sin(2*PI*320*t)*exp(-20*t)+0.35*(random(4)*2-1)*exp(-40*t)" 0.35 "lowpass=f=2200"
g catch "0.45*sin(2*PI*900*t)*exp(-30*t)+0.4*(random(5)*2-1)*exp(-70*t)+0.3*sin(2*PI*260*t)*exp(-25*t)" 0.25 "bandpass=f=1100:width_type=h:w=1800"
g bonk "0.6*sin(2*PI*(520+180*exp(-30*t))*t)*exp(-9*t)+0.3*sin(2*PI*1560*t)*exp(-14*t)" 0.5 "highpass=f=180"
