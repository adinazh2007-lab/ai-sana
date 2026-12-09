"""
Обучение собственной нейросети AI Sana: оценка шанса поступления.

Модель: многослойный перцептрон 10 -> 16 -> 8 -> 1 (tanh, tanh, sigmoid),
написан на numpy, без внешних API и без готовых нейросетевых библиотек.

Вход: профиль студента (GPA, IELTS, бюджет) и характеристики страны
(средние требования университетов, стоимость жизни, стоимость обучения).
Выход: вероятность поступления от 0 до 1.

ВАЖНО: настоящих данных о поступлениях у проекта нет. Датасет синтетический:
абитуриенты генерируются случайно, исход ("приняли / не приняли") выводится
из требований университетов из seed-данных плюс случайный шум. Поэтому метрики
показывают, насколько хорошо сеть выучила эту модель мира, а не точность на
реальных приёмных комиссиях. Когда появятся реальные данные, достаточно
заменить функцию generate() и переобучить.

Запуск:  python train_chance_model.py --out <папка для результатов>
"""
import argparse
import json
import math
import os

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import log_loss, roc_auc_score

# --- Данные стран и университетов (копия server/prisma/seed.ts, демо-данные) ---
# страна: (расходы в месяц USD, [(minGpa, minIelts, обучение USD/год), ...])
COUNTRIES = {
    "south-korea": (900, [(3.3, 6.0, 8000), (3.4, 6.0, 9000), (3.6, 6.5, 7000)]),
    "germany": (850, [(3.3, 6.5, 0), (3.2, 6.0, 0), (3.3, 6.5, 0)]),
    "czechia": (700, [(3.0, 6.0, 4000), (3.0, 6.0, 3500)]),
    "poland": (600, [(3.0, 6.0, 3500), (3.1, 6.0, 3800), (3.0, 5.5, 3000)]),
    "malaysia": (500, [(3.0, 6.0, 4000), (2.8, 5.5, 3200)]),
    "china": (500, [(3.5, 6.5, 5000), (3.3, 6.0, 4500)]),
    "uae": (900, [(3.2, 6.5, 15000), (3.0, 6.0, 10000)]),
    "usa": (2000, [(3.9, 7.0, 57000), (3.8, 7.0, 59000), (3.6, 6.5, 33000),
                   (3.5, 6.5, 34000), (3.0, 6.0, 29000), (3.0, 6.0, 28000)]),
}
SLUGS = list(COUNTRIES)
FEATURES = ["gpa", "ielts", "budget_log", "req_gpa", "req_ielts", "cost",
            "tuition_month", "gap_gpa", "gap_ielts", "afford"]


def country_stats(slug):
    cost, unis = COUNTRIES[slug]
    return {
        "cost": cost,
        "req_gpa": float(np.mean([u[0] for u in unis])),
        "req_ielts": float(np.mean([u[1] for u in unis])),
        "tuition_month": float(np.mean([u[2] for u in unis])) / 12.0,
    }


def features(gpa, ielts, budget, st):
    """Один и тот же набор признаков считается в Python и в TypeScript."""
    return [
        gpa / 4.0,
        ielts / 9.0,
        math.log(budget / 100.0) / math.log(20.0),
        st["req_gpa"] / 4.0,
        st["req_ielts"] / 9.0,
        st["cost"] / 2000.0,
        st["tuition_month"] / 5000.0,
        gpa - st["req_gpa"],
        (ielts - st["req_ielts"]) / 2.0,
        math.tanh((budget - st["cost"] - st["tuition_month"]) / 600.0),
    ]


def sigmoid(z):
    return 1.0 / (1.0 + np.exp(-z))


def generate(n, rng):
    """Синтетические абитуриенты. Возвращает X, y, p_true, индекс страны."""
    X, y, p_true, cidx = [], [], [], []
    stats = {s: country_stats(s) for s in SLUGS}
    for _ in range(n):
        gpa = float(np.clip(round(rng.normal(3.2, 0.5), 1), 1.5, 4.0))
        ielts = float(np.clip(round(rng.normal(6.2, 0.9) * 2) / 2, 3.0, 9.0))
        budget = float(np.clip(round(math.exp(rng.uniform(math.log(100), math.log(2000))) / 50) * 50, 100, 2000))
        ci = int(rng.integers(len(SLUGS)))
        slug = SLUGS[ci]
        cost, unis = COUNTRIES[slug]
        min_gpa, min_ielts, tuition = unis[int(rng.integers(len(unis)))]  # подаётся в один вуз страны
        # скрытый процесс приёма (модель мира, которую сеть не видит)
        # стипендии и скидки покрывают часть обучения, поэтому берём 40% стоимости
        afford = budget - cost - 0.4 * tuition / 12.0
        z = (0.5 + 4.0 * (gpa - min_gpa) + 1.1 * (ielts - min_ielts)
             + 1.6 * math.tanh(afford / 600.0) - 1.2 * (min_gpa - 3.0)
             - (1.5 if ielts < min_ielts - 1.0 else 0.0))
        z_noisy = z + rng.normal(0.0, 0.6)
        p = 1.0 / (1.0 + math.exp(-z_noisy))
        label = 1 if rng.random() < p else 0
        X.append(features(gpa, ielts, budget, stats[slug]))
        y.append(label)
        p_true.append(p)
        cidx.append(ci)
    return np.array(X), np.array(y, dtype=float), np.array(p_true), np.array(cidx)


class MLP:
    def __init__(self, sizes, rng):
        self.W, self.b = [], []
        for a, b in zip(sizes[:-1], sizes[1:]):
            self.W.append(rng.normal(0, math.sqrt(1.0 / a), (a, b)))
            self.b.append(np.zeros(b))

    def forward(self, X, keep=False):
        acts = [X]
        a = X
        for i, (W, b) in enumerate(zip(self.W, self.b)):
            z = a @ W + b
            a = sigmoid(z) if i == len(self.W) - 1 else np.tanh(z)
            acts.append(a)
        return (a[:, 0], acts) if keep else a[:, 0]

    def fit(self, Xtr, ytr, Xva, yva, epochs, lr, batch, wd, rng, log):
        params = self.W + self.b
        m = [np.zeros_like(p) for p in params]
        v = [np.zeros_like(p) for p in params]
        t = 0
        n = len(Xtr)
        for ep in range(1, epochs + 1):
            order = rng.permutation(n)
            for s in range(0, n, batch):
                idx = order[s:s + batch]
                xb, yb = Xtr[idx], ytr[idx]
                p, acts = self.forward(xb, keep=True)
                d = ((p - yb) / len(idx))[:, None]
                gW, gb = [], []
                for layer in range(len(self.W) - 1, -1, -1):
                    a_prev = acts[layer]
                    gW.insert(0, a_prev.T @ d + wd * self.W[layer])
                    gb.insert(0, d.sum(axis=0))
                    if layer > 0:
                        d = (d @ self.W[layer].T) * (1.0 - acts[layer] ** 2)
                grads = gW + gb
                t += 1
                for k, (p_, g) in enumerate(zip(params, grads)):
                    m[k] = 0.9 * m[k] + 0.1 * g
                    v[k] = 0.999 * v[k] + 0.001 * g * g
                    mh = m[k] / (1 - 0.9 ** t)
                    vh = v[k] / (1 - 0.999 ** t)
                    p_ -= lr * mh / (np.sqrt(vh) + 1e-8)
            tr = log_loss(ytr, np.clip(self.forward(Xtr), 1e-6, 1 - 1e-6))
            va = log_loss(yva, np.clip(self.forward(Xva), 1e-6, 1 - 1e-6))
            log.append({"epoch": ep, "train_loss": round(tr, 5), "val_loss": round(va, 5)})


def formula_percent(gpa, ielts, budget, st):
    """Прежняя формула сайта (веса 0.4 / 0.35 / 0.25), для сравнения."""
    r = lambda a, b: 1.0 if b <= 0 else min(max(a / b, 0.0), 1.0)
    score = 0.4 * r(gpa, st["req_gpa"]) + 0.35 * r(ielts, st["req_ielts"]) + 0.25 * r(budget, st["cost"])
    return score


def evaluate(model, X, y, p_true):
    p = model.forward(X)
    return {
        "auc": round(float(roc_auc_score(y, p)), 4),
        "log_loss": round(float(log_loss(y, np.clip(p, 1e-6, 1 - 1e-6))), 4),
        "accuracy": round(float(((p >= 0.5) == (y == 1)).mean()), 4),
        "brier": round(float(((p - y) ** 2).mean()), 4),
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--n", type=int, default=60000)
    ap.add_argument("--epochs", type=int, default=40)
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)

    rng = np.random.default_rng(42)
    X, y, p_true, cidx = generate(args.n, rng)
    n_tr, n_va = int(args.n * 0.7), int(args.n * 0.15)
    Xtr, ytr = X[:n_tr], y[:n_tr]
    Xva, yva = X[n_tr:n_tr + n_va], y[n_tr:n_tr + n_va]
    Xte, yte, pte = X[n_tr + n_va:], y[n_tr + n_va:], p_true[n_tr + n_va:]
    cte = cidx[n_tr + n_va:]

    log = []
    model = MLP([10, 16, 8, 1], np.random.default_rng(7))
    model.fit(Xtr, ytr, Xva, yva, args.epochs, lr=0.01, batch=256, wd=1e-5,
              rng=np.random.default_rng(3), log=log)

    metrics = {"test": evaluate(model, Xte, yte, pte)}
    metrics["dataset"] = {"total": args.n, "train": n_tr, "val": n_va, "test": len(Xte),
                          "positive_rate": round(float(y.mean()), 3)}
    # потолок: идеальный предсказатель, знающий скрытую вероятность
    metrics["oracle_auc"] = round(float(roc_auc_score(yte, pte)), 4)
    # базовые линии
    lr = LogisticRegression(max_iter=2000).fit(Xtr, ytr)
    pl = lr.predict_proba(Xte)[:, 1]
    metrics["logistic_regression"] = {"auc": round(float(roc_auc_score(yte, pl)), 4),
                                      "log_loss": round(float(log_loss(yte, pl)), 4)}
    stats = {s: country_stats(s) for s in SLUGS}
    # старая формула считается по тем же объектам: восстановим gpa/ielts/budget из признаков
    f_scores = []
    for row, ci in zip(Xte, cte):
        gpa = row[0] * 4.0
        ielts = row[1] * 9.0
        budget = 100.0 * math.exp(row[2] * math.log(20.0))
        f_scores.append(formula_percent(gpa, ielts, budget, stats[SLUGS[ci]]))
    metrics["old_formula"] = {"auc": round(float(roc_auc_score(yte, f_scores)), 4)}

    # обобщение на новую страну: учим без США, проверяем на США
    usa = SLUGS.index("usa")
    mask_tr = cidx[:n_tr] != usa
    log2 = []
    m2 = MLP([10, 16, 8, 1], np.random.default_rng(7))
    m2.fit(Xtr[mask_tr], ytr[mask_tr], Xva, yva, args.epochs, lr=0.01, batch=256, wd=1e-5,
           rng=np.random.default_rng(3), log=log2)
    usa_te = cte == usa
    metrics["unseen_country_usa_auc"] = round(float(roc_auc_score(yte[usa_te], m2.forward(Xte[usa_te]))), 4)
    metrics["full_model_usa_auc"] = round(float(roc_auc_score(yte[usa_te], model.forward(Xte[usa_te]))), 4)

    # веса и контрольные примеры для TypeScript
    weights = {
        "layers": [{"W": np.round(W, 5).tolist(), "b": np.round(b, 5).tolist(),
                    "activation": "tanh" if i < len(model.W) - 1 else "sigmoid"}
                   for i, (W, b) in enumerate(zip(model.W, model.b))],
        "features": FEATURES,
    }
    golden = []
    for gpa, ielts, budget, slug in [(3.4, 6.5, 1000, "south-korea"), (3.0, 5.5, 300, "usa"),
                                      (3.9, 7.5, 2000, "germany"), (2.5, 5.0, 500, "poland")]:
        x = np.array([features(gpa, ielts, budget, stats[slug])])
        # веса округлены, поэтому контрольное значение считаем по округлённой сети
        a = x
        for L in weights["layers"]:
            z = a @ np.array(L["W"]) + np.array(L["b"])
            a = 1 / (1 + np.exp(-z)) if L["activation"] == "sigmoid" else np.tanh(z)
        golden.append({"gpa": gpa, "ielts": ielts, "budgetUsd": budget, "country": slug,
                       "probability": round(float(a[0, 0]), 6)})

    out = {"weights": weights, "stats": {s: {k: round(v, 4) for k, v in st.items()} for s, st in stats.items()},
           "metrics": metrics, "history": log, "golden": golden,
           "architecture": "10-16-8-1", "params": int(sum(W.size + b.size for W, b in zip(model.W, model.b)))}
    with open(os.path.join(args.out, "chance_model.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False)
    print(json.dumps({"metrics": metrics, "params": out["params"], "golden": golden}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
