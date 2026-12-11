
import requests
from functools import lru_cache

from config import API_URL, REQUEST_TIMEOUT


class CurrencyAPIError(Exception):
    pass


session = requests.Session()

session.headers.update({
    "User-Agent": "CurrencyFlow/2.0",
    "Accept": "application/json"
})


def request_api(endpoint, params=None):
    try:
        response = session.get(
            f"{API_URL}/{endpoint}",
            params=params,
            timeout=REQUEST_TIMEOUT
        )

        response.raise_for_status()
        return response.json()

    except requests.Timeout:
        raise CurrencyAPIError(
            "A API demorou demais para responder."
        )

    except requests.ConnectionError:
        raise CurrencyAPIError(
            "Não foi possível conectar à internet."
        )

    except requests.HTTPError:
        raise CurrencyAPIError(
            "O serviço de cotações retornou um erro."
        )

    except ValueError:
        raise CurrencyAPIError(
            "A API retornou dados inválidos."
        )


@lru_cache(maxsize=1)
def get_currencies():
    data = request_api("currencies")

    currencies = {}

    for item in data:
        code = item.get("iso_code")
        name = item.get("name")

        if code and name:
            currencies[code] = name

    return currencies


def get_rate(base, target):
    if base == target:
        return 1.0, None

    data = request_api(
        "rates",
        {
            "base": base,
            "quotes": target
        }
    )

    if not data:
        raise CurrencyAPIError(
            "Não existe cotação disponível para esse par."
        )

    return float(data[0]["rate"]), data[0]["date"]


def get_rates_history(base, target, start, end):
    if base == target:
        return [
            {"date": start, "rate": 1.0},
            {"date": end, "rate": 1.0}
        ]

    data = request_api(
        "rates",
        {
            "base": base,
            "quotes": target,
            "from": start,
            "to": end
        }
    )

    return [
        {
            "date": item["date"],
            "rate": float(item["rate"])
        }
        for item in data
    ]
