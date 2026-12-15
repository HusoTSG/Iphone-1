"""
Backtest simple : stratégie de la moyenne mobile 200 jours sur le S&P 500 (ETF SPY).

Règle :
  - Si le prix de clôture est au-dessus de sa moyenne des 200 derniers jours -> on est investi.
  - Sinon -> on vend et on reste en liquidités.
  - La décision prise à la clôture n'est appliquée que le lendemain (pas de triche
    avec une information qu'on n'aurait pas eue).
  - Chaque achat ou vente coûte 0,1 % (frais + slippage).

On compare avec « acheter et ne plus toucher » (buy & hold).
"""

import json
import sys
import urllib.request

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd

TICKER = sys.argv[1] if len(sys.argv) > 1 else "SPY"  # ex. : python3 backtest.py BTC-USD
START = sys.argv[2] if len(sys.argv) > 2 else "2005-01-01"
SMA_DAYS = 200
COST = 0.001  # 0,1 % par transaction
CAPITAL = 10_000


def download(ticker: str) -> pd.Series:
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{ticker}?period1=0&period2=9999999999&interval=1d"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    data = json.load(urllib.request.urlopen(req, timeout=30))["chart"]["result"][0]
    idx = pd.to_datetime(data["timestamp"], unit="s").normalize()
    assert pd.Series(idx).diff().median() <= pd.Timedelta(days=1), "données non journalières"
    adj = data["indicators"]["adjclose"][0]["adjclose"]  # prix ajusté des dividendes
    return pd.Series(adj, index=idx, name=ticker).dropna()


def stats(equity: pd.Series) -> dict:
    years = (equity.index[-1] - equity.index[0]).days / 365.25
    cagr = (equity.iloc[-1] / equity.iloc[0]) ** (1 / years) - 1
    drawdown = (equity / equity.cummax() - 1).min()
    return {"final": equity.iloc[-1], "cagr": cagr, "max_dd": drawdown}


def main():
    prices = download(TICKER)
    sma = prices.rolling(SMA_DAYS).mean()
    prices, sma = prices[START:], sma[START:]

    daily_ret = prices.pct_change().fillna(0)
    signal = (prices > sma).astype(int)
    position = signal.shift(1).fillna(0)  # on agit le lendemain
    trades = position.diff().abs().fillna(position.iloc[0])

    strat_ret = position * daily_ret - trades * COST
    strat = CAPITAL * (1 + strat_ret).cumprod()
    hold = CAPITAL * (1 + daily_ret).cumprod()

    s, h = stats(strat), stats(hold)
    n_trades = int(trades.sum())
    period = f"{prices.index[0]:%d/%m/%Y} -> {prices.index[-1]:%d/%m/%Y}"

    print(f"Période : {period}  |  capital de départ : {CAPITAL:,.0f} $\n")
    print(f"{'':28}{'Stratégie SMA200':>18}{'Buy & hold':>14}")
    print(f"{'Valeur finale':28}{s['final']:>17,.0f}${h['final']:>13,.0f}$")
    print(f"{'Rendement annuel moyen':28}{s['cagr']:>17.1%} {h['cagr']:>13.1%}")
    print(f"{'Pire chute (max drawdown)':28}{s['max_dd']:>17.1%} {h['max_dd']:>13.1%}")
    print(f"{'Nombre de transactions':28}{n_trades:>17} {1:>13}")
    print(f"{'Temps investi':28}{position.mean():>17.0%} {1:>13.0%}")

    fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(11, 8), sharex=True,
                                   gridspec_kw={"height_ratios": [3, 1]})
    ax1.plot(hold, label="Buy & hold", color="#888888")
    ax1.plot(strat, label="Stratégie SMA200", color="#1f6feb")
    ax1.set_yscale("log")
    ax1.set_ylabel("Valeur du portefeuille ($, échelle log)")
    ax1.set_title(f"{TICKER} : stratégie moyenne mobile {SMA_DAYS} jours vs buy & hold")
    ax1.legend()
    ax1.grid(alpha=0.3)

    ax2.fill_between(hold.index, hold / hold.cummax() - 1, color="#888888", alpha=0.5, label="Buy & hold")
    ax2.fill_between(strat.index, strat / strat.cummax() - 1, color="#1f6feb", alpha=0.5, label="SMA200")
    ax2.set_ylabel("Baisse depuis le sommet")
    ax2.yaxis.set_major_formatter(plt.FuncFormatter(lambda v, _: f"{v:.0%}"))
    ax2.legend(loc="lower left")
    ax2.grid(alpha=0.3)

    fig.tight_layout()
    out = f"backtest_{TICKER}.png"
    fig.savefig(out, dpi=150)
    print(f"\nGraphique enregistré : {out}")


if __name__ == "__main__":
    main()
