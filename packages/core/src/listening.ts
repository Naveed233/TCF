/**
 * V2: listening practice for Japanese and Spanish (Spain). Original, AI-drafted, not yet reviewed
 * by a teacher. Each item is spoken turn by turn (two voices for dialogues).
 */
import type { CourseId } from './courses.ts';

export type ListeningLine = { voice: 'female' | 'male'; text: string };

export type V2ListeningItem = {
  id: string;
  course: Extract<CourseId, 'ja' | 'es'>;
  level: string;
  title: string;
  lines: readonly ListeningLine[];
  /** English translation of the whole recording, shown after answering. */
  translation: string;
  question: string;
  options: readonly [string, string, string, string];
  answerIndex: 0 | 1 | 2 | 3;
  explanation: string;
};

export const LISTENING: readonly V2ListeningItem[] = [
  {
    id: 'ja-n3-station',
    course: 'ja',
    level: 'N3',
    title: 'Platform announcement',
    lines: [{ voice: 'female', text: 'まもなく、2番線に、快速、東京行きが参ります。危ないですから、黄色い線の内側までお下がりください。この電車は、次の新宿まで止まりません。' }],
    translation: 'The rapid train for Tokyo will soon arrive at platform 2. Please stand behind the yellow line for your safety. This train does not stop until the next station, Shinjuku.',
    question: 'What does the announcement say about this train?',
    options: ['It stops at every station', 'It goes to Shinjuku without stopping', 'It terminates at Shinjuku', 'It leaves from platform 4'],
    answerIndex: 1,
    explanation: '「次の新宿まで止まりません」: it does not stop until Shinjuku, the next stop.',
  },
  {
    id: 'ja-n3-restaurant',
    course: 'ja',
    level: 'N3',
    title: 'At a restaurant',
    lines: [
      { voice: 'female', text: 'いらっしゃいませ。何名様ですか。' },
      { voice: 'male', text: '二人です。禁煙席はありますか。' },
      { voice: 'female', text: '申し訳ございません。ただいま禁煙席は満席でして、十五分ほどお待ちいただくことになります。' },
      { voice: 'male', text: 'じゃあ、待ちます。' },
    ],
    translation: 'Welcome. How many people? / Two. Do you have non-smoking seats? / I am very sorry, the non-smoking seats are full right now; you would have to wait about fifteen minutes. / Then we will wait.',
    question: 'What will the customers do?',
    options: ['Sit in the smoking area', 'Wait about fifteen minutes', 'Go to another restaurant', 'Order food to take away'],
    answerIndex: 1,
    explanation: 'The man answers 「じゃあ、待ちます」: "then we will wait".',
  },
  {
    id: 'ja-n3-meeting',
    course: 'ja',
    level: 'N3',
    title: 'A changed meeting',
    lines: [
      { voice: 'male', text: '明日の会議、何時からでしたっけ。' },
      { voice: 'female', text: '十時からの予定でしたが、部長の都合で午後二時に変わりました。' },
      { voice: 'male', text: 'そうですか。じゃあ、午前中に資料を準備しておきます。' },
    ],
    translation: 'What time was tomorrow’s meeting again? / It was planned for ten, but it moved to 2 p.m. because of the manager’s schedule. / I see. Then I will prepare the documents in the morning.',
    question: 'When is the meeting now?',
    options: ['Tomorrow at 10 a.m.', 'Tomorrow at 2 p.m.', 'Today at 2 p.m.', 'It was cancelled'],
    answerIndex: 1,
    explanation: '「午後二時に変わりました」: it changed to 2 p.m. (tomorrow).',
  },
  {
    id: 'ja-n2-remote',
    course: 'ja',
    level: 'N2',
    title: 'Working from home',
    lines: [
      { voice: 'female', text: '在宅勤務になってから、通勤時間がなくなって本当に助かってるんだ。' },
      { voice: 'male', text: 'それはいいね。でも、同僚と話す機会が減って、ちょっと寂しくない？' },
      { voice: 'female', text: '確かに。だから、週に一回は出社するようにしてるの。' },
    ],
    translation: 'Since I started working from home, I have no commute, which really helps. / That’s nice. But don’t you feel a bit lonely with fewer chances to talk to colleagues? / True. That’s why I make a point of going to the office once a week.',
    question: 'How does the woman deal with the downside of working from home?',
    options: ['She calls her colleagues every day', 'She goes to the office once a week', 'She stopped working from home', 'She moved closer to the office'],
    answerIndex: 1,
    explanation: '「週に一回は出社するようにしてる」: she makes a point of going in once a week.',
  },
  {
    id: 'ja-n2-weather',
    course: 'ja',
    level: 'N2',
    title: 'Summer forecast',
    lines: [{ voice: 'male', text: '気象庁によりますと、今年の夏は平年より気温が高くなる見込みです。特に七月下旬から八月にかけては猛暑日が続く可能性があり、熱中症への注意が呼びかけられています。' }],
    translation: 'According to the Meteorological Agency, this summer is expected to be hotter than average. Very hot days may continue especially from late July into August, and people are being urged to watch out for heatstroke.',
    question: 'What are people being warned about?',
    options: ['Heavy rain in July', 'Heatstroke on very hot days', 'A cooler summer than usual', 'Typhoons in August'],
    answerIndex: 1,
    explanation: '「熱中症への注意が呼びかけられています」: people are urged to be careful about heatstroke.',
  },
  {
    id: 'ja-n1-regions',
    course: 'ja',
    level: 'N1',
    title: 'Regional population',
    lines: [{ voice: 'female', text: '近年、地方の人口減少は深刻さを増しています。若者が進学や就職を機に都市部へ移り住み、そのまま戻らないケースが多いためです。一方で、リモートワークの普及により、地方に住みながら都市の企業で働くという選択肢も生まれつつあります。' }],
    translation: 'In recent years, population decline in the regions has become more serious, because many young people move to cities for university or work and never return. On the other hand, with the spread of remote work, the option of living in the regions while working for city companies is emerging.',
    question: 'What new possibility does the speaker mention?',
    options: ['Young people studying locally again', 'Living in the regions while working for city companies', 'Companies moving their headquarters abroad', 'Cities paying people to move away'],
    answerIndex: 1,
    explanation: '「地方に住みながら都市の企業で働くという選択肢」: living in the regions while working for city companies.',
  },
  {
    id: 'es-a1-cafe',
    course: 'es',
    level: 'A1',
    title: 'At a café',
    lines: [
      { voice: 'male', text: 'Hola, buenos días. ¿Qué te pongo?' },
      { voice: 'female', text: 'Un café con leche y una tostada con tomate, por favor.' },
      { voice: 'male', text: '¿Algo más?' },
      { voice: 'female', text: 'No, gracias. ¿Cuánto es?' },
      { voice: 'male', text: 'Son tres euros con cincuenta.' },
    ],
    translation: 'Hello, good morning. What can I get you? / A white coffee and toast with tomato, please. / Anything else? / No, thanks. How much is it? / It’s three euros fifty.',
    question: 'How much does she pay?',
    options: ['€3.15', '€3.50', '€5.30', '€13.50'],
    answerIndex: 1,
    explanation: '«Tres euros con cincuenta» means €3.50.',
  },
  {
    id: 'es-a1-intro',
    course: 'es',
    level: 'A1',
    title: 'Meeting someone',
    lines: [
      { voice: 'female', text: 'Hola, me llamo Lucía. ¿Y tú?' },
      { voice: 'male', text: 'Yo me llamo Javier. Soy de Sevilla, pero vivo en Madrid.' },
      { voice: 'female', text: '¡Qué bien! ¿Y a qué te dedicas?' },
      { voice: 'male', text: 'Soy profesor de inglés.' },
    ],
    translation: 'Hi, I’m Lucía. And you? / I’m Javier. I’m from Seville, but I live in Madrid. / Great! And what do you do? / I’m an English teacher.',
    question: 'Where does Javier live?',
    options: ['Seville', 'Madrid', 'Barcelona', 'Valencia'],
    answerIndex: 1,
    explanation: '«Soy de Sevilla, pero vivo en Madrid»: he is from Seville but lives in Madrid.',
  },
  {
    id: 'es-a2-directions',
    course: 'es',
    level: 'A2',
    title: 'Asking the way',
    lines: [
      { voice: 'female', text: 'Perdona, ¿sabes dónde está la farmacia?' },
      { voice: 'male', text: 'Sí, sigue todo recto y gira en la segunda calle a la derecha. Está al lado del banco.' },
      { voice: 'female', text: '¿Está lejos?' },
      { voice: 'male', text: 'No, a unos cinco minutos andando.' },
    ],
    translation: 'Excuse me, do you know where the pharmacy is? / Yes, go straight on and take the second street on the right. It’s next to the bank. / Is it far? / No, about five minutes on foot.',
    question: 'Where is the pharmacy?',
    options: ['Next to the bank', 'Opposite the station', 'On the first street on the left', 'Behind the market'],
    answerIndex: 0,
    explanation: '«Está al lado del banco»: it is next to the bank.',
  },
  {
    id: 'es-a2-weekend',
    course: 'es',
    level: 'A2',
    title: 'Last weekend',
    lines: [
      { voice: 'male', text: '¿Qué hiciste el fin de semana?' },
      { voice: 'female', text: 'El sábado fui a la playa con mis amigos y el domingo me quedé en casa porque llovió.' },
      { voice: 'male', text: 'Pues yo vi una película en el cine.' },
    ],
    translation: 'What did you do at the weekend? / On Saturday I went to the beach with my friends, and on Sunday I stayed at home because it rained. / Well, I saw a film at the cinema.',
    question: 'Why did she stay at home on Sunday?',
    options: ['She was tired', 'It rained', 'She had to work', 'She was ill'],
    answerIndex: 1,
    explanation: '«Me quedé en casa porque llovió»: she stayed home because it rained.',
  },
  {
    id: 'es-b1-flat',
    course: 'es',
    level: 'B1',
    title: 'Calling about a flat',
    lines: [
      { voice: 'male', text: 'Buenas tardes, llamo por el piso del anuncio. ¿Sigue disponible?' },
      { voice: 'female', text: 'Sí. Son ochocientos euros al mes, y el agua y la luz no están incluidas.' },
      { voice: 'male', text: 'Vale. ¿Se puede visitar esta semana?' },
      { voice: 'female', text: 'El jueves por la tarde me viene bien, a partir de las seis.' },
    ],
    translation: 'Good afternoon, I’m calling about the flat in the advert. Is it still available? / Yes. It’s eight hundred euros a month, and water and electricity are not included. / OK. Can I see it this week? / Thursday afternoon suits me, from six o’clock.',
    question: 'When can he visit the flat?',
    options: ['Tuesday morning', 'Thursday from 6 p.m.', 'This weekend', 'Thursday at noon'],
    answerIndex: 1,
    explanation: '«El jueves por la tarde… a partir de las seis»: Thursday afternoon, from six.',
  },
  {
    id: 'es-b2-tourism',
    course: 'es',
    level: 'B2',
    title: 'Tourism and housing',
    lines: [
      { voice: 'female', text: 'El turismo aporta mucho dinero, pero en barrios del centro de Barcelona los alquileres se han disparado y muchos vecinos han tenido que irse.' },
      { voice: 'male', text: 'Ya, aunque sin turistas muchos negocios cerrarían. Quizá la solución sea limitar los pisos turísticos en lugar de rechazar el turismo.' },
    ],
    translation: 'Tourism brings in a lot of money, but in central Barcelona neighbourhoods rents have soared and many residents have had to leave. / True, although without tourists many businesses would close. Maybe the solution is to limit tourist flats rather than reject tourism.',
    question: 'What solution does the man suggest?',
    options: ['Banning tourism completely', 'Limiting tourist flats', 'Raising hotel prices', 'Building more hotels'],
    answerIndex: 1,
    explanation: '«Limitar los pisos turísticos en lugar de rechazar el turismo»: limit tourist flats instead of rejecting tourism.',
  },
  {
    id: 'ja-n3-shop',
    course: 'ja',
    level: 'N3',
    title: 'At a clothes shop',
    lines: [
      { voice: 'female', text: 'すみません、このシャツ、もう少し大きいサイズはありますか。' },
      { voice: 'male', text: '申し訳ありません。Lサイズは売り切れなんです。来週の水曜日に入荷する予定ですが。' },
      { voice: 'female', text: 'そうですか。じゃあ、取り置きをお願いできますか。' },
      { voice: 'male', text: 'はい、かしこまりました。' },
    ],
    translation: 'Excuse me, do you have this shirt in a slightly bigger size? / I’m sorry, size L is sold out. It should come in next Wednesday. / I see. Then could you put one aside for me? / Certainly.',
    question: 'What will the woman do?',
    options: ['Ask the shop to keep a shirt for her', 'Buy a smaller size', 'Go to another shop', 'Come back tomorrow'],
    answerIndex: 0,
    explanation: '「取り置きをお願いできますか」: she asks the shop to hold one for her.',
  },
  {
    id: 'ja-n3-voicemail',
    course: 'ja',
    level: 'N3',
    title: 'A voicemail',
    lines: [{ voice: 'male', text: 'もしもし、鈴木です。今日の飲み会ですが、仕事が終わらなくて、三十分ぐらい遅れそうです。先に始めていてください。お店には七時半ごろ着くと思います。' }],
    translation: 'Hello, this is Suzuki. About tonight’s drinks: I can’t finish my work, so I’ll probably be about thirty minutes late. Please start without me. I think I’ll get to the place around 7:30.',
    question: 'What does Suzuki ask the others to do?',
    options: ['Start without him', 'Wait for him', 'Cancel the evening', 'Change the place'],
    answerIndex: 0,
    explanation: '「先に始めていてください」: please start without me.',
  },
  {
    id: 'es-a1-hotel',
    course: 'es',
    level: 'A1',
    title: 'Hotel check-in',
    lines: [
      { voice: 'female', text: 'Buenas tardes. ¿Tiene reserva?' },
      { voice: 'male', text: 'Sí, a nombre de García, para dos noches.' },
      { voice: 'female', text: 'Perfecto. Su habitación es la doscientos doce, en la segunda planta. El desayuno es de siete a diez.' },
    ],
    translation: 'Good afternoon. Do you have a booking? / Yes, under García, for two nights. / Perfect. Your room is 212, on the second floor. Breakfast is from seven to ten.',
    question: 'What is his room number?',
    options: ['212', '202', '220', '112'],
    answerIndex: 0,
    explanation: '«La doscientos doce» is room 212.',
  },
  {
    id: 'es-a2-doctor',
    course: 'es',
    level: 'A2',
    title: 'At the doctor’s',
    lines: [
      { voice: 'male', text: '¿Qué le pasa?' },
      { voice: 'female', text: 'Me duele mucho la cabeza desde ayer y tengo un poco de fiebre.' },
      { voice: 'male', text: 'Tómese este medicamento cada ocho horas y beba mucha agua. Si no mejora en tres días, vuelva.' },
    ],
    translation: 'What’s the matter? / I’ve had a bad headache since yesterday and a slight fever. / Take this medicine every eight hours and drink plenty of water. If you don’t get better in three days, come back.',
    question: 'How often should she take the medicine?',
    options: ['Every eight hours', 'Every three hours', 'Three times a week', 'Once a day'],
    answerIndex: 0,
    explanation: '«Cada ocho horas»: every eight hours.',
  },
  {
    id: 'es-b1-commute',
    course: 'es',
    level: 'B1',
    title: 'A new job',
    lines: [
      { voice: 'female', text: '¿Qué tal el nuevo trabajo?' },
      { voice: 'male', text: 'Bien, aunque tardo casi una hora en llegar. Estoy pensando en mudarme más cerca, pero los pisos en esa zona son bastante caros.' },
      { voice: 'female', text: '¿Y no puedes teletrabajar algún día?' },
      { voice: 'male', text: 'Sí, dos días a la semana, y eso me ayuda mucho.' },
    ],
    translation: 'How’s the new job? / Good, although it takes me almost an hour to get there. I’m thinking of moving closer, but flats in that area are quite expensive. / And can’t you work from home some days? / Yes, two days a week, and that helps me a lot.',
    question: 'What problem does he mention?',
    options: ['The long journey to work', 'A low salary', 'Difficult colleagues', 'Too much work'],
    answerIndex: 0,
    explanation: '«Tardo casi una hora en llegar»: it takes him almost an hour to get there.',
  },
  {
    id: 'es-b2-trains',
    course: 'es',
    level: 'B2',
    title: 'News: free trains',
    lines: [
      {
        voice: 'male',
        text: 'El Gobierno ha anunciado que, a partir del próximo año, los trenes de cercanías serán gratuitos para los menores de dieciocho años. La medida pretende fomentar el transporte público y reducir el uso del coche, aunque algunos expertos dudan de que tenga un impacto significativo en la contaminación.',
      },
    ],
    translation: 'The Government has announced that, from next year, commuter trains will be free for under-18s. The measure aims to encourage public transport and reduce car use, although some experts doubt it will have a significant impact on pollution.',
    question: 'What do some experts doubt?',
    options: ['That it will noticeably reduce pollution', 'That the trains will really be free', 'That young people use trains', 'That it will start next year'],
    answerIndex: 0,
    explanation: '«Dudan de que tenga un impacto significativo en la contaminación»: they doubt it will significantly cut pollution.',
  },
];

/** Items for a course at one level, in order. */
export function listeningFor(course: 'ja' | 'es', level: string): V2ListeningItem[] {
  return LISTENING.filter((i) => i.course === course && i.level === level);
}

/**
 * Options in a stable shuffled order per item (same order every time for the same item), so the
 * correct answer is not always in the position it was written in.
 */
export function shuffledOptions(item: Pick<V2ListeningItem, 'id' | 'options' | 'answerIndex'>): { options: string[]; answerIndex: number } {
  let seed = 0;
  for (const ch of item.id) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) | 0;
  const next = () => {
    seed = (Math.imul(seed ^ (seed >>> 15), 2246822507) + 0x9e3779b9) | 0;
    return ((seed >>> 0) % 1000) / 1000;
  };
  const order = [0, 1, 2, 3];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return { options: order.map((k) => item.options[k]!), answerIndex: order.indexOf(item.answerIndex) };
}
