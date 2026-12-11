
from flask import Flask, render_template, request, jsonify
from datetime import date, timedelta

from config import (
    DEFAULT_BASE,
    DEFAULT_TARGET,
    HISTORY_LIMIT
)

from currency_api import (
    get_currencies,
    get_rates_history,
    CurrencyAPIError
)

from database import (
    initialize_database,
    save_conversion,
    get_conversions,
    get_conversion_count
)

from services.converter import (
    convert_currency,
    ConversionError
)


app = Flask(__name__)

initialize_database()


def error_response(message, status=400):
    return jsonify({
        "success": False,
        "error": message
    }), status


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/currencies")
def currencies():

    try:
        data = get_currencies()

        return jsonify({
            "success": True,
            "currencies": data
        })

    except CurrencyAPIError as error:
        return error_response(str(error), 502)


@app.route("/api/convert", methods=["POST"])
def convert():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return error_response("Dados inválidos.")

    try:
        result = convert_currency(
            data.get("amount"),
            data.get("base", DEFAULT_BASE),
            data.get("target", DEFAULT_TARGET)
        )

        save_conversion(result)

        return jsonify({
            "success": True,
            "data": result
        })

    except ConversionError as error:
        return error_response(str(error))


@app.route("/api/history")
def history():

    search = request.args.get("search", "").strip()[:20]

    try:
        records = get_conversions(
            search=search,
            limit=HISTORY_LIMIT
        )

        return jsonify({
            "success": True,
            "total": get_conversion_count(),
            "records": records
        })

    except Exception:
        app.logger.exception("Erro ao consultar histórico")
        return error_response(
            "Não foi possível carregar o histórico.", 500
        )


@app.route("/api/chart")
def chart():

    base = request.args.get("base", DEFAULT_BASE).upper()
    target = request.args.get("target", DEFAULT_TARGET).upper()

    period = request.args.get("period", "30")

    periods = {
        "7": 7,
        "30": 30,
        "90": 90
    }

    if period not in periods:
        return error_response("Período inválido.")

    try:
        currencies = get_currencies()

        if base not in currencies or target not in currencies:
            return error_response("Moeda inválida.")

        end = date.today()
        start = end - timedelta(days=periods[period])

        records = get_rates_history(
            base,
            target,
            start.isoformat(),
            end.isoformat()
        )

        return jsonify({
            "success": True,
            "base": base,
            "target": target,
            "period": period,
            "records": records
        })

    except CurrencyAPIError as error:
        return error_response(str(error), 502)


@app.route("/api/stats")
def stats():

    try:
        return jsonify({
            "success": True,
            "total_conversions": get_conversion_count()
        })

    except Exception:
        app.logger.exception("Erro nas estatísticas")
        return error_response("Erro ao carregar estatísticas.", 500)


@app.errorhandler(404)
def not_found(error):
    return error_response("Página ou recurso não encontrado.", 404)


@app.errorhandler(500)
def server_error(error):
    return error_response("Erro interno do servidor.", 500)


if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )
