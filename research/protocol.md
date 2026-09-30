# Protocol: independent cooperation partners

Status: implementation prototype; preregister and obtain ethics approval before data collection.

## Familiarization

Before the game, participants view all eight avatars together with their names. No behavioral
strategy information is shown.

## Trial

1. Two genuinely selectable avatars appear together with Cooperate and Defect buttons.
2. While both avatars remain visible, the participant commits to cooperate or defect.
3. The participant chooses one avatar as the interaction partner.
4. The chosen avatar samples cooperate or defect from its policy and its dyadic history.
5. Both actions and the Prisoner's Dilemma payoffs are shown.
6. The unchosen avatar's action remains hidden and its internal state is unchanged.

Payoffs to participant/avatar are CC = 3/3, CD = 0/5, DC = 5/0, and DD = 1/1.

## Avatar policies

There are eight identities: two avatars in each of Noisy AllC, Noisy AllD, Noisy Tit-for-Tat, and
Noisy Grim Trigger. Within each family, avatars receive error rates .10 and .22.
Strategy assignments are randomized over appearances for every participant.

Tit-for-Tat uses only the participant's most recent action toward that avatar. Grim Trigger uses
only whether the participant has ever defected against that avatar. First encounters begin in the
cooperative state. Histories are never shared between avatars.

## Two-trial delayed probe

The first pair is a source round. After the participant chooses A from A versus B and observes A,
both A and B are withheld during two complete filler rounds. The filler rounds use four different
avatars. B then returns against a comparison avatar that appeared in neither the source pair nor
the fillers:

    Round n:      A versus B → choose A → observe A       [source]
    Round n + 1:  C versus D                              [filler 1]
    Round n + 2:  E versus F                              [filler 2]
    Round n + 3:  B versus G                              [probe / next source]

The returning avatar's position is randomized. Each probe also acts as the source for the next
cycle, so there is only one unresolved target at a time. Choices made during filler rounds do not
create additional pending probes. Trial data identify the schedule role, source round, number of
intervening trials, returning unchosen avatar, comparison avatar, and whether the participant
selected the returning avatar.

## Logged outcome fields

Trial-level output records the participant action, chosen and unchosen identities, sampled avatar
action, intended policy action, cooperation probability, random draw, error rate, payoffs, and
the selected avatar's pre-decision history. Strategy identity is logged for validation and
analysis but is never shown to participants.

The debrief reports earned points as an unsimplified fraction over the maximum of five points per
round and displays the realized avatar schedule with source, filler, and probe labels.

## Similarity judgments and MDS

After the game, participants rate all 28 unique avatar pairs from 1 (completely different) to 7
(extremely similar). Ratings are converted to dissimilarities and analyzed with two-dimensional
classical multidimensional scaling. The debrief map colors each avatar by whether it was chosen
more often, unchosen more often, or equally often.

The researcher-only URL parameter `?experimenter=1` adds cumulative chosen and unchosen lists to
each game screen. It must not be used for participant sessions because it exposes choice history.

## Open design decisions

- Justify the final number of trials with simulation-based power analysis.
- Add the planned B-versus-history-matched-C counterfactual probe before confirmatory collection.
- Specify exclusions, comprehension checks, recruitment, consent, retention, and secure storage.
