"""
Portefeuille fictif (« paper trading ») : le bot SMA200 sur le Bitcoin, avec 500 € pour de faux.

À chaque lancement, le bot rattrape tous les jours terminés depuis son dernier passage,
un par un, exactement comme s'il avait tourné chaque soir :
  - le soir, il regarde le prix de clôture et la moyenne des 200 derniers jours ;
  - prix au-dessus de la moyenne -> il achète (s'il n'a pas déjà du Bitcoin) ;
  - prix en dessous -> il vend (s'il en a) ;
  - chaque achat ou vente coûte 0,1 % de frais.

La règle est figée avant de voir les prix futurs : c'est ce qui rend le test honnête.
Tout est noté dans paper/journal.csv et l'état du portefeuille dans paper/portefeuille.json.

Usage : python3 paper_trader.py
"""

import csv
import json
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd

from backtest import COST, SMA_DAYS, download

TICKER = "BTC-EUR"  # prix du Bitcoin en euros
CAPITAL = 500.0  # euros fictifs
DIR = Path(__file__).parent / "paper"
STATE = DIR / "portefeuille.json"
JOURNAL = DIR / "journal.csv"
FIELDS = ["date", "prix", "moyenne_200j", "signal", "action", "euros", "bitcoin",
          "valeur_bot", "valeur_sans_rien_toucher"]


def load_state(first_day: pd.Timestamp, first_price: float) -> dict:
    if STATE.exists():
        return json.loads(STATE.read_text())
    return {
        "debut": first_day.strftime("%Y-%m-%d"),
        "prix_au_debut": first_price,
        "capital_de_depart": CAPITAL,
        "euros": CAPITAL,
        "bitcoin": 0.0,
        "dernier_jour_traite": None,
    }


def main():
    DIR.mkdir(exist_ok=True)
    prices = download(TICKER)
    today = pd.Timestamp(datetime.now(timezone.utc).date())
    prices = prices[prices.index < today]  # on ne garde que les journées terminées
    sma = prices.rolling(SMA_DAYS).mean()

    state = load_state(prices.index[-1], float(prices.iloc[-1]))
    last = state["dernier_jour_traite"]
    days = prices.index[prices.index > pd.Timestamp(last)] if last else prices.index[-1:]

    new_journal = not JOURNAL.exists()
    with JOURNAL.open("a", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        if new_journal:
            w.writeheader()
        for day in days:
            price, avg = float(prices[day]), float(sma[day])
            signal = "au-dessus" if price > avg else "en dessous"
            action = "rien"
            if signal == "au-dessus" and state["bitcoin"] == 0:
                state["bitcoin"] = state["euros"] * (1 - COST) / price
                state["euros"] = 0.0
                action = "ACHAT"
            elif signal == "en dessous" and state["bitcoin"] > 0:
                state["euros"] = state["bitcoin"] * price * (1 - COST)
                state["bitcoin"] = 0.0
                action = "VENTE"
            value = state["euros"] + state["bitcoin"] * price
            hold = CAPITAL * price / state["prix_au_debut"]
            w.writerow({
                "date": day.strftime("%Y-%m-%d"), "prix": round(price, 2),
                "moyenne_200j": round(avg, 2), "signal": signal, "action": action,
                "euros": round(state["euros"], 2), "bitcoin": round(state["bitcoin"], 6),
                "valeur_bot": round(value, 2), "valeur_sans_rien_toucher": round(hold, 2),
            })
            state["dernier_jour_traite"] = day.strftime("%Y-%m-%d")
            print(f"{day:%d/%m/%Y}  prix {price:>10,.0f} €  moyenne 200j {avg:>10,.0f} €  "
                  f"-> {signal:<10}  action : {action}")

    STATE.write_text(json.dumps(state, indent=2, ensure_ascii=False) + "\n")

    if not len(days):
        print("Rien de nouveau : aucune journée terminée depuis le dernier passage.")
    price = float(prices.iloc[-1])
    value = state["euros"] + state["bitcoin"] * price
    hold = CAPITAL * price / state["prix_au_debut"]
    print(f"\nPortefeuille fictif (départ le {state['debut']} avec {CAPITAL:,.0f} €)")
    print(f"  En poche : {state['euros']:,.2f} €  +  {state['bitcoin']:.6f} BTC")
    print(f"  Valeur du bot              : {value:,.2f} €  ({value / CAPITAL - 1:+.1%})")
    print(f"  Si on n'avait rien touché  : {hold:,.2f} €  ({hold / CAPITAL - 1:+.1%})")


if __name__ == "__main__":
    main()
