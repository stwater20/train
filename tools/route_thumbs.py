"""大廳靜態路線縮圖使用 Pillow。車身另有動態圖層的四條路線由 render_route_frames.cjs 產生。"""
from pathlib import Path

from PIL import Image

ART = Path(__file__).resolve().parent.parent / 'art'
SIZE = (240, 156)
# 車頭中心的位置（占原圖寬、高的比例）與取景高度
CROPS = {
    'hualien': (.682, .52, .86), 'pingxi': (.675, .526, .68), 'alishan': (.55, .53, .88),
    'thsr': (.71, .53, .56), 'n700st': (.72, .55, .56), 'enoden': (.56, .52, .96),
    'keiyo': (.53, .52, .96), 'shinkansen': (.57, .54, .84),
    'yamanote': (.56, .47, .86), 'chuo': (.61, .53, .86),
}


def main():
    out = ART / 'thumbs'
    out.mkdir(exist_ok=True)
    for key, (cx, cy, zoom) in CROPS.items():
        image = Image.open(ART / f'{key}.webp').convert('RGB')
        w, h = image.size
        high = h * zoom
        wide = high * SIZE[0] / SIZE[1]
        x = min(max(cx * w - wide / 2, 0), w - wide)
        y = min(max(cy * h - high / 2, 0), h - high)
        image.resize(SIZE, Image.LANCZOS, (x, y, x + wide, y + high)).save(out / f'{key}.webp', quality=82, method=6)
    print(len(CROPS), 'thumbnails,', sum(p.stat().st_size for p in out.glob('*.webp')) // 1024, 'KB')


if __name__ == '__main__':
    main()
