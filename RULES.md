# The Second Fix: counting rules

Written before the count, on 2026-12-30. A small trial (`pilot/`) was run before these rules existed and is not part of the count.
Any later change goes to the end of this file with its date and reason. The text above that line stays as it is.

## Question

When a security update for a WordPress plugin or theme did not fully close the hole, how long did it take from that update until the complete one?

## Source

Public registers only: the US register (NVD), the CVE records (MITRE), the public version history of WordPress.org. No website is visited, no hole is tried out, nobody is contacted.
Entries published from 2024-01-01 to 2026-12-30.

## What is a case

- **A**: a later entry says that the fix of an earlier hole, named by its CVE number, was incomplete, insufficient or could be bypassed.
- **B**: one entry says itself that the hole was partly fixed in a named version, and gives the last version still open.
- **C**: an entry says that an earlier fix was incomplete, but names no CVE number and no version of that fix. Counted apart, without days.
- **N**: not a case. Examples: an incomplete list of blocked words that was never a security fix; a new hole in the same plugin; an earlier CVE that is only mentioned or compared; "insufficient" about a missing check, not about a fix; software that is not a WordPress plugin, theme or WordPress itself.

If an entry fits both A and B, it is A. When in doubt between a case and N, it is N.

## Two readings

Two readers mark every candidate without seeing each other's marks. Agreement is reported. Where they differ, a third reading decides and says why. Fewer than 9 of 10 agreeing, after one clarification of these rules, stops the project.

## The clock

- Start: the day on which the version with the failed fix was released.
  - A: the first version after the last open version named in the earlier CVE.
  - B: the version named as the partial fix.
- End: the day on which the first version after the last open version named in the later entry (A) or the same entry (B) was released.
- Days come from the creation date of the version's folder on WordPress.org. If a version has no folder there, the date is "not known" and the case is counted without days. No guess is put in its place.
- If no later version exists, the hole counts as "never closed so far" and has no days.
- Negative results and 0 days are read by hand. If the start and end are the same version, the case leaves the clock and the reason is noted.

## Numbers that will be given

For A and B apart: number of cases, middle value, first and third quarter, longest, share over 90 and over 365 days, 95% range by resampling. The same for 2026 only, for holes open without login, and with each plugin counted once.

## Fair comparison

A hole found late can only show a long gap, and failures of recent fixes are partly not yet found. So A and B are also compared only among first fixes from the same half-year.

## When the story is dropped

1. Fewer than 50 checked cases have both dates.
2. The two readers agree on fewer than 9 of 10.
3. The middle gap of A is under 60 days, or less than three times that of B.
4. The difference between A and B disappears in the fair comparison.
5. Somebody has already published this count for WordPress.

After 3 or 4 alone the table may be kept as data, but no story is told.

## What will always be said with it

- "At least": only failures that somebody noticed and registered are counted. This is not a failure rate.
- No claim that it grew: the registers changed their wording in 2026.
- VigilWP sells repairs of hacked websites and has an interest in the subject.

---

## Changes after the first writing

**2026-12-30, 00:37, before any case was read:**

1. New mark **R** (undone fix): an earlier fix worked and was later removed or lost, for example "a reverted fix of CVE-…" or "a regression of CVE-…, reintroduced in …". That is another kind of failure: the fix was complete for a while. Counted apart, without days, not mixed with A or B. Reason: the first look at the list showed such entries and the rules had no place for them.
2. More search words ("CVE", "partially", "incompletely", "inadequate", "still"), so that fewer cases are missed. The marks are not affected.
3. The release day is the first entry in the history of the version's folder. The date shown on the folder itself is its last change and is not used. Reason: a test showed the difference.

**2026-12-30, 01:08, after the marks, before any day was calculated:**

4. Some B entries contradict themselves: the open range ends one version before the partial fix. A partly fixed version is still open by definition, so the last open version of B is the later of the two. Where an entry names the complete version in words, and that differs from its range, the range counts, because it is the register's formal statement; these cases are listed in `method.md`.
5. The two readings were made by two separate AI readers (Claude), not by two people. That is said wherever the agreement is given.

**2026-12-30, 01:22 (from the computer's clock), after a first calculation and after seven checkers had tried to break it. These changes were made with the first result known, and that is said wherever the result is given:**

6. The times written above are wrong: change 1 to 3 was saved at about 00:36, change 4 and 5 at 00:57, not 01:08. The first table was calculated at 01:00. The stop limits were set after the small trial in `pilot/`, which used some of the same entries. Never call these rules "pre-registered".
7. **Release day.** A version counts as released on the day when the description file of the plugin's main folder (`trunk/readme.txt`) first names it as the stable version. That is what WordPress.org delivers, with or without a folder for the version. The folder's day is only used where the description file names no version, and as a cross-check. Reason: checkers found folders that were made weeks late, too early, or never (six wrong rows of 30).
8. **Groups.** A and B say how a register writes, not who knew what. The result is therefore grouped by what the public could read on the day when the hole was first announced:
   - **S, surfaced later:** the hole was announced as fixed in a version, the complete version was not out yet, and the text of that first day did not say that the fix was partial.
   - **K, known or closed by then:** the first text said it, or the complete version was already out.
   No cause is drawn from the difference between S and K: a failure noticed late has been open for longer by definition. Rules 3 and 4 of "When the story is dropped" were written for a comparison that is no longer made.
9. An entry that calls itself "distinct" from the earlier hole is N, also when it says that the earlier fix left this path open (CVE-2026-121153, CVE-2026-16620).
10. Off the clock, with the reason in `by-hand.json`: cases where two registers contradict each other, where the first fix already stopped the hole in practice, or where first and last version belong to different editions.
11. Words: "first fix" and "complete fix", never "failed". "Complete" means: the version that the register now calls fixed. Nobody here tested whether it is.

**2026-12-30, 01:52 (from the computer's clock), after a second check of every case with days by four checkers, and after a fifth had recalculated everything and attacked the wording. The result was known:**

12. **Release history.** The server's history of the folder `trunk` alone leaves some changes out. The history of the whole plugin is read instead. Where the description file names a version that has no folder, WordPress.org delivers `trunk` itself, so the day of that change counts.
13. **Day of the announcement.** It is the publication day of the CVE record. Before, it was the first line in the change history of the US register, which can come up to ten days later.
14. **The same hole under two numbers.** Some entries say that an earlier fix was partial, but don't name the older entry. All cases in group K were searched for an older entry about the same hole. Where the texts, the versions or the maker's change log show that it is the same hole, the older entry counts as the first announcement (five cases, in `by-hand.json` as `firstSeen`). Four more are possible but not provable, and stay where they were (`note` in the same file); with them, group S would have four more cases, all complete within 43 days.
15. **Group O, no fix yet on the first day.** Rule 8 says "announced as fixed in a version". In a few cases the first fix came out only after the announcement. They don't meet the rule and now have their own group.
16. **First text and first fix must agree.** If the first text calls a version itself still open, that version is not the first fix, even if the register says so later (CVE-2025-1437: 40 days instead of 314).
17. **Off the clock:** cases where the public texts don't make clear which version is the complete one. In the table, all cases without two dates only say "not on WordPress.org" or "no pair of dates". The table doesn't mark which plugins have no complete version.
18. **What is not said any more.** The middle value of group S is not used in a title. No case lies between 110 and 185 days, so two more long cases would move it from 107.5 to 147.5 days. Before this second check it was 168. The count over one year is stable and is given instead. The time from the day when the maker was told about the second hole is given next to it, where a register has a usable day (four cases; in two more, that day is later than the complete version).
19. The checkers named in changes 6 and 12 were also AI programs (Claude), not people. The two readings gave the same mark for 243 of 244 entries. The cases that change 4 wanted to list in `method.md` have a note in `count/by-hand.json` instead. The small trial in `pilot/` is not published here.
