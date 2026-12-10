/**
 * All kid-facing branding and copy lives here.
 * A theming pass should only need to edit this file (copy) and src/index.css (colors).
 *
 * Concept: a GYM for your brain. Problems are "reps", a session is a "set", strands are "stations",
 * best score is a "PR". Mascot: Volt, an original comic-book kid hero and gym buddy (src/components/Mascot.tsx).
 */
import type { AnswerFormat, Difficulty } from '../templates/types'
import type { BreakId } from '../data/pacing'
import type { EffortId } from '../data/trophies'

export const brand = {
  kidName: 'Beckham',
  kidNickname: 'Beck',
  siteName: "Beck's Brain Gym",
  gradeLabel: 'Grade 4 TEKS',
  tagline: 'Pick a station. Do your reps. Get brain\u2011strong.',

  mascot: {
    name: 'Volt',
    /** Alt text for the mascot illustration. */
    alt: 'Volt, a kid superhero with a mask, a cape, and a lightning-bolt cowlick, lifting a dumbbell',
  },

  school: {
    name: 'River Place Elementary',
    mascot: 'Titans',
  },

  /** Prefix for every localStorage key so this app never collides with sibling apps on the same origin. */
  storagePrefix: 'bbg-',

  /** Landing page headline; one is picked at random per visit. */
  greetings: [
    'Beck vs. Math. Round 1. GO!',
    'Beck: 1, Homework: 0',
    'Welcome back, Beck! Time to pump up that brain.',
    'Stretch those brain muscles, Beck!',
    'Suit up, Beck. The numbers are waiting.',
    'No sweat, Beck. Just reps.',
    'Volt says: let’s lift some numbers!',
    'Your brain called. It wants a workout.',
    'Ready to crunch some numbers, Beck?',
    'Brains are muscles. Let’s flex, Beck!',
    'Titan strength. Titan brain. Let’s go!',
    'Beck is in the building!',
    'Warm up those brain cells, Beck.',
    'Time to multiply your muscles!',
    'Go Titans! Go Beck!',
    'Math reps make strong brains.',
    'Hey Beck! Volt saved you a spot.',
    'Mask on, Beck. Hero mode!',
    'Beck vs. Fractions. Rematch time!',
    'Today’s plan: get smarter. Easy.',
  ],

  /** Shown in the feedback banner after a correct answer. */
  correctMessages: [
    'Nailed it, Beck!',
    'Beck: 1, Math: 0',
    'Beast mode: ON.',
    'Math muscles growing! 💪',
    'KA-POW! Nailed it!',
    'Crushed it!',
    'Clean rep. Next!',
    'Titan power!',
    'Strong brain alert!',
    'That answer lifted heavy!',
    'Correct-a-mundo!',
    'Yes! Brain gains!',
    'Big brain energy, Beck!',
    'ZAP! Right on target.',
    'Perfect form, Beck!',
    'BAM! Nothing but numbers.',
    'You made that look easy.',
    'Ka-ching! Rep counted.',
    'The numbers never stood a chance.',
    'Flex! That was right.',
  ],

  /** Shown in the feedback banner after a wrong answer. Always kind. */
  wrongMessages: [
    'Close! Even champs miss a rep.',
    'No worries. Shake it off, Beck!',
    'Tough one! Let’s check the answer.',
    'Missed rep. You’ll get the next one.',
    'That’s okay. Mistakes make brains stronger.',
    'Roll with it! Look at the answer below.',
    'Oops! Even Volt misses sometimes.',
    'Not this time. The next rep is yours!',
    'Every athlete misses. Keep lifting!',
    'Good try! Let’s see how it works.',
    'Hmm, not quite. Take a peek below.',
    'Almost! Your brain is still warming up.',
    'Chin up, hero. You’ve got this.',
    'Wrong answer, right attitude. Next!',
    'Hard reps grow brains. Keep going!',
  ],

  /** End-of-session messages by score band. */
  sessionComplete: {
    perfect: [
      'Perfect set! Beck: 10, Math: 0.',
      'Flawless! Volt is speechless.',
      '10 for 10. Somebody call the record book!',
      'Perfect set. Is your brain made of steel?',
    ],
    good: [
      'Strong set, Beck! Almost perfect.',
      'Huge gains today!',
      'That brain is getting buff!',
      'Great workout! Volt approves.',
    ],
    mid: [
      'Solid workout! A few more reps and you’ll own this.',
      'Good sweat, Beck. Run it back for a PR?',
      'Getting stronger every set!',
    ],
    rough: [
      'Tough workout! That’s how muscles grow.',
      'Heavy set today. Build back up one rep at a time!',
      'Every champ has hard days. Roll with it!',
      'Shake it off, Beck. The next set is yours.',
    ],
  },

  difficultyLabels: {
    easy: 'Warm-Up',
    medium: 'Workout',
    hard: 'Beast Mode',
  } satisfies Record<Difficulty, string>,

  /** Gym "station" names for each TEKS strand id. The official strand name shows underneath. */
  stations: {
    1: 'Number Crunch',
    2: 'Pattern Press',
    3: 'Shape Up',
    4: 'Graph Gains',
    5: 'Money Muscles',
  } as Record<number, string>,

  /** Hint shown above the answer box, by answer format. */
  answerFormatHints: {
    integer: 'Type a whole number.',
    decimal: 'Type a decimal, like 3.5',
    fraction: 'Type a fraction, like 3/4 or 1 3/4',
    expression: 'Type an expression, like 4 x 6',
    coordinate: 'Type a point, like (2, 3)',
    inequality: 'Type an inequality, like x > 5',
    money: 'Type a money amount, like 12.50',
    'multiple-choice': 'Tap your answer, then hit Check.',
  } as Partial<Record<AnswerFormat, string>>,

  ui: {
    navHome: 'Gym',
    navHistory: 'Workout Log',
    /** Phone tab bar: four tabs share the width, so the short label. */
    navHistoryShort: 'Log',
    navWeakSpots: 'Spot Me',
    navLabel: 'Main',
    homeLinkLabel: "Beck's Brain Gym home",
    allStrands: 'All stations',
    stationsTitle: 'Pick a station',
    strandNotFound: 'Hmm, that station isn’t in this gym.',
    teksLabel: 'TEKS',
    topicCount: (practiced: number, total: number) => `${practiced} of ${total} moves practiced`,
    stationSoon: 'Volt is still setting up this station.',
    topicGo: 'Go',
    topicSoon: 'Soon',
    answerPlaceholder: 'Your answer',
    answerAriaLabel: 'Your answer',
    submitLabel: 'Check',
    choicesGroupLabel: 'Answer choices',
    /** Keyboard tip under the answer buttons (shown only with a mouse/keyboard), e.g. "A, B, C, or D". */
    choiceKeysTip: (letters: string) => `Tip: press ${letters} on your keyboard.`,
    hintButton: 'Need a spot?',
    hintTitle: 'Volt spots you:',
    nextLabel: 'Next rep',
    finishLabel: 'Finish set',
    restartLabel: 'Another set',
    backToStation: 'Back to station',
    repProgress: (n: number, total: number) => `Rep ${n} of ${total}`,
    repStatus: { correct: 'right', wrong: 'missed', current: 'now', todo: 'not done yet' },
    onFire: (n: number) => `${n} in a row. On fire! 🔥`,
    youSaid: 'You said',
    answerWas: 'Answer:',
    sessionCompleteTitle: 'Set complete!',
    newPr: 'New PR!',
    prLabel: (best: number, total: number) => `Your PR here: ${best}/${total}`,
    checkWorkTitle: 'How it works',
    comingSoon: 'Volt is still building this one. Check back soon!',
    noProblemsAtDifficulty: 'No reps at this level yet. Try another one.',
    difficultyGroupLabel: 'How heavy?',
    heroWorkouts: (n: number) => (n === 1 ? '1 workout done' : `${n} workouts done`),
    heroStreak: (n: number) => `${n}-day streak 🔥`,
    heroContinue: 'Keep going:',
    historyTitle: 'Workout Log',
    historyEmpty: 'No workouts yet.',
    historyEmptyCta: 'Hit the gym!',
    historyCols: { date: 'Date', topic: 'Move', level: 'Level', score: 'Score', accuracy: 'Right' },
    weakSpotsTitle: 'Spot Me',
    weakSpotsIntro: 'These moves need a spotter. A few more reps will make them strong.',
    weakSpotsEmpty: 'Nothing to spot yet!',
    weakSpotsEmptySub: 'Do a few workouts. Tricky moves will show up here.',
    weakSpotsCta: 'Practice',
    weakSpotsStats: (errors: number, seen: number) => `Missed ${errors} of ${seen}`,
    printLabel: 'Print',
    printWorksheetLabel: 'Print a worksheet',
    printNotAvailable: (code: string) => `No problems for ${code} yet.`,
    printName: 'Name:',
    printDate: 'Date:',
    printProblems: (n: number) => `${n} problems`,
    answerKeyTitle: 'Answer Key',
    backToPractice: 'Back to practice',
    footer: 'Go Titans! Built for Beck at River Place.',
  },

  /** "What we're doing in class" copy. Module data and dates live in src/data/pacing.ts. */
  pacing: {
    eyebrow: 'This week in class',
    eyebrowBeforeYear: 'First up in 4th grade',
    eyebrowBreak: {
      fall: 'After fall break',
      winter: 'After winter break',
      spring: 'After spring break',
    } satisfies Record<BreakId, string>,
    moduleLabel: (n: number) => `Unit ${n}`,
    /** Label for a review block (a module with `review: true`) in place of "Unit N". */
    reviewLabel: 'STAAR prep',
    wrappingUp: 'Wrapping up',
    /** One short line per module id. */
    moduleBlurbs: {
      1: 'Fractions on a number line, equal fractions, and which one is bigger.',
      2: 'Add and subtract fractions and mixed numbers, plus dot plots.',
      3: 'Decimals, place value up to a billion, and adding and subtracting big numbers.',
      4: '“Times as many,” number patterns, converting units, and money smarts.',
      5: 'Multiply and divide big numbers, leftovers and all.',
      6: 'Points, lines, rays, angles, protractors, and sorting shapes.',
      7: 'The big lifts, one more round. Get STAAR strong!',
    } as Record<number, string>,
    quickStartLabel: 'Warm up on what your class is lifting:',
    showMore: (n: number) => `Show ${n} more`,
    showFewer: 'Show fewer',
    upNext: 'Up next:',
    startsAround: (date: Date) =>
      `around ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`,
    footnote: 'Estimated from the Leander ISD calendar',
    badgeNow: 'In class now',
    badgeNext: 'Coming up',
  },

  /**
   * Core Strength: the foundation skills (src/data/core-skills.ts) every Grade 4 move is built on, plus
   * stretch reps, the "next move" ladder, and the readiness badge. Never call it "3rd grade" or "review".
   */
  core: {
    station: 'Core Strength',
    stationSub: 'The moves every lift is built on',
    intro: 'Strong core, strong lifts. Every 4th-grade move stands on these.',
    /** Chip shown in place of a TEKS code for core skills. */
    chip: 'Core',
    powers: 'Powers up:',
    badgeClassNow: 'Helps in class now',
    /** Class-now card: core skills that power the current module. */
    classNowLabel: 'Build your base:',
    /** Shown next to "Rep 1 of 10" on a Warm-Up set's opening core reps. */
    stretchChip: 'Stretch',
    stretchChipLabel: 'Stretch rep: a core move to get loose',
    /** Topic badge for readiness standards (the ones STAAR tests most). */
    bigLift: '★ Big lift',
    bigLiftLabel: 'Big lift: this one shows up a lot on STAAR',
    /** End-of-set "next move" card. */
    nextTitle: 'Next move',
    nextUp: (level: string) => `Step up to ${level}`,
    nextUpSub: 'You crushed that. Add some weight!',
    nextDown: (level: string) => `Try ${level}`,
    nextDownSub: 'Lighter weight, perfect form. Then build back up.',
    nextCore: (title: string) => `Core move: ${title}`,
    nextCoreSub: 'Strengthen the base under this lift.',
    nextApply: (title: string) => `Use it: ${title}`,
    nextApplySub: 'Your core is ready. Put it to work!',
    /** Spot Me: link from a weak 4th-grade move to the core skill under it. */
    spotCore: (title: string) => `Core move: ${title}`,
  },

  /** Trophy Case (src/data/trophies.ts). Nothing here can be lost, so no copy talks about losing. */
  trophies: {
    nav: 'Trophies',
    navNew: (n: number) => `${n} new`,
    title: 'Trophy Case',
    intro: 'Every set can win something. Collect them all!',
    count: (earned: number, total: number) => `${earned} of ${total} trophies`,
    heroChip: (n: number) => (n === 1 ? '🏆 1 trophy' : `🏆 ${n} trophies`),
    newTag: 'New!',
    earned: 'earned',
    notYet: 'not yet',
    bigWinsTitle: 'Big wins',
    medalsTitle: 'Medals',
    medalsIntro: 'Score 8 or more on a set to win a medal.',
    tierNames: { bronze: 'Bronze', silver: 'Silver', gold: 'Gold' },
    /** Legend, by tier: the level that earns it. */
    tierRule: (level: string) => `8+ on ${level}`,
    coreBadge: 'Core badge',
    coreBadgeRule: '8+ on any level',
    stationCount: (earned: number, total: number) => `${earned} of ${total}`,
    medalName: (tier: string, title: string) => `${tier} medal: ${title}`,
    coreBadgeName: (title: string) => `Core badge: ${title}`,
    championName: (station: string) => `${station} Champ`,
    championClue: (station: string) => `Win a bronze on every move in ${station}.`,
    coreChampionClue: 'Win every Core badge.',
    effort: {
      'first-set': { name: 'Day One', clue: 'Finish your first set.' },
      'sets-10': { name: 'Gym Regular', clue: 'Finish 10 sets.' },
      'sets-25': { name: 'Iron Brain', clue: 'Finish 25 sets.' },
      'sets-50': { name: 'Half-Century', clue: 'Finish 50 sets.' },
      'sets-100': { name: 'Century Club', clue: 'Finish 100 sets.' },
      perfect: { name: 'Flawless', clue: 'Get 10 out of 10 on a set.' },
      'perfect-solo': { name: 'No Spotter Needed', clue: 'Get 10 out of 10 without opening a spot.' },
      'beast-try': { name: 'Beast Unleashed', clue: 'Finish a Beast Mode set. Any score counts!' },
      comeback: { name: 'Comeback Kid', clue: 'Score 8 or more on a move where you once had 5 or less.' },
      'week-3': { name: 'Three-Day Week', clue: 'Work out on 3 different days in one week.' },
      'week-5': { name: 'Five-Day Week', clue: 'Work out on 5 different days in one week.' },
      explorer: { name: 'Gym Explorer', clue: 'Finish a set at all 5 stations.' },
    } satisfies Record<EffortId, { name: string; clue: string }>,
    /** Finish screen. */
    unlockedTitle: (n: number) => (n === 1 ? 'Trophy unlocked!' : `${n} trophies unlocked!`),
    seeCase: 'See your Trophy Case',
  },
}

export type Brand = typeof brand

/** Pick a random item from a message array. */
export function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

/** Namespaced localStorage key, e.g. storageKey('progress') -> 'bbg-progress'. */
export function storageKey(name: string): string {
  return `${brand.storagePrefix}${name}`
}
