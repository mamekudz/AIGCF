# AIGCF: AI training and text/data mining reservation

Effective declaration: 2026-12-16. See LICENSE section 3 and the accompanying
AI_POLICY.json. This document does not grant additional permission.

The project rights holder expressly reserves rights to reproduce or extract
protected AIGCF material for text and data mining under Article 4(3) of Directive
(EU) 2019/790 and section 44b(3) UrhG, to the extent these rights can be reserved.
This includes using the material as data for AI training, fine-tuning,
distillation, model evaluation and associated dataset construction or distribution.
Obtain separate permission unless the use is already authorized by law, an
existing license or a binding agreement. Contact: https://github.com/mamekudz .

Using AIGCF as a tool for the private local agent experiments expressly allowed
by LICENSE section 2 remains permitted, with data the user is entitled to use.
This is different from harvesting AIGCF source, documentation or graphics as a
model-training corpus. Ordinary authorized execution remains permitted. There
is no automatic claim to ownership of independently created models or results.

Third-party licenses, mandatory statutory permissions, prior valid permissions
and binding platform agreements remain unaffected. The declaration applies only
to rights the project rights holder can reserve. It does not impose AIGCF terms
on ws, the MIT parser or other third-party material. For computer programs, note
the specific rules in section 69d UrhG; do not assume all research exceptions
apply identically to code, documentation and images.

## Machine-readable publication and its limits

AI_POLICY.json is a project-specific, parseable declaration shipped in Git and
the npm and Python packages. It is not a universally recognized crawler protocol,
an ODRL policy or evidence that every crawler will discover or obey it. A file
in a repository does not control the hosting provider's origin-level metadata.

For an independently controlled HTTPS host, generate scoped TDMRep rules with:

```sh
node dev/tools/tdm.mjs https://YOUR-HOST.example/aigcf/ .local/tdm-hosting
```

Replace the example URL with the real publication base before deployment. The
tool reads the explicit public file list and excludes the third-party paths in
AI_POLICY.json. It writes `.well-known/tdmrep.json` below the output directory.
Serve that file as JSON at the actual **origin root**
`https://YOUR-HOST.example/.well-known/tdmrep.json`, not below `/aigcf/`.
Rules use the chosen base path and exact file matches. No catch-all is emitted.
The file is a deployment artifact, not proof of an active public reservation.
Merge it with existing origin rules without replacing unrelated sites' choices.

Alternatively set `TDM-Reservation: 1` on GET and HEAD responses for the protected
resources themselves. Do not blanket-apply it to separately licensed material.
An HTML `tdm-reservation` meta tag covers that HTML resource, not all linked code
and archives. A TDM policy link is optional; the generator omits it rather than
pointing it to a nonconforming custom JSON policy. For mixed archives, state the
scope and third-party exceptions explicitly. Verify the actual response paths,
headers, media types and archive contents after deployment and keep dated evidence.

No independent public AIGCF host was configured at the time of this change.
The local README preview emits a TDM reservation header for its own HTML response;
this demonstrates delivery locally and does not change public GitHub responses.
Neither a repository robots.txt nor a repository .well-known directory would
control github.com or raw.githubusercontent.com. robots.txt is not access control.

## Schutzstrategie auf GitHub

Die am 16.12.2026 geprüften GitHub Terms (wirksam seit 27.04.2026) enthalten in
D.4 eigene Rechte für KI-Training durch GitHub und verbundene Unternehmen. D.5
erlaubt plattformbezogene Nutzung und Forks. J.3 erlaubt ein Opt-out für bestimmte
KI-Eingaben und -Ausgaben, nimmt D.4–D.8 davon aber aus. E.3 begrenzt die Nutzung
privater Repository-Inhalte; aktiv an KI-Funktionen übergebene Inhalte sind
gesondert zu betrachten. Individuelle Kontoverträge und Einstellungen wurden
nicht geprüft oder geändert. Diese Projektdateien setzen Plattformverträge
nicht außer Kraft.

Empfohlene Reihenfolge:

1. Neue wertvolle Aufgaben, Modelle, Trainingsdaten, Kundenmaterial und interne
   Konzepte weiterhin aus dem öffentlichen Export heraushalten. Die bestehende
   Dateifreigabeliste ist beizubehalten; keine pauschalen Verzeichnisuploads.
2. Für vertrauliche Entwicklungsstände zugriffsbeschränkte Repositories oder
   eigenes Hosting nutzen. Verträge und KI-Einstellungen aller eingesetzten
   Dienste prüfen. Für maximalen Schutz wertvoller neuer Inhalte bevorzugt
   eigenes, authentifiziertes Hosting mit Backups und begrenzten Zugriffsrechten.
3. Das öffentliche Repository auf den bewusst freigegebenen Umfang begrenzen:
   etwa Dokumentation, Schnittstellen und ausdrücklich ausgewählte Beispiele.
   Ein solcher Umbau erfordert eine gesonderte Entscheidung, da er bestehende
   Nutzer und Veröffentlichungswege verändert. Er wurde hier nicht vorgenommen.
4. Copilot-Training mit Interaktionsdaten in den persönlichen Einstellungen
   deaktivieren, falls eingeschaltet; Repository-Zugriff von KI-Funktionen und
   installierten Apps auf das tatsächlich Benötigte begrenzen. Ein solches
   Opt-out ist kein allgemeiner Trainingsausschluss für öffentliche Quellen.
5. Für eigene öffentliche Auslieferung den obigen TDMRep-Vorbehalt am tatsächlichen
   Origin aktivieren. Zugriffsbeschränkungen, Protokollierung und angemessene
   Abruflimits sind wirksamer gegen unerlaubtes Kopieren als Metadaten allein.
6. Originale, Git-Stände, Artefakthashes und Veröffentlichungsdaten aufbewahren.
   Bei konkreter Verletzung den übernommenen geschützten Inhalt und die geltende
   Lizenz nachweisen. Frühere öffentliche Kopien und wirksam gewährte Rechte
   verschwinden nicht durch Privatschaltung, Löschung oder neue Vorbehalte.

Der Vorbehalt ist eine rechtliche und technische Willenserklärung, keine
Kopiersperre oder Garantie gerichtlicher Durchsetzbarkeit. Ob die konkrete
Auslieferung die rechtlichen Anforderungen erfüllt, ist gesondert zu beurteilen.

Sources checked 2026-12-16:

- [UrhG, including sections 44b and 69d](https://www.gesetze-im-internet.de/urhg/BJNR012730965.html)
- [TDMRep Community specification](https://w3c-cg.github.io/tdm-reservation-protocol/spec/)
- [GitHub Terms of Service, D/E/J](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service)
- [Copilot individual policies](https://docs.github.com/en/copilot/how-tos/manage-your-account/manage-policies)
