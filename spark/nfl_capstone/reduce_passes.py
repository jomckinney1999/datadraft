# One row per passer per week, from the play-by-play file.
#
# A dashboard that scans every play on open is a batch job sitting in the
# warehouse. This reads the file once and keeps the weekly grain.
# local[*] only. There is no cluster URL, and the spend stays at $0.

import json
from pathlib import Path

from pyspark.sql import SparkSession
from pyspark.sql import functions as F

ROOT = Path(__file__).resolve().parents[2]
PLAYS = ROOT / "public" / "practice" / "plays-2025.json"

spark = SparkSession.builder.master("local[*]").appName("nfl-capstone").getOrCreate()

raw = json.loads(PLAYS.read_text(encoding="utf-8"))
frame = spark.createDataFrame(
    [dict(zip(raw["columns"], row)) for row in raw["rows"]],
)

passes = frame.filter((F.col("play_type") == "pass") & F.col("passer").isNotNull())
weekly = passes.groupBy("passer", "week").agg(
    F.sum("yards_gained").alias("pass_yards"),
    F.count("*").alias("dropbacks"),
)

print(f"plays {frame.count()}")
print(f"pass_plays {passes.count()}")
print(f"passer_weeks {weekly.count()}")
spark.stop()
