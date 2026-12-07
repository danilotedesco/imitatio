# Reference acquisition table

For the project owner, to obtain the publications still needed and to check the claims Imitatio's documents make about them. Compiled 6 December 2026.

**How the open-access column was checked.**
- **Verified:** the repository copy was downloaded on 6 December 2026, its title and authors were checked in the PDF text, and the claims listed in [SCIENTIFIC_FOUNDATIONS.md](SCIENTIFIC_FOUNDATIONS.md) were checked against it.
- **Listed, not verified:** OpenAlex (api.openalex.org) lists an open-access copy, but the download returned HTTP 403 from the environment used. It may still open normally in your browser.
- **None found:** OpenAlex lists no open-access copy. Use library access, interlibrary loan, or ask the authors (ResearchGate or e-mail).

**Verification levels**:
- M: metadata;
- A: abstract;
- F: full text or an author version;
- S: secondary source only.

They are defined in SCIENTIFIC_FOUNDATIONS.md §1.

**Priorities**:
- **1:** central to the claims shown in the app;
- **2:** supports a feature or caveat;
- **3:** background.

## Still to obtain

| # | Priority | Full reference | DOI / publisher link | Open-access alternatives | Current verification | Claims requiring full-text confirmation | Relevance to Imitatio |
|---|---|---|---|---|---|---|---|
| 1 | 1 | Whitworth, B., & Rose, H. (2025). A systematic review of research on the use of shadowing for second language pronunciation teaching. *Research Synthesis in Applied Linguistics, 1*(2), 239–269. | https://doi.org/10.1080/29984475.2025.2546827 (Taylor & Francis) | Listed, not verified: publisher PDF (hybrid open access per OpenAlex). Related dissertation verified (see below) | M | Number of studies included; findings for comprehensibility, fluency, accentedness, segmentals; learner populations and L1/L2 pairs; whether any studies used synthetic (TTS) models; stated limitations. Whether it differs from the 2024 dissertation | Main synthesis behind Shadow mode and the in-app statement that shadowing "has been linked to more comprehensible and fluent speech" |
| 2 | 1 | Foote, J. A., & McDonough, K. (2017). Using shadowing with mobile technology to improve L2 pronunciation. *Journal of Second Language Pronunciation, 3*(1), 34–56. | https://doi.org/10.1075/jslp.3.1.02foo (John Benjamins) | None found | A | Participants' L1s and proficiency; whether there was a comparison group; speaking tasks used for outcomes (read-aloud vs spontaneous); size of gains; that accentedness did not change; materials (human recordings) | Closest use case: independent, mobile, self-paced shadowing. Cited in README and About |
| 3 | 1 | Lee, J., Jang, J., & Plonsky, L. (2015). The effectiveness of second language pronunciation instruction: A meta-analysis. *Applied Linguistics, 36*(3), 345–366. | https://doi.org/10.1093/applin/amu040 (Oxford University Press) | None found | A | Moderator results: feedback, length of treatment, controlled vs spontaneous outcomes; whether any included studies are imitation/shadowing without a teacher | Cited in README and About for "pronunciation instruction is generally effective"; its moderators (feedback) mark what Imitatio lacks |
| 4 | 1 | Kim, S. K., & Webb, S. (2022). The effects of spaced practice on second language learning: A meta-analysis. *Language Learning, 72*(1), 269–319. | https://doi.org/10.1111/lang.12479 (Wiley) | None found | A | Share of pronunciation or speaking studies; equal vs expanding schedule result; lag-to-retention findings | Basis for spaced review; the 1/3/7/14/30-day ladder remains a design choice |
| 5 | 2 | Liakin, D., Cardoso, W., & Liakina, N. (2017). The pedagogical use of mobile speech synthesis (TTS): Focus on French liaison. *Computer Assisted Language Learning, 30*(3–4), 325–342. | https://doi.org/10.1080/09588221.2017.1312463 (Taylor & Francis) | None found | M (design known only from a catalogue description, S) | Groups and sample size; duration; whether TTS learners improved compared with a control; which TTS voice; what the erratum corrects | The only verified study of TTS as a pronunciation model; supports, with caution, using device voices |
| 6 | 2 | Erratum to Liakin et al. (2017). *Computer Assisted Language Learning, 30*(3–4). | https://doi.org/10.1080/09588221.2017.1356086 (Taylor & Francis) | Listed, not verified: publisher PDF (free to read per OpenAlex) | M | What was corrected and whether it changes results | Needed before relying on Liakin et al. |
| 7 | 2 | Hamada, Y. (2019). Shadowing: What is it? How to use it. Where will it go? *RELC Journal, 50*(3), 386–393. | https://doi.org/10.1177/0033688218771380 (SAGE) | None found | A | The recommended shadowing steps (listening first, then mumbling, then shadowing); advice for beginners | Basis for the guided routine's listen-first sequence |
| 8 | 2 | Thomson, R. I., & Derwing, T. M. (2015). The effectiveness of L2 pronunciation instruction: A narrative review. *Applied Linguistics, 36*(3), 326–344. | https://doi.org/10.1093/applin/amu076 (Oxford University Press) | None found | A | Share of studies with spontaneous outcomes; their conclusions on nativeness vs intelligibility | Caveat on transfer to spontaneous speech |
| 9 | 2 | Derwing, T. M., & Munro, M. J. (1997). Accent, intelligibility, and comprehensibility: Evidence from four L1s. *Studies in Second Language Acquisition, 19*(1), 1–16. | https://doi.org/10.1017/S0272263197001010 (Cambridge University Press) | None found | A | That accent and comprehensibility are partly independent (abstract-level claim) | Basis for "understood and confident, not accent-free" wording |
| 10 | 3 | Levis, J. M. (2005). Changing contexts and shifting paradigms in pronunciation teaching. *TESOL Quarterly, 39*(3), 369–377. | https://doi.org/10.2307/3588485 (JSTOR) | None found | M | The intelligibility vs nativeness principles as described | Framing of goals |
| 11 | 3 | Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D. (2006). Distributed practice in verbal recall tasks: A review and quantitative synthesis. *Psychological Bulletin, 132*(3), 354–380. | https://doi.org/10.1037/0033-2909.132.3.354 (American Psychological Association) | Listed, not verified: eScholarship PDF (https://escholarship.org/content/qt3rr6q10c/qt3rr6q10c.pdf) | M | Optimal gap relative to retention interval | General spacing background |
| 12 | 2 | Brooke, J. (1996). SUS: A "quick and dirty" usability scale. In P. W. Jordan et al. (Eds.), *Usability evaluation in industry* (pp. 189–194). Taylor & Francis. | No DOI (book chapter) | None found (book chapter) | S (as cited by Bangor et al. 2008) | The 10 items and the scoring procedure used in VALIDATION_PLAN.md §3 | Usability protocol |
| 13 | 3 | Bangor, A., Kortum, P. T., & Miller, J. T. (2008). An empirical evaluation of the System Usability Scale. *International Journal of Human–Computer Interaction, 24*(6), 574–594. | https://doi.org/10.1080/10447310802205776 (Taylor & Francis) | None found | M | Interpretation of SUS scores (adjective scale, benchmarks) | Interpreting the pilot's SUS results |

## Obtained (full text or author version)

| # | Full reference | DOI / publisher link | Open-access copy (verified) | Verification now | Claims confirmed | Still unconfirmed | Relevance to Imitatio |
|---|---|---|---|---|---|---|---|
| 14 | Whitworth, B. N. (2024). *Shadowing for pronunciation: A systematic review* [MSc dissertation, University of Oxford]. | https://doi.org/10.5287/ora-dppaj9m8d (Oxford Research Archive) | Yes: https://ora.ox.ac.uk/objects/uuid:3104cae1-3a6b-400a-b173-de44384238d2/files/r1z40kv86w | F | 44 studies, six databases, narrative synthesis; gains in comprehensibility, intelligibility, accentedness and some suprasegmentals; segmentals inconclusive; over-reliance on controlled tasks | Per-study details were not extracted; not the same publication as #1 | Best available synthesis until #1 is read |
| 15 | de Jong, N., & Perfetti, C. A. (2011). Fluency training in the ESL classroom: An experimental study of fluency development and proceduralization. *Language Learning, 61*(2), 533–568. | https://doi.org/10.1111/j.1467-9922.2010.00620.x (Wiley) | Yes (author version): https://research.vu.nl/ws/files/18460570/DeJong_Perfetti_LL_2011_preprint.pdf | F | 4/3/2 task; 24 students analysed (47 enrolled); fluency maintained at post-tests only with topic repetition; immediate and delayed post-tests | Page numbers and wording of the published version | Indirect support for repetition (task repetition, not sentence imitation) |
| 16 | Shao, Y., Saito, K., & Tierney, A. (2023). How does having a good ear promote instructed second language pronunciation development? Roles of domain-general auditory processing in choral repetition training. *TESOL Quarterly, 57*(1), 33–63. | https://doi.org/10.1002/tesq.3120 (Wiley; CC BY) | Yes (accepted manuscript): https://eprints.bbk.ac.uk/id/eprint/47399/1/Shao_TESOL_2022.pdf | F | 47 Chinese high-school EFL students (37 experimental, 10 control); 12 × 30 min app-based shadowing, headphones, no feedback; comprehensibility gains; nativelikeness gains linked to audio-motor integration; limitations (unequal groups, no delayed test, test items from training) | Exact effect sizes in the published version | Closest design to Imitatio (mobile, no feedback) |
| 17 | Saito, K., & Plonsky, L. (2019). Effects of second language pronunciation teaching revisited: A proposed measurement framework and meta-analysis. *Language Learning, 69*(3), 652–708. | https://doi.org/10.1111/lang.12345 (Wiley) | Yes (submitted version): https://discovery.ucl.ac.uk/10068780/1/LL2019.pdf | F (submitted version) | 77 studies (1982–2017); instruction most effective for controlled production of specific features; unclear for global, spontaneous measures | Whether numbers changed in the published version | Main caveat on transfer to spontaneous speech |
| 18 | Amrate, M., & Tsai, P.-h. (2025). Computer-assisted pronunciation training: A systematic review. *ReCALL, 37*(1), 22–42. | https://doi.org/10.1017/S0958344024000181 (Cambridge University Press; open access) | Yes (published version) | F | 30 studies (1999–2022); adults, English, segmentals; listen-and-repeat and read-aloud drilling predominant; few global measures | — | Positions Imitatio among CAPT tools; same measurement gap |

## Acquisition packet: the four priority-1 publications

Bibliographic data was checked against Crossref (api.crossref.org) on 6 December 2026. **None of these has been read in full**: they remain at level M or A until you provide the text.

| # | Cite as | DOI link | How to get it | Check against the full text |
|---|---|---|---|---|
| 1 | Whitworth, B., & Rose, H. (2025). A systematic review of research on the use of shadowing for second language pronunciation teaching. *Research Synthesis in Applied Linguistics, 1*(2), 239–269. Published online 3 July 2025 | https://doi.org/10.1080/29984475.2025.2546827 | Open the DOI in a browser: OpenAlex lists it as open access (the download was refused to the automated check). Otherwise a university library | Number of studies; outcomes for comprehensibility, fluency, accentedness, segmentals; populations; any TTS models; limitations; differences from the 2024 dissertation |
| 2 | Foote, J. A., & McDonough, K. (2017). Using shadowing with mobile technology to improve L2 pronunciation. *Journal of Second Language Pronunciation, 3*(1), 34–56. Published online 7 April 2017 | https://doi.org/10.1075/jslp.3.1.02foo | A university library (John Benjamins), interlibrary loan, or the authors | Design (comparison group or not); participants; outcome tasks; gains; accentedness unchanged; model recordings |
| 3 | Lee, J., Jang, J., & Plonsky, L. (2015). The effectiveness of second language pronunciation instruction: A meta-analysis. *Applied Linguistics, 36*(3), 345–366. Published online 25 July 2014 | https://doi.org/10.1093/applin/amu040 | A university library (Oxford Academic) | Moderators: feedback, treatment length, controlled vs spontaneous outcomes; any imitation or shadowing studies without a teacher |
| 4 | Kim, S. K., & Webb, S. (2022). The effects of spaced practice on second language learning: A meta-analysis. *Language Learning, 72*(1), 269–319. Published online 6 February 2022 | https://doi.org/10.1111/lang.12479 | A university library (Wiley) | Share of pronunciation or speaking studies; equal vs expanding schedules; lag and retention |

Send the PDFs (or their location). Each claim will then be checked, and nothing will be added that the text does not say.

## Suggested order

1. Whitworth & Rose (2025): try the publisher link in a browser first. It is listed as open access.
2. Foote & McDonough (2017) and Lee, Jang & Plonsky (2015): both are cited in the app and the README.
3. Kim & Webb (2022), Liakin et al. (2017) with the erratum, and Hamada (2019).
4. Brooke (1996), before running the usability pilot.

When you have a text, send it (or its location), and the corresponding entries in SCIENTIFIC_FOUNDATIONS.md, REFERENCES.bib and this table will be moved to level F with the claims checked. Nothing will be added that the text does not say.
