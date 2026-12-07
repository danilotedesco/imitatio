/**
 * Realistic passages for alignment tests, written for this project (not taken
 * from a corpus). Each pair contains sentences that are translated one to one,
 * a sentence that the translator divided in two, two sentences that the
 * translator combined into one, and a sentence that the translator omitted.
 * `expected` is the correct alignment as [practice sentences, translation sentences] rows.
 */
export interface Passage {
  name: string;
  lang: string;
  trLang: string;
  text: string;
  translation: string;
  expected: [number, number][];
}

export const PASSAGES: Passage[] = [
  {
    name: 'French → English',
    lang: 'fr-FR',
    trLang: 'en-GB',
    text: [
      "Quand j'étais enfant, nous passions tous les étés chez ma grand-mère, dans un petit village de Provence.",
      'Sa maison se trouvait au bout d’un chemin de terre, entre les vignes et un champ de lavande.',
      'Chaque matin, elle se levait avant le soleil pour arroser son jardin, puis elle préparait du café pour toute la famille, pendant que nous dormions encore.',
      'Il faisait chaud.',
      'Très chaud.',
      "L'après-midi, nous jouions à l'ombre du grand platane, sur la place de l'église.",
      'Le facteur passait vers quatre heures.',
      "Le soir, mon grand-père nous racontait des histoires de la guerre, qu'il avait vécue quand il avait à peine vingt ans.",
      "Je n'ai jamais oublié ces étés-là.",
    ].join(' '),
    translation: [
      'When I was a child, we spent every summer at my grandmother’s house, in a small village in Provence.',
      'Her house stood at the end of a dirt track, between the vineyards and a field of lavender.',
      'Every morning she got up before the sun to water her garden.',
      'Then she made coffee for the whole family while we were still asleep.',
      'It was hot, very hot.',
      'In the afternoon we played in the shade of the big plane tree, on the church square.',
      'In the evening my grandfather told us stories about the war, which he had lived through when he was barely twenty.',
      'I have never forgotten those summers.',
    ].join(' '),
    // 1-1, 1-1, divided 1-2, combined 2-1, 1-1, omitted 1-0 (the postman), 1-1, 1-1
    expected: [[1, 1], [1, 1], [1, 2], [2, 1], [1, 1], [1, 0], [1, 1], [1, 1]],
  },
  {
    name: 'French → Portuguese',
    lang: 'fr-FR',
    trLang: 'pt-BR',
    text: [
      'La bibliothèque municipale a rouvert ses portes lundi, après deux ans de travaux.',
      'Le bâtiment a été entièrement rénové.',
      "Les lecteurs y trouveront désormais une salle d'étude, un espace pour les enfants et un petit café au rez-de-chaussée, ouvert du mardi au samedi jusqu'à dix-neuf heures.",
      'La directrice se dit très satisfaite du résultat.',
      "Selon elle, plus de mille personnes se sont inscrites pendant la première semaine, ce qui dépasse largement les prévisions de la mairie.",
      'Le prêt de livres reste gratuit.',
      'Les ateliers de lecture reprendront en septembre.',
      "Les inscriptions se font à l'accueil ou sur le site de la ville.",
    ].join(' '),
    translation: [
      'A biblioteca municipal reabriu as portas na segunda-feira, depois de dois anos de obras.',
      'O prédio foi totalmente reformado.',
      'Os leitores agora vão encontrar uma sala de estudos, um espaço para as crianças e um pequeno café no térreo.',
      'O café fica aberto de terça a sábado até as dezenove horas.',
      'A diretora diz estar muito satisfeita com o resultado: segundo ela, mais de mil pessoas se inscreveram na primeira semana, o que supera em muito as previsões da prefeitura.',
      'O empréstimo de livros continua gratuito.',
      'As inscrições são feitas na recepção ou no site da cidade.',
    ].join(' '),
    // 1-1, 1-1, divided 1-2, combined 2-1, 1-1, omitted 1-0 (workshops), 1-1
    expected: [[1, 1], [1, 1], [1, 2], [2, 1], [1, 1], [1, 0], [1, 1]],
  },
  {
    name: 'Spanish → English',
    lang: 'es-ES',
    trLang: 'en-US',
    text: [
      'El tren salió de Madrid con media hora de retraso.',
      'En mi vagón viajaban sobre todo estudiantes que volvían a casa para las vacaciones de Navidad, cargados de maletas y de bolsas con regalos.',
      'Una señora mayor se sentó frente a mí.',
      'Llevaba un abrigo rojo.',
      'Durante el viaje me contó que iba a visitar a su hija, que vivía en Sevilla desde hacía muchos años y acababa de tener su primer nieto.',
      'Afuera, el paisaje cambiaba poco a poco.',
      'Los campos secos de Castilla dieron paso a los olivares de Andalucía.',
      'Llegamos de noche.',
    ].join(' '),
    translation: [
      'The train left Madrid half an hour late.',
      'My carriage was full of students going home for the Christmas holidays.',
      'They were loaded with suitcases and bags of presents.',
      'An elderly lady in a red coat sat down opposite me.',
      'During the journey she told me that she was going to visit her daughter, who had lived in Seville for many years and had just had her first grandchild.',
      'The dry fields of Castile gave way to the olive groves of Andalusia.',
      'We arrived at night.',
    ].join(' '),
    // 1-1, divided 1-2, combined 2-1, 1-1, omitted 1-0 (the landscape), 1-1, 1-1
    expected: [[1, 1], [1, 2], [2, 1], [1, 1], [1, 0], [1, 1], [1, 1]],
  },
  {
    name: 'Italian → English',
    lang: 'it-IT',
    trLang: 'en-GB',
    text: [
      'Ogni domenica mio padre preparava il ragù.',
      'Cominciava presto, verso le otto, e la cucina si riempiva subito del profumo della cipolla e del sedano che soffriggevano lentamente nella pentola di rame.',
      'Noi bambini non potevamo entrare.',
      'Era il suo regno.',
      'Il sugo doveva cuocere per almeno quattro ore.',
      'A mezzogiorno arrivavano gli zii, i cugini e qualche vicino.',
      'Mia madre apparecchiava la tavola in giardino, sotto il pergolato, e io l’aiutavo a portare i piatti, le posate e i bicchieri.',
      'Quei pranzi duravano tutto il pomeriggio.',
    ].join(' '),
    translation: [
      'Every Sunday my father made ragù.',
      'He started early, around eight o’clock.',
      'The kitchen soon filled with the smell of onion and celery frying slowly in the copper pot.',
      'We children were not allowed in: it was his kingdom.',
      'At midday the uncles, the cousins and a few neighbours arrived.',
      'My mother laid the table in the garden, under the pergola, and I helped her carry the plates, the cutlery and the glasses.',
      'Those lunches lasted all afternoon.',
    ].join(' '),
    // 1-1, divided 1-2, combined 2-1, omitted 1-0 (four hours), 1-1, 1-1, 1-1
    expected: [[1, 1], [1, 2], [2, 1], [1, 0], [1, 1], [1, 1], [1, 1]],
  },
];
