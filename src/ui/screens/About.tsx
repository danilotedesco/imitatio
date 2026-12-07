/**
 * About → Learning methods and scientific foundations.
 * Plain-language explanations; scientific detail is optional (collapsed).
 * Keep in sync with docs/SCIENTIFIC_FOUNDATIONS.md.
 */
const REFS: { cite: string; doi: string; note: string }[] = [
  { cite: 'Whitworth, B., & Rose, H. (2025). A systematic review of research on the use of shadowing for second language pronunciation teaching. Research Synthesis in Applied Linguistics, 1(2), 239–269.', doi: '10.1080/29984475.2025.2546827', note: 'Systematic review of shadowing research.' },
  { cite: 'Hamada, Y. (2019). Shadowing: What is it? How to use it. Where will it go? RELC Journal, 50(3), 386–393.', doi: '10.1177/0033688218771380', note: 'What shadowing is and how it is used in teaching.' },
  { cite: 'Foote, J. A., & McDonough, K. (2017). Using shadowing with mobile technology to improve L2 pronunciation. Journal of Second Language Pronunciation, 3(1), 34–56.', doi: '10.1075/jslp.3.1.02foo', note: '16 learners shadowed dialogues on a mobile device for 8 weeks; listeners rated their speech as more comprehensible and fluent, but not less accented.' },
  { cite: 'Shao, Y., Saito, K., & Tierney, A. (2023). How does having a good ear promote instructed second language pronunciation development? Roles of domain-general auditory processing in choral repetition training. TESOL Quarterly, 57(1), 33–63.', doi: '10.1002/tesq.3120', note: '47 learners; two weeks of choral repetition (shadowing); all became more comprehensible, and gains differed with individual auditory abilities.' },
  { cite: 'Lee, J., Jang, J., & Plonsky, L. (2015). The effectiveness of second language pronunciation instruction: A meta-analysis. Applied Linguistics, 36(3), 345–366.', doi: '10.1093/applin/amu040', note: 'Pronunciation instruction is generally effective; larger effects with longer instruction, feedback, and controlled tasks.' },
  { cite: 'Saito, K., & Plonsky, L. (2019). Effects of second language pronunciation teaching revisited: A proposed measurement framework and meta-analysis. Language Learning, 69(3), 652–708.', doi: '10.1111/lang.12345', note: 'Effects are clearest for specific features in controlled speech; less clear for spontaneous speech.' },
  { cite: 'de Jong, N., & Perfetti, C. A. (2011). Fluency training in the ESL classroom: An experimental study of fluency development and proceduralization. Language Learning, 61(2), 533–568.', doi: '10.1111/j.1467-9922.2010.00620.x', note: 'Repeating a speaking task and fluency development.' },
  { cite: 'Liakin, D., Cardoso, W., & Liakina, N. (2017). The pedagogical use of mobile speech synthesis (TTS): Focus on French liaison. Computer Assisted Language Learning, 30(3–4), 325–342. Erratum: doi:10.1080/09588221.2017.1356086.', doi: '10.1080/09588221.2017.1312463', note: 'Synthetic speech used for a specific feature of French pronunciation.' },
  { cite: 'Kim, S. K., & Webb, S. (2022). The effects of spaced practice on second language learning: A meta-analysis. Language Learning, 72(1), 269–319.', doi: '10.1111/lang.12479', note: 'Spacing practice over time helped L2 learning (48 experiments); it does not test any particular review schedule for pronunciation.' },
  { cite: 'Derwing, T. M., & Munro, M. J. (1997). Accent, intelligibility, and comprehensibility: Evidence from four L1s. Studies in Second Language Acquisition, 19(1), 1–16.', doi: '10.1017/S0272263197001010', note: 'Accent, intelligibility and comprehensibility are related but partly independent.' },
];

export function About() {
  return (
    <div className="page fade-in about">
      <div>
        <a href="#/settings" className="small">
          ← Settings
        </a>
        <h1>Learning methods and scientific foundations</h1>
      </div>

      <p className="notice warn" data-testid="experimental-notice"><strong>Experimental.</strong> Imitatio is an experimental, personal project. It has been tested automatically in several browsers and by its author on real devices, but it has not been studied with learners, and there is no evidence yet that it improves pronunciation or fluency. It does not score your pronunciation. Voice quality depends on your device. Translations are lined up automatically and can be wrong; uncertain matches are labelled. Back up your library before upgrading.</p>

      <section className="card stack" id="how">
        <h2>The idea in one line</h2>
        <p>Listen carefully, imitate what you hear, repeat it, and over time speak with more ease and confidence. Imitatio gives you the model, the time to respond, and the means to listen back to yourself, using texts you choose.</p>
      </section>

      <section className="card stack" id="modes">
        <h2>The practice methods</h2>
        <dl className="methods">
          <dt>Listening</dt>
          <dd>Listen to a text read aloud while following the highlighted sentence, or with the text hidden. Attentive listening helps you notice how words are grouped, linked and stressed before you try to say them.</dd>
          <dt>Repetition (listen and repeat)</dt>
          <dd>You hear a segment, then it is your turn: repeat it aloud during the pause shown by the countdown. The pause grows with the length of the segment; you can add time, skip, repeat or go back at any moment.</dd>
          <dt>Shadowing</dt>
          <dd>You speak <em>at the same time</em> as the voice, a little behind it, like an echo. This is different from repetition, where you wait for the voice to finish. Start slower, use headphones, and repeat the same passage several times.</dd>
          <dt>Guided practice</dt>
          <dd>An optional step-by-step routine over one passage: listen, read along, repeat, shadow slower and then at a more natural speed, record yourself, listen back, and mark what still feels difficult. Every step can be skipped, reordered or adjusted.</dd>
          <dt>Recording yourself</dt>
          <dd>Recording and listening back lets you compare your speech with the model: rhythm, pauses, stress, melody and particular sounds. It is a tool for your own reflection. Imitatio does not score your pronunciation.</dd>
          <dt>Spaced review</dt>
          <dd>Segments you mark come back on later days (after 1, 3, 7, 14 or 30 days, depending on how they felt). Spreading practice over several sessions generally helps learning more than doing everything at once. The exact intervals are simple defaults, not a proven optimum.</dd>
        </dl>
      </section>

      <section className="card stack" id="tips">
        <h2>Using Imitatio well</h2>
        <ul>
          <li>Choose material that is mostly understandable to you, and make sure you know what it means.</li>
          <li>Short, regular sessions on several days are easier to keep up than rare long ones.</li>
          <li>Start slower if you need to, then move toward the voice’s normal speed.</li>
          <li>Listen back to your recordings now and then, and focus on one or two things at a time.</li>
          <li>Also practise speaking freely about the topic: imitating a text is not the same as spontaneous conversation.</li>
          <li>The aim is to be easily understood and to feel comfortable speaking. A foreign accent is normal and is not the same as being hard to understand.</li>
        </ul>
      </section>

      <section className="card stack" id="limits">
        <h2>What Imitatio cannot measure</h2>
        <ul>
          <li>It does not assess your pronunciation, accent, fluency or level, and it gives no scores.</li>
          <li>“Speaking time” is the time you had to speak (your turns and shadowing), not proof that you spoke, unless you recorded yourself.</li>
          <li>Synthetic voices are models, not native speakers. Their quality, accent and speed depend on your device. Latin is read by an Italian voice: an approximation of Ecclesiastical pronunciation, not Classical pronunciation, and not a model of vowel length or stress.</li>
          <li>Your marks and reflections are your own judgements, not test results.</li>
          <li>The methods behind Imitatio have research support, but Imitatio itself has not yet been tested in a study. It is not scientifically proven to improve pronunciation.</li>
        </ul>
      </section>

      <details className="card stack" id="evidence">
        <summary>
          <strong>What the research says (optional detail)</strong>
        </summary>
        <div className="stack">
          <p className="small">
            Reviews of pronunciation research find that instruction usually helps, with clearer effects on specific features in careful speech than on spontaneous speech. Studies of shadowing and choral repetition report gains in comprehensibility and fluency, with mixed results for accent and individual sounds; most studies are small and short. Spacing practice over time helps second-language learning in general. Synthetic speech has been used successfully for some pronunciation features, but voices differ. None of these studies tested Imitatio.
          </p>
          <ol className="refs small">
            {REFS.map((r) => (
              <li key={r.doi}>
                {r.cite}{' '}
                <a href={`https://doi.org/${r.doi}`} target="_blank" rel="noreferrer noopener">
                  doi:{r.doi}
                </a>
                <br />
                <span className="muted">{r.note}</span>
              </li>
            ))}
          </ol>
          <p className="small muted">Links open the publisher’s page; some articles need a subscription. More detail, including limitations, is in the project documentation (docs/SCIENTIFIC_FOUNDATIONS.md).</p>
        </div>
      </details>

      <section className="card flat stack small muted">
        <h2 style={{ fontSize: '1rem' }}>Privacy</h2>
        <p>Your texts, recordings, marks and statistics stay in this browser on this device. Imitatio has no server, account, analytics or tracking. Voices marked “online” are speech services of your browser or system vendor: the text being read is sent to them. Exports happen only when you choose them.</p>
      </section>

      <section className="card flat stack small muted">
        <h2 style={{ fontSize: '1rem' }}>Licence</h2>
        <p>Imitatio {__APP_VERSION__} is free software under the <a href="./LICENSE.txt" target="_blank" rel="noopener">MIT licence</a>. Copyright © 2026 Danilo Tedesco. It includes open-source libraries under their own licences: <a href="./THIRD_PARTY_NOTICES.txt" target="_blank" rel="noopener">third-party notices</a>.</p>
      </section>
    </div>
  );
}
