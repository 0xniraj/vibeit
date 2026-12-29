import diogenesPortrait from '../assets/authors/diogenes.jpg';
import diogenesBlink from '../assets/authors/diogenes-blink.jpg';
import diogenesLookRight from '../assets/authors/diogenes-look-right.jpg';
import diogenesLookLeft from '../assets/authors/diogenes-look-left.jpg';
import franzKafkaPortrait from '../assets/authors/franz-kafka.jpg';
import kafkaBlink from '../assets/authors/franz-kafka-blink.jpg';
import kafkaLookRight from '../assets/authors/franz-kafka-look-right.jpg';
import niccoloMachiavelliPortrait from '../assets/authors/niccolo-machiavelli.jpg';
import machiavelliBlink from '../assets/authors/niccolo-machiavelli-blink.jpg';
import machiavelliLookRight from '../assets/authors/niccolo-machiavelli-look-right.jpg';

export const PARODY_LABEL = (authorName) => `Parody, after ${authorName}`;

export const AUTHORS = [
  {
    id: 'diogenes',
    name: 'Diogenes',
    era: 'c. 412–323 BCE',
    shortRole: 'Cynic philosopher',
    monogram: 'DG',
    portrait: diogenesPortrait,
    portraitBlink: diogenesBlink,
    portraitLookRight: diogenesLookRight,
    portraitLookLeft: diogenesLookLeft,
    portraitAlt: 'Portrait of Diogenes of Sinope',
    quotes: [
      {
        id: 'diogenes-1',
        original: 'When Alexander offered him any boon he liked: "Stand out of my light."',
        source: 'Diogenes Laërtius, Lives of Eminent Philosophers, VI.38 (trans. R.D. Hicks)',
        honest: "Offered anything you wanted, you asked it to step aside so you wouldn't have to stand up.",
        funny: 'When offered any boon he liked: "Step aside—I just got the angle with zero glare on my screen."',
      },
      {
        id: 'diogenes-2',
        original: 'Asked why he begged alms of a statue: "To get practice in being refused."',
        source: 'Diogenes Laërtius, Lives of Eminent Philosophers, VI.49 (trans. R.D. Hicks)',
        honest: 'You keep rehearsing for rejection in places where a yes was never possible.',
        funny: `Asked why he pitched his idea only to friends: "To get practice hearing 'sounds really interesting.'"`,
      },
      {
        id: 'diogenes-3',
        original: '"I am a citizen of the world."',
        source: 'Diogenes Laërtius, Lives of Eminent Philosophers, VI.63 (trans. R.D. Hicks)',
        honest: 'You belong everywhere only because you leave before anyone expects you to stay.',
        funny: 'I am a citizen of the world—currently RSVP\'d "Maybe" across three time zones.',
      },
    ],
  },
  {
    id: 'franz-kafka',
    name: 'Franz Kafka',
    era: '1883–1924',
    shortRole: 'Writer',
    monogram: 'FK',
    portrait: franzKafkaPortrait,
    portraitBlink: kafkaBlink,
    portraitLookRight: kafkaLookRight,
    portraitAlt: 'Portrait of Franz Kafka',
    quotes: [
      {
        id: 'franz-kafka-1',
        original: '"A book must be the axe for the frozen sea within us."',
        source: 'Letter to Oskar Pollak, January 27, 1904 (Briefe 1902–1924)',
        honest: 'You keep buying axes for the frozen sea, then displaying them carefully so they stay clean.',
        funny: 'A book must be the axe for the frozen sea inside us; my nightstand is now a tidy hardware store.',
      },
      {
        id: 'franz-kafka-2',
        original: '"From a certain point onward there is no longer any turning back. That is the point that must be reached."',
        source: 'The Zürau Aphorisms, No. 5 (1917–1918)',
        honest: 'You never reach the point of no return because every "almost done" keeps an exit open.',
        funny: "Past a certain point there's no turning back—so I've built a comfortable little camp two feet before it.",
      },
      {
        id: 'franz-kafka-3',
        original: '"You do not need to leave your room. Remain sitting at your table and listen. Do not even listen, simply wait, be quiet, still and solitary."',
        source: 'The Zürau Aphorisms (1917–1918)',
        honest: 'You do not need to leave your room; you can postpone a hard decision very convincingly from that chair.',
        funny: 'Remain sitting at your table and simply wait—occasionally refreshing the stats, just to confirm nothing changed yet.',
      },
    ],
  },
  {
    id: 'niccolo-machiavelli',
    name: 'Niccolò Machiavelli',
    era: '1469–1527',
    shortRole: 'Diplomat & writer',
    monogram: 'NM',
    portrait: niccoloMachiavelliPortrait,
    portraitBlink: machiavelliBlink,
    portraitLookRight: machiavelliLookRight,
    portraitAlt: 'Portrait of Niccolò Machiavelli',
    quotes: [
      {
        id: 'niccolo-machiavelli-1',
        original: '"I hold it to be true that fortune is the arbiter of one half of our actions, but that she still leaves us to direct the other half, or perhaps a little less."',
        source: 'The Prince, Chapter 25 (trans. W.K. Marriott)',
        honest: 'Fortune controls half your outcomes, which is conveniently enough to excuse ignoring the half you still own.',
        funny: 'Fortune governs half our actions, and the other half we spend adjusting the font size on the plan.',
      },
      {
        id: 'niccolo-machiavelli-2',
        original: '"Every one sees what you appear to be, few really know what you are."',
        source: 'The Prince, Chapter 18 (trans. W.K. Marriott)',
        honest: "Everyone sees what you appear to be, which takes so much upkeep there's barely time to become it.",
        funny: 'Everyone sees your breezy "sounds good!"; nobody sees the twelve minutes spent deleting two exclamation marks.',
      },
      {
        id: 'niccolo-machiavelli-3',
        original: '"It is much safer to be feared than loved, when, of the two, either must be dispensed with."',
        source: 'The Prince, Chapter 17 (trans. W.K. Marriott)',
        honest: "Most people don't choose fear or love; they settle for being mildly liked so no one pushes back.",
        funny: 'It is safer to be feared for your read receipts than loved for replying in four seconds.',
      },
    ],
  },
];

export function getAuthorById(id) {
  return AUTHORS.find((author) => author.id === id) ?? null;
}
