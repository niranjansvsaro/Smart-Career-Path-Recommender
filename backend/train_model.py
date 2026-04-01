"""Train career classifier; saves model.pkl and vectorizer.pkl."""
import os
import pickle

import pandas as pd
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score

CSV_PATH = os.path.join(os.path.dirname(__file__), "career_data.csv")


def main():
    if not os.path.isfile(CSV_PATH):
        raise FileNotFoundError(
            f"Missing {CSV_PATH}. Run: python generate_dataset.py from backend/"
        )

    df = pd.read_csv(CSV_PATH)
    df["text"] = (
        df["skills"].fillna("").astype(str)
        + " "
        + df["interests"].fillna("").astype(str)
    )

    vectorizer = CountVectorizer(ngram_range=(1, 2), min_df=1)
    X = vectorizer.fit_transform(df["text"])
    y = df["career"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    model = LogisticRegression(max_iter=2000)
    model.fit(X_train, y_train)
    pred = model.predict(X_test)
    acc = accuracy_score(y_test, pred)
    print(f"Test accuracy: {acc:.3f}")

    base = os.path.dirname(__file__)
    with open(os.path.join(base, "vectorizer.pkl"), "wb") as f:
        pickle.dump(vectorizer, f)
    with open(os.path.join(base, "model.pkl"), "wb") as f:
        pickle.dump(model, f)
    print("Saved vectorizer.pkl and model.pkl")


if __name__ == "__main__":
    main()
