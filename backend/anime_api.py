# The only file that talks to the anime API (Tenrai, which serves MyAnimeList data).
# If we ever switch providers, this is the file to change.
# Docs: https://api.tenrai.org/documentation
import time

import requests

BASE_URL = "https://api.tenrai.org/v1"
PAGE_SIZE = 25
CACHE_SECONDS = 600
MAX_CACHED_SEARCHES = 200

# The API filters by ID number, not by name.
# Full list: https://api.tenrai.org/v1/genres/anime
GENRE_IDS = {
    "Action": 1,
    "Adventure": 2,
    "Comedy": 4,
    "Horror": 14,
    "Mystery": 7,
    "Romance": 22,
    "Sci-Fi": 24,
    "Sports": 30,
}

# "Vibe" is my own idea, so each one is matched to the closest API genre/theme.
VIBE_IDS = {
    "Dark": 40,       # Psychological
    "Emotional": 8,   # Drama
    "Exciting": 1,    # Action
    "Funny": 4,       # Comedy
}

# The API's "r" means R+ (mild nudity), so our "R" has to be "r17".
RATING_CODES = {"G": "g", "PG": "pg", "PG-13": "pg13", "R": "r17"}


class AnimeApiError(Exception):
    """Raised when the anime API can't give us an answer."""


# Remembers recent searches as {search: (time_saved, result)}, so repeating one is
# instant and doesn't use up our limit of 4 requests/second and 120/minute.
_cache = {}


def search_anime(genre="Any", vibe="Any", ratings=(), page=1):
    """Return one page of matching anime, most popular first.

    Raises ValueError if a filter isn't one we know.
    """
    params = {
        "order_by": "popularity",
        "sort": "asc",
        "sfw": "true",
        "limit": PAGE_SIZE,
        "page": page,
    }

    # A set, so Comedy + Funny (the same ID) is only sent once.
    # When there are two IDs, an anime must have both of them.
    genre_ids = set()
    if genre != "Any":
        genre_ids.add(_look_up(GENRE_IDS, genre, "genre"))
    if vibe != "Any":
        genre_ids.add(_look_up(VIBE_IDS, vibe, "vibe"))
    if genre_ids:
        params["genres"] = ",".join(str(i) for i in sorted(genre_ids))

    # An anime only needs to match one of the ratings.
    if ratings:
        codes = {_look_up(RATING_CODES, rating, "rating") for rating in ratings}
        params["rating"] = ",".join(sorted(codes))

    body = _get("/anime", params)
    return {
        "anime": [_simplify(item) for item in body["data"]],
        "total": body["pagination"]["items"]["total"],
        "hasNextPage": body["pagination"]["has_next_page"],
    }


def _look_up(table, name, kind):
    if name not in table:
        raise ValueError(f"Unknown {kind}: {name}")
    return table[name]


def _get(path, params):
    key = (path, tuple(sorted(params.items())))
    saved = _cache.get(key)
    if saved and time.time() - saved[0] < CACHE_SECONDS:
        return saved[1]

    try:
        response = requests.get(BASE_URL + path, params=params, timeout=10)
        if response.status_code == 429:
            raise AnimeApiError("Too many searches at once. Wait a moment and try again.")
        response.raise_for_status()
        body = response.json()
    except requests.RequestException as error:
        print(f"Anime API request failed: {error}")
        raise AnimeApiError("The anime database isn't responding. Try again shortly.") from error

    if len(_cache) >= MAX_CACHED_SEARCHES:
        _cache.clear()
    _cache[key] = (time.time(), body)
    return body


def _simplify(item):
    """Keep only the fields our site uses, under our own names."""
    return {
        "id": item["mal_id"],
        "title": item["title_english"] or item["title"],
        # "PG-13 - Teens 13 or older" -> "PG-13"
        "rating": (item["rating"] or "Not rated").split(" - ")[0],
        "genres": [genre["name"] for genre in item["genres"]],
        "description": item["synopsis"] or "No description available.",
        "image": item["images"]["jpg"]["image_url"],
        "score": item["score"],
        "episodes": item["episodes"],
        "url": item["url"],
    }
