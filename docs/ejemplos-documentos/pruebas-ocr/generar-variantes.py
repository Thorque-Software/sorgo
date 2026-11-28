#!/usr/bin/env python3
"""Genera variantes degradadas de las muestras ficticias para probar el OCR.

Las imágenes usan transformaciones fijas y no usan datos reales. El PDF puede
cambiar solo su identificador interno entre corridas.

Uso:
    python3 docs/ejemplos-documentos/pruebas-ocr/generar-variantes.py
"""

from __future__ import annotations

import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

BASE_DIR = Path(__file__).resolve().parent
SAMPLES_DIR = BASE_DIR.parent / "muestras-ficticias"
BACKGROUND = (58, 60, 64)

FONT_PATH = "/usr/share/fonts/noto/NotoSans-Regular.ttf"
FONT_BOLD_PATH = "/usr/share/fonts/noto/NotoSans-Bold.ttf"

# Documentos que participan de cada escenario. La imagen limpia de origen
# siempre sale de muestras-ficticias/.
LEGAJO = ["dni", "licencia", "cedula", "seguro", "vtv", "cpe", "cupo"]

SCENARIOS = {
    "foto-celular": LEGAJO,
    "rotada-90": ["dni", "cpe"],
    "baja-resolucion": ["dni", "cpe"],
    "borrosa": ["licencia", "seguro", "vtv"],
    "tapada": ["dni", "cpe"],
}


def find_coeffs(destination: list[tuple[float, float]], source: list[tuple[int, int]]) -> np.ndarray:
    """Coeficientes de la transformación perspectiva que lleva source a destination."""
    matrix = []
    for (x, y), (u, v) in zip(destination, source):
        matrix.append([x, y, 1, 0, 0, 0, -u * x, -u * y])
        matrix.append([0, 0, 0, x, y, 1, -v * x, -v * y])

    a = np.asarray(matrix, dtype=float)
    b = np.asarray(source, dtype=float).reshape(8)
    return np.linalg.solve(a.T @ a, a.T @ b)


def to_photo(image: Image.Image, seed: int) -> Image.Image:
    """Simula una foto de celular: perspectiva, inclinación, luz y ruido."""
    width, height = image.size
    rnd = random.Random(seed)

    def jitter(scale: float) -> float:
        return rnd.uniform(-scale, scale)

    source = [(0, 0), (width, 0), (width, height), (0, height)]
    destination = [
        (width * 0.06 + jitter(width * 0.01), height * 0.05 + jitter(height * 0.01)),
        (width * 0.95 + jitter(width * 0.01), height * 0.03 + jitter(height * 0.01)),
        (width * 0.99 + jitter(width * 0.01), height * 0.94 + jitter(height * 0.01)),
        (width * 0.03 + jitter(width * 0.01), height * 0.97 + jitter(height * 0.01)),
    ]

    photo = image.transform(
        (width, height),
        Image.Transform.PERSPECTIVE,
        find_coeffs(destination, source),
        Image.Resampling.BICUBIC,
        fillcolor=BACKGROUND,
    )
    photo = photo.rotate(
        rnd.uniform(-3.0, 3.0), expand=True, fillcolor=BACKGROUND
    ).filter(ImageFilter.GaussianBlur(0.6))

    warm = Image.new("RGB", photo.size, (255, 238, 214))
    photo = Image.blend(photo, warm, 0.08)

    gradient = Image.linear_gradient("L").rotate(25, expand=False).resize(photo.size)
    gradient = gradient.point(lambda value: int(198 + value * 57 / 255))
    photo = ImageChops.multiply(photo, Image.merge("RGB", (gradient, gradient, gradient)))

    height_px, width_px = photo.size[1], photo.size[0]
    vignette = Image.radial_gradient("L").resize((width_px, height_px))
    vignette = vignette.point(lambda value: int(155 + (255 - value) * 100 / 255))
    photo = ImageChops.multiply(photo, vignette.convert("RGB"))

    noise = Image.effect_noise(photo.size, 22).convert("RGB")
    photo = Image.blend(photo, noise, 0.05)
    return photo


def to_low_resolution(image: Image.Image, target_width: int = 600) -> Image.Image:
    width, height = image.size
    target_height = round(height * target_width / width)
    return image.resize((target_width, target_height), Image.Resampling.LANCZOS)


def to_blurred(image: Image.Image) -> Image.Image:
    return image.filter(ImageFilter.GaussianBlur(2.2))


def to_partially_covered(image: Image.Image) -> Image.Image:
    """Tapa el centro-derecha del documento con un objeto opaco."""
    covered = image.copy()
    draw = ImageDraw.Draw(covered)
    width, height = covered.size

    if width > height:
        box = (width * 0.52, height * 0.30, width, height * 0.62)
    else:
        box = (width * 0.34, height * 0.28, width, height * 0.48)

    draw.rectangle(box, fill=(74, 72, 70))
    draw.ellipse(
        (
            box[0] + (box[2] - box[0]) * 0.35,
            box[1] - 10,
            box[0] + (box[2] - box[0]) * 0.85,
            box[3] + 10,
        ),
        fill=(92, 88, 84),
    )
    return covered


def save_jpeg(image: Image.Image, path: Path, quality: int = 62) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    image.convert("RGB").save(path, "JPEG", quality=quality, optimize=True)


def load_font(path: str, size: int):
    try:
        return ImageFont.truetype(path, size)
    except OSError:
        return ImageFont.load_default(size=size)


def build_mixed_page(samples: dict[str, Image.Image]) -> Image.Image:
    """Pone DNI y licencia en la misma página para probar multi-documento."""
    gap = 24
    margin = 24
    dni = samples["dni"]
    licencia = samples["licencia"]
    height = max(dni.height, licencia.height)
    width = dni.width + licencia.width + gap + margin * 2

    page = Image.new("RGB", (width, height + margin * 2), (248, 248, 246))
    page.paste(dni, (margin, margin + (height - dni.height) // 2))
    page.paste(
        licencia,
        (margin + dni.width + gap, margin + (height - licencia.height) // 2),
    )
    return page


def build_non_document() -> Image.Image:
    """Foto que no contiene documentación, para probar que el OCR no inventa."""
    width, height = 1200, 800
    image = Image.new("RGB", (width, height), (34, 38, 44))
    draw = ImageDraw.Draw(image)

    draw.rectangle((0, 540, width, height), fill=(52, 56, 60))
    draw.rectangle((0, 620, width, 640), fill=(214, 180, 60))
    draw.ellipse((760, 300, 1060, 600), fill=(70, 76, 84))

    title = load_font(FONT_BOLD_PATH, 88)
    subtitle = load_font(FONT_PATH, 40)
    draw.text((80, 120), "FOTO DE PRUEBA", font=title, fill=(235, 235, 230))
    draw.text(
        (80, 240),
        "NO ES UN DOCUMENTO",
        font=subtitle,
        fill=(214, 180, 60),
    )
    return image


def main() -> None:
    samples = {
        path.stem: Image.open(path).convert("RGB")
        for path in sorted(SAMPLES_DIR.glob("*.png"))
    }

    missing = {
        name
        for names in SCENARIOS.values()
        for name in names
        if name not in samples
    }
    if missing:
        raise SystemExit(f"Faltan muestras en {SAMPLES_DIR}: {sorted(missing)}")

    generated: list[Path] = []

    for seed, name in enumerate(SCENARIOS["foto-celular"]):
        path = BASE_DIR / "foto-celular" / f"{name}.jpg"
        save_jpeg(to_photo(samples[name], seed=seed), path)
        generated.append(path)

    for name in SCENARIOS["rotada-90"]:
        path = BASE_DIR / "rotada-90" / f"{name}.jpg"
        save_jpeg(
            samples[name].rotate(-90, expand=True, fillcolor=(250, 250, 248)),
            path,
            quality=85,
        )
        generated.append(path)

    for name in SCENARIOS["baja-resolucion"]:
        path = BASE_DIR / "baja-resolucion" / f"{name}.jpg"
        save_jpeg(to_low_resolution(samples[name]), path, quality=32)
        generated.append(path)

    for name in SCENARIOS["borrosa"]:
        path = BASE_DIR / "borrosa" / f"{name}.jpg"
        save_jpeg(to_blurred(samples[name]), path, quality=70)
        generated.append(path)

    for name in SCENARIOS["tapada"]:
        path = BASE_DIR / "tapada" / f"{name}.jpg"
        save_jpeg(to_partially_covered(samples[name]), path, quality=78)
        generated.append(path)

    mixed_path = BASE_DIR / "mixto" / "dni-licencia.jpg"
    save_jpeg(build_mixed_page(samples), mixed_path, quality=86)
    generated.append(mixed_path)

    non_document_path = BASE_DIR / "no-documento" / "foto-no-documento.jpg"
    save_jpeg(build_non_document(), non_document_path, quality=80)
    generated.append(non_document_path)

    pdf_path = BASE_DIR / "pdf" / "legajo-7-paginas.pdf"
    pdf_path.parent.mkdir(parents=True, exist_ok=True)
    pages = [samples[name] for name in LEGAJO]
    pages[0].save(
        pdf_path,
        "PDF",
        save_all=True,
        append_images=pages[1:],
        resolution=150,
        title="Legajo ficticio de prueba",
    )
    generated.append(pdf_path)

    for path in generated:
        print(path.relative_to(BASE_DIR.parent.parent))


if __name__ == "__main__":
    main()
