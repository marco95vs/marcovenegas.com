"""Render the site's Open Graph typography and geometric marks. Pillow + DejaVu Sans."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

cards = {
    "home": ("Your pay and your ZIP", "Compare pay, rent and the cost of your drive", "#72e3d0"),
    "commute": ("The daily drive", "Gas, hybrid or electric on your route?", "#a8d5ff"),
    "housing": ("Rent or buy?", "Compare two paths on one budget", "#b6abff"),
    "stocks": ("A century of returns", "Compare complete years side by side", "#79e3c0"),
    "loans": ("The cost of borrowing", "Look past the monthly payment", "#f4b77f"),
    "research": ("Credit in context", "Explore loan rates and survey data", "#8ed5f7"),
    "lab": ("What if?", "A raise, a daily habit or three years of waiting", "#f2b7df"),
    "profile": ("Marco Venegas", "Business intelligence and operations analytics", "#92daf5"),
    "pay": ("Pay by profession", "Your occupation, your market, the national median", "#98e2d5"),
    "resume": ("Experience", "Marco Venegas  /  Bilingual business analyst", "#c4c1ff"),
    "sql": ("Explore the SQL", "From public records to a result you can check", "#9ec9ff"),
}


def render():
    out = Path(__file__).resolve().parent / "dist/previews"
    out.mkdir(exist_ok=True)
    for i, (slug, (title, subtitle, accent)) in enumerate(cards.items()):
        base = Image.new("RGB", (1200, 630), "#0b1223")
        draw = ImageDraw.Draw(base)
        def label(x, y, text, size, color, bold=False):
            font = ImageFont.truetype("DejaVuSans" + ("-Bold" if bold else "") + ".ttf", size)
            assert x + draw.textlength(text, font=font) < 1190
            draw.text((x, y), text, font=font, fill=color)

        draw.rounded_rectangle((68, 62, 148, 142), radius=26, fill=accent)
        label(81, 83, "MV", 31, "#0b1223", True)
        label(170, 82, "Marco Venegas", 32, "#ffffff", True)
        for j in range(9):
            x = 858 + j * 33
            y = 70 + ((i + j) % 5) * 13
            draw.rounded_rectangle((x, y, x + 20, y + 72), radius=10,
                                   fill=accent if j % 3 != i % 3 else "#4d5a86")
        label(63, 226, title, 79, "#ffffff", True)
        label(69, 345, subtitle, 39, "#c7d6ec")
        draw.line((70, 477, 1130, 477), fill="#364666", width=2)
        label(69, 515, "marcovenegas.com", 30, accent, True)
        label(921, 515, "EN    /    ES", 30, accent, True)
        base.save(out / (slug + ".png"), optimize=True)


if __name__ == "__main__":
    render()
