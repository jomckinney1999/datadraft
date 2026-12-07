/**
 * Core Python, graded by calling a function (2026-12-07, the bank audit's
 * first gap; docs/QUESTION-AUDIT.md). Every other Python question is pandas,
 * graded on what it prints. These are the lists, dicts, sets, loops and
 * edge cases a Python screen opens with: the learner writes a function and
 * lib/fn-tests.ts calls it on each test, shown examples and hidden cases
 * alike (an empty list, a tie, a duplicate).
 *
 * Each key was run in CPython before its prompt was written, and every
 * `expect` is the repr() the key returned, copied by script, never typed.
 * The verifier runs each key in Pyodide on every call and fails a
 * question whose `expect` disagrees, that has no hidden test, or that a
 * known-wrong answer passes.
 */

import type { Question } from "@/lib/questions";

/** Shipped 2026-12-07; joins the Python daily the next day. */
const ADDED = "2026-12-08";

export type PythonArt = "top-scorer" | "longest-gain" | "roster-count" | "one-number" | "completion-pct" | "box-score-name" | "wins-in-a-row" | "standings-scratch" | "cap-pair" | "hot-stretch" | "under-the-cap" | "undo-button" | "rolling-average" | "team-rosters" | "points-by-quarter" | "lead-changes" | "top-n-ties" | "no-repeat" | "until-better" | "injury-windows" | "best-lineup" | "rolling-waivers";

export const PYTHON_QUESTIONS: (Question & { art: PythonArt })[] = [
  {
    id: "fn-top-scorer",
    title: "Top Scorer",
    difficulty: "easy",
    lang: "python",
    tags: ["Dictionaries", "Sorting", "Edge cases"],
    ask: "Return the name with the most points in a dict of player → points; on a tie, the name first in alphabetical order.",
    prompt: "Your league's group chat posts each week's scores as a dict, player name to fantasy points, and someone always asks who topped it. Write the function that answers. A week with no scores yet has no top scorer.",
    returns: "top_scorer(points) → the winning name as a str, the alphabetically first name on a tie, or None for an empty dict.",
    tables: [],
    starter: "def top_scorer(points):\n    ",
    expected: `def top_scorer(points):
    if not points:
        return None
    best = max(points.values())
    return min(name for name, pts in points.items() if pts == best)`,
    tests: [
      { call: "top_scorer({'Kelce': 14.2, 'Hill': 21.5, 'Adams': 9.8})", expect: "'Hill'" },
      { call: "top_scorer({'Allen': 24.0})", expect: "'Allen'" },
      { call: "top_scorer({})", expect: "None", hidden: "an empty scoreboard" },
      { call: "top_scorer({'Walker': 18.5, 'Hall': 18.5, 'Achane': 12.0})", expect: "'Hall'", hidden: "a tie at the top" },
      { call: "top_scorer({'Moss': -1.5, 'Cook': -0.5})", expect: "'Cook'", hidden: "every score negative" },
    ],
    hint: "max() on the values finds the best score. Then pick the names that have it, and take the smallest name.",
    explain: "Finding the best score and then the names that match it is two passes, and that's what makes the tie rule easy: min() over the tied names gives the alphabetical first. max(points, key=points.get) is one pass but keeps whichever tied name came first in the dict, which depends on the order the scores arrived. And check the empty case first: max() of nothing raises ValueError.",
    art: "top-scorer",
    added: ADDED,
  },
  {
    id: "fn-longest-gain",
    title: "Longest Gain",
    difficulty: "easy",
    lang: "python",
    tags: ["MAX", "Loops", "Edge cases"],
    ask: "Return the longest gain in a list of play results in yards, or 0 if no play gained yards.",
    prompt: "A drive comes in as a list of plays, each the yards it gained: negative for a sack or a loss, 0 for an incompletion. The broadcast wants the drive's longest gain. A drive that never moved forward has none, and that should come back as 0, not a loss of yards.",
    returns: "longest_gain(plays) → an int: the largest positive number in plays, or 0 if there isn't one (including an empty list).",
    tables: [],
    starter: "def longest_gain(plays):\n    ",
    expected: `def longest_gain(plays):
    gains = [yards for yards in plays if yards > 0]
    return max(gains) if gains else 0`,
    tests: [
      { call: "longest_gain([4, -2, 17, 0, 9])", expect: "17" },
      { call: "longest_gain([3])", expect: "3" },
      { call: "longest_gain([])", expect: "0", hidden: "a drive with no plays" },
      { call: "longest_gain([-3, -7])", expect: "0", hidden: "no play that gained yards" },
      { call: "longest_gain([12, 12, 5])", expect: "12", hidden: "the longest gain made twice" },
    ],
    hint: "Keep only the plays that gained yards, then take the biggest. Decide what to return when nothing's left.",
    explain: "max(plays) alone gets two cases wrong: an empty drive raises an error, and a drive of only losses returns a negative number, which isn't a gain. Filtering first and returning 0 for nothing covers both. max(gains, default=0) does it in one call.",
    art: "longest-gain",
    added: ADDED,
  },
  {
    id: "fn-roster-count",
    title: "Roster Count",
    difficulty: "easy",
    lang: "python",
    tags: ["Counting", "Dictionaries"],
    ask: "Count how many players play each position in a list of positions, keeping positions in the order they first appear.",
    prompt: "Your draft board exports a roster as a list of positions, one per player. Before the trade deadline you want a quick count of how deep you are at each spot. Return the counts as a dict.",
    returns: "count_positions(roster) → a dict of position → count, keys in the order each position first appears; an empty roster gives {}.",
    tables: [],
    starter: "def count_positions(roster):\n    ",
    expected: `def count_positions(roster):
    counts = {}
    for pos in roster:
        counts[pos] = counts.get(pos, 0) + 1
    return counts`,
    tests: [
      { call: "count_positions(['QB', 'RB', 'WR', 'RB', 'WR', 'WR', 'TE'])", expect: "{'QB': 1, 'RB': 2, 'WR': 3, 'TE': 1}" },
      { call: "count_positions(['K'])", expect: "{'K': 1}" },
      { call: "count_positions([])", expect: "{}", hidden: "an empty roster" },
      { call: "count_positions(['WR', 'QB', 'WR'])", expect: "{'WR': 2, 'QB': 1}", hidden: "the order positions first appear" },
    ],
    hint: "Start with an empty dict. For each position, add one to its count, starting from 0 the first time you see it.",
    explain: "counts.get(pos, 0) + 1 is the counting idiom: get returns 0 for a position you haven't seen yet, so there's no special case. Python dicts keep the order keys were inserted, which is why the first-seen order comes for free. collections.Counter(roster) gives the same counts in the same order.",
    art: "roster-count",
    added: ADDED,
  },
  {
    id: "fn-duplicate-numbers",
    title: "Two Players, One Number",
    difficulty: "easy",
    lang: "python",
    tags: ["set", "Edge cases"],
    ask: "Return True if any jersey number appears twice in a list of numbers, and False if they're all different.",
    prompt: "The equipment manager is checking a training-camp roster before the jerseys are ordered. Two players can't share a number. Given the list of numbers, say whether there's a clash.",
    returns: "has_duplicate(numbers) → a bool: True if any number is in the list more than once, False otherwise (an empty list has no clash).",
    tables: [],
    starter: "def has_duplicate(numbers):\n    ",
    expected: `def has_duplicate(numbers):
    seen = set()
    for n in numbers:
        if n in seen:
            return True
        seen.add(n)
    return False`,
    tests: [
      { call: "has_duplicate([12, 87, 13, 87])", expect: "True" },
      { call: "has_duplicate([1, 2, 3])", expect: "False" },
      { call: "has_duplicate([])", expect: "False", hidden: "an empty roster" },
      { call: "has_duplicate([0, 0])", expect: "True", hidden: "two players both wearing 0" },
      { call: "has_duplicate([7])", expect: "False", hidden: "a single player" },
    ],
    hint: "Keep a set of the numbers you've seen. If the next one is already in it, you've found a clash.",
    explain: "Checking membership in a set takes about the same time however big it gets, so this is one pass over the list. Comparing every pair works too but does n² comparisons. The one-liner len(set(numbers)) != len(numbers) is also right; the loop just stops early at the first clash. Note 0 is a real number here: a check like `if n:` would skip it.",
    art: "one-number",
    added: ADDED,
  },
  {
    id: "fn-completion-rate",
    title: "Completion Percentage",
    difficulty: "easy",
    lang: "python",
    tags: ["Conditionals", "Edge cases"],
    ask: "Return a quarterback's completion percentage, rounded to one decimal, and 0.0 when he threw no passes.",
    prompt: "The stat line for a backup quarterback is often 0 of 0. Your stats page divides completions by attempts, and the first time a backup's line came through, the page crashed. Write the function so it can't.",
    returns: "completion_pct(completions, attempts) → a float: completions / attempts × 100, rounded to 1 decimal, or 0.0 when attempts is 0.",
    tables: [],
    starter: "def completion_pct(completions, attempts):\n    ",
    expected: `def completion_pct(completions, attempts):
    if attempts == 0:
        return 0.0
    return round(completions / attempts * 100, 1)`,
    tests: [
      { call: "completion_pct(23, 34)", expect: "67.6" },
      { call: "completion_pct(30, 30)", expect: "100.0" },
      { call: "completion_pct(0, 0)", expect: "0.0", hidden: "no passes thrown" },
      { call: "completion_pct(0, 5)", expect: "0.0", hidden: "no completions" },
      { call: "completion_pct(1, 3)", expect: "33.3", hidden: "a repeating decimal" },
    ],
    hint: "Check for zero attempts before you divide.",
    explain: "Dividing by zero raises ZeroDivisionError, so the guard goes first. Returning 0.0 rather than 0 keeps the type the same in every case, which matters to whatever uses the number next. round(x, 1) rounds to one decimal place; keep it at the end, after the multiplication, or you round a fraction and lose the decimal.",
    art: "completion-pct",
    added: ADDED,
  },
  {
    id: "fn-box-score-name",
    title: "Box Score Name",
    difficulty: "easy",
    lang: "python",
    tags: ["Strings", "Edge cases"],
    ask: "Turn a full name into box-score style: first initial, a dot, then the rest of the name, ignoring extra spaces.",
    prompt: "Play-by-play feeds write names the short way: Jared Goff is J.Goff. You're turning a roster of full names into that style. Some names have extra spaces from the data entry, some have more than two words, and a few players go by one name.",
    returns: "box_name(full_name) → a str: the first letter of the first word, a dot, then the other words joined by single spaces ('Amon-Ra St. Brown' → 'A.St. Brown'). A one-word name comes back as it is; an empty name gives ''.",
    tables: [],
    starter: "def box_name(full_name):\n    ",
    expected: `def box_name(full_name):
    parts = full_name.split()
    if not parts:
        return ""
    if len(parts) == 1:
        return parts[0]
    return parts[0][0] + "." + " ".join(parts[1:])`,
    tests: [
      { call: "box_name('Jared Goff')", expect: "'J.Goff'" },
      { call: "box_name('Amon-Ra St. Brown')", expect: "'A.St. Brown'" },
      { call: "box_name('  Puka   Nacua ')", expect: "'P.Nacua'", hidden: "extra spaces" },
      { call: "box_name('Hollywood')", expect: "'Hollywood'", hidden: "a one-word name" },
      { call: "box_name('')", expect: "''", hidden: "an empty name" },
    ],
    hint: "split() with no argument splits on any run of spaces and drops the empty bits. Then put the pieces back together.",
    explain: "split() without an argument is the key: split(' ') would leave empty strings for every extra space. After that it's indexing, parts[0][0] for the initial, and ' '.join(parts[1:]) for the rest, so a three-word surname keeps its spaces. The two guards (no words, one word) are what the edge cases test.",
    art: "box-score-name",
    added: ADDED,
  },
  {
    id: "fn-win-streak",
    title: "Wins in a Row",
    difficulty: "medium",
    lang: "python",
    tags: ["Loops", "Edge cases"],
    ask: "Return the longest run of consecutive wins in a season's list of results, where 'W' is a win and anything else ends the run.",
    prompt: "The team site wants a line under each season: longest winning streak. Results come in order as 'W', 'L' or 'T'. A tie isn't a win, so it ends a streak.",
    returns: "longest_win_streak(results) → an int: the most 'W's in a row, 0 if there are none.",
    tables: [],
    starter: "def longest_win_streak(results):\n    ",
    expected: `def longest_win_streak(results):
    best = run = 0
    for r in results:
        run = run + 1 if r == "W" else 0
        best = max(best, run)
    return best`,
    tests: [
      { call: "longest_win_streak(['W', 'W', 'L', 'W', 'W', 'W', 'L'])", expect: "3" },
      { call: "longest_win_streak(['L', 'L'])", expect: "0" },
      { call: "longest_win_streak([])", expect: "0", hidden: "an empty season" },
      { call: "longest_win_streak(['W', 'W', 'T', 'W'])", expect: "2", hidden: "a tie in the middle" },
      { call: "longest_win_streak(['L', 'W', 'W', 'W'])", expect: "3", hidden: "a streak that runs to the end" },
    ],
    hint: "Walk the list keeping two numbers: the current run and the best run so far.",
    explain: "Two counters are the whole idea: the current run goes up on a W and back to 0 on anything else, and the best keeps the highest it has seen. Update the best on every step, not only when a run ends, or a streak that lasts to the final game never gets counted.",
    art: "wins-in-a-row",
    added: ADDED,
  },
  {
    id: "fn-standings",
    title: "Standings from Scratch",
    difficulty: "medium",
    lang: "python",
    tags: ["Dictionaries", "Sorting", "Edge cases"],
    ask: "Build the standings from a list of game results: each team's wins, most wins first, alphabetical on a tie.",
    prompt: "Your rec league logs games as (home, away, home_points, away_points). There's no standings page, so you're writing one. A tied game is no win for either side, but both teams still belong in the table.",
    returns: "standings(games) → a list of (team, wins) tuples, every team that played, sorted by wins (most first), then team name A→Z.",
    tables: [],
    starter: "def standings(games):\n    ",
    expected: `def standings(games):
    wins = {}
    for home, away, home_pts, away_pts in games:
        wins.setdefault(home, 0)
        wins.setdefault(away, 0)
        if home_pts > away_pts:
            wins[home] += 1
        elif away_pts > home_pts:
            wins[away] += 1
    return sorted(wins.items(), key=lambda tw: (-tw[1], tw[0]))`,
    tests: [
      { call: "standings([('DET', 'GB', 31, 24), ('GB', 'CHI', 20, 17), ('CHI', 'DET', 10, 27)])", expect: "[('DET', 2), ('GB', 1), ('CHI', 0)]" },
      { call: "standings([('KC', 'BUF', 30, 21)])", expect: "[('KC', 1), ('BUF', 0)]" },
      { call: "standings([])", expect: "[]", hidden: "no games played" },
      { call: "standings([('NYG', 'WAS', 20, 20)])", expect: "[('NYG', 0), ('WAS', 0)]", hidden: "a tied game" },
      { call: "standings([('MIA', 'NE', 24, 17), ('NYJ', 'BUF', 13, 9), ('NE', 'NYJ', 6, 3)])", expect: "[('MIA', 1), ('NE', 1), ('NYJ', 1), ('BUF', 0)]", hidden: "teams level on wins" },
    ],
    hint: "Make sure every team gets an entry, even at 0 wins. Then sort with a key that puts more wins first and breaks ties by name.",
    explain: "setdefault(team, 0) gives each team an entry before deciding who won, which is what keeps winless teams (and both teams in a tie) in the table. The sort key (-wins, name) sorts by wins descending and name ascending in one go: negating a number flips its order. sorted(..., reverse=True) would reverse the names too.",
    art: "standings-scratch",
    added: ADDED,
  },
  {
    id: "fn-cap-pair",
    title: "Salary Cap Pair",
    difficulty: "medium",
    lang: "python",
    tags: ["Hash map", "Edge cases"],
    ask: "Find two different players whose salaries add up exactly to the cap room, as a pair of their list positions.",
    prompt: "You have exactly this much cap room to sign two free agents, and you want to use all of it. Salaries are in a list. If several pairs fit, take the one that completes first as you read the list left to right; if the player that completes it matches more than one earlier player, pair him with the earliest.",
    returns: "cap_pair(salaries, cap) → a tuple (i, j) of list positions with i < j and salaries[i] + salaries[j] == cap, or None if no two different players fit.",
    tables: [],
    starter: "def cap_pair(salaries, cap):\n    ",
    expected: `def cap_pair(salaries, cap):
    seen = {}
    for j, salary in enumerate(salaries):
        need = cap - salary
        if need in seen:
            return (seen[need], j)
        if salary not in seen:
            seen[salary] = j
    return None`,
    tests: [
      { call: "cap_pair([12, 30, 7, 25, 18], 37)", expect: "(1, 2)" },
      { call: "cap_pair([10, 20], 30)", expect: "(0, 1)" },
      { call: "cap_pair([], 50)", expect: "None", hidden: "an empty list" },
      { call: "cap_pair([25], 50)", expect: "None", hidden: "one player whose salary is half the cap" },
      { call: "cap_pair([25, 25], 50)", expect: "(0, 1)", hidden: "two players on the same salary" },
      { call: "cap_pair([5, 40, 10, 35, 45], 45)", expect: "(0, 1)", hidden: "more than one pair that fits" },
      { call: "cap_pair([1, 2, 3], 100)", expect: "None", hidden: "no pair that fits" },
    ],
    hint: "For each salary, you know exactly what partner you need: cap minus it. Remember where you've seen each salary so you can look the partner up instantly.",
    explain: "This is two-sum. Checking every pair is n² work; a dict from salary to its first position makes each lookup instant, so it's one pass. Look the partner up before adding the current salary, so a player can't pair with himself (a $25 player under a $50 cap), and keep the first position you saw for a salary so ties go to the earliest.",
    art: "cap-pair",
    added: ADDED,
  },
  {
    id: "fn-hot-stretch",
    title: "Hot Stretch",
    difficulty: "medium",
    lang: "python",
    tags: ["Sliding window", "Edge cases"],
    ask: "Return the most points a player scored over any k consecutive games, rounded to one decimal, or None with fewer than k games.",
    prompt: "Fantasy playoffs last a few weeks, so managers care about a player's best stretch, not just his best week. Points come in a list, one per game in order. Find the hottest run of k games.",
    returns: "best_stretch(points, k) → a float: the highest sum of k consecutive values, rounded to 1 decimal, or None when there are fewer than k games.",
    tables: [],
    starter: "def best_stretch(points, k):\n    ",
    expected: `def best_stretch(points, k):
    if len(points) < k:
        return None
    window = sum(points[:k])
    best = window
    for i in range(k, len(points)):
        window += points[i] - points[i - k]
        best = max(best, window)
    return round(best, 1)`,
    tests: [
      { call: "best_stretch([12.5, 30.1, 8.0, 22.4, 19.6], 2)", expect: "42.6" },
      { call: "best_stretch([10.0, 20.0, 30.0], 3)", expect: "60.0" },
      { call: "best_stretch([14.2], 3)", expect: "None", hidden: "fewer games than the stretch" },
      { call: "best_stretch([], 1)", expect: "None", hidden: "no games at all" },
      { call: "best_stretch([-2.0, -1.0, -3.0], 2)", expect: "-3.0", hidden: "every score negative" },
      { call: "best_stretch([5.0, 1.0, 1.0, 5.0], 1)", expect: "5.0", hidden: "a stretch of one game" },
    ],
    hint: "Sum the first k games. Then slide along one game at a time: add the game coming in, subtract the one going out.",
    explain: "Summing every window from scratch does k additions per window. Sliding it does two: add the new game, drop the oldest. Start the best at the first window's sum, not at 0, or a stretch of negative games (it happens in leagues that score fumbles) would wrongly come back as 0.",
    art: "hot-stretch",
    added: ADDED,
  },
  {
    id: "fn-under-the-cap",
    title: "Under the Cap",
    difficulty: "medium",
    lang: "python",
    tags: ["Two pointers", "Edge cases"],
    ask: "From salaries sorted low to high, return the largest total of two different players that stays at or under the cap.",
    prompt: "You can sign two players and want to spend as much of your cap room as you can without going over. The salaries are already sorted from cheapest to most expensive.",
    returns: "best_pair_under(salaries, cap) → an int: the biggest salaries[i] + salaries[j] (i ≠ j) that is ≤ cap, or None if no pair fits.",
    tables: [],
    starter: "def best_pair_under(salaries, cap):\n    ",
    expected: `def best_pair_under(salaries, cap):
    lo, hi = 0, len(salaries) - 1
    best = None
    while lo < hi:
        total = salaries[lo] + salaries[hi]
        if total <= cap:
            if best is None or total > best:
                best = total
            lo += 1
        else:
            hi -= 1
    return best`,
    tests: [
      { call: "best_pair_under([5, 12, 18, 25, 31], 40)", expect: "37" },
      { call: "best_pair_under([10, 20, 30], 50)", expect: "50" },
      { call: "best_pair_under([], 40)", expect: "None", hidden: "an empty list" },
      { call: "best_pair_under([15], 40)", expect: "None", hidden: "a single player" },
      { call: "best_pair_under([30, 35], 40)", expect: "None", hidden: "no pair under the cap" },
      { call: "best_pair_under([10, 10, 30], 20)", expect: "20", hidden: "two players on the same salary" },
    ],
    hint: "Put one finger on the cheapest player and one on the most expensive. If the pair fits, the cheap finger can move up; if it doesn't, the expensive finger has to move down.",
    explain: "Because the list is sorted, two pointers rule out a whole row of pairs at each step. If the pair fits, every cheaper partner for the low player would total less, so move the low pointer up. If it's over, the high player is too expensive with anyone left, so move the high pointer down. That's n steps instead of n² pairs. Stop when the pointers meet, so no player pairs with himself.",
    art: "under-the-cap",
    added: ADDED,
  },
  {
    id: "fn-undo-button",
    title: "The Undo Button",
    difficulty: "medium",
    lang: "python",
    tags: ["Stack", "Edge cases"],
    ask: "Total a scorekeeper's log of scoring plays, where each 'UNDO' cancels the most recent play still standing.",
    prompt: "The press-box scorekeeper logs plays as they happen: 'TD' (6), 'FG' (3), 'XP' (1), '2PT' (2) and 'SAFETY' (2). When a play is overturned on review, they log 'UNDO', which cancels the last play that hasn't already been cancelled. An UNDO with nothing left to cancel does nothing.",
    returns: "final_score(log) → an int: the points of the plays still standing at the end.",
    tables: [],
    starter: "def final_score(log):\n    ",
    expected: `def final_score(log):
    value = {"TD": 6, "XP": 1, "2PT": 2, "FG": 3, "SAFETY": 2}
    stack = []
    for event in log:
        if event == "UNDO":
            if stack:
                stack.pop()
        else:
            stack.append(value[event])
    return sum(stack)`,
    tests: [
      { call: "final_score(['TD', 'XP', 'FG', 'UNDO', 'FG'])", expect: "10" },
      { call: "final_score(['SAFETY', '2PT'])", expect: "4" },
      { call: "final_score([])", expect: "0", hidden: "an empty log" },
      { call: "final_score(['UNDO', 'TD'])", expect: "6", hidden: "an undo with nothing to undo" },
      { call: "final_score(['TD', 'XP', 'UNDO', 'UNDO', 'UNDO'])", expect: "0", hidden: "more undos than events" },
    ],
    hint: "Keep the plays that are still standing in a list. A play goes on the end; an UNDO takes the last one off.",
    explain: "A list used as a stack is exactly 'cancel the most recent': append pushes a play, pop removes the newest. Keeping a running total instead doesn't work, because after a second UNDO you'd need to know what the play before last was worth. Check the stack isn't empty before popping, or an early UNDO raises IndexError.",
    art: "undo-button",
    added: ADDED,
  },
  {
    id: "fn-rolling-average",
    title: "Rolling Average",
    difficulty: "medium",
    lang: "python",
    tags: ["Sliding window", "Edge cases"],
    ask: "Return a player's rolling k-game average for every full window of games, each rounded to one decimal.",
    prompt: "A trend chart smooths a player's weekly points with a rolling average: each point on the line is the mean of the last k games. The line starts once there are k games to average.",
    returns: "rolling_avg(points, k) → a list of floats: the mean of each run of k consecutive games, in order, rounded to 1 decimal. Fewer than k games gives [].",
    tables: [],
    starter: "def rolling_avg(points, k):\n    ",
    expected: `def rolling_avg(points, k):
    out = []
    window = 0
    for i, p in enumerate(points):
        window += p
        if i >= k:
            window -= points[i - k]
        if i >= k - 1:
            out.append(round(window / k, 1))
    return out`,
    tests: [
      { call: "rolling_avg([10, 20, 30, 40], 3)", expect: "[20.0, 30.0]" },
      { call: "rolling_avg([15, 9], 1)", expect: "[15.0, 9.0]" },
      { call: "rolling_avg([12, 18], 3)", expect: "[]", hidden: "fewer games than the window" },
      { call: "rolling_avg([], 2)", expect: "[]", hidden: "no games" },
      { call: "rolling_avg([7, 8], 2)", expect: "[7.5]", hidden: "exactly one full window" },
    ],
    hint: "Keep a running sum of the window. Add each new game, drop the one that falls out, and record the average once the window is full.",
    explain: "A window over a list has len(points) − k + 1 positions, so fewer games than k means no positions and an empty list, not an error. Keeping a running sum means each step is one add and one subtract. sum(points[i:i+k]) / k in a list comprehension is also right and easier to read; it just re-adds k numbers each time.",
    art: "rolling-average",
    added: ADDED,
  },
  {
    id: "fn-team-rosters",
    title: "Team Rosters",
    difficulty: "medium",
    lang: "python",
    tags: ["Dictionaries", "Sorting"],
    ask: "Group a list of (player, team) pairs into a dict of team → player names, teams and names both in alphabetical order.",
    prompt: "Your waiver tool has a flat list of (player, team) pairs, and the page wants them grouped under each team. Make it tidy: teams A to Z, and players A to Z within each team.",
    returns: "by_team(players) → a dict of team → list of player names, keys in alphabetical order and each list sorted; an empty list gives {}.",
    tables: [],
    starter: "def by_team(players):\n    ",
    expected: `def by_team(players):
    teams = {}
    for name, team in players:
        teams.setdefault(team, []).append(name)
    return {team: sorted(teams[team]) for team in sorted(teams)}`,
    tests: [
      { call: "by_team([('Kelce', 'KC'), ('Allen', 'BUF'), ('Mahomes', 'KC')])", expect: "{'BUF': ['Allen'], 'KC': ['Kelce', 'Mahomes']}" },
      { call: "by_team([('Henry', 'BAL')])", expect: "{'BAL': ['Henry']}" },
      { call: "by_team([])", expect: "{}", hidden: "no players" },
      { call: "by_team([('Waddle', 'MIA'), ('Hill', 'MIA'), ('Achane', 'MIA')])", expect: "{'MIA': ['Achane', 'Hill', 'Waddle']}", hidden: "a whole list on one team" },
    ],
    hint: "Build the groups first, in any order. Sort at the end: the keys and each list.",
    explain: "setdefault(team, []).append(name) creates a team's list the first time and appends to it after. Grouping and sorting are separate steps, and doing the sort once at the end is simpler than keeping things sorted as you go. Since dicts keep insertion order, building the result from sorted(teams) is what puts the keys A to Z.",
    art: "team-rosters",
    added: ADDED,
  },
  {
    id: "fn-points-by-quarter",
    title: "Points by Quarter",
    difficulty: "medium",
    lang: "python",
    tags: ["Counting", "Edge cases"],
    ask: "Total a game's scoring plays by quarter, with a 0 for every quarter nobody scored and an extra quarter for overtime.",
    prompt: "The scoreboard shows a line score: one total per quarter. Scoring plays come in as (quarter, points). Quarters with no scoring still show a 0, and quarter 5 means overtime, which only appears if someone scored in it.",
    returns: "by_quarter(scores) → a list of ints, one per quarter from 1 to 4, or to the highest quarter in scores if that's past 4.",
    tables: [],
    starter: "def by_quarter(scores):\n    ",
    expected: `def by_quarter(scores):
    quarters = max([4] + [q for q, _ in scores])
    totals = [0] * quarters
    for q, pts in scores:
        totals[q - 1] += pts
    return totals`,
    tests: [
      { call: "by_quarter([(1, 7), (2, 3), (2, 7), (4, 6)])", expect: "[7, 10, 0, 6]" },
      { call: "by_quarter([(3, 2)])", expect: "[0, 0, 2, 0]" },
      { call: "by_quarter([])", expect: "[0, 0, 0, 0]", hidden: "a scoreless game" },
      { call: "by_quarter([(4, 3), (5, 6)])", expect: "[0, 0, 0, 3, 6]", hidden: "a game that went to overtime" },
    ],
    hint: "Make a list of zeros as long as the game, then add each play's points into its quarter's slot. Quarter 1 is index 0.",
    explain: "Starting from a list of zeros is what puts the 0 in a quiet quarter: if you only built entries from the plays, a scoreless quarter would simply be missing. The length is at least 4, or longer when a play happened in overtime. The off-by-one (quarter q lives at index q − 1) is the usual place this goes wrong.",
    art: "points-by-quarter",
    added: ADDED,
  },
  {
    id: "fn-lead-changes",
    title: "Lead Changes",
    difficulty: "medium",
    lang: "python",
    tags: ["Change", "Edge cases"],
    ask: "Count the lead changes in a game, from the running score after each scoring play.",
    prompt: "Broadcasts quote how many times the lead changed hands. You get the running score, (home, away), after every score. A tie means nobody leads; the lead has only changed when a team goes ahead that wasn't the last team to lead.",
    returns: "lead_changes(scores) → an int: how many times the leading team became the other team.",
    tables: [],
    starter: "def lead_changes(scores):\n    ",
    expected: `def lead_changes(scores):
    changes = 0
    leader = None
    for home, away in scores:
        now = "home" if home > away else "away" if away > home else None
        if now and leader and now != leader:
            changes += 1
        if now:
            leader = now
    return changes`,
    tests: [
      { call: "lead_changes([(7, 0), (7, 10), (14, 10), (14, 17)])", expect: "3" },
      { call: "lead_changes([(3, 0), (10, 0)])", expect: "0" },
      { call: "lead_changes([])", expect: "0", hidden: "a scoreless game" },
      { call: "lead_changes([(7, 0), (7, 7), (14, 7)])", expect: "0", hidden: "a tie that the same team breaks" },
      { call: "lead_changes([(7, 0), (7, 7), (7, 10)])", expect: "1", hidden: "a tie the other team breaks" },
    ],
    hint: "Remember who led last. A tie doesn't change that memory; it just means nobody leads right now.",
    explain: "The trap is the tie. If a tie resets 'who led last' to nobody, a team that goes up 7–0, gets tied and goes ahead again would count a change. Keeping the last leader through ties, and counting only when a different team takes the lead, matches how broadcasters count it.",
    art: "lead-changes",
    added: ADDED,
  },
  {
    id: "fn-top-n-ties",
    title: "Top N With Ties",
    difficulty: "medium",
    lang: "python",
    tags: ["Ranking", "Sorting", "Edge cases"],
    ask: "Return the names in the top n by points, including everyone tied with the nth player, best first.",
    prompt: "The league gives a prize to the week's top n scorers, and it doesn't split hairs: anyone tied with the last player in gets one too. Scores are a dict of player → points.",
    returns: "top_n(points, n) → a list of names, highest points first and A→Z on equal points: everyone whose points are at least the nth-best player's. Fewer than n players means all of them.",
    tables: [],
    starter: "def top_n(points, n):\n    ",
    expected: `def top_n(points, n):
    ranked = sorted(points.items(), key=lambda np: (-np[1], np[0]))
    if len(ranked) <= n:
        return [name for name, _ in ranked]
    cutoff = ranked[n - 1][1]
    return [name for name, pts in ranked if pts >= cutoff]`,
    tests: [
      { call: "top_n({'Lamb': 20.1, 'Chase': 25.3, 'Nacua': 18.0, 'Kupp': 12.4}, 2)", expect: "['Chase', 'Lamb']" },
      { call: "top_n({'Henry': 30.0, 'Barkley': 22.0}, 1)", expect: "['Henry']" },
      { call: "top_n({}, 3)", expect: "[]", hidden: "an empty scoreboard" },
      { call: "top_n({'Hall': 15.0, 'Walker': 15.0, 'Mixon': 9.0}, 1)", expect: "['Hall', 'Walker']", hidden: "a tie at the cutoff" },
      { call: "top_n({'Kelce': 12.0}, 5)", expect: "['Kelce']", hidden: "asking for more players than there are" },
    ],
    hint: "Sort by points (highest first), find the score of the nth player, then keep everyone at or above it.",
    explain: "Slicing the sorted list to n is the bug: it cuts through a tie and leaves one of two equal scores out. Using the nth player's score as a cutoff is how SQL's RANK() behaves, which is the usual meaning of 'top n with ties'. Check the length first, or ranked[n − 1] is an IndexError on a short list.",
    art: "top-n-ties",
    added: ADDED,
  },
  {
    id: "fn-fresh-opponents",
    title: "No Repeat Opponents",
    difficulty: "hard",
    lang: "python",
    tags: ["Sliding window", "Hash map", "Edge cases"],
    ask: "Return the length of the longest stretch of consecutive games in a schedule with no opponent faced twice.",
    prompt: "A schedule-maker wants to know the longest run of games in which a team never sees the same opponent twice. You get the season's opponents in order.",
    returns: "longest_fresh_run(opponents) → an int: the length of the longest run of consecutive games with all-different opponents; 0 for an empty schedule.",
    tables: [],
    starter: "def longest_fresh_run(opponents):\n    ",
    expected: `def longest_fresh_run(opponents):
    last = {}
    start = best = 0
    for i, team in enumerate(opponents):
        if team in last and last[team] >= start:
            start = last[team] + 1
        last[team] = i
        best = max(best, i - start + 1)
    return best`,
    tests: [
      { call: "longest_fresh_run(['GB', 'CHI', 'MIN', 'GB', 'DET', 'CHI'])", expect: "4" },
      { call: "longest_fresh_run(['DAL', 'DAL'])", expect: "1" },
      { call: "longest_fresh_run([])", expect: "0", hidden: "an empty schedule" },
      { call: "longest_fresh_run(['NYG', 'PHI', 'WAS', 'DAL'])", expect: "4", hidden: "no repeats at all" },
      { call: "longest_fresh_run(['A', 'B', 'B', 'A'])", expect: "2", hidden: "a repeat from before the current stretch" },
    ],
    hint: "Keep a window [start, i] with no repeats. When an opponent repeats inside the window, move start to just past where it was last seen.",
    explain: "A dict of where each opponent was last seen lets the window jump instead of crawling back one game at a time. The subtle part is the check last[team] >= start: an opponent last seen before the window started isn't a repeat any more, and jumping to it would move the start backwards. That's the hidden 'repeat from before the stretch' test.",
    art: "no-repeat",
    added: ADDED,
  },
  {
    id: "fn-games-until-better",
    title: "Games Until a Better One",
    difficulty: "hard",
    lang: "python",
    tags: ["Stack", "Edge cases"],
    ask: "For each game in a season, return how many games it took until a strictly higher score, or 0 if none came.",
    prompt: "A scouting report asks how long a player had to wait, after each game, for a better one. Scores come in order. An equal score doesn't count as better.",
    returns: "games_until_better(points) → a list of ints the same length as points: for each game, the number of games until a strictly higher score, or 0 if none.",
    tables: [],
    starter: "def games_until_better(points):\n    ",
    expected: `def games_until_better(points):
    wait = [0] * len(points)
    stack = []
    for i, p in enumerate(points):
        while stack and points[stack[-1]] < p:
            j = stack.pop()
            wait[j] = i - j
        stack.append(i)
    return wait`,
    tests: [
      { call: "games_until_better([14, 9, 22, 18, 25])", expect: "[2, 1, 2, 1, 0]" },
      { call: "games_until_better([30, 20, 10])", expect: "[0, 0, 0]" },
      { call: "games_until_better([])", expect: "[]", hidden: "an empty season" },
      { call: "games_until_better([12, 12, 15])", expect: "[2, 1, 0]", hidden: "two equal games in a row" },
      { call: "games_until_better([5, 4, 3, 2, 10])", expect: "[4, 3, 2, 1, 0]", hidden: "a long wait for the next better game" },
    ],
    hint: "Keep a stack of the games still waiting for a better one. Each new game answers every waiting game it beats, starting from the most recent.",
    explain: "Checking every later game for every game is n² comparisons. A stack of games still waiting does it in one pass: the waiting games' scores only ever go down the stack, so a new game pops everything it beats and stops at the first it doesn't. Each game is pushed once and popped at most once. Use < not <=, or an equal game pops a game it didn't beat.",
    art: "until-better",
    added: ADDED,
  },
  {
    id: "fn-injury-windows",
    title: "Injury Windows",
    difficulty: "hard",
    lang: "python",
    tags: ["Sorting", "Stack", "Edge cases"],
    ask: "Merge a player's injury windows, given as (start_week, end_week), into the fewest separate stretches.",
    prompt: "A player's injury history comes as a list of (start_week, end_week) windows, both weeks included, in no particular order. Some overlap, and some run straight into the next (out weeks 2 to 3, then 4 to 6). The report wants each continuous stretch out once.",
    returns: "merge_windows(windows) → a list of (start, end) tuples, sorted by start, where windows that overlap or touch (one starts the week after another ends) are merged.",
    tables: [],
    starter: "def merge_windows(windows):\n    ",
    expected: `def merge_windows(windows):
    merged = []
    for start, end in sorted(windows):
        if merged and start <= merged[-1][1] + 1:
            merged[-1] = (merged[-1][0], max(merged[-1][1], end))
        else:
            merged.append((start, end))
    return merged`,
    tests: [
      { call: "merge_windows([(3, 5), (9, 10), (4, 7)])", expect: "[(3, 7), (9, 10)]" },
      { call: "merge_windows([(1, 2)])", expect: "[(1, 2)]" },
      { call: "merge_windows([])", expect: "[]", hidden: "no injuries" },
      { call: "merge_windows([(2, 3), (4, 6)])", expect: "[(2, 6)]", hidden: "windows that touch but don't overlap" },
      { call: "merge_windows([(8, 9), (1, 12)])", expect: "[(1, 12)]", hidden: "one window inside another" },
      { call: "merge_windows([(10, 11), (1, 2), (5, 6)])", expect: "[(1, 2), (5, 6), (10, 11)]", hidden: "windows out of order" },
    ],
    hint: "Sort by start week. Then each window either extends the last merged stretch or starts a new one.",
    explain: "Sorting first means a window can only merge with the last stretch you built, never one further back. Two details are easy to get wrong: windows touch when the next starts at end + 1, since weeks are whole; and the merged end is the max of the two ends, because a short window inside a long one mustn't shrink it.",
    art: "injury-windows",
    added: ADDED,
  },
  {
    id: "fn-best-lineup",
    title: "Best Lineup",
    difficulty: "hard",
    lang: "python",
    tags: ["Dictionaries", "Sorting", "Edge cases"],
    ask: "Return the most points a roster could have scored with the best legal lineup, rounded to one decimal.",
    prompt: "Best-ball leagues score the lineup you should have started. A lineup is 1 QB, 2 RB, 3 WR, 1 TE and a FLEX, which can be any RB, WR or TE not already starting. Players come as (name, position, points). An empty slot just scores nothing.",
    returns: "best_lineup(players) → a float: the total of the best QB, the best 2 RBs, the best 3 WRs, the best TE and the best remaining RB/WR/TE for the flex, rounded to 1 decimal.",
    tables: [],
    starter: "def best_lineup(players):\n    ",
    expected: `def best_lineup(players):
    slots = {"QB": 1, "RB": 2, "WR": 3, "TE": 1}
    by_pos = {}
    for name, pos, pts in players:
        by_pos.setdefault(pos, []).append(pts)
    total = 0.0
    leftovers = []
    for pos, scores in by_pos.items():
        scores.sort(reverse=True)
        n = slots.get(pos, 0)
        total += sum(scores[:n])
        if pos in ("RB", "WR", "TE"):
            leftovers.extend(scores[n:])
    if leftovers:
        total += max(leftovers)
    return round(total, 1)`,
    tests: [
      { call: "best_lineup([('Allen', 'QB', 24.1), ('Jackson', 'QB', 27.3), ('Henry', 'RB', 18.0), ('Hall', 'RB', 11.2), ('Achane', 'RB', 15.5), ('Chase', 'WR', 22.0), ('Lamb', 'WR', 9.4), ('Nacua', 'WR', 14.1), ('Kupp', 'WR', 16.3), ('Kelce', 'TE', 8.2)])", expect: "132.6" },
      { call: "best_lineup([('Mahomes', 'QB', 19.5)])", expect: "19.5" },
      { call: "best_lineup([])", expect: "0.0", hidden: "an empty roster" },
      { call: "best_lineup([('Hill', 'WR', 10.0), ('Waddle', 'WR', 8.0), ('Kelce', 'TE', 7.0), ('Andrews', 'TE', 12.0)])", expect: "37.0", hidden: "a spare tight end for the flex" },
      { call: "best_lineup([('Allen', 'QB', 20.0), ('Mahomes', 'QB', 30.0)])", expect: "30.0", hidden: "a spare quarterback, who can't play flex" },
    ],
    hint: "Group points by position and sort each group. Fill the fixed slots first; the flex is the best of whatever RBs, WRs and TEs are left.",
    explain: "Filling the fixed slots first and then the flex is safe here: the flex takes the best leftover, and any leftover is worse than the starters at its own position, so no swap could improve it. A spare quarterback is the trap: he isn't flex-eligible, so the leftovers only come from RB, WR and TE. Start the total at 0.0 so an empty roster still returns a float.",
    art: "best-lineup",
    added: ADDED,
  },
  {
    id: "fn-rolling-waivers",
    title: "Rolling Waivers",
    difficulty: "medium",
    lang: "python",
    tags: ["Queue", "Edge cases"],
    ask: "Process waiver claims in order: the highest-priority team that wants each player gets him and drops to the back of the order.",
    prompt: "Your league runs rolling waivers. There's a priority order of teams. Claims are processed one player at a time: of the teams that want him, whoever is highest in the order gets him, then goes to the back of the line. A player nobody wants goes unclaimed.",
    returns: "run_waivers(order, claims) → a list of (player, team) tuples, one per claim in order, with team None when nobody claimed him. claims is a list of (player, [teams that want him]).",
    tables: [],
    starter: "def run_waivers(order, claims):\n    ",
    expected: `def run_waivers(order, claims):
    order = list(order)
    awarded = []
    for player, wanted_by in claims:
        winner = next((team for team in order if team in wanted_by), None)
        if winner is not None:
            order.remove(winner)
            order.append(winner)
        awarded.append((player, winner))
    return awarded`,
    tests: [
      { call: "run_waivers(['Ava', 'Ben', 'Cy'], [('Puka', ['Ben', 'Cy']), ('Bijan', ['Ben', 'Cy'])])", expect: "[('Puka', 'Ben'), ('Bijan', 'Cy')]" },
      { call: "run_waivers(['Ava', 'Ben'], [('Nix', ['Ava'])])", expect: "[('Nix', 'Ava')]" },
      { call: "run_waivers(['Ava', 'Ben'], [])", expect: "[]", hidden: "no claims" },
      { call: "run_waivers(['Ava', 'Ben'], [('Nix', [])])", expect: "[('Nix', None)]", hidden: "a player nobody claims" },
      { call: "run_waivers(['Ava', 'Ben', 'Cy'], [('Puka', ['Ava']), ('Bijan', ['Ava', 'Cy']), ('Nix', ['Ava', 'Cy'])])", expect: "[('Puka', 'Ava'), ('Bijan', 'Cy'), ('Nix', 'Ava')]", hidden: "one team claiming again after it moved to the back" },
    ],
    hint: "Copy the order into a list you can change. For each claim, find the first team in the order that wants the player, then move that team to the end.",
    explain: "The priority order is a queue that changes as you go, so each claim has to see the order left by the claims before it, which is why one team can lose a player it would have won earlier. Copy the order first (list(order)) so the caller's list isn't changed under them. collections.deque is the usual queue, but a list is fine at league size.",
    art: "rolling-waivers",
    added: ADDED,
  },
];
