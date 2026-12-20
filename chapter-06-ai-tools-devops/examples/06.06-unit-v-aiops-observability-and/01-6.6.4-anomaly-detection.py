# Prophet: forecast with an uncertainty interval (pip install prophet pandas)
import pandas as pd
from prophet import Prophet
df = pd.DataFrame({'ds': dates, 'y': values})            # ds: datetime, y: metric
m = Prophet(interval_width=0.99, daily_seasonality=True, weekly_seasonality=True)
m.fit(df)
forecast = m.predict(df[['ds']])
anomalies = df[(df.y > forecast.yhat_upper) | (df.y < forecast.yhat_lower)]

# Isolation Forest: several metrics together (pip install scikit-learn)
from sklearn.ensemble import IsolationForest
X = pd.DataFrame({'latency_p95': p95, 'rate_5xx': errors, 'cpu': cpu})
model = IsolationForest(contamination=0.01, random_state=0).fit(X)
labels = model.predict(X)                                # -1 = anomaly
scores = model.score_samples(X)                          # lower = more anomalous
