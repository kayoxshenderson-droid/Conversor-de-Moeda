
import math

from currency_api import (
    get_rate,
    get_currencies,
    CurrencyAPIError
)

from config import MAX_AMOUNT


class ConversionError(Exception):
    pass


def convert_currency(amount, base, target):

    try:
        amount = float(amount)

    except (TypeError, ValueError):
        raise ConversionError("Valor numérico inválido.")

    if not math.isfinite(amount) or amount <= 0:
        raise ConversionError("O valor precisa ser maior que zero.")

    if amount > MAX_AMOUNT:
        raise ConversionError("O valor ultrapassa o limite permitido.")

    base = str(base).upper().strip()
    target = str(target).upper().strip()

    currencies = get_currencies()

    if base not in currencies:
        raise ConversionError("Moeda de origem inválida.")

    if target not in currencies:
        raise ConversionError("Moeda de destino inválida.")

    try:
        rate, rate_date = get_rate(base, target)

    except CurrencyAPIError as error:
        raise ConversionError(str(error))

    result = round(amount * rate, 8)

    return {
        "amount": amount,
        "base": base,
        "target": target,
        "rate": rate,
        "result": result,
        "date": rate_date
    }
