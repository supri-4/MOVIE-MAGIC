"""
Shared cinema catalog, 92-seat 3D auditorium seat schema, and deterministic
initial showtime seed data.
"""

SEAT_PRICES = {
    "A": ("Regular", 220),
    "B": ("Regular", 220),
    "C": ("Gold", 320),
    "D": ("Gold", 320),
    "E": ("Gold", 320),
    "F": ("Premium", 440),
    "G": ("Premium", 440),
    "H": ("Recliner", 650),
}

VALID_SEAT_IDS = set()
for row_letter in ["A", "B", "C", "D", "E", "F", "G"]:
    for num in range(1, 13):
        VALID_SEAT_IDS.add(f"{row_letter}{num}")
for num in range(1, 9):
    VALID_SEAT_IDS.add(f"H{num}")


def get_seat_category_and_price(seat_id: str):
    if not seat_id or seat_id not in VALID_SEAT_IDS:
        return None
    row = seat_id[0]
    return SEAT_PRICES[row]


DEFAULT_THEATRES = [
    {
        "id": "amb-hyd",
        "name": "Movie Magic Luxe — Jubilee Hills",
        "city": "Hyderabad",
        "screenName": "Audi 1 • IMAX Laser 3D",
        "address": "Road No. 36, Jubilee Hills, Hyderabad",
        "amenities": ["4K Laser Projection", "Dolby Atmos", "VIP Recliners"],
    },
    {
        "id": "inox-hyd",
        "name": "Movie Magic Heritage — Banjara Hills",
        "city": "Hyderabad",
        "screenName": "Audi 2 • Grand CinemaScope",
        "address": "GVK One Mall, Banjara Hills, Hyderabad",
        "amenities": ["Dolby Atmos", "Heated Recliners", "Gourmet Lounge"],
    },
    {
        "id": "orion-blr",
        "name": "Movie Magic Royale — Indiranagar",
        "city": "Bengaluru",
        "screenName": "Audi 1 • Signature 3D",
        "address": "100 Feet Road, Indiranagar, Bengaluru",
        "amenities": ["Dual 4K Laser", "Atmos 64-Ch", "Valet Parking"],
    },
    {
        "id": "palladium-bom",
        "name": "Movie Magic Maison — Lower Parel",
        "city": "Mumbai",
        "screenName": "Grand Lumière Hall",
        "address": "High Street Phoenix, Lower Parel, Mumbai",
        "amenities": ["Art-Deco Acoustics", "Barco Laser", "Butler Service"],
    },
    {
        "id": "sathyam-maa",
        "name": "Movie Magic Pavilion — Royapettah",
        "city": "Chennai",
        "screenName": "Audi 1 • Pure Cinema 3D",
        "address": "Thiru Vi Ka Road, Royapettah, Chennai",
        "amenities": ["Dolby Atmos", "Acoustic Timber Walls"],
    },
    {
        "id": "chanakya-del",
        "name": "Movie Magic Imperial — Chanakyapuri",
        "city": "Delhi",
        "screenName": "Royal Auditorium 1",
        "address": "Yashwant Place, Chanakyapuri, New Delhi",
        "amenities": ["4K Laser", "Luxury Lounge", "Dolby Atmos"],
    },
]

DEFAULT_MOVIES = [
    {
        "id": "solaris-echo",
        "title": "Solaris Echo",
        "tagline": "Beyond the event horizon, memory is the only signal.",
        "description": "When an orbital observatory detects an impossible acoustic echo from Jupiter’s frozen moon, mission commander Elena Vance leads a deep-space crew into uncharted gravitational silence.",
        "genre": "Sci-Fi Thriller",
        "duration": "2h 28m",
        "language": "English",
        "rating": "8.9",
        "certificate": "UA 13+",
        "status": "now_showing",
        "featured": True,
        "palette": ["#1D2738", "#C5A46D", "#702D3B"],
        "posterGradient": "linear-gradient(155deg, #1b2232 0%, #3d222c 52%, #141519 100%)",
        "director": "Arjun Krishnamurthy",
        "cast": ["Clara Lindqvist", "Dev Patel", "Kenji Takahashi"],
        "screenVisualTheme": {
            "primary": "#C5A46D",
            "secondary": "#3E74B8",
            "accent": "#702D3B",
            "sceneLabel": "ACT II • ORBITAL DESCENT",
        },
    },
    {
        "id": "crimson-symphony",
        "title": "The Crimson Symphony",
        "tagline": "Every note carries an alibi.",
        "description": "Set inside Vienna’s grandest opera house in 1928, a celebrated conductor unravels a decades-old disappearance coded directly into an unfinished cello concerto.",
        "genre": "Mystery Drama",
        "duration": "2h 14m",
        "language": "English / Hindi",
        "rating": "8.6",
        "certificate": "UA 16+",
        "status": "now_showing",
        "featured": True,
        "palette": ["#702D3B", "#C5A46D", "#191A1D"],
        "posterGradient": "linear-gradient(155deg, #4b1d27 0%, #24191e 58%, #141518 100%)",
        "director": "Meera Nair",
        "cast": ["Vikramaditya Rao", "Helena Novak", "Rohan Kapoor"],
        "screenVisualTheme": {
            "primary": "#702D3B",
            "secondary": "#C5A46D",
            "accent": "#F5F0E8",
            "sceneLabel": "OVERTURE • VIENNA OPERA",
        },
    },
    {
        "id": "monsoon-courier",
        "title": "Monsoon Courier",
        "tagline": "Forty-eight hours across the Western Ghats.",
        "description": "A high-stakes nocturnal heist thriller following a retired rally driver coerced into delivering an encrypted diplomatic satchel before the coastal rail bridges flood.",
        "genre": "Action",
        "duration": "2h 09m",
        "language": "Hindi / Telugu",
        "rating": "8.4",
        "certificate": "UA 13+",
        "status": "now_showing",
        "featured": True,
        "palette": ["#243330", "#C5A46D", "#191A1D"],
        "posterGradient": "linear-gradient(155deg, #1d2e29 0%, #282422 58%, #151618 100%)",
        "director": "Siddharth Varma",
        "cast": ["Aarav Menon", "Tara Deshmukh", "Prakash Raj"],
        "screenVisualTheme": {
            "primary": "#2E8B63",
            "secondary": "#C5A46D",
            "accent": "#F5F0E8",
            "sceneLabel": "CHAPTER 04 • GHAT PASS",
        },
    },
    {
        "id": "velvet-alibi",
        "title": "Velvet Alibi",
        "tagline": "High society never forgets a debt.",
        "description": "A razor-sharp neo-noir comedy-caper following two art restorers who accidentally swap a priceless royal miniature during a charity gala in Mumbai.",
        "genre": "Comedy",
        "duration": "1h 58m",
        "language": "Hindi / English",
        "rating": "8.2",
        "certificate": "U",
        "status": "now_showing",
        "featured": False,
        "palette": ["#3B2B23", "#C5A46D", "#702D3B"],
        "posterGradient": "linear-gradient(155deg, #352721 0%, #2a1d24 58%, #16171a 100%)",
        "director": "Zoya Merchant",
        "cast": ["Kabir Sen", "Ananya Iyer", "Boman Irani"],
        "screenVisualTheme": {
            "primary": "#C5A46D",
            "secondary": "#702D3B",
            "accent": "#F5F0E8",
            "sceneLabel": "THE GALA • MIDNIGHT EXCHANGE",
        },
    },
    {
        "id": "glass-horizon",
        "title": "The Glass Horizon",
        "tagline": "Architecture of a vanishing coastline.",
        "description": "An intimate architectural drama chronicling three generations of lighthouse engineers defending an island sanctuary against rising tides and modern ambition.",
        "genre": "Drama",
        "duration": "2h 18m",
        "language": "English / Tamil",
        "rating": "8.7",
        "certificate": "U",
        "status": "now_showing",
        "featured": False,
        "palette": ["#222D38", "#85817C", "#C5A46D"],
        "posterGradient": "linear-gradient(155deg, #1f2b36 0%, #2a2826 58%, #151619 100%)",
        "director": "Karthik Subramanian",
        "cast": ["Nandita Das", "Liam Byrne", "Surya Prakash"],
        "screenVisualTheme": {
            "primary": "#3E74B8",
            "secondary": "#C5A46D",
            "accent": "#F5F0E8",
            "sceneLabel": "DAWN BEACON • REEL 3",
        },
    },
    {
        "id": "obsidian-crown",
        "title": "Obsidian Crown",
        "tagline": "Empires fall when the forge goes cold.",
        "description": "An upcoming historical epic shot natively for 3D CinemaScope, charting the rise of a Deccan metallurgist whose Damascus steel changed medieval trade routes.",
        "genre": "Action",
        "duration": "2h 42m",
        "language": "Telugu / Hindi / English",
        "rating": "Coming Soon",
        "certificate": "UA 16+",
        "status": "upcoming",
        "releaseDate": "January 24, 2027",
        "featured": False,
        "palette": ["#3A2322", "#C5A46D", "#191A1D"],
        "posterGradient": "linear-gradient(155deg, #3d2220 0%, #241c1a 58%, #141518 100%)",
        "director": "Rajamouli Dev",
        "cast": ["Rana Varma", "Aditi Rao", "Vikram Seth"],
        "screenVisualTheme": {
            "primary": "#C5A46D",
            "secondary": "#702D3B",
            "accent": "#F5F0E8",
            "sceneLabel": "TEASER • THE ROYAL FORGE",
        },
    },
    {
        "id": "nocturne-2099",
        "title": "Nocturne in 2099",
        "tagline": "A quiet jazz club at the edge of a synthetic city.",
        "description": "An upcoming atmospheric neo-noir following a sound archivist restoring lost analog vinyl masters inside a rain-swept vertical metropolis.",
        "genre": "Sci-Fi Thriller",
        "duration": "2h 12m",
        "language": "English",
        "rating": "Coming Soon",
        "certificate": "UA 13+",
        "status": "upcoming",
        "releaseDate": "February 12, 2027",
        "featured": False,
        "palette": ["#1E2533", "#702D3B", "#C5A46D"],
        "posterGradient": "linear-gradient(155deg, #1d2433 0%, #341d29 58%, #141519 100%)",
        "director": "Nikhil Advani",
        "cast": ["Ishaan Khatter", "Sofia Laurent"],
        "screenVisualTheme": {
            "primary": "#3E74B8",
            "secondary": "#702D3B",
            "accent": "#C5A46D",
            "sceneLabel": "PREMIERE PREVIEW",
        },
    },
]


def get_initial_booked_seats(movie_id: str, theatre_id: str, date: str, time: str):
    seed_str = f"{movie_id}-{theatre_id}-{date}-{time}"
    h = 0
    for ch in seed_str:
        h = (h * 31 + ord(ch)) % 100000

    chosen = {"B6", "B7", "D5", "D6", "E6", "E7", "F8", "G5", "H4"}
    extra_pool = ["A5", "C4", "C7", "C8", "D8", "E5", "E8", "F5", "F6", "G6", "G7", "H5"]

    for idx, seat in enumerate(extra_pool):
        if (h + idx * 17) % 3 == 0:
            chosen.add(seat)

    if time == "06:00 PM":
        chosen.discard("E7")
        chosen.discard("F7")
        chosen.discard("F6")

    return sorted(chosen)
