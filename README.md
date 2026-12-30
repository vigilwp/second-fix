# The Second Fix

Security fixes for WordPress plugins and themes that the public registers call incomplete, and how long it took until the complete one.

**The study:** https://vigilwp.ca/en/wordpress-second-fix/ (in French: https://vigilwp.ca/correctifs-wordpress-incomplets/)

| What we counted | |
|---|---|
| Register entries, published from January 2024 to December 30, 2026, which say that a first fix was incomplete | at least 171 |
| Cases with both dates: the first fix and the complete one | 126 |
| Of these: the first fix was out, the register's first text didn't say that anything was missing, and the complete version came only later | 42 |
| Of these 42: the complete version came more than a year after the first fix | 12 |
| Entries where WordPress.org shows no version after the last open one | 6 |

The other 39 entries have no pair of dates. 27 of them are about software that isn't on WordPress.org, so we could not look there.

The clock measures the days between two versions. It includes the wait until somebody noticed what was still open, and it doesn't show how fast a maker worked. In only four cases does a register give a usable day on which the maker was told about the second hole. There, the complete version came 12 to 27 days later. In two more cases, that day is later than the complete version, so we left them out.

This is a minimum, not a rate. It says nothing about how many fixes fail, whether the problem grows, or whether websites were hacked. "Complete" means what the register says now. Nobody here tried out a hole or visited a website that uses one of these plugins. In a few cases, the public code was read to find the right version.

## What is here

- `data/`: every case with its versions, days and source, as CSV and JSON.
- `RULES.md`: the counting rules, written before the count, but after a small trial that used some of the same entries. The changes made afterwards stand at the end, with the reason. Some of them were made when a first result was already known, and the file says so.
- `count/`: the code and the readings. Each possible entry was read twice, separately, by the same artificial intelligence model (Claude), and disagreements a third time (`readings.json`, `marks.json`). `by-hand.json` holds the decisions about single cases, nearly all with their reason. Addresses set by hand are marked in `slugs.json`. `resolve.mjs`, `confirm.mjs`, `look.mjs` and `settle.mjs` were used to find addresses and days and to put the readings together. You don't need these four to do the count again.

## Do the count again

Node.js 22 or newer, no packages. In `count/`, make a folder `cache` and run, in this order:

```
node collect.mjs   # reads the US register (NVD), about 10 minutes
node clock.mjs     # versions and folders from WordPress.org
node release.mjs   # the day when each version began to be delivered
node history.mjs   # the first public text of each entry, about 20 minutes
node told.mjs      # publication days, and when makers were told
node final.mjs     # puts everything together
node publish.mjs   # writes the result to count/public; compare it with data/
node twins.mjs     # a check only: was the same hole already known under an older number?
```

The programs use our marks and our decisions from this folder. They don't read the entries again, and new entries are not counted. Registers and plugins change, so a later count can differ a little.

The programs ask slowly on purpose. Please don't make them faster.

## Mistakes

If a date or a version is wrong, or if you made one of these plugins and see it differently, open an issue or write to bonjour@vigilwp.ca. We correct it and say so on [our page of corrections](https://vigilwp.ca/en/corrections/).

## Who

[VigilWP](https://vigilwp.ca) is a one-person company in Montreal that repairs hacked WordPress websites. It has an interest in this subject, which is why the rules, the code and the data are public.

## Licence

Data and text: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Code: MIT (see `LICENSE`). The descriptions of the entries come from the [CVE Program](https://www.cve.org/Legal/TermsOfUse) and the US National Vulnerability Database, and our licence doesn't cover them. This product uses the NVD API but is not endorsed or certified by the NVD.
