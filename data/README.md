# Runtime data

The experiment downloads one participant-level CSV file in the browser. Raw participant data is
intentionally ignored by git. Store collected data in access-controlled research storage, not in
the source repository.

Outcome rows include participant and avatar actions, payoffs, the chosen and unchosen avatar IDs,
the chosen avatar's strategy and noise parameter, the active cooperation probability, the random
draw, and the selected dyadic-history state. The unchosen avatar is explicitly marked as not
updated. Schedule fields distinguish source, filler, and probe rounds. Delayed-probe rows identify
the source round, two intervening trials, returning previously unchosen avatar, its comparison
avatar, and whether the returning avatar was selected.

Similarity rows identify both avatars and store the 1–7 rating. The experimenter-mode flag is
attached to every row.
