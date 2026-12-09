"""
Проверка собственной нейросети AI Sana (train_chance_model.py) на реальном
открытом датасете, а не только на синтетических данных.

Датасет: "Graduate Admissions" (Mohan S Acharya, Kaggle), 500 реальных заявок
на магистратуру: GRE, TOEFL, University Rating, SOP, LOR, CGPA, Research ->
Chance of Admit (0-1). Локальная копия: ml/data/graduate_admission_v1_1.csv.

ВАЖНО, почему это не прямое переобучение продакшен-модели: у этого датасета
нет понятия "страна"/"требования конкретного вуза" - только профиль студента
и итоговый шанс. Поэтому нельзя напрямую прогнать его через chance-model.ts
(там 10 признаков, 6 из которых - характеристики страны). Вместо этого здесь
проверяется более узкий, но честный вопрос: двух сопоставимых по смыслу
входов нашей модели (GPA и уровень английского) достаточно, чтобы объяснять
большую часть реальной вариации шанса поступления? Если да - это независимое
подтверждение того, что веса 0.4/0.35 (GPA/IELTS) в основе и собственная сеть
учат правильную зависимость, а не что-то случайное.

Перевод шкал в сопоставимые с нашим профилем:
  - CGPA (0-10) -> GPA (0-4):           gpa4 = cgpa / 10 * 4
  - TOEFL iBT (0-120) -> IELTS (0-9):   по официальной таблице соответствия
    ETS/British Council (кусочно-линейная интерполяция по порогам шкалы).

Запуск:  python validate_against_real_data.py
"""
import csv
import json
import os

import numpy as np
from sklearn.linear_model import LinearRegression, LogisticRegression
from sklearn.metrics import r2_score, roc_auc_score

HERE = os.path.dirname(os.path.abspath(__file__))
CSV_PATH = os.path.join(HERE, "data", "graduate_admission_v1_1.csv")

# Официальная таблица соответствия TOEFL iBT -> IELTS (ETS / British Council,
# нижняя граница каждого диапазона TOEFL -> соответствующий балл IELTS).
TOEFL_TO_IELTS = [
    (118, 9.0), (115, 8.5), (110, 8.0), (102, 7.5), (94, 7.0),
    (79, 6.5), (60, 6.0), (46, 5.5), (35, 5.0), (32, 4.5), (0, 4.0),
]


def toefl_to_ielts(toefl: float) -> float:
    for threshold, ielts in TOEFL_TO_IELTS:
        if toefl >= threshold:
            return ielts
    return 4.0


def load_dataset():
    gpa, ielts, chance = [], [], []
    with open(CSV_PATH, newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            cgpa = float(row["CGPA"])
            toefl = float(row["TOEFL Score"])
            gpa.append(cgpa / 10.0 * 4.0)
            ielts.append(toefl_to_ielts(toefl))
            chance.append(float(row["Chance of Admit "]))
    return np.array(gpa), np.array(ielts), np.array(chance)


def main():
    gpa, ielts, chance = load_dataset()
    n = len(chance)
    X = np.column_stack([gpa / 4.0, ielts / 9.0])  # те же масштабы, что в нашей модели

    corr_gpa = float(np.corrcoef(gpa, chance)[0, 1])
    corr_ielts = float(np.corrcoef(ielts, chance)[0, 1])

    # Регрессия на двух признаках -> сколько вариации объясняют именно они
    reg = LinearRegression().fit(X, chance)
    r2 = float(r2_score(chance, reg.predict(X)))

    # Та же пара признаков в задаче бинарной классификации (типичный порог
    # "проходной" заявки в разборах этого датасета - 0.72)
    y_bin = (chance >= 0.72).astype(int)
    clf = LogisticRegression().fit(X, y_bin)
    auc = float(roc_auc_score(y_bin, clf.predict_proba(X)[:, 1]))

    # Веса старой сайтовой формулы (GPA 0.4 / IELTS 0.35) против веса, который
    # сама логрегрессия выучила на реальных данных - сопоставимое соотношение?
    w_gpa, w_ielts = reg.coef_
    result = {
        "dataset": {"rows": n, "source": "Kaggle Graduate Admissions (Mohan S Acharya)"},
        "correlation_with_chance_of_admit": {
            "gpa": round(corr_gpa, 3),
            "ielts_from_toefl": round(corr_ielts, 3),
        },
        "two_feature_linear_regression": {
            "r2": round(r2, 3),
            "weight_gpa": round(float(w_gpa), 3),
            "weight_ielts": round(float(w_ielts), 3),
            "weight_ratio_gpa_to_ielts": round(float(w_gpa / w_ielts), 3),
        },
        "two_feature_classification_auc_at_0.72_threshold": round(auc, 3),
        "site_formula_weight_ratio_gpa_to_ielts": round(0.4 / 0.35, 3),
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))
    with open(os.path.join(HERE, "real_data_validation.json"), "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=2)


if __name__ == "__main__":
    main()
