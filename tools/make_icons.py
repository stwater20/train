"""Export the single-source rail mark in icons/icon.svg with rsvg-convert.
For environments with the project's browser test dependencies instead:
  node tools/make_icons.cjs
"""
from pathlib import Path
import subprocess

OUT = Path(__file__).resolve().parents[1]/'icons'

def main():
    logo = (OUT/'icon.svg').read_text()
    for name,size,square in [('icon-192',192,False),('icon-512',512,False),
                             ('favicon-32',32,False),('apple-touch-icon',180,True),
                             ('icon-maskable-512',512,True)]:
        svg=logo
        if square:
            svg=svg.replace('rx="15"','rx="0"')
        if 'maskable' in name:
            svg=svg.replace('<g>', '<g transform="translate(8 8) scale(.75)">')
        subprocess.run(['rsvg-convert','-w',str(size),'-h',str(size),'-o',str(OUT/(name+'.png'))],
                       input=svg.encode(),check=True)

if __name__=='__main__':
    main()
