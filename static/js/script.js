
"use strict";

const API = "";

const $ = (selector) => document.querySelector(selector);

const elements = {
    amount: $("#amount"),
    base: $("#base"),
    target: $("#target"),
    result: $("#result"),
    convert: $("#convert-btn"),
    swap: $("#swap-btn"),
    message: $("#message"),
    rate: $("#exchange-rate"),
    description: $("#exchange-description"),
    rateDate: $("#rate-date"),
    rateInfo: $("#rate-info"),
    currencyCount: $("#currency-count"),
    conversionCount: $("#conversion-count"),
    lastRate: $("#last-rate"),
    lastPair: $("#last-pair"),
    history: $("#history-table"),
    search: $("#history-search"),
    chart: $("#exchange-chart"),
    chartPeriod: $("#chart-period"),
    chartMessage: $("#chart-message")
};

const state = {
    currencies: {},
    chart: null,
    lastConversion: null,
    searchTimer: null,
    chartController: null
};

const NOMES_MOEDAS = {
    AUD: "Dólar Australiano",
    BGN: "Lev Búlgaro",
    BRL: "Real Brasileiro",
    CAD: "Dólar Canadense",
    CHF: "Franco Suíço",
    CNY: "Yuan Chinês",
    CZK: "Coroa Tcheca",
    DKK: "Coroa Dinamarquesa",
    EUR: "Euro",
    GBP: "Libra Esterlina",
    HKD: "Dólar de Hong Kong",
    HUF: "Florim Húngaro",
    IDR: "Rupia Indonésia",
    ILS: "Novo Shekel Israelense",
    INR: "Rupia Indiana",
    ISK: "Coroa Islandesa",
    JPY: "Iene Japonês",
    KRW: "Won Sul-Coreano",
    MXN: "Peso Mexicano",
    MYR: "Ringgit Malaio",
    NOK: "Coroa Norueguesa",
    NZD: "Dólar Neozelandês",
    PHP: "Peso Filipino",
    PLN: "Zloty Polonês",
    RON: "Leu Romeno",
    SEK: "Coroa Sueca",
    SGD: "Dólar de Singapura",
    THB: "Baht Tailandês",
    TRY: "Lira Turca",
    USD: "Dólar Americano",
    ZAR: "Rand Sul-Africano"
};


// FORMATAÇÃO

function formatMoney(value, currency) {
    return new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency
    }).format(value);
}

function formatNumber(value) {
    return new Intl.NumberFormat("pt-BR", {
        maximumFractionDigits: 6
    }).format(value);
}

function formatDate(value) {
    if (!value) return "--";

    const date = new Date(value + "T12:00:00");

    return date.toLocaleDateString("pt-BR");
}


// COMUNICAÇÃO COM BACKEND

async function apiFetch(url, options = {}) {
    const response = await fetch(API + url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    const data = await response.json();

    if (!response.ok || data.success === false) {
        throw new Error(data.error || "Erro na comunicação.");
    }

    return data;
}


// STATUS

function setMessage(message, type = "success") {
    const colors = {
        success: "#34d399",
        error: "#f87171",
        loading: "#38bdf8"
    };

    const dot = document.createElement("span");
    dot.className = "status-dot";
    dot.style.background = colors[type];

    elements.message.replaceChildren(
        dot,
        document.createTextNode(message)
    );
}


// MOEDAS

async function loadCurrencies() {
    try {
        const data = await apiFetch("/api/currencies");

        state.currencies = data.currencies;

        const entries = Object.entries(state.currencies);

        [elements.base, elements.target].forEach(select => {
            select.replaceChildren();

            entries.forEach(([code, name]) => {
                const option = document.createElement("option");

                option.value = code;
                option.textContent = `${code} — ${NOMES_MOEDAS[code] || name}`;

                select.appendChild(option);
            });
        });

        elements.base.value = "BRL";
        elements.target.value = "USD";

        elements.currencyCount.textContent = entries.length;

        updatePair();

    } catch (error) {
        setMessage(error.message, "error");
        throw error;
    }
}


// PAR DE MOEDAS

function updatePair() {
    elements.description.textContent =
        `${elements.base.value} → ${elements.target.value}`;
}


// CONVERSÃO

async function convert() {
    const amount = Number(elements.amount.value);

    if (!Number.isFinite(amount) || amount <= 0 ||
        amount > 1_000_000_000) {
        setMessage("Digite um valor válido.", "error");
        elements.amount.focus();
        return;
    }

    const button = elements.convert;

    button.disabled = true;
    button.textContent = "Consultando...";

    setMessage("Consultando cotação...", "loading");

    try {
        const data = await apiFetch("/api/convert", {
            method: "POST",
            body: JSON.stringify({
                amount,
                base: elements.base.value,
                target: elements.target.value
            })
        });

        const conversion = data.data;

        state.lastConversion = conversion;

        elements.result.textContent =
            formatMoney(conversion.result, conversion.target);

        elements.rate.textContent =
            formatNumber(conversion.rate);

        elements.description.textContent =
            `1 ${conversion.base} equivale a ${formatNumber(conversion.rate)} ${conversion.target}`;

        elements.rateDate.textContent =
            conversion.date ? formatDate(conversion.date) : "Mesma moeda";

        elements.rateInfo.textContent =
            `${formatMoney(amount, conversion.base)} = ` +
            `${formatMoney(conversion.result, conversion.target)}. ` +
            "Cotação de referência.";

        elements.lastRate.textContent =
            formatNumber(conversion.rate);

        elements.lastPair.textContent =
            `${conversion.base} → ${conversion.target}`;

        updatePair();

        setMessage("Conversão realizada com sucesso!");

        await Promise.all([
            loadHistory(),
            loadStats()
        ]);

        await loadChart();

    } catch (error) {
        setMessage(error.message, "error");

    } finally {
        button.disabled = false;
        button.textContent = "⇄ Converter agora";
    }
}


// INVERTER MOEDAS

function swapCurrencies() {
    const previous = elements.base.value;

    elements.base.value = elements.target.value;
    elements.target.value = previous;

    updatePair();

    convert();
}


// HISTÓRICO

async function loadHistory(search = "") {
    try {
        const params = new URLSearchParams();

        if (search) {
            params.set("search", search);
        }

        const data = await apiFetch(
            `/api/history?${params.toString()}`
        );

        elements.history.replaceChildren();

        if (!data.records.length) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 5;
            cell.className = "empty";
            cell.textContent = "Nenhuma conversão encontrada.";

            row.appendChild(cell);
            elements.history.appendChild(row);

            return;
        }

        data.records.forEach(item => {
            const row = document.createElement("tr");

            const date = new Date(
                item.created_at.replace(" ", "T")
            );

            const values = [
                date.toLocaleString("pt-BR"),
                formatMoney(item.amount, item.base),
                `${item.base} (${NOMES_MOEDAS[item.base] || item.base}) → ${item.target} (${NOMES_MOEDAS[item.target] || item.target})`,
                formatNumber(item.rate),
                formatMoney(item.result, item.target)
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            elements.history.appendChild(row);
        });

    } catch (error) {
        console.error("Histórico:", error);
    }
}


// ESTATÍSTICAS

async function loadStats() {
    try {
        const data = await apiFetch("/api/stats");

        elements.conversionCount.textContent =
            data.total_conversions;

    } catch (error) {
        console.error("Estatísticas:", error);
    }
}


// GRÁFICO

async function loadChart() {
    const base = elements.base.value;
    const target = elements.target.value;
    const period = elements.chartPeriod.value;

    if (state.chartController) {
        state.chartController.abort();
    }

    const controller = new AbortController();
    state.chartController = controller;

    elements.chartMessage.textContent = "Carregando histórico cambial...";

    try {
        const params = new URLSearchParams({
            base,
            target,
            period
        });

        const data = await apiFetch(
            `/api/chart?${params.toString()}`,
            { signal: controller.signal }
        );

        if (state.chartController !== controller) return;

        if (!data.records.length) {
            elements.chartMessage.textContent =
                "Nenhum dado disponível para este período.";
            return;
        }

        const labels = data.records.map(item => formatDate(item.date));
        const values = data.records.map(item => item.rate);

        if (state.chart) {
            state.chart.destroy();
        }

        state.chart = new Chart(elements.chart, {
            type: "line",

            data: {
                labels,

                datasets: [{
                    label: `${base} → ${target}`,
                    data: values,

                    borderColor: "#38bdf8",
                    backgroundColor: "rgba(56,189,248,0.10)",

                    fill: true,
                    tension: 0.35,

                    borderWidth: 2,
                    pointRadius: 2,
                    pointHoverRadius: 6
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                interaction: {
                    intersect: false,
                    mode: "index"
                },

                plugins: {
                    legend: {
                        display: false
                    },

                    tooltip: {
                        backgroundColor: "#18263b",
                        titleColor: "#fff",
                        bodyColor: "#38bdf8",

                        callbacks: {
                            label: context =>
                                ` ${formatNumber(context.parsed.y)} ${target}`
                        }
                    }
                },

                scales: {
                    x: {
                        ticks: {
                            color: "#8da0b9",
                            maxTicksLimit: 8
                        },

                        grid: {
                            display: false
                        }
                    },

                    y: {
                        ticks: {
                            color: "#8da0b9",
                            callback: value => formatNumber(value)
                        },

                        grid: {
                            color: "rgba(255,255,255,0.06)"
                        }
                    }
                }
            }
        });

        elements.chartMessage.textContent =
            `${base} → ${target} | Últimos ${period} dias`;

    } catch (error) {
        if (error.name === "AbortError") return;

        elements.chartMessage.textContent = error.message;
    }
}


// EXPORTAR CSV

async function exportCSV() {
    try {
        const data = await apiFetch("/api/history");
        const records = data.records;

        if (!records.length) {
            alert("Não há registros para exportar.");
            return;
        }

        const headers = [
            "Data",
            "Valor",
            "Origem",
            "Destino",
            "Cotação",
            "Resultado"
        ];

        const rows = records.map(item => [
            item.created_at,
            item.amount,
            item.base,
            item.target,
            item.rate,
            item.result
        ]);

        // Previne fórmulas maliciosas em planilhas.
        function escapeCSV(value) {
            let text = String(value ?? "");

            if (/^[\s]*[=+\-@]/.test(text)) {
                text = "'" + text;
            }

            return `"${text.replace(/"/g, '""')}"`;
        }

        const csv = "\uFEFF" + [headers, ...rows]
            .map(row => row.map(escapeCSV).join(";"))
            .join("\r\n");

        const blob = new Blob([csv], {
            type: "text/csv;charset=utf-8;"
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "conversoes-historico.csv";

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);

    } catch (error) {
        alert(error.message);
    }
}


// PESQUISA COM DEBOUNCE

elements.search.addEventListener("input", () => {
    clearTimeout(state.searchTimer);

    state.searchTimer = setTimeout(() => {
        loadHistory(elements.search.value.trim());
    }, 350);
});


// EVENTOS

elements.convert.addEventListener("click", convert);

elements.swap.addEventListener("click", swapCurrencies);

elements.base.addEventListener("change", () => {
    updatePair();
    loadChart();
});

elements.target.addEventListener("change", () => {
    updatePair();
    loadChart();
});

elements.chartPeriod.addEventListener("change", loadChart);

$("#export-btn").addEventListener("click", exportCSV);

$("#refresh-history").addEventListener("click", () => {
    loadHistory(elements.search.value.trim());
});

elements.amount.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        convert();
    }
});


// THEME TOGGLE

const themeToggle = $("#theme-toggle");

function applyTheme(theme) {
    if (theme === "light") {
        document.body.classList.add("light-theme");
        themeToggle.textContent = "☾";
    } else {
        document.body.classList.remove("light-theme");
        themeToggle.textContent = "☀";
    }
}

applyTheme(localStorage.getItem("theme") || "dark");

themeToggle.addEventListener("click", () => {
    const isLight = document.body.classList.contains("light-theme");
    const next = isLight ? "dark" : "light";
    localStorage.setItem("theme", next);
    applyTheme(next);
});


// LIMPAR HISTÓRICO

$("#clear-history-btn").addEventListener("click", async () => {
    if (!confirm("Tem certeza que deseja limpar todo o histórico?")) {
        return;
    }

    try {
        await apiFetch("/api/history/clear", { method: "DELETE" });
        await Promise.all([loadHistory(), loadStats()]);
    } catch (error) {
        console.error("Erro ao limpar:", error);
    }
});


// INICIALIZAÇÃO

async function initialize() {
    try {
        await loadCurrencies();

        await Promise.all([
            loadHistory(),
            loadStats(),
            loadChart()
        ]);

        setMessage("Pronto para converter!");

    } catch (error) {
        console.error("Inicialização:", error);
    }
}

initialize();
