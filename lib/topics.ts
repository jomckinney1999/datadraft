/**
 * Topics: the bank's LeetCode-style categories (LeetCode's are Array, Hash
 * Table, Dynamic Programming…). Ours are the techniques an analyst reaches
 * for, and they cut across languages: a join is a join whether it's SQL's
 * JOIN, pandas' merge, dplyr's left_join or Excel's XLOOKUP.
 *
 * A question's topics are worked out, never typed: from its tags and from
 * its answer key, read in its own language. So a new question files itself,
 * and a topic can't drift from what the key actually does. A question can
 * sit in several. The verifier fails a question with no topic and a topic
 * with fewer than MIN_PER_TOPIC questions.
 *
 * Pure and data-free: the page works topics out on the server and passes
 * ids down, so the bank's list never imports the questions to filter.
 */

export type TopicId =
  | "filtering"
  | "sorting"
  | "aggregation"
  | "joins"
  | "conditional"
  | "subqueries"
  | "window"
  | "ranking"
  | "running"
  | "dates"
  | "strings"
  | "cleaning"
  | "sets"
  | "streaks"
  | "statistics"
  | "reshaping"
  | "hashing"
  | "pointers"
  | "stacks";

export type Topic = { id: TopicId; name: string; blurb: string };

type Lang = "sql" | "python" | "r" | "excel";

type Rule = {
  /** Tags that put a question in the topic, in any language. */
  tags?: RegExp;
  /** What to look for in the answer key, per language. */
  sql?: RegExp;
  python?: RegExp;
  r?: RegExp;
  excel?: RegExp;
  /** Words in the title or ask (streaks are named, not spelled). */
  words?: RegExp;
};

const RULES: (Topic & Rule)[] = [
  {
    id: "filtering",
    name: "Filtering",
    blurb: "Keep only the rows that matter",
    tags: /^(Filtering|Boolean mask|filter|Criteria|loc)$/,
    // Where filtering is the job, not a step before grouping.
    sql: /^(?![\s\S]*\bGROUP\s+BY\b)[\s\S]*\bWHERE\b/i,
    python: /^(?![\s\S]*groupby)[\s\S]*(\.query\(|\.loc\[|\[\s*\w+\[["'][^"']+["']\]\s*(==|!=|>=|<=|>|<))/,
    r: /\bfilter\(/,
    excel: /\bFILTER\(/i,
  },
  {
    id: "sorting",
    name: "Sorting & top N",
    blurb: "Order the rows and keep the leaders",
    tags: /^(Top-N|sort_values|nlargest|slice_max|idxmax|Sorting)$/,
    // A sort plus a cut: ordering only to make the output stable doesn't count.
    sql: /\bORDER\s+BY\b[\s\S]*\bLIMIT\b/i,
    python: /sort_values|nlargest|nsmallest|idxmax|idxmin/,
    r: /\barrange\(|slice_max|slice_min|which\.max|which\.min/,
    excel: /\b(LARGE|SMALL|SORT|SORTBY)\(/i,
  },
  {
    id: "aggregation",
    name: "Aggregation",
    blurb: "Totals, averages and counts by group",
    tags: /^(GROUP BY|SUM|COUNT|AVG|MIN|MAX|COUNT DISTINCT|HAVING|groupby|group_by|summarise|agg|value_counts|Multiple aggregates|SUMIFS|COUNTIFS|AVERAGEIFS|Conditional totals|Conditional aggregation|shape|size|Exploring)$/,
    sql: /\bGROUP\s+BY\b|\b(SUM|COUNT|AVG|MIN|MAX)\s*\(/i,
    python: /groupby|\.(sum|mean|count|size|agg|median|max|min)\(|value_counts/,
    r: /summari[sz]e\(|\bcount\(|group_by|\b(sum|mean|n)\(/,
    excel: /\b(SUM|SUMIFS?|COUNTA?|COUNTIFS?|AVERAGE|AVERAGEIFS?|MAX|MIN|MAXIFS|MINIFS|SUMPRODUCT)\(/i,
  },
  {
    id: "joins",
    name: "Joins & lookups",
    blurb: "Bring two tables together",
    tags: /JOIN|^(merge|left_join|Lookup|XLOOKUP|INDEX|MATCH|Self-join|Anti-join)$/i,
    sql: /\bJOIN\b/i,
    python: /\.merge\(|pd\.merge\(/,
    r: /_join\(/,
    excel: /LOOKUP\(|\bINDEX\(|\bMATCH\(/i,
  },
  {
    id: "conditional",
    name: "Conditional logic",
    blurb: "CASE, IF and buckets",
    tags: /^(CASE|Conditional aggregation|case_when|Binning|pd\.cut|Conditionals)$/,
    sql: /\bCASE\b|\bIIF\(/i,
    python: /np\.where|pd\.cut|\.apply\(|\bif\b.+\belse\b/,
    r: /case_when|if_else|\bifelse\(/,
    excel: /\bIFS?\(|IFERROR\(/i,
  },
  {
    id: "subqueries",
    name: "Subqueries & CTEs",
    blurb: "Queries inside queries, built in steps",
    tags: /^(CTE|Subquery)$/,
    sql: /\bWITH\s+\w+(\s*\([^)]*\))?\s+AS\s*\(|\(\s*SELECT\b/i,
  },
  {
    id: "window",
    name: "Window functions",
    blurb: "A calculation across rows, row by row",
    tags: /^(Window|Window functions|PARTITION BY|Frame|ROW_NUMBER|LAG|LEAD|rolling|transform)$/,
    sql: /\bOVER\s*\(/i,
    python: /\.rolling\(|\.transform\(|\.shift\(|\.cumsum\(|\.cummax\(|\.rank\(|\.diff\(/,
    r: /\blag\(|\blead\(|cumsum\(|cummax\(|row_number\(|min_rank\(|dense_rank\(/,
  },
  {
    id: "ranking",
    name: "Ranking",
    blurb: "Number, rank and pick the best per group",
    tags: /^(ROW_NUMBER|RANK|Ranking|slice_max|nlargest)$/,
    sql: /\b(ROW_NUMBER|RANK|DENSE_RANK|NTILE)\s*\(/i,
    python: /\.rank\(|groupby\([^)]*\)[^\n]*nlargest/,
    r: /min_rank\(|dense_rank\(|row_number\(|slice_max\([^)]*by\s*=/,
    excel: /\bRANK(\.EQ)?\(/i,
  },
  {
    id: "running",
    name: "Running totals & change",
    blurb: "Cumulative sums, week over week, before and after",
    tags: /^(Running total|Running max|LAG|LEAD|cumsum|cummax|lag|Change)$/,
    sql: /\b(LAG|LEAD)\s*\(|\bSUM\s*\([^)]*\)\s*OVER\b/i,
    python: /\.cumsum\(|\.cummax\(|\.shift\(|\.diff\(/,
    r: /cumsum\(|cummax\(|\blag\(|\blead\(/,
  },
  {
    id: "dates",
    name: "Dates & time",
    blurb: "Days, weeks, months and the gaps between",
    tags: /^(Dates|strftime|julianday)$/,
    sql: /strftime\(|julianday\(|\bdate\(/i,
    python: /to_datetime|\.dt\./,
    r: /as\.Date|lubridate|\bdifftime\(/,
    excel: /\b(DATE|YEAR|MONTH|DAY|WEEKDAY|DATEDIF|EOMONTH)\(/i,
  },
  {
    id: "strings",
    name: "Strings & text",
    blurb: "Cut, clean, match and build text",
    tags: /^(Strings|SUBSTR|INSTR|LIKE|str|TRIM|SUBSTITUTE|TEXTJOIN)$/,
    sql: /\b(SUBSTR|INSTR|REPLACE|UPPER|LOWER|TRIM|LTRIM|RTRIM|printf|GROUP_CONCAT|LENGTH)\s*\(|\|\||\bLIKE\b/i,
    python: /\.str\.|\bf["']/,
    r: /sprintf\(|paste0?\(|str_\w+\(/,
    excel: /\b(TRIM|SUBSTITUTE|TEXTJOIN|LEFT|RIGHT|MID|UPPER|LOWER|PROPER|LEN|CONCAT)\(/i,
  },
  {
    id: "cleaning",
    name: "Missing data & cleaning",
    blurb: "NULLs, blanks, duplicates and dirty values",
    tags: /^(NULL|COALESCE|Data quality|Dedup|Blank cells|Missing rows|duplicated|VALUE|TRIM|Integer division)$/,
    // IS NULL finds the gaps; IS NOT NULL is usually a guard before the real work.
    sql: /\bIS\s+NULL\b|COALESCE\(|IFNULL\(|NULLIF\(/i,
    python: /isna\(|isnull\(|fillna\(|dropna\(|notna\(|duplicated\(|drop_duplicates\(/,
    r: /is\.na\(|na\.rm|coalesce\(|\bdistinct\(|replace_na\(/,
    excel: /ISBLANK\(|COUNTBLANK\(|\bVALUE\(|\bTRIM\(/i,
  },
  {
    id: "sets",
    name: "Set logic",
    blurb: "EXISTS, anti-joins, unions and \"never\"",
    tags: /^(Anti-join|EXISTS|NOT EXISTS|UNION ALL|set|CROSS JOIN)$/,
    sql: /\bEXISTS\s*\(|\bUNION\b|\bEXCEPT\b|\bINTERSECT\b|\bNOT\s+IN\s*\(/i,
    python: /\.isin\(|\bset\(/,
    r: /anti_join\(|semi_join\(|%in%/,
  },
  {
    id: "streaks",
    name: "Streaks & gaps",
    blurb: "Runs in a row, and the holes between them",
    tags: /^(Gaps and islands|Missing rows)$/,
    words: /\bstreaks?\b|in a row\b|\bstraight\b/i,
  },
  {
    id: "statistics",
    name: "Statistics",
    blurb: "Spread, percentiles, medians and correlation",
    tags: /^(Percentiles|quantile|std|sd|Median|Variance)$/i,
    sql: /\bNTILE\s*\(|SQRT\s*\(|\bMEDIAN\b|percentile/i,
    python: /\.std\(|\.var\(|\.quantile\(|\.median\(|\.corr\(/,
    r: /\bsd\(|\bvar\(|quantile\(|median\(|\bcor\(/,
    excel: /\b(STDEV(\.[SP])?|VAR(\.[SP])?|PERCENTILE(\.INC)?|QUARTILE(\.INC)?|MEDIAN|MODE(\.SNGL)?|CORREL)\(/i,
  },
  {
    id: "reshaping",
    name: "Pivoting & reshaping",
    blurb: "Rows into columns and back again",
    tags: /^(Pivot|pivot|Reshaping|Multiple grains)$/,
    python: /pivot|\.melt\(|\.unstack\(|crosstab/,
    r: /pivot_wider|pivot_longer|\bspread\(|\bgather\(/,
    excel: /\bTRANSPOSE\(/i,
  },
  // LeetCode's own categories, for the function-graded Python questions
  // (lib/questions-python.ts). Filed by tags only: these keys are plain
  // Python, and the data-frame rules above would misread them.
  {
    id: "hashing",
    name: "Hash maps & counting",
    blurb: "Dicts that count, group and look things up",
    tags: /^(Hash map|Dictionaries|Counting)$/,
  },
  {
    id: "pointers",
    name: "Two pointers & windows",
    blurb: "Walk a list from both ends, or slide along it",
    tags: /^(Two pointers|Sliding window)$/,
  },
  {
    id: "stacks",
    name: "Stacks & queues",
    blurb: "Last in first out, first in first out",
    tags: /^(Stack|Queue)$/,
  },
];

export const TOPICS: Topic[] = RULES.map(({ id, name, blurb }) => ({ id, name, blurb }));

/** The fewest questions a topic may have before the verifier objects. */
export const MIN_PER_TOPIC = 4;

export function isTopic(v: unknown): v is TopicId {
  return typeof v === "string" && RULES.some((r) => r.id === v);
}

/** The topics a question belongs to, in TOPICS order. */
export function topicsOf(q: { lang: Lang; tags: string[]; expected: string; title: string; ask?: string; tests?: unknown[] }): TopicId[] {
  // A function-graded question's key is plain Python, not pandas: it files
  // by its tags and words only.
  const fn = Boolean(q.tests?.length);
  return RULES.filter((rule) => {
    if (rule.tags && q.tags.some((t) => rule.tags!.test(t))) return true;
    const key = fn ? undefined : rule[q.lang];
    if (key && key.test(q.expected)) return true;
    if (rule.words && rule.words.test(`${q.title} ${q.ask ?? ""}`)) return true;
    return false;
  }).map((r) => r.id);
}
