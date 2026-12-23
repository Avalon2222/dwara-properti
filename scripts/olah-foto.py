"""Mengolah foto sumber menjadi berkas WebP yang dipakai situs.

Pemakaian:
    python3 scripts/olah-foto.py <folder-sumber>

Folder sumber berisi berkas `<id>.jpg` yang diunduh dari Unsplash dengan lebar 2400 px,
misalnya `https://images.unsplash.com/photo-<id>?w=2400&q=85&fm=jpg`.
Hasilnya ditulis ke `public/foto/` dan dua manifes di `src/content/` serta `src/film/`.
"""

import json
import os
import sys

from PIL import Image

AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KELUAR = os.path.join(AKAR, "public", "foto")

# kunci berkas -> id foto Unsplash
FOTO = {
    # Kayana Terrace
    "kayana-teras-ext": "1628744448840-55bdb2497bd4",
    "kayana-teras-keluarga": "1600210492486-724fe5c67fb0",
    "kayana-teras-dapur": "1592506119503-c0b18879bd5a",
    "kayana-teras-tidur": "1595526114035-0d45ed16cfbf",
    "kayana-teras-mandi": "1600488999585-e4364713b90a",
    "kayana-loft-ext": "1523217582562-09d0def993a6",
    "kayana-loft-keluarga": "1600210491369-e753d80a41f3",
    "kayana-loft-dapur": "1600489000022-c2086d79f9d4",
    "kayana-loft-tidur": "1617325247661-675ab4b64ae2",
    # Sagara Villas
    "sagara-9-ext": "1613977257363-707ba9348227",
    "sagara-9-keluarga": "1600566753151-384129cf4e3e",
    "sagara-9-dapur": "1600566752229-250ed79470f8",
    "sagara-9-tidur": "1600573472591-ee6b68d14c68",
    "sagara-9-mandi": "1600566752355-35792bedcfea",
    "sagara-12-ext": "1613490493576-7fde63acd811",
    "sagara-12-keluarga": "1613545325278-f24b0cae1224",
    "sagara-12-lounge": "1613545325268-9265e1609167",
    "sagara-12-dapur": "1507089947368-19c1da9775ae",
    "sagara-12-tidur": "1613553474179-e1eda3ea5734",
    "sagara-12-mandi": "1564540583246-934409427776",
    "sagara-grand-ext": "1580587771525-78b9dba3b914",
    "sagara-grand-keluarga": "1600573472550-8090b5e0745e",
    "sagara-grand-dapur": "1600607686527-6fb886090705",
    "sagara-grand-tidur": "1616594039964-ae9021a400a0",
    "sagara-grand-mandi": "1620626011761-996317b8d101",
    # Lembayung Dago
    "lembayung-senja-ext": "1600585154340-be6161a56a0c",
    "lembayung-senja-pintu": "1600585154526-990dced4db0d",
    "lembayung-senja-keluarga": "1600585152915-d208bec867a1",
    "lembayung-senja-dapur": "1600585152220-90363fe7e115",
    "lembayung-senja-makan": "1600607687920-4e2a09cf159d",
    "lembayung-senja-tidur": "1600607687644-c7171b42498f",
    "lembayung-senja-teras": "1604014237800-1c9102c219da",
    "lembayung-senja-mandi": "1600607688066-890987f18a86",
    "lembayung-rembang-ext": "1600585153490-76fb20a32601",
    "lembayung-rembang-keluarga": "1600607687939-ce8a6c25118c",
    "lembayung-rembang-santai": "1600585154084-4e5fe7c39198",
    "lembayung-rembang-tidur": "1600607687126-8a3414349a51",
    "lembayung-rembang-taman": "1600607688969-a5bfcd646154",
    # Navara Park
    "navara-nava-ext": "1600047509358-9dc75507daeb",
    "navara-nava-keluarga": "1600047508788-786f3865b4b9",
    "navara-nava-belakang": "1600047509782-20d39509f26d",
    "navara-nava-dapur": "1565183997392-2f6f122e5912",
    "navara-nava-tidur": "1582582621959-48d27397dc69",
    "navara-vara-ext": "1600563438938-a9a27216b4f5",
    "navara-vara-keluarga": "1600121848594-d8644e57abab",
    "navara-vara-dapur": "1588854337115-1c67d9247e4d",
    "navara-vara-tidur": "1616486029423-aaa4789e8c9a",
    # Arunya Hills
    "arunya-arun-ext": "1600566753190-17f0baa2a6c3",
    "arunya-arun-senja": "1600566753376-12c8ab7fb75b",
    "arunya-arun-keluarga": "1600566753086-00f18fb6b3ea",
    "arunya-arun-santai": "1600566753104-685f4f24cb4d",
    "arunya-arun-tidur": "1600566753051-f0b89df2dd90",
    "arunya-arun-fasad": "1600573472592-401b489a3cdc",
    "arunya-giri-ext": "1591474200742-8e512e6f98f8",
    "arunya-giri-keluarga": "1600210492493-0946911123ea",
    "arunya-giri-dapur": "1512916194211-3f2b7f5f7de3",
    "arunya-giri-tidur": "1611892440504-42a792e24d32",
    # Samara Lakeside
    "samara-tepian-ext": "1600596542815-ffad4c1539a9",
    "samara-tepian-keluarga": "1632829882891-5047ccc421bc",
    "samara-tepian-dapur": "1556912172-45b7abe8b7e1",
    "samara-tepian-tidur": "1571508601891-ca5e7a713859",
    "samara-tepian-mandi": "1584622650111-993a426fbf0a",
    "samara-danau-ext": "1582268611958-ebfd161ef9cf",
    "samara-danau-keluarga": "1618221195710-dd6b41faaea6",
    "samara-danau-santai": "1616486338812-3dadae4b4ace",
    "samara-danau-tidur": "1615529162924-f8605388461d",
    "samara-danau-mandi": "1604709177225-055f99402ea3",
    # Kawasan dan fasilitas
    "kawasan-udara": "1565402170291-8491f14678db",
    "kawasan-atap": "1516156008625-3a9d6067fab5",
    "fas-clubhouse": "1571896349842-33c89424de2d",
    "fas-kolam": "1572331165267-854da2b10ccc",
    "fas-kolam-taman": "1576013551627-0cc20b96c2a7",
    "fas-kolam-langit": "1575429198097-0414ec08e8cd",
    "fas-gym": "1540497077202-7c8a3999166f",
    "fas-bermain": "1575783970733-1aaedde1db74",
    "fas-taman": "1519331379826-f10be5486c6f",
    "fas-kafe": "1554118811-1e0d58224f24",
    "fas-dek": "1617850687395-620757feb1f3",
    "villa-palma": "1512917774080-9991f1c4c750",
    "villa-kolam-senja": "1613553507747-5f8d62ad5904",
    "villa-tropis": "1564013799919-ab600027ffc6",
}

# Foto adegan gulir: titik fokus, kotak pintu, dan jangkar gerak maju dalam koordinat foto sumber (0..1).
ADEGAN = {
    "kayana-teras-ext": {"fokus": (0.49, 0.50), "pintu": (0.4605, 0.309, 0.523, 0.559), "besar": True},
    "kayana-teras-keluarga": {"fokus": (0.50, 0.58), "besar": True},
    "kayana-teras-dapur": {"fokus": (0.50, 0.50), "besar": True},
    "kayana-teras-tidur": {"fokus": (0.55, 0.58), "besar": True},
    "sagara-9-ext": {"fokus": (0.52, 0.55), "pintu": (0.572, 0.548, 0.676, 0.700), "besar": True},
    "sagara-9-keluarga": {"fokus": (0.50, 0.60), "besar": True},
    "sagara-9-dapur": {"fokus": (0.50, 0.55), "besar": True},
    "sagara-9-tidur": {"fokus": (0.62, 0.58), "besar": True},
    "lembayung-senja-ext": {"fokus": (0.46, 0.52), "jangkar": (0.36, 0.56), "besar": True},
    "lembayung-senja-pintu": {"fokus": (0.48, 0.68), "pintu": (0.412, 0.600, 0.521, 0.790), "besar": True},
    "lembayung-senja-keluarga": {"fokus": (0.55, 0.60), "besar": True},
    "lembayung-senja-makan": {"fokus": (0.45, 0.58), "besar": True},
    "lembayung-senja-tidur": {"fokus": (0.52, 0.60), "besar": True},
    "navara-nava-ext": {"fokus": (0.55, 0.50), "besar": False},
    "arunya-arun-ext": {"fokus": (0.42, 0.55), "besar": False},
    "samara-tepian-ext": {"fokus": (0.55, 0.50), "besar": False},
}

RASIO_LEBAR_MIN = 1.25  # varian layar lebar tidak lebih tinggi dari 5:4
RASIO_TEGAK = 0.8  # varian layar tegak dipotong 4:5


def simpan(gambar: Image.Image, nama: str, mutu: int) -> None:
    gambar.save(os.path.join(KELUAR, nama), "WEBP", quality=mutu, method=5)


def potong(gambar: Image.Image, rasio: float, fokus: tuple[float, float], mode: str):
    """Memotong ke rasio tertentu di sekitar titik fokus. Mengembalikan gambar dan kotak potong (0..1)."""
    lebar, tinggi = gambar.size
    x0, y0, x1, y1 = 0.0, 0.0, 1.0, 1.0
    if mode == "lebar" and lebar / tinggi < rasio:
        bagian = (lebar / rasio) / tinggi
        y0 = min(max(fokus[1] - bagian / 2, 0.0), 1.0 - bagian)
        y1 = y0 + bagian
    if mode == "tegak" and lebar / tinggi > rasio:
        bagian = (tinggi * rasio) / lebar
        x0 = min(max(fokus[0] - bagian / 2, 0.0), 1.0 - bagian)
        x1 = x0 + bagian
    kotak = (round(x0 * lebar), round(y0 * tinggi), round(x1 * lebar), round(y1 * tinggi))
    return gambar.crop(kotak), (x0, y0, x1, y1)


def pindah(titik: tuple[float, float], kotak) -> list[float]:
    x0, y0, x1, y1 = kotak
    return [round((titik[0] - x0) / (x1 - x0), 4), round((titik[1] - y0) / (y1 - y0), 4)]


def main() -> None:
    sumber = sys.argv[1]
    os.makedirs(KELUAR, exist_ok=True)
    ukuran: dict[str, list[int]] = {}
    adegan: dict[str, dict] = {}

    for kunci, ident in FOTO.items():
        gambar = Image.open(os.path.join(sumber, f"{ident}.jpg")).convert("RGB")
        lebar, tinggi = gambar.size
        ukuran[kunci] = [1440, round(1440 * tinggi / lebar)]
        for sisi, mutu in ((1440, 76), (720, 72)):
            simpan(gambar.resize((sisi, round(sisi * tinggi / lebar)), Image.LANCZOS), f"{kunci}-{sisi}.webp", mutu)

        if kunci not in ADEGAN:
            continue
        atur = ADEGAN[kunci]
        catatan: dict[str, dict] = {}
        for varian, mode, rasio, sisi_besar, sisi_kecil in (("w", "lebar", RASIO_LEBAR_MIN, 2200, 760), ("t", "tegak", RASIO_TEGAK, 1200, 480)):
            hasil, kotak = potong(gambar, rasio, atur["fokus"], mode)
            lw, lt = hasil.size
            sisi = min(sisi_besar, lw)
            if atur["besar"]:
                simpan(hasil.resize((sisi, round(sisi * lt / lw)), Image.LANCZOS), f"{kunci}-{varian}.webp", 78)
            simpan(hasil.resize((sisi_kecil, round(sisi_kecil * lt / lw)), Image.LANCZOS), f"{kunci}-{varian}s.webp", 68)
            isi = {"a": round(lw / lt, 4), "f": pindah(atur["fokus"], kotak)}
            if "pintu" in atur:
                px0, py0, px1, py1 = atur["pintu"]
                isi["d"] = pindah((px0, py0), kotak) + pindah((px1, py1), kotak)
            if "jangkar" in atur:
                isi["k"] = pindah(atur["jangkar"], kotak)
            catatan[varian] = isi
        adegan[kunci] = catatan

    with open(os.path.join(AKAR, "src", "content", "foto.json"), "w") as berkas:
        json.dump(ukuran, berkas, indent=1, sort_keys=True)
    with open(os.path.join(AKAR, "src", "film", "aset.json"), "w") as berkas:
        json.dump(adegan, berkas, indent=1, sort_keys=True)
    print(f"{len(FOTO)} foto diolah, {len(adegan)} di antaranya untuk adegan gulir.")


if __name__ == "__main__":
    main()
