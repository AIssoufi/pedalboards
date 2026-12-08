# Écarts de PEDAL-356

Ticket : #356

## PEDAL-356-E1 · Nouvelle formulation de la ligne « Maintained by AI coding agents » du README

- Date : 2026-12-08 00:24
- Bloquant : non
- Constat : la section « How the project is built » du [README](../../README.md#how-the-project-is-built), reprise du paquet [`docs/design/redesign/readme/README.md`](../design/redesign/readme/README.md), disait « Maintained by AI coding agents, reviewed by its owner » puis « reviewed for conventions and tested visually at phone and desktop widths, then merged once the CI is green ». Depuis le 2026-12-07, ni le propriétaire ni des agents de relecture ne relisent chaque pull request : la session du ticket la vérifie dans le navigateur, écrit les tests et la merge elle-même. Le ticket demande de mettre à jour cette section, sans en donner le texte.
- Choix provisoire : « Maintained by AI coding agents, supervised by its owner. Each change starts as a GitHub issue, is built by an agent session of its own on its own branch, checked in a browser and covered by tests, then merged by that session once the CI is green. » La copie du paquet de design est laissée telle quelle.
- Question : cette formulation vous convient-elle, ou préférez-vous un autre texte pour cette ligne du README ?
- Réponse : garder le choix provisoire. La formulation est exacte et se lit bien. La copie du paquet de design reste telle quelle : c'est une archive du design livré, pas une page publique. (Designer, 2026-12-08)
- Suivi : aucun.
