import type { Difficulty, GeneratedProblem, ProblemTemplate } from '../types'
import { randInt } from '../../utils/math'
import { frequencyTable } from '../../utils/svg'
import { dataTable } from '../../utils/svg-decimals'
import { formatMoney, multipleChoice, pick, sample, shuffle, withCommas } from '../../utils/place-value'

// 4.10A Fixed vs variable expenses
// 4.10B Profit
// 4.10C Saving options
// 4.10D Spend, save, share
// 4.10E Banks and credit unions

const NAMES = ['Beck', 'Maya', 'Luis', 'Ava', 'Jayden', 'Sofia', 'Noah', 'Priya', 'Mateo', 'Zoe', 'Ethan', 'Camila']

/** A multiple-choice question from a fixed pool item: correct option plus at least 3 wrong ones. */
interface PoolItem {
  stem: string
  correct: string
  wrong: string[]
  hint: string
  why: string
}

function fromPool(items: readonly PoolItem[]): GeneratedProblem {
  const item = pick(items)
  const mc = multipleChoice(item.stem, item.correct, shuffle(item.wrong))
  return {
    ...mc,
    answerFormat: 'multiple-choice',
    hint: item.hint,
    checkWork: `${item.why} (${mc.letter}).`,
  }
}

// ===========================================================================
// 4.10A  Fixed and variable expenses
// ===========================================================================

const FIXED = [
  'rent for an apartment that is $1,250 every month',
  'a car payment of $310 every month',
  'a phone plan that costs $45 every month',
  'a streaming service that costs $12 every month',
  'karate lessons that cost $80 every month',
  'an internet plan that costs $60 every month',
  'car insurance that costs $120 every month',
]

const VARIABLE = [
  'groceries for the family',
  'gas for the car',
  'eating out at restaurants',
  'the electric bill, which goes up in the hot Texas summer',
  'the water bill, which changes with how much water is used',
  'movie tickets and snacks',
  'birthday gifts for friends',
  'new clothes and shoes',
]

const EXPENSE_HINT = 'A fixed expense costs the same amount every time. A variable expense can change.'

function a410FixedOrVariable(): GeneratedProblem {
  const fixed = Math.random() < 0.5
  const item = pick(fixed ? FIXED : VARIABLE)
  const who = pick(['The Garcia family', "Beck's family", 'Ms. Lee', 'Coach Brown', 'The Nguyen family'])
  return {
    questionText: `${who} pays for ${item}. Is this a fixed expense or a variable expense?`,
    correctAnswer: fixed ? 'Fixed' : 'Variable',
    choices: ['Fixed', 'Variable'],
    answerFormat: 'multiple-choice',
    hint: EXPENSE_HINT,
    checkWork: fixed
      ? `It costs the same amount each month, so it is a fixed expense.`
      : `The amount can change from month to month, so it is a variable expense.`,
  }
}

function a410WhichOneMC(): GeneratedProblem {
  const askVariable = Math.random() < 0.5
  const correct = pick(askVariable ? VARIABLE : FIXED)
  const wrong = sample(askVariable ? FIXED : VARIABLE, 3)
  const kind = askVariable ? 'variable' : 'fixed'
  const mc = multipleChoice(`Which of these is a ${kind} expense?`, correct, wrong)
  return {
    ...mc,
    answerFormat: 'multiple-choice',
    hint: EXPENSE_HINT,
    checkWork: askVariable
      ? `${capitalize(correct)} can cost a different amount each time, so it is variable. The others cost the same every month (${mc.letter}).`
      : `${capitalize(correct)} costs the same amount every month, so it is fixed. The others can change (${mc.letter}).`,
  }
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

const TABLE_EXPENSES = ['Phone', 'Internet', 'Water', 'Electric', 'Swim lessons', 'Pet care', 'Lunches', 'Bus pass', 'Gas']

function a410TableMC(): GeneratedProblem {
  const names = sample(TABLE_EXPENSES, 4)
  const askVariable = Math.random() < 0.5
  const oddIdx = randInt(0, 3)
  const months = ['Jan', 'Feb', 'Mar']
  const rows = names.map((name, i) => {
    const isOdd = i === oddIdx
    const varies = askVariable ? isOdd : !isOdd
    const base = randInt(6, 30) * 5
    if (!varies) return [name, ...months.map(() => formatMoney(base * 100, true))]
    const vals = new Set<number>()
    while (vals.size < 3) vals.add(base + randInt(-4, 6) * 5 + randInt(0, 1) * 3)
    return [name, ...[...vals].map((v) => formatMoney(v * 100, true))]
  })
  const kind = askVariable ? 'variable' : 'fixed'
  const mc = multipleChoice(
    `The table shows what a family paid for four expenses. Based on the table, which is a ${kind} expense?`,
    names[oddIdx], names.filter((_, i) => i !== oddIdx),
  )
  return {
    ...mc,
    answerFormat: 'multiple-choice',
    figureSvg: dataTable({
      title: 'Family Expenses',
      headers: ['Expense', ...months],
      rows,
      ariaLabel: `Table of four family expenses for January, February, and March: ${names.join(', ')}`,
    }),
    hint: `Read across each row. Does the amount stay the same or change?`,
    checkWork: askVariable
      ? `${names[oddIdx]} changes from month to month, so it is variable. The other three cost the same each month (${mc.letter}).`
      : `${names[oddIdx]} costs the same every month, so it is fixed. The other three change (${mc.letter}).`,
  }
}

// ===========================================================================
// 4.10B  Profit
// ===========================================================================

const PROFIT_HINT = 'Profit = money earned (income) minus money spent (costs).'

function b410ProfitSimple(): GeneratedProblem {
  const who = pick(NAMES)
  const ctx = pick([
    { sale: 'lemonade stand', costs: 'lemons, sugar, and cups' },
    { sale: 'bake sale table', costs: 'flour, sugar, and chocolate chips' },
    { sale: 'dog-washing business', costs: 'soap and towels' },
    { sale: 'bracelet stand', costs: 'beads and string' },
  ])
  const cost = randInt(4, 25)
  const income = cost + randInt(5, 40)
  return {
    questionText: `${who}'s ${ctx.sale} earned $${income}. ${who} spent $${cost} on ${ctx.costs}. What was the profit?`,
    correctAnswer: formatMoney((income - cost) * 100),
    answerFormat: 'money',
    hint: PROFIT_HINT,
    checkWork: `Profit = $${income} − $${cost} = $${income - cost}.`,
  }
}

function b410ProfitTwoStep(): GeneratedProblem {
  const who = pick(NAMES)
  const priceCents = pick([25, 50, 75, 100, 125, 150, 200])
  const count = randInt(12, 30)
  const income = priceCents * count
  const cost = randInt(Math.max(1, Math.floor(income * 0.3 / 25)), Math.floor(income * 0.75 / 25)) * 25
  const item = pick([
    { sold: 'cups of lemonade', where: 'at a lemonade stand' },
    { sold: 'cookies', where: 'at the school bake sale' },
    { sold: 'bags of popcorn', where: 'at a soccer game' },
    { sold: 'friendship bracelets', where: 'at a craft fair' },
  ])
  const profit = income - cost
  return {
    questionText: `${who} sold ${count} ${item.sold} ${item.where} for ${formatMoney(priceCents)} each. Supplies cost ${formatMoney(cost)}. What was ${who}'s profit?`,
    correctAnswer: formatMoney(profit),
    answerFormat: 'money',
    hint: `First find the total income. ${PROFIT_HINT}`,
    checkWork: `Income: ${count} × ${formatMoney(priceCents)} = ${formatMoney(income)}. Profit: ${formatMoney(income)} − ${formatMoney(cost)} = ${formatMoney(profit)}.`,
  }
}

function b410ProfitTable(): GeneratedProblem {
  const goods = sample([
    { name: 'Cookies', price: [25, 50] },
    { name: 'Brownies', price: [75, 100, 125] },
    { name: 'Cupcakes', price: [100, 150] },
    { name: 'Muffins', price: [50, 75] },
  ], 2)
  const sold = goods.map((g) => ({ name: g.name, n: randInt(10, 30), price: pick(g.price) }))
  const income = sold.reduce((s, g) => s + g.n * g.price, 0)
  const costNames = sample(['Flour and sugar', 'Chocolate chips', 'Paper bags', 'Eggs and butter', 'Napkins'], randInt(2, 3))
  // each cost is a nickel amount from $1.00 to $6.00; total costs stay under 80% of income
  let costs: { name: string; amt: number }[]
  do costs = costNames.map((name) => ({ name, amt: randInt(20, 120) * 5 }))
  while (costs.reduce((s, c) => s + c.amt, 0) > income * 0.8)
  const totalCost = costs.reduce((s, c) => s + c.amt, 0)
  const profit = income - totalCost
  const rows: [string, string][] = [
    ...sold.map((g): [string, string] => [`${g.name} sold`, `${g.n} at ${formatMoney(g.price)} each`]),
    ...costs.map((c): [string, string] => [`Cost: ${c.name.toLowerCase()}`, formatMoney(c.amt)]),
  ]
  return {
    questionText: 'The Armadillo Club held a bake sale. The table shows what they sold and what they spent. What was their profit?',
    correctAnswer: formatMoney(profit),
    answerFormat: 'money',
    figureSvg: frequencyTable({
      title: 'Armadillo Club Bake Sale',
      headers: ['Item', 'Amount'],
      rows,
      ariaLabel: 'Table of bake sale items sold and costs',
    }),
    hint: 'Find the total income from both items. Then find the total costs. Subtract.',
    checkWork: `Income: ${sold.map((g) => `${g.n} × ${formatMoney(g.price)} = ${formatMoney(g.n * g.price)}`).join('; ')}; total ${formatMoney(income)}. ` +
      `Costs: ${costs.map((c) => formatMoney(c.amt)).join(' + ')} = ${formatMoney(totalCost)}. Profit: ${formatMoney(income)} − ${formatMoney(totalCost)} = ${formatMoney(profit)}.`,
  }
}

// ===========================================================================
// 4.10C  Saving options
// ===========================================================================

function c410Easy(): GeneratedProblem {
  const who = pick(NAMES)
  return fromPool([
    {
      stem: 'Which place to save money can pay you interest?',
      correct: 'a savings account at a bank',
      wrong: ['a piggy bank', 'a jar on a shelf', 'a wallet', 'a shoebox under the bed'],
      hint: 'Interest is extra money paid to you for saving.',
      why: 'Banks and credit unions pay interest on savings accounts. A piggy bank, jar, or wallet does not',
    },
    {
      stem: 'What is interest on a savings account?',
      correct: 'extra money the bank pays you for keeping your money there',
      wrong: ['money you pay to buy a piggy bank', 'money you spend on snacks', 'a gift you give to a friend', 'money you lose when you save'],
      hint: 'Think about why people put savings in a bank.',
      why: 'Interest is extra money the bank pays you for saving with it',
    },
    {
      stem: `${who} keeps savings in a piggy bank at home. What is one advantage?`,
      correct: 'the money is easy to get any time',
      wrong: ['the money earns interest', 'the money is insured if it gets lost', 'the money grows bigger each month'],
      hint: 'An advantage is something good about a choice.',
      why: 'A piggy bank is right at home, so the money is easy to get. It does not earn interest',
    },
  ])
}

function c410Medium(): GeneratedProblem {
  const who = pick(NAMES)
  const goal = pick(['a new bike', 'a video game console', 'a skateboard', 'a trip to Schlitterbahn'])
  return fromPool([
    {
      stem: `${who} keeps $50 in a piggy bank. What is one disadvantage of saving this way?`,
      correct: 'the money does not earn interest',
      wrong: ['the money earns too much interest', 'the bank decides when the money can be used', 'the money is protected by the bank', 'the money is hard to get when needed'],
      hint: 'A disadvantage is something not as good about a choice.',
      why: 'Money in a piggy bank stays the same. It does not earn interest, and it could be lost or spent easily',
    },
    {
      stem: `${who} puts savings in a savings account instead of a piggy bank. What is one disadvantage?`,
      correct: 'it is harder to get the money right away',
      wrong: ['the money does not earn interest', 'the money is less safe than at home', 'the money can never be taken out'],
      hint: 'A bank keeps money safe and pays interest. What is less handy about it?',
      why: 'A savings account is safe and earns interest, but you have to visit the bank or use an app or ATM to get your money',
    },
    {
      stem: `${who} is saving for ${goal} next year and wants the savings to grow. What is the best choice?`,
      correct: 'put the money in a savings account that pays interest',
      wrong: ['keep the money in a piggy bank', 'carry the money in a backpack', 'spend a little of it each week', 'hide the money in a sock drawer'],
      hint: 'Which choice adds money to the savings over time?',
      why: 'Only a savings account pays interest, so the savings grow while they wait',
    },
  ])
}

function c410Hard(): GeneratedProblem {
  const who = pick(NAMES)
  if (Math.random() < 0.5) {
    // savings account total after 1 year
    const per = pick([10, 20, 25])
    const interestPer = per === 25 ? 1 : pick([1, 2])
    const groups = randInt(2, 8)
    const saved = per * groups
    const interest = interestPer * groups
    const mc = multipleChoice(
      `A savings account pays $${interestPer} in interest each year for every $${per} saved. ${who} puts $${saved} in the account. How much money will ${who} have after 1 year?`,
      `$${saved + interest}`,
      [`$${interest}`, `$${saved + interestPer}`, `$${saved + per}`, `$${saved}`],
    )
    return {
      ...mc,
      answerFormat: 'multiple-choice',
      hint: `How many groups of $${per} are in $${saved}?`,
      checkWork: `$${saved} ÷ $${per} = ${groups} groups. Interest: ${groups} × $${interestPer} = $${interest}. Total: $${saved} + $${interest} = $${saved + interest} (${mc.letter}).`,
    }
  }
  // piggy bank vs savings account
  const other = pick(NAMES.filter((n) => n !== who))
  const per = pick([10, 20])
  const interestPer = pick([1, 2])
  const groups = randInt(3, 9)
  const saved = per * groups
  const diff = interestPer * groups
  const mc = multipleChoice(
    `${who} puts $${saved} in a piggy bank. ${other} puts $${saved} in a savings account that pays $${interestPer} each year for every $${per} saved. After 1 year, how much more money does ${other} have than ${who}?`,
    `$${diff}`,
    [`$${saved + diff}`, `$${interestPer}`, '$0', `$${saved}`],
  )
  return {
    ...mc,
    answerFormat: 'multiple-choice',
    hint: `Does the piggy bank add any money?`,
    checkWork: `The piggy bank still has $${saved}. The account earns ${groups} × $${interestPer} = $${diff}, so ${other} has $${diff} more (${mc.letter}).`,
  }
}

// ===========================================================================
// 4.10D  Spend, save, share
// ===========================================================================

const SPEND = ['buying a new video game', 'buying a snack at the movies', 'buying a Spurs T-shirt', 'buying tacos with friends']
const SAVE = ['putting money in a savings account', 'adding money to a college savings account', 'keeping money in a piggy bank for a new bike', 'putting money aside for a trip next summer']
const SHARE = ['giving money to the animal shelter', 'donating to a food bank', 'buying a toy for a toy drive', 'giving money to help after a flood']

function d410WhichKindMC(): GeneratedProblem {
  const pools = { spending: SPEND, saving: SAVE, sharing: SHARE }
  const kind = pick(['spending', 'saving', 'sharing'] as const)
  const correct = pick(pools[kind])
  const others = (Object.keys(pools) as (keyof typeof pools)[]).filter((k) => k !== kind)
  const wrong = [pick(pools[others[0]]), pick(pools[others[1]]), ...shuffle([...pools[others[0]], ...pools[others[1]]])]
  const mc = multipleChoice(`Which is an example of ${kind} money?`, correct, wrong)
  const meaning = { spending: 'Spending means using money to buy things you want or need now.', saving: 'Saving means keeping money to use later.', sharing: 'Sharing means giving money to help others.' }
  return {
    ...mc,
    answerFormat: 'multiple-choice',
    hint: `Spend = buy now. Save = keep for later. Share = give to help others.`,
    checkWork: `${meaning[kind]} ${capitalize(correct)} is ${kind} (${mc.letter}).`,
  }
}

function d410Allowance(): GeneratedProblem {
  const who = pick(NAMES)
  const kind = randInt(0, 2)
  if (kind === 0) {
    const total = randInt(4, 10) * 5
    const save = randInt(1, total / 5 - 2) * 5
    const share = randInt(1, Math.min(5, total - save - 1))
    const spend = total - save - share
    return {
      questionText: `${who} gets $${total} for allowance. ${who} saves $${save} and shares $${share}. The rest is for spending. How much can ${who} spend?`,
      correctAnswer: formatMoney(spend * 100),
      answerFormat: 'money',
      hint: 'Take the saving and sharing money out of the allowance.',
      checkWork: `$${total} − $${save} − $${share} = $${spend}.`,
    }
  }
  if (kind === 1) {
    const total = randInt(5, 15) * 4
    const save = total / 2
    const share = randInt(1, total / 4)
    const spend = total - save - share
    return {
      questionText: `${who} earns $${total} doing chores. ${who} saves half, gives $${share} to charity, and spends the rest. How much does ${who} spend?`,
      correctAnswer: formatMoney(spend * 100),
      answerFormat: 'money',
      hint: 'First find half of the money. Then take out the sharing money.',
      checkWork: `Half of $${total} is $${save}. $${total} − $${save} − $${share} = $${spend}.`,
    }
  }
  const weekly = pick([150, 200, 250, 300, 350, 400, 500])
  const weeks = randInt(6, 12)
  return {
    questionText: `Each week, ${who} puts ${formatMoney(weekly)} of allowance into a college savings account. How much will ${who} have saved after ${weeks} weeks?`,
    correctAnswer: formatMoney(weekly * weeks),
    answerFormat: 'money',
    hint: 'The same amount goes in every week. Multiply.',
    checkWork: `${weeks} × ${formatMoney(weekly)} = ${formatMoney(weekly * weeks)}.`,
  }
}

function d410PlanMC(): GeneratedProblem {
  const who = pick(NAMES)
  const total = randInt(4, 8) * 10
  const minShare = pick([3, 4, 5])
  const half = total / 2
  const plan = (spend: number, save: number, share: number) => `Spend $${spend}, save $${save}, share $${share}`
  // correct: uses all money, saves at least half, shares at least minShare
  let save: number
  let share: number
  let spend: number
  do {
    save = half + randInt(0, 2) * 5
    share = minShare + randInt(0, 3)
    spend = total - save - share
  } while (spend < 5)
  const correct = plan(spend, save, share)
  const lowSave = half - randInt(2, 5)
  const wrong = [
    plan(total - lowSave - share, lowSave, share), // saves less than half
    plan(spend + share - (minShare - 1), save, minShare - 1), // shares too little
    plan(spend + 5, save, share), // adds up to more than the allowance
    plan(spend - 2, save, share), // leaves money out
  ]
  const fund = pick(['college savings account', 'savings account', 'piggy bank'])
  const mc = multipleChoice(
    `${who} gets $${total}. ${who}'s plan: save at least half in a ${fund}, share at least $${minShare}, and use all of the money. Which plan works?`,
    correct, wrong,
  )
  return {
    ...mc,
    answerFormat: 'multiple-choice',
    hint: `Check all three rules for each plan, including that the parts add up to $${total}.`,
    checkWork: `Half of $${total} is $${half}. ${correct}: $${spend} + $${save} + $${share} = $${total}, $${save} is at least $${half}, and $${share} is at least $${minShare} (${mc.letter}).`,
  }
}

// ===========================================================================
// 4.10E  Banks and credit unions
// ===========================================================================

function e410Easy(): GeneratedProblem {
  return fromPool([
    {
      stem: 'Why do many people keep their money in a bank or credit union?',
      correct: 'to keep it safe',
      wrong: ['so they can never take it out', 'so the bank can spend it for them', 'because banks give free money to everyone'],
      hint: 'Think about what could happen to a lot of cash kept at home.',
      why: 'Banks and credit unions keep money safe, and you can still take it out when you need it',
    },
    {
      stem: 'What does it mean to borrow money?',
      correct: 'to get money now and pay it back later',
      wrong: ['to get money as a gift you never pay back', 'to put money into a savings account', 'to earn money by doing chores'],
      hint: 'If you borrow a library book, what do you have to do with it?',
      why: 'Borrowing means using money now and paying it back later, usually with interest',
    },
    {
      stem: 'What is a deposit?',
      correct: 'putting money into your account',
      wrong: ['taking money out of your account', 'money the bank lends to you', 'the cost of borrowing money'],
      hint: 'You make a deposit when you bring money to the bank.',
      why: 'A deposit is money you put into your account',
    },
    {
      stem: 'Which is something a bank or credit union does?',
      correct: 'lends money to people who need to borrow',
      wrong: ['gives away money that never has to be paid back', 'decides what you are allowed to buy', 'prints new dollar bills'],
      hint: 'Banks keep money safe, and they do one more big job with it.',
      why: 'Banks and credit unions keep money safe and lend money to borrowers',
    },
  ])
}

function e410Medium(): GeneratedProblem {
  const person = pick(['Mr. Lopez', 'Ms. Patel', 'Mrs. Johnson', 'Mr. Kim', 'Coach Rivera'])
  const thing = pick(['a truck', 'a house', 'a taco food truck', 'a new roof'])
  const lender = pick(['a credit union', 'a bank'])
  const askLender = Math.random() < 0.5
  const L = capitalize(lender.replace(/^a /, 'the '))
  if (Math.random() < 0.75) {
    const mc = multipleChoice(
      `${person} gets a loan from ${lender} to buy ${thing}. Who is the ${askLender ? 'lender' : 'borrower'}?`,
      askLender ? L.toLowerCase() : person,
      [askLender ? person : L.toLowerCase(), 'the seller', `${person}'s neighbor`],
    )
    return {
      ...mc,
      answerFormat: 'multiple-choice',
      hint: `The lender gives the loan. The borrower gets the loan and pays it back.`,
      checkWork: `${L} gives the money, so it is the lender. ${person} gets the money and pays it back, so ${person} is the borrower (${mc.letter}).`,
    }
  }
  const mc = multipleChoice(
    `${person} borrows money from ${lender} to buy ${thing}. What extra money will ${person} most likely pay back on top of the amount borrowed?`,
    'interest', ['a deposit', 'a profit', 'an allowance'],
  )
  return {
    ...mc,
    answerFormat: 'multiple-choice',
    hint: `Lenders charge borrowers for using their money.`,
    checkWork: `Borrowers pay back the amount borrowed plus interest (${mc.letter}).`,
  }
}

function e410Hard(): GeneratedProblem {
  const person = pick(['Ms. Garcia', 'Mr. Allen', 'Mrs. Davis', 'Mr. Nguyen'])
  const thing = pick(['fix a car', 'buy a lawn mower for a yard business', 'fix an air conditioner', 'buy a new refrigerator'])
  const kind = randInt(0, 2)
  if (kind === 0) {
    const borrowed = randInt(3, 20) * 100
    const interest = randInt(2, 15) * 10
    const paid = borrowed + interest
    const mc = multipleChoice(
      `${person} borrows $${withCommas(borrowed)} from a bank to ${thing}. ${person} pays back $${withCommas(paid)} in all. How much interest did ${person} pay?`,
      `$${withCommas(interest)}`,
      [`$${withCommas(paid)}`, `$${withCommas(borrowed)}`, `$${withCommas(paid + borrowed)}`],
    )
    return {
      ...mc,
      answerFormat: 'multiple-choice',
      hint: `Interest is the extra amount paid back on top of what was borrowed.`,
      checkWork: `$${withCommas(paid)} − $${withCommas(borrowed)} = $${withCommas(interest)} in interest (${mc.letter}).`,
    }
  }
  if (kind === 1) {
    const borrowed = randInt(5, 30) * 100
    const yearly = randInt(3, 12) * 10
    const years = randInt(2, 3)
    const total = borrowed + yearly * years
    const mc = multipleChoice(
      `${person} borrows $${withCommas(borrowed)} from a credit union. The credit union charges $${yearly} in interest each year. ${person} pays everything back after ${years} years. How much does ${person} pay back in all?`,
      `$${withCommas(total)}`,
      [`$${withCommas(borrowed + yearly)}`, `$${withCommas(yearly * years)}`, `$${withCommas(borrowed + yearly + years)}`, `$${withCommas(borrowed - yearly * years)}`],
    )
    return {
      ...mc,
      answerFormat: 'multiple-choice',
      hint: `Find the interest for all ${years} years first.`,
      checkWork: `Interest: ${years} × $${yearly} = $${yearly * years}. Total: $${withCommas(borrowed)} + $${yearly * years} = $${withCommas(total)} (${mc.letter}).`,
    }
  }
  return fromPool([
    {
      stem: 'How can a bank pay interest to people who save money there?',
      correct: 'it lends the saved money to borrowers, who pay the bank interest',
      wrong: ['it prints new money to pay the savers', 'it charges savers a fee to keep their money', 'it keeps all the money locked away and never uses it'],
      hint: 'Banks do two jobs with money: keep it safe and lend it.',
      why: 'Banks lend out saved money. Borrowers pay interest, and the bank shares some of it with savers',
    },
    {
      stem: 'Which is the best reason to keep a large amount of money in a bank or credit union instead of at home?',
      correct: 'it is protected from loss or theft and can earn interest',
      wrong: ['the money can never be spent', 'it is easier to get than cash in your pocket', 'the bank pays all of your bills for free'],
      hint: 'Think about safety and growth.',
      why: 'Banks and credit unions keep money safe, and savings accounts can earn interest',
    },
  ])
}

// ===========================================================================
// Registry
// ===========================================================================

function tpl(id: string, teksCode: string, title: string, difficulty: Difficulty, answerFormat: ProblemTemplate['answerFormat'], generate: () => GeneratedProblem): ProblemTemplate {
  return { id: `${teksCode}-${id}-${difficulty}`, teksCode, strand: 5, title, difficulty, answerFormat, generate }
}

export const teks410Templates: ProblemTemplate[] = [
  tpl('fixed-or-variable', '4.10A', 'Fixed or variable?', 'easy', 'multiple-choice', a410FixedOrVariable),
  tpl('which-expense', '4.10A', 'Pick the fixed or variable expense', 'medium', 'multiple-choice', a410WhichOneMC),
  tpl('expense-table', '4.10A', 'Expenses from a table', 'hard', 'multiple-choice', a410TableMC),

  tpl('profit', '4.10B', 'Profit', 'easy', 'money', b410ProfitSimple),
  tpl('profit-two-step', '4.10B', 'Profit from sales', 'medium', 'money', b410ProfitTwoStep),
  tpl('profit-table', '4.10B', 'Bake sale profit', 'hard', 'money', b410ProfitTable),

  tpl('saving-basics', '4.10C', 'Ways to save', 'easy', 'multiple-choice', c410Easy),
  tpl('saving-tradeoffs', '4.10C', 'Advantages and disadvantages', 'medium', 'multiple-choice', c410Medium),
  tpl('interest', '4.10C', 'Saving with interest', 'hard', 'multiple-choice', c410Hard),

  tpl('spend-save-share', '4.10D', 'Spend, save, or share?', 'easy', 'multiple-choice', d410WhichKindMC),
  tpl('allowance', '4.10D', 'Split an allowance', 'medium', 'money', d410Allowance),
  tpl('budget-plan', '4.10D', 'Which plan works?', 'hard', 'multiple-choice', d410PlanMC),

  tpl('bank-basics', '4.10E', 'What banks do', 'easy', 'multiple-choice', e410Easy),
  tpl('lender-borrower', '4.10E', 'Lenders and borrowers', 'medium', 'multiple-choice', e410Medium),
  tpl('borrowing-cost', '4.10E', 'The cost of borrowing', 'hard', 'multiple-choice', e410Hard),
]
