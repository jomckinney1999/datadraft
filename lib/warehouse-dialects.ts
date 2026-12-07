/**
 * What changes when a query that runs here leaves SQLite.
 *
 * The lessons in sa-leave grade the check you can run on week_results.
 * These notes say what Redshift, Snowflake, and BigQuery call the same idea.
 * No cluster. The SQL does not change.
 */

export const WAREHOUSE_NOTES_PATH = "/sql-interview-questions/warehouse";

export type WarehouseNote = {
  id: string;
  title: string;
  lessonId: string;
  idea: string;
  here: string;
  redshift: string;
  snowflake: string;
  bigquery: string;
};

export const WAREHOUSE_NOTES: WarehouseNote[] = [
  {
    id: "distribution",
    title: "Distribution",
    lessonId: "sa-leave-l1",
    idea: "SQLite keeps the whole table in one file. A warehouse cuts it into slices on different machines. A join is cheap when both sides of the key already sit together.",
    here: "You write the same join. The check you can run is the width of the key: how many different players, against how many different weeks. The narrow column piles up if you split on it.",
    redshift:
      "DISTKEY (player) keeps one player's rows on one slice. A small lookup can be DISTSTYLE ALL, a copy on every slice. EVEN spreads rows and ignores the join.",
    snowflake: "You don't pick a distribution key. Snowflake assigns the micro-partitions. Clustering is the lever, and it's the next note.",
    bigquery: "You don't pick a distribution key. Partitioning and clustering decide what a query is allowed to skip.",
  },
  {
    id: "sort-key",
    title: "Sort key",
    lessonId: "sa-leave-l2",
    idea: "ORDER BY sorts the answer you get back. A sort key sorts the table on disk, so a filter on the leading column can skip the rest.",
    here: "An index is the version you can build in this file. The query you grade is the filter itself: season, then week.",
    redshift:
      "A compound SORTKEY (season, week) skips when the WHERE leads with season. An interleaved sort key is for several columns that are each filtered on their own.",
    snowflake:
      "CLUSTER BY (season, week). Reclustering spends credits, so you cluster a table people filter, not a table you scan once.",
    bigquery:
      "PARTITION BY a date, then CLUSTER BY up to four columns. The partition is what the bill skips. A filter on some other column still reads the partition.",
  },
  {
    id: "copy",
    title: "COPY",
    lessonId: "sa-leave-l3",
    idea: "A warehouse load is a file, not a row you type. The command can finish with no error and still have written nothing, or written the same player-week twice.",
    here: "This page doesn't run COPY. You run the check you'd run after it: the row count against the distinct player-weeks, and a count of blank keys.",
    redshift: "COPY from S3. The file format and the role that can read the bucket are the job. The count after it is still yours.",
    snowflake: "COPY INTO a table FROM a stage. Then the same count.",
    bigquery: "A load job, or LOAD DATA, from Cloud Storage. A query that counts the grain doesn't care which of those ran.",
  },
  {
    id: "workload",
    title: "Workload",
    lessonId: "sa-leave-l4",
    idea: "The dashboard asks for one week, all day. The rebuild reads every season, once. Those are different jobs even when the SQL looks related.",
    here: "Both are cheap, because the table is small and there's one file. The two counts in the lesson are the two jobs.",
    redshift:
      "A queue can let the dashboard go first and hold the rebuild. A sort key on week helps the dashboard. It does not make the rebuild smaller.",
    snowflake:
      "The compute is a warehouse you can suspend. A dashboard can run on a smaller one than the reload. You pay for it while it's awake.",
    bigquery:
      "You pay for bytes scanned. A filter on the partition column is the dashboard's bill. Reading every season is the rebuild's bill.",
  },
];
