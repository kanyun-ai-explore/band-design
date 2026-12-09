"""生成工坊曲风 icon：assets/genres/<id>.svg（符号 + 英文名，48px 以上）与 <id>-compact.svg（只有符号，32px 及以下）。

曲风 icon = 这个流派的招牌乐器（墨色线稿，一处 Agent 蓝）+ 英文流派名。英文名把它和 Agent 的乐器头像
（圆里的实心剪影，不带字，见设计站「乐器：谁在演」）分开：带字的方块是工坊，不带字的圆是 Agent。
英文名用 Inter SemiBold 转成轮廓写进 SVG，页面不加载字体。Inter 是 SIL OFL 1.1，允许把字形轮廓嵌进图形。

用法：python3 packages/tokens/scripts/build-genres.py [Inter-SemiBold.otf 路径]
现有产物用 Inter 4.x 的 SemiBold 生成；换了版本，英文名的轮廓会有细微差别，属正常。
依赖：fonttools（pip install fonttools）。改符号或名字后重跑，产物一起提交。
"""

import json
import sys
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent / "assets" / "genres"
FONT = sys.argv[1] if len(sys.argv) > 1 else "/usr/share/fonts/opentype/inter/Inter-SemiBold.otf"

INK, INK_D = "#1c1e23", "#e9ebef"
BLUE, BLUE_D = "#3462e6", "#82a4ff"

# 排版跟着乐器走（布局可以适配乐器，合适就行，不必同一位置）：
# box 是乐器缩放后占的框 (x0, y0, 宽)，乐器原始外接框在 BBOX（浏览器里对线稿 getBBox 量出来的，
# 改了乐器线稿要重新量，否则缩放和位置会错）；label 是英文名的 (中心 x, 基线 y, 大写字高, 最大宽)。
# 斜着的乐器把名字放进空出来的那个角；长名字（CLASSICAL、ELECTRONIC、HIP-HOP、GUOYUE）放底下一整行。
BBOX = {
    "classical": (5.5, 0.7, 40.4, 45.4), "jazz": (10.4, 2.3, 41.5, 42.0), "pop": (12.3, 6.0, 41.5, 40.9),
    "rock": (3.1, 0.0, 45.6, 45.3), "electronic": (6.0, 8.0, 42.0, 41.0), "folk": (8.8, 2.5, 41.8, 43.3),
    "hiphop": (5.0, 7.0, 43.0, 41.0), "guoyue": (6.1, -0.6, 40.1, 46.0),
}
LAYOUT = {
    "classical": {"box": (10.5, 2, 27), "label": (24, 44.5, 5.2, 42)},
    "jazz": {"box": (3, 4, 30), "label": (35.5, 14, 6.4, 19)},
    "pop": {"box": (4, 4, 28), "label": (35, 43.5, 7.2, 21)},
    "rock": {"box": (11, 7, 35), "label": (14, 12.5, 6.6, 21)},
    "electronic": {"box": (10, 3.5, 28), "label": (24, 44.5, 5.2, 42)},
    "folk": {"box": (4, 3.5, 30), "label": (35.5, 43.5, 6.4, 19)},
    "hiphop": {"box": (10.5, 3, 27), "label": (24, 44.5, 5.6, 40)},
    "guoyue": {"box": (12.5, 1.5, 23), "label": (24, 44.5, 5.4, 40)},
}

# 每个曲风：英文名（进画面）、中文名（只进 index.json，不进画面）、适合的工坊、乐器线稿（48 网格）。
# 类名：i 墨色线、a 蓝色线（全图只有一处）、af 蓝色面、f 墨色面、t 墨色细线。
GENRES = [
    {
        "id": "classical", "label": "CLASSICAL", "zh": "古典", "en": "Classical",
        "means": "有规范、要严谨：课程与教研内容、教具、考试题",
        "motif": "小提琴，琴弓是蓝的",
        "svg": "<g transform=\"rotate(-28 24 25) translate(24 25) scale(1.12) translate(-24 -25)\"><path class=\"i\" d=\"M24 19.5C18.6 19.5 17.4 22.6 18.8 25.6C19.9 27.9 19.6 29 17.8 30.8C14.6 34 15.9 41.5 24 41.5C32.1 41.5 33.4 34 30.2 30.8C28.4 29 28.1 27.9 29.2 25.6C30.6 22.6 29.4 19.5 24 19.5Z\"/><path class=\"i\" d=\"M24 19.5V8.2\"/><circle class=\"i\" cx=\"24\" cy=\"6.4\" r=\"1.8\"/><path class=\"i\" d=\"M21.4 35.6H26.6\"/><path class=\"i\" d=\"M21.6 28.6v4.2M26.4 28.6v4.2\"/></g><path class=\"a\" d=\"M8.5 37.5L39.5 13.5\"/><path class=\"a\" d=\"M8.2 35.2l2.3 3.1\"/>",
    },
    {
        "id": "jazz", "label": "JAZZ", "zh": "爵士", "en": "Jazz",
        "means": "即兴、多轮来回：创意策划、文案、方案打磨",
        "motif": "萨克斯，按键是蓝的",
        "svg": "<path class=\"i\" d=\"M19.5 11v20c0 7 4.3 11 10 11s9.5-4 9.5-9.5V27\"/><path class=\"i\" d=\"M24.5 11v19.5c0 4 2 6.5 5 6.5s4.5-2 4.5-4.5V27\"/><path class=\"i\" d=\"M31.5 27h10\"/><path class=\"i\" d=\"M19.5 11c0-4.6-3.8-6.3-7.5-4.6M24.5 11c0-6.3-6-8.6-11-6.2\"/><path class=\"i\" d=\"M12 6.4l-1.6-2.8 2.6-1.3\"/><circle class=\"af\" cx=\"22\" cy=\"16\" r=\"1.7\"/><circle class=\"af\" cx=\"22\" cy=\"21.5\" r=\"1.7\"/><circle class=\"af\" cx=\"22\" cy=\"27\" r=\"1.7\"/>",
    },
    {
        "id": "pop", "label": "POP", "zh": "流行", "en": "Pop",
        "means": "面向大众、要传播：活动页与站点、海报、运营与社媒内容",
        "motif": "手持麦克风，网罩是蓝的",
        "svg": "<circle class=\"i\" cx=\"29.5\" cy=\"17.5\" r=\"8\"/><clipPath id=\"pg\"><circle cx=\"29.5\" cy=\"17.5\" r=\"6.6\"/></clipPath><g clip-path=\"url(#pg)\"><path class=\"a\" d=\"M20 14l17 12M20 9.5l17 12M23 6l17 12M17 18.5l17 12\"/></g><path class=\"i\" d=\"M23.6 23L12.6 38.7c-.9 1.3.6 2.8 1.9 1.9L30.2 29.4\"/><path class=\"i\" d=\"M39.5 6.5v4M37.5 8.5h4\"/>",
    },
    {
        "id": "rock", "label": "ROCK", "zh": "摇滚", "en": "Rock",
        "means": "硬核、要能跑起来：工具、软件与工程开发",
        "motif": "电吉他，拾音器是蓝的",
        "svg": "<g transform=\"rotate(38 24 24)\"><path class=\"i\" d=\"M22 30c-.4-3.2-2-5.6-4-4.9-1.7.6-1.1 3.2-1.6 4.9-3.3.2-5.2 3.1-4.4 6.6.8 3.6 4.4 6 9.7 5.6 1.2-.1 2-.1 3.2.1 5.6.6 9.4-1.6 10-5.3.4-2.6-1-4.6-3.5-4.9-.4-2.6.4-5.3-1.4-6.2-2-1-3.6 1.6-4 4.1Z\"/><path class=\"i\" d=\"M23 30V6.5M25.5 30V6.5\"/><path class=\"i\" d=\"M22 6.5l.6-3.5h3.6l.4 3.5Z\"/><path class=\"af\" d=\"M21.2 33.4h5.6v1.8h-5.6zM21.2 37h5.6v1.8h-5.6z\"/></g>",
    },
    {
        "id": "electronic", "label": "ELECTRONIC", "zh": "电子", "en": "Electronic",
        "means": "合成、批量、自动化：视频、音频与 AI 批量生成",
        "motif": "合成器，波形是蓝的",
        "svg": "<rect class=\"i\" x=\"6\" y=\"26\" width=\"36\" height=\"15\" rx=\"2.5\"/><path class=\"i\" d=\"M12 26v15M18 26v15M24 26v15M30 26v15M36 26v15\"/><path class=\"f\" d=\"M10.4 26h3.2v8h-3.2zM16.4 26h3.2v8h-3.2zM28.4 26h3.2v8h-3.2zM34.4 26h3.2v8h-3.2z\"/><path class=\"a\" d=\"M6 15c3 0 3-7 6-7s3 14 6 14 3-14 6-14 3 14 6 14 3-7 6-7 3 7 6 7\"/>",
    },
    {
        "id": "folk", "label": "FOLK", "zh": "民谣", "en": "Folk",
        "means": "讲一个故事：文档、长文、手册与讲稿",
        "motif": "木吉他，音孔是蓝的",
        "svg": "<g transform=\"rotate(32 24 25)\"><path class=\"i\" d=\"M24 18.5C19.4 18.5 18.2 21.9 19.6 25C20.4 26.8 20.1 27.8 18.6 29.3C15.2 32.8 16.2 42 24 42C31.8 42 32.8 32.8 29.4 29.3C27.9 27.8 27.6 26.8 28.4 25C29.8 21.9 28.6 18.5 24 18.5Z\"/><circle class=\"a\" cx=\"24\" cy=\"29.5\" r=\"2.9\"/><path class=\"i\" d=\"M22.8 18.5V7M25.2 18.5V7\"/><path class=\"i\" d=\"M21.8 7l.3-4h3.8l.3 4Z\"/><path class=\"i\" d=\"M21 37h6\"/></g>",
    },
    {
        "id": "hiphop", "label": "HIP-HOP", "zh": "嘻哈", "en": "Hip-hop",
        "means": "节奏、采样、混剪：短视频、剪辑与素材拼接",
        "motif": "唱机，唱片标签是蓝的",
        "svg": "<rect class=\"i\" x=\"5\" y=\"7\" width=\"38\" height=\"34\" rx=\"4\"/><circle class=\"i\" cx=\"21\" cy=\"24\" r=\"12\"/><circle class=\"t\" cx=\"21\" cy=\"24\" r=\"8.2\"/><circle class=\"af\" cx=\"21\" cy=\"24\" r=\"3.6\"/><path class=\"i\" d=\"M37 11.5v15l-6.2 5.8\"/><circle class=\"i\" cx=\"37\" cy=\"11.5\" r=\"1.8\"/><path class=\"i\" d=\"M29.4 30.8l2.6 2.4\"/>",
    },
    {
        "id": "guoyue", "label": "GUOYUE", "zh": "国乐", "en": "Guoyue",
        "means": "传统与中文：国学、语文、传统文化内容",
        "motif": "琵琶，覆手是蓝的",
        "svg": "<g transform=\"rotate(-22 24 25) translate(24 25) scale(1.1) translate(-24 -25)\"><path class=\"i\" d=\"M24 18.5C17.6 18.5 14.3 27.2 15.3 33.6C16.1 38.8 19.5 42 24 42C28.5 42 31.9 38.8 32.7 33.6C33.7 27.2 30.4 18.5 24 18.5Z\"/><path class=\"i\" d=\"M24 18.5V8.5\"/><path class=\"i\" d=\"M24 8.5l-2.4-5\"/><path class=\"i\" d=\"M21.2 6.3h-2.4M22.4 9h-2.4M26.4 6.6h2.2M26.4 9.4h2.2\"/><path class=\"i\" d=\"M22.2 12h3.6M22.2 14.6h3.6M22.2 17h3.6\"/><path class=\"af\" d=\"M19.8 35.4h8.4v2.2h-8.4z\"/><path class=\"i\" d=\"M22.6 18.5v16.9M25.4 18.5v16.9\"/></g>",
    },
]


def style(scale: float) -> str:
    w = 1.75 / scale
    t = 1 / scale
    return (
        f".i,.a{{fill:none;stroke-width:{w:.3g};stroke-linecap:round;stroke-linejoin:round}}"
        f".i{{stroke:{INK}}}.a{{stroke:{BLUE}}}.af{{fill:{BLUE}}}.f{{fill:{INK}}}.bg{{fill:#fff}}"
        f".t{{fill:none;stroke:{INK};stroke-opacity:.32;stroke-width:{t:.3g}}}.l{{fill:{INK}}}"
        "@media (prefers-color-scheme:dark){"
        f".i,.t{{stroke:{INK_D}}}.f,.l{{fill:{INK_D}}}.a{{stroke:{BLUE_D}}}.af{{fill:{BLUE_D}}}.bg{{fill:#16191f}}}}"
    )


def label_path(font: TTFont, text: str, cx: float, baseline: float, cap: float, max_w: float) -> str:
    """把 text 转成一条居中的轮廓路径：字号让大写字母高 cap，整体不超过 max_w，字距 +6%。"""
    gs = font.getGlyphSet()
    cmap = font.getBestCmap()
    upm = font["head"].unitsPerEm
    cap_h = font["OS/2"].sCapHeight
    track = 0.06 * upm
    names = [cmap[ord(c)] for c in text]
    adv = sum(gs[n].width for n in names) + track * (len(names) - 1)
    scale = min(cap / cap_h, max_w / adv)
    x0 = cx - adv * scale / 2
    pen = SVGPathPen(gs, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
    x = 0.0
    for n in names:
        gs[n].draw(TransformPen(pen, (scale, 0, 0, -scale, x0 + x * scale, baseline)))
        x += gs[n].width + track
    return pen.getCommands()


def svg(g: dict, body: str, scale: float) -> str:
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" role="img" aria-label="{g["zh"]} {g["en"]}">'
        f"<style>{style(scale)}</style>{body}</svg>\n"
    )


def main() -> None:
    font = TTFont(FONT)
    index = []
    for g in GENRES:
        bx0, by0, bx1, _ = BBOX[g["id"]]
        x0, y0, w = LAYOUT[g["id"]]["box"]
        s = w / (bx1 - bx0)
        lx, lb, cap, mw = LAYOUT[g["id"]]["label"]
        full = (
            f'<g transform="translate({x0 - s * bx0:.2f} {y0 - s * by0:.2f}) scale({s:.3f})">{g["svg"]}</g>'
            f'<path class="l" d="{label_path(font, g["label"], lx, lb, cap, mw)}"/>'
        )
        # 外层缩放后线宽按 1/s 放大，落到画面上仍是 1.75；标签不受影响。
        (ROOT / f'{g["id"]}.svg').write_text(svg(g, full, s), encoding="utf-8")
        (ROOT / f'{g["id"]}-compact.svg').write_text(svg(g, g["svg"], 1), encoding="utf-8")
        index.append({k: g[k] for k in ("id", "label", "zh", "en", "means", "motif")})
    (ROOT / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
