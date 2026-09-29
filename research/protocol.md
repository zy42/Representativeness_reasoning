# Protocol: independent cooperation partners

Status: implementation prototype; preregister and obtain ethics approval before data collection.

## Trial

1. Two genuinely selectable avatars appear together with Cooperate and Defect buttons.
2. While both avatars remain visible, the participant commits to cooperate or defect.
3. The participant chooses one avatar as the interaction partner.
4. The chosen avatar samples cooperate or defect from its policy and its dyadic history.
5. Both actions and the Prisoner's Dilemma payoffs are shown.
6. The unchosen avatar's action remains hidden and its internal state is unchanged.

Payoffs to participant/avatar are CC = 3/3, CD = 0/5, DC = 5/0, and DD = 1/1.

## Avatar policies

There are 16 identities: four avatars in each of Noisy AllC, Noisy AllD, Noisy Tit-for-Tat, and
Noisy Grim Trigger. Within each family, avatars receive error rates .08, .14, .20, and .26.
Strategy assignments are randomized over appearances for every participant.

Tit-for-Tat uses only the participant's most recent action toward that avatar. Grim Trigger uses
only whether the participant has ever defected against that avatar. First encounters begin in the
cooperative state. Histories are never shared between avatars.

## Logged outcome fields

Trial-level output records the participant action, chosen and unchosen identities, sampled avatar
action, intended policy action, cooperation probability, random draw, error rate, payoffs, and
the selected avatar's pre-decision history. Strategy identity is logged for validation and
analysis but is never shown to participants.

## Open design decisions

- Justify the final number of trials with simulation-based power analysis.
- Add the planned B-versus-history-matched-C counterfactual probe before confirmatory collection.
- Specify exclusions, comprehension checks, recruitment, consent, retention, and secure storage.
