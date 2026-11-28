from collections import Counter
from pathlib import Path

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'public' / 'art' / 'pixel' / 'classes'
DESTINATION = SOURCE.parent / 'wardrobe'
SIZE = 128

HAT, WEAPON, SHIRT, COAT, PANTS, BOOTS, ACCESSORY = range(1, 8)


def gold(r, g, b):
    return g >= 32 and r >= g and g - b > (r - g) * .78 and g - b >= 12


def red_fabric(r, g, b):
    return r >= 56 and r >= g * 1.65 and r >= b * 1.4 and g <= 84


def dark_fabric(r, g, b):
    return 19 <= r <= 148 and b >= g - 5 and r >= b - 7


def silver(r, g, b):
    return b >= 43 and b >= r - 9 and b >= g - 3


def vest(r, g, b):
    return dark_fabric(r, g, b) or gold(r, g, b)


def sash(r, g, b):
    return red_fabric(r, g, b) or gold(r, g, b)


# The red headband is optional. Its tails can be hidden, while the band over
# the crown stays opaque to preserve the head silhouette and underlying hair.
# Gold ankle guards cover the boot slot without recoloring exposed skin.
POSES = [
    [
        (PANTS, dark_fabric, [(49, 76), (66, 78), (72, 78), (77, 87), (76, 96), (66, 101), (57, 92), (54, 90), (42, 99), (38, 95), (41, 85)]),
        (SHIRT, vest, [(51, 43), (56, 41), (62, 43), (70, 43), (75, 48), (75, 59), (69, 62), (58, 60), (49, 63), (47, 57)]),
        (COAT, sash, [(47, 69), (58, 69), (68, 64), (77, 72), (76, 83), (70, 80), (70, 94), (61, 96), (54, 103), (55, 94), (54, 83), (42, 83)]),
        (BOOTS, gold, [(41, 92), (49, 95), (43, 101), (40, 110), (35, 112), (36, 104)]),
        (BOOTS, gold, [(69, 95), (74, 98), (72, 105), (81, 110), (81, 113), (68, 112), (68, 99)]),
        (WEAPON, silver, [(58, 62), (65, 58), (80, 51), (91, 44), (96, 34), (101, 32), (102, 38), (98, 47), (91, 53), (80, 58), (66, 64), (59, 67)]),
        (WEAPON, gold, [(45, 70), (50, 66), (56, 65), (59, 60), (65, 60), (65, 68), (55, 70), (48, 75), (45, 74)]),
        (ACCESSORY, gold, [(45, 60), (50, 60), (54, 64), (53, 68), (48, 67), (45, 65)]),
        (ACCESSORY, gold, [(74, 66), (79, 66), (81, 70), (79, 74), (76, 73), (74, 70)]),
        (HAT, red_fabric, [(36, 33), (46, 31), (54, 32), (61, 28), (69, 29), (71, 32), (65, 34), (56, 35), (49, 39), (48, 43), (41, 46), (39, 44), (41, 38), (37, 37)]),
    ],
    [
        (PANTS, dark_fabric, [(30, 82), (52, 81), (60, 83), (69, 79), (80, 79), (84, 84), (83, 92), (79, 96), (72, 96), (72, 92), (53, 91), (40, 99), (24, 104), (22, 99)]),
        (SHIRT, vest, [(42, 54), (49, 52), (57, 54), (56, 58), (50, 62), (54, 65), (55, 72), (52, 77), (42, 79), (39, 73), (39, 62)]),
        (COAT, sash, [(23, 76), (41, 78), (48, 76), (57, 74), (67, 78), (66, 85), (61, 91), (61, 96), (58, 101), (47, 108), (45, 107), (48, 97), (49, 91), (36, 95), (34, 87), (22, 86), (20, 89), (21, 82)]),
        (BOOTS, gold, [(26, 93), (31, 96), (26, 100), (19, 105), (13, 113), (11, 110), (15, 104), (22, 97)]),
        (BOOTS, gold, [(73, 91), (82, 92), (80, 100), (80, 107), (85, 110), (83, 114), (72, 114), (70, 105), (72, 98)]),
        (WEAPON, silver, [(83, 59), (94, 57), (103, 55), (107, 55), (109, 58), (103, 63), (91, 64), (83, 64)]),
        (WEAPON, gold, [(79, 57), (84, 57), (88, 60), (87, 65), (81, 67), (78, 64)]),
        (ACCESSORY, gold, [(23, 63), (27, 64), (29, 68), (26, 71), (22, 70), (22, 67)]),
        (ACCESSORY, gold, [(70, 58), (75, 58), (78, 61), (78, 66), (73, 67), (71, 65)]),
        (HAT, red_fabric, [(28, 45), (35, 43), (43, 45), (47, 48), (55, 47), (60, 46), (66, 47), (66, 51), (61, 52), (52, 51), (43, 53), (39, 56), (34, 56), (33, 53), (39, 50), (31, 49), (28, 51)]),
    ],
    [
        (PANTS, dark_fabric, [(43, 73), (73, 73), (79, 82), (80, 93), (76, 99), (68, 101), (62, 93), (55, 92), (49, 101), (40, 100), (38, 89)]),
        (SHIRT, vest, [(50, 40), (56, 38), (62, 39), (70, 41), (73, 44), (74, 54), (71, 61), (67, 63), (52, 65), (49, 61), (48, 53)]),
        (COAT, sash, [(51, 60), (65, 59), (70, 62), (75, 67), (78, 75), (76, 84), (70, 81), (71, 89), (69, 94), (64, 95), (58, 91), (58, 85), (53, 79), (47, 81), (43, 82), (45, 72)]),
        (BOOTS, gold, [(40, 94), (48, 96), (46, 100), (43, 107), (41, 114), (33, 114), (34, 108), (37, 101)]),
        (BOOTS, gold, [(71, 95), (78, 95), (77, 103), (77, 108), (84, 111), (86, 115), (69, 115), (70, 107), (70, 101)]),
        (WEAPON, silver, [(38, 80), (45, 83), (49, 89), (55, 94), (61, 97), (67, 103), (65, 106), (60, 105), (53, 102), (46, 95), (41, 90), (36, 86)]),
        (WEAPON, gold, [(25, 68), (29, 66), (32, 70), (36, 75), (39, 76), (42, 80), (41, 84), (37, 83), (33, 79), (30, 77)]),
        (ACCESSORY, gold, [(31, 65), (35, 64), (39, 67), (38, 72), (33, 72), (31, 70)]),
        (ACCESSORY, gold, [(82, 43), (86, 43), (90, 45), (88, 48), (86, 50), (82, 48)]),
        (HAT, red_fabric, [(38, 33), (44, 30), (51, 30), (56, 29), (62, 26), (70, 27), (72, 31), (67, 33), (58, 32), (53, 37), (46, 41), (40, 41), (41, 37), (38, 37)]),
    ],
    [
        (PANTS, dark_fabric, [(37, 75), (55, 77), (71, 75), (79, 77), (87, 81), (91, 89), (89, 98), (82, 101), (77, 94), (65, 91), (53, 91), (43, 91), (35, 98), (28, 97), (25, 90), (28, 82)]),
        (SHIRT, vest, [(45, 46), (55, 45), (63, 47), (66, 50), (66, 59), (64, 65), (56, 66), (49, 67), (44, 70), (42, 64), (42, 54)]),
        (COAT, sash, [(48, 68), (55, 67), (65, 67), (69, 70), (78, 78), (75, 82), (67, 82), (64, 86), (62, 95), (61, 101), (55, 103), (49, 106), (46, 105), (47, 101), (45, 96), (42, 91), (48, 82), (40, 83), (34, 82), (32, 79)]),
        (BOOTS, gold, [(28, 91), (37, 94), (33, 99), (30, 106), (28, 111), (24, 115), (20, 114), (22, 107), (26, 103)]),
        (BOOTS, gold, [(82, 91), (91, 92), (91, 99), (90, 103), (94, 109), (100, 113), (99, 116), (90, 115), (87, 110), (85, 103), (82, 100)]),
        (WEAPON, silver, [(45, 61), (55, 59), (64, 57), (73, 54), (80, 52), (82, 55), (80, 59), (70, 61), (58, 65), (49, 66), (45, 66)]),
        (WEAPON, gold, [(27, 67), (31, 65), (42, 63), (43, 59), (47, 60), (49, 63), (48, 68), (43, 70), (34, 70), (28, 71)]),
        (ACCESSORY, gold, [(28, 59), (34, 58), (37, 62), (36, 66), (32, 67), (29, 64)]),
        (ACCESSORY, gold, [(81, 53), (86, 51), (90, 51), (91, 56), (89, 60), (84, 60), (82, 58)]),
        (HAT, red_fabric, [(32, 38), (39, 35), (47, 38), (56, 37), (63, 37), (68, 38), (70, 41), (65, 43), (58, 42), (50, 42), (46, 44), (43, 48), (39, 47), (37, 44), (39, 41), (35, 42), (32, 42)]),
    ],
]


REMOVABLE_TAIL = [
    [(35, 29), (52, 31), (52, 36), (48, 43), (40, 47), (34, 47)],
    [(27, 41), (46, 43), (46, 51), (39, 57), (28, 58)],
    [(37, 28), (53, 29), (54, 34), (48, 40), (38, 43)],
    [(31, 34), (51, 36), (51, 41), (46, 46), (36, 48), (31, 46)],
]

REMOVABLE_SASH = [
    [(52, 96), (56, 96), (57, 96), (55, 101), (53, 104), (51, 104)],
    [(20, 75), (33, 75), (37, 78), (36, 83), (23, 88), (20, 89)],
    [],
    [(46, 98), (52, 98), (55, 101), (52, 106), (46, 106)],
]


def pose_mask(source, pose):
    mask = Image.new('RGB', source.size)
    for slot, match, bounds in POSES[pose]:
        region = Image.new('1', source.size)
        ImageDraw.Draw(region).polygon(bounds, fill=1)
        left, top, right, bottom = region.getbbox()
        for y in range(top, bottom):
            for x in range(left, right):
                if not region.getpixel((x, y)):
                    continue
                r, g, b, alpha = source.getpixel((x, y))
                if alpha >= 64 and match(r, g, b):
                    mask.putpixel((x, y), (slot, 0, 0))

    for slot, bounds in ((HAT, REMOVABLE_TAIL[pose]), (COAT, REMOVABLE_SASH[pose])):
        if not bounds:
            continue
        trim = Image.new('1', source.size)
        ImageDraw.Draw(trim).polygon(bounds, fill=1)
        left, top, right, bottom = trim.getbbox()
        for y in range(top, bottom):
            for x in range(left, right):
                if trim.getpixel((x, y)) and source.getpixel((x, y))[3]:
                    mask.putpixel((x, y), (slot, 255, 0))
    return mask


def generate():
    DESTINATION.mkdir(parents=True, exist_ok=True)
    idle = pose_mask(Image.open(SOURCE / 'phaen.png').convert('RGBA'), 0)
    source = Image.open(SOURCE / 'phaen-action.png').convert('RGBA')
    action = Image.new('RGB', source.size)
    for pose, (x, y) in enumerate(((0, 0), (SIZE, 0), (0, SIZE), (SIZE, SIZE))):
        frame = source.crop((x, y, x + SIZE, y + SIZE))
        action.paste(pose_mask(frame, pose), (x, y))
    for name, mask in [('phaen.png', idle), ('phaen-action.png', action)]:
        mask.save(DESTINATION / name, optimize=True)
        print(name, dict(sorted(Counter(mask.getchannel('R').tobytes()).items())))


if __name__ == '__main__':
    generate()
