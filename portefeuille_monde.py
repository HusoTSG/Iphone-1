"""
Deuxième portefeuille fictif : 500 € placés dans un ETF Monde (Amundi MSCI World, CW8.PA),
achetés une seule fois au départ puis jamais touchés.

Il sert de point de comparaison « tranquille » face au bot Bitcoin (paper_trader.py).
À chaque lancement, il note la valeur de chaque jour de Bourse terminé depuis le dernier passage.

Usage : python3 portefeuille_monde.py
"""

import csv
import json
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd

from backtest import COST, download

TICKER = "CW8.PA"  # ETF Amundi MSCI World, coté à Paris, en euros
CAPITAL = 500.0  # euros fictifs
DIR = Path(__file__).parent / "paper"
STATE = DIR / "monde_portefeuille.json"
JOURNAL = DIR / "monde_journal.csv"


def main():
    DIR.mkdir(exist_ok=True)
    prices = download(TICKER)
    today = pd.Timestamp(datetime.now(timezone.utc).date())
    prices = prices[prices.index < today]  # journées de Bourse terminées seulement

    if STATE.exists():
        state = json.loads(STATE.read_text())
    else:
        day, price = prices.index[-1], float(prices.iloc[-1])
        parts = CAPITAL * (1 - COST) / price  # on achète une seule fois, frais compris
        state = {"debut": day.strftime("%Y-%m-%d"), "prix_achat": price,
                 "capital_de_depart": CAPITAL, "parts": parts, "dernier_jour_traite": None}
        print(f"Achat le {day:%d/%m/%Y} : {parts:.4f} part(s) à {price:,.2f} €")

    last = state["dernier_jour_traite"]
    days = prices.index[prices.index > pd.Timestamp(last)] if last else prices.index[-1:]

    new_journal = not JOURNAL.exists()
    with JOURNAL.open("a", newline="") as f:
        w = csv.writer(f)
        if new_journal:
            w.writerow(["date", "prix", "valeur"])
        for day in days:
            price = float(prices[day])
            value = state["parts"] * price
            w.writerow([day.strftime("%Y-%m-%d"), round(price, 2), round(value, 2)])
            state["dernier_jour_traite"] = day.strftime("%Y-%m-%d")
            print(f"{day:%d/%m/%Y}  prix {price:>8,.2f} €  -> valeur {value:,.2f} €")

    STATE.write_text(json.dumps(state, indent=2, ensure_ascii=False) + "\n")

    if not len(days):
        print("Rien de nouveau : aucune journée de Bourse terminée depuis le dernier passage.")
    value = state["parts"] * float(prices.iloc[-1])
    print(f"\nETF Monde (départ le {state['debut']} avec {CAPITAL:,.0f} €, jamais touché)")
    print(f"  Valeur : {value:,.2f} €  ({value / CAPITAL - 1:+.1%})")


if __name__ == "__main__":
    main()
