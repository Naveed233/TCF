/**
 * V2: graded Japanese reading. Original, AI-drafted, not yet reviewed by a teacher.
 * Furigana markup: {漢字|かんじ}. Plain text outside braces has no reading.
 */
export type RubyToken = { base: string; ruby?: string };

export type ReadingQuestion = { id: string; question: string; options: readonly [string, string, string, string]; answerIndex: 0 | 1 | 2 | 3 };

export type ReadingPassage = {
  id: string;
  level: 'N3' | 'N2' | 'N1';
  title: string;
  text: string;
  translation: string;
  glossary: readonly { word: string; reading: string; meaning: string }[];
  questions: readonly ReadingQuestion[];
};

/** Splits furigana markup into tokens. Throws on unbalanced braces or an empty part. */
export function parseRuby(text: string): RubyToken[] {
  const tokens: RubyToken[] = [];
  const re = /\{([^{}|]+)\|([^{}|]+)\}/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index! > last) tokens.push({ base: text.slice(last, m.index) });
    tokens.push({ base: m[1]!, ruby: m[2]! });
    last = m.index! + m[0].length;
  }
  if (last < text.length) tokens.push({ base: text.slice(last) });
  for (const t of tokens) if (!t.ruby && /[{}|]/.test(t.base)) throw new Error(`Bad furigana markup near "${t.base.slice(0, 12)}"`);
  return tokens;
}

/** The text without readings. */
export function plainText(text: string): string {
  return parseRuby(text)
    .map((t) => t.base)
    .join('');
}

export const READING: readonly ReadingPassage[] = [
  {
    id: 'ja-n3-move',
    level: 'N3',
    title: '引っ越し',
    text: '{先月|せんげつ}、{会社|かいしゃ}の{近|ちか}くに{引|ひ}っ{越|こ}しました。{前|まえ}は{電車|でんしゃ}で{一時間|いちじかん}かかりましたが、{今|いま}は{歩|ある}いて{十五分|じゅうごふん}です。{朝|あさ}ゆっくり{寝|ね}られるようになって、とても{嬉|うれ}しいです。でも、{部屋|へや}が{前|まえ}より{狭|せま}いので、{本|ほん}をたくさん{捨|す}てなければなりませんでした。',
    translation: 'Last month I moved near my company. Before, it took an hour by train, but now it is fifteen minutes on foot. I am very happy that I can sleep in in the mornings. But the room is smaller than before, so I had to throw away a lot of books.',
    glossary: [
      { word: '引っ越す', reading: 'ひっこす', meaning: 'to move house' },
      { word: '狭い', reading: 'せまい', meaning: 'small, cramped' },
      { word: '捨てる', reading: 'すてる', meaning: 'to throw away' },
    ],
    questions: [
      { id: 'ja-n3-move-1', question: 'How long is the commute now?', options: ['15 minutes on foot', 'One hour by train', '15 minutes by train', 'One hour on foot'], answerIndex: 0 },
      { id: 'ja-n3-move-2', question: 'What problem came with the move?', options: ['The room is smaller, so books had to go', 'The rent is higher', 'It is far from the station', 'The writer sleeps less'], answerIndex: 0 },
    ],
  },
  {
    id: 'ja-n3-notice',
    level: 'N3',
    title: 'お知らせ',
    text: '【お{知|し}らせ】{来週|らいしゅう}の{月曜日|げつようび}は、ビルの{点検|てんけん}のため、エレベーターが{使|つか}えません。{午前|ごぜん}{九時|くじ}から{午後|ごご}{三時|さんじ}までです。ご{不便|ふべん}をおかけしますが、{階段|かいだん}をご{利用|りよう}ください。',
    translation: 'Notice: Next Monday the lifts cannot be used because of a building inspection, from 9 a.m. to 3 p.m. We apologise for the inconvenience; please use the stairs.',
    glossary: [
      { word: '点検', reading: 'てんけん', meaning: 'inspection' },
      { word: '不便', reading: 'ふべん', meaning: 'inconvenience' },
      { word: '階段', reading: 'かいだん', meaning: 'stairs' },
      { word: '利用', reading: 'りよう', meaning: 'use' },
    ],
    questions: [
      { id: 'ja-n3-notice-1', question: 'Why can’t the lift be used?', options: ['Because of a building inspection', 'Because it is broken', 'Because it is a holiday', 'Because a new lift is being built'], answerIndex: 0 },
      { id: 'ja-n3-notice-2', question: 'Until what time?', options: ['3 p.m.', '9 a.m.', 'Noon', 'All day'], answerIndex: 0 },
    ],
  },
  {
    id: 'ja-n2-food-loss',
    level: 'N2',
    title: '食品ロス',
    text: '{日本|にほん}では、まだ{食|た}べられるのに{捨|す}てられる{食品|しょくひん}、いわゆる「{食品|しょくひん}ロス」が{問題|もんだい}になっている。{家庭|かてい}から{出|で}るものも{多|おお}く、{買|か}いすぎや{賞味期限|しょうみきげん}の{誤解|ごかい}が{主|おも}な{原因|げんいん}だと{言|い}われている。{賞味期限|しょうみきげん}は「おいしく{食|た}べられる{期限|きげん}」であり、{過|す}ぎてもすぐに{食|た}べられなくなるわけではない。',
    translation: 'In Japan, food that is thrown away although it is still edible, so-called "food loss", has become a problem. Much of it comes from households, and buying too much and misunderstanding best-before dates are said to be the main causes. A best-before date is the "date until which food tastes best"; food does not become inedible the moment it passes.',
    glossary: [
      { word: '賞味期限', reading: 'しょうみきげん', meaning: 'best-before date' },
      { word: '誤解', reading: 'ごかい', meaning: 'misunderstanding' },
      { word: '原因', reading: 'げんいん', meaning: 'cause' },
    ],
    questions: [
      { id: 'ja-n2-food-loss-1', question: 'What are the main causes of food loss at home?', options: ['Buying too much and misunderstanding best-before dates', 'Restaurants throwing food away', 'Poor storage in shops', 'Too much imported food'], answerIndex: 0 },
      { id: 'ja-n2-food-loss-2', question: 'What does the text say about best-before dates?', options: ['Food does not become inedible right after the date', 'Food must be thrown away after the date', 'It is the date the food was made', 'It only applies to restaurants'], answerIndex: 0 },
    ],
  },
  {
    id: 'ja-n1-ai-work',
    level: 'N1',
    title: 'AIと仕事',
    text: '{人工知能|じんこうちのう}の{発達|はったつ}により、{多|おお}くの{仕事|しごと}が{機械|きかい}に{取|と}って{代|か}わられるのではないかという{懸念|けねん}が{広|ひろ}がっている。しかし{歴史|れきし}を{振|ふ}り{返|かえ}れば、{技術|ぎじゅつ}の{革新|かくしん}は{一部|いちぶ}の{職業|しょくぎょう}を{消滅|しょうめつ}させる{一方|いっぽう}で、{新|あら}たな{職業|しょくぎょう}を{生|う}み{出|だ}してきた。{問|と}われているのは、{変化|へんか}に{対応|たいおう}できる{人材|じんざい}をいかに{育|そだ}てるかであろう。',
    translation: 'With the development of artificial intelligence, concern is spreading that many jobs will be taken over by machines. But looking back at history, technological innovation has made some occupations disappear while creating new ones. What is really in question is how to develop people who can adapt to change.',
    glossary: [
      { word: '懸念', reading: 'けねん', meaning: 'concern, worry' },
      { word: '革新', reading: 'かくしん', meaning: 'innovation' },
      { word: '消滅', reading: 'しょうめつ', meaning: 'disappearance' },
      { word: '人材', reading: 'じんざい', meaning: 'skilled people, talent' },
    ],
    questions: [
      { id: 'ja-n1-ai-work-1', question: 'What is the author’s main point?', options: ['The key question is how to develop people who can adapt', 'AI will destroy all jobs', 'Technology never removes jobs', 'History offers no lessons'], answerIndex: 0 },
      { id: 'ja-n1-ai-work-2', question: 'According to history, technological innovation has…', options: ['removed some jobs while creating new ones', 'only created jobs', 'only removed jobs', 'had no effect on jobs'], answerIndex: 0 },
    ],
  },
  {
    id: 'ja-n3-library',
    level: 'N3',
    title: '図書館のルール',
    text: '{市立|しりつ}{図書館|としょかん}では、{本|ほん}を{一人|ひとり}{十冊|じゅっさつ}まで{二週間|にしゅうかん}{借|か}りることができます。{返|かえ}すのが{遅|おく}れた{場合|ばあい}は、{遅|おく}れた{日数|にっすう}と{同|おな}じ{期間|きかん}、{新|あたら}しい{本|ほん}を{借|か}りられません。また、{館内|かんない}での{飲食|いんしょく}は{禁止|きんし}されていますが、ふたのある{飲|の}み{物|もの}は{二階|にかい}の{休憩室|きゅうけいしつ}で{飲|の}むことができます。',
    translation: 'At the city library, each person can borrow up to ten books for two weeks. If you return books late, you cannot borrow new books for as many days as you were late. Eating and drinking are not allowed inside, but drinks with a lid can be had in the rest room on the second floor.',
    glossary: [
      { word: '借りる', reading: 'かりる', meaning: 'to borrow' },
      { word: '禁止', reading: 'きんし', meaning: 'prohibited' },
      { word: '休憩室', reading: 'きゅうけいしつ', meaning: 'rest room, break room' },
    ],
    questions: [
      { id: 'ja-n3-library-1', question: 'How many books can one person borrow?', options: ['Ten', 'Two', 'Twelve', 'Twenty'], answerIndex: 0 },
      { id: 'ja-n3-library-2', question: 'Where can you have a drink?', options: ['In the second-floor rest room, if it has a lid', 'Anywhere in the library', 'Nowhere in the library', 'Only at the entrance'], answerIndex: 0 },
    ],
  },
  {
    id: 'ja-n3-email',
    level: 'N3',
    title: '同僚からのメール',
    text: '{田中|たなか}さん、お{疲|つか}れさまです。{明日|あした}の{打|う}ち{合|あ}わせですが、{会議室|かいぎしつ}が{使|つか}えなくなったので、{場所|ばしょ}を{三階|さんがい}のカフェスペースに{変更|へんこう}します。{時間|じかん}は{変|か}わりません。{資料|しりょう}は{私|わたし}が{準備|じゅんび}しますので、{田中|たなか}さんはノートパソコンだけ{持|も}ってきてください。よろしくお{願|ねが}いします。{山本|やまもと}',
    translation: 'Tanaka-san, thank you for your hard work. About tomorrow’s meeting: the meeting room can no longer be used, so I am moving it to the café space on the third floor. The time stays the same. I will prepare the documents, so please just bring your laptop. Thank you. Yamamoto',
    glossary: [
      { word: '打ち合わせ', reading: 'うちあわせ', meaning: 'meeting' },
      { word: '変更', reading: 'へんこう', meaning: 'change' },
      { word: '資料', reading: 'しりょう', meaning: 'documents, materials' },
    ],
    questions: [
      { id: 'ja-n3-email-1', question: 'What changed about the meeting?', options: ['The place', 'The time', 'The date', 'Who attends'], answerIndex: 0 },
      { id: 'ja-n3-email-2', question: 'What should Tanaka bring?', options: ['Only a laptop', 'The documents', 'Nothing at all', 'Coffee for everyone'], answerIndex: 0 },
    ],
  },
];

export function readingFor(level: string): ReadingPassage[] {
  return READING.filter((p) => p.level === level);
}
