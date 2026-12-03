import type { Lang } from './i18nCore'

export const assistantTopics = ['overview', 'limits', 'purchases', 'comparison'] as const
export type AssistantTopic = (typeof assistantTopics)[number]

interface QuestionGroup {
  label: string
  questions: string[]
}

export const assistantQuestions = {
  ru: {
    overview: {
      label: 'Семейный бюджет',
      questions: [
        'По каким категориям мы уже превысили лимит в этом месяце и на сколько?',
        'Сколько мы ещё можем потратить в каждой категории до конца месяца в пределах лимита?',
        'Сколько семья потратила с начала месяца по сравнению со всем прошлым месяцем?',
        'Сколько мы тратим на еду и как можно сократить эти расходы?',
      ],
    },
    limits: {
      label: 'Лимиты',
      questions: [
        'По каким категориям мы уже использовали от 80% до 100% месячного лимита?',
        'В каких категориях у нас были расходы в этом месяце, но лимит не установлен?',
        'В какой категории осталось меньше всего денег до лимита и сколько именно?',
        'Как распределить остаток каждого лимита по дням до конца месяца, включая сегодня?',
      ],
    },
    purchases: {
      label: 'Мои расходы',
      questions: [
        'Какая из моих записанных трат в этом месяце самая крупная? Покажи дату, категорию и сумму.',
        'По каким категориям распределились мои записанные расходы в этом месяце?',
        'Какие три расхода я записал последними и на какую сумму?',
        'В какой день этого месяца сумма моих записанных расходов была самой большой?',
      ],
    },
    comparison: {
      label: 'Сравнение месяцев',
      questions: [
        'В какой категории мы с начала месяца уже потратили больше, чем за весь прошлый месяц? Где разница самая большая?',
        'Какая категория была самой затратной в прошлом месяце и какая лидирует сейчас?',
        'На что мы потратили деньги в этом месяце впервые по сравнению с прошлым?',
        'По каким категориям в прошлом месяце были расходы, а в этом пока нет?',
      ],
    },
  },
  kk: {
    overview: {
      label: 'Отбасы бюджеті',
      questions: [
        'Осы айда қай санаттар бойынша лимиттен асып кеттік? Қанша теңгеге?',
        'Ай соңына дейін лимиттен аспау үшін әр санатқа тағы қанша жұмсай аламыз?',
        'Осы айдың басынан бері отбасымыз қанша жұмсады? Өткен айдың толық сомасымен салыстыршы.',
        'Тамаққа қанша жұмсап жүрміз және осы шығынды қалай азайта аламыз?',
      ],
    },
    limits: {
      label: 'Лимиттер',
      questions: [
        'Қай санаттарда айлық лимиттің 80–100 пайызын жұмсап қойдық?',
        'Осы айда қай санаттарға ақша жұмсадық, бірақ лимит белгілемедік?',
        'Қай санаттың лимитінде ең аз ақша қалды? Қанша теңге?',
        'Әр санатта қалған соманы бүгіннен бастап ай соңына дейін тең бөлсек, күніне қаншадан келеді?',
      ],
    },
    purchases: {
      label: 'Менің шығындарым',
      questions: [
        'Осы айда жазған ең үлкен шығыным қандай? Күнін, санатын және сомасын көрсетші.',
        'Осы айда жазған шығындарым санаттар бойынша қалай бөлінді?',
        'Соңғы үш шығыным қандай және әрқайсысына қанша жұмсадым?',
        'Осы айда қай күні ең көп ақша жұмсадым? Жазған шығындарымды қосып есептеші.',
      ],
    },
    comparison: {
      label: 'Айларды салыстыру',
      questions: [
        'Осы ай басталғалы қай санаттарға өткен айдың толық сомасынан артық жұмсадық? Ең үлкен айырма қай санатта?',
        'Өткен айда қай санатқа ең көп жұмсадық? Осы айда әзірге қай санат алда?',
        'Өткен айда шығын болмаған қай санаттарға осы айда ақша жұмсадық?',
        'Өткен айда ақша жұмсаған қай санаттарда осы айда әзірге шығын жоқ?',
      ],
    },
  },
  en: {
    overview: {
      label: 'Family budget',
      questions: [
        'Which categories are over budget this month, and by how much?',
        'How much can we still spend in each category this month and stay within its limit?',
        'How much has our family spent so far this month compared with all of last month?',
        'How much are we spending on food, and how could we cut that cost?',
      ],
    },
    limits: {
      label: 'Budget limits',
      questions: [
        'Which categories have used between 80% and 100% of their monthly limit?',
        'Which categories did we spend money on this month without setting a limit?',
        'Which category has the least money left before we hit its limit, and how much is left?',
        'If we spread each remaining budget evenly from today through the end of the month, how much is that per day?',
      ],
    },
    purchases: {
      label: 'My spending',
      questions: [
        'What was my largest recorded expense this month? Show the date, category and amount.',
        'How do my recorded expenses this month break down by category?',
        'What were my three most recent recorded expenses, and how much was each one?',
        'On which day this month did my recorded expenses add up to the most?',
      ],
    },
    comparison: {
      label: 'Compare months',
      questions: [
        'Where have we already spent more this month than in all of last month? Which category has the biggest increase?',
        'Which category cost us the most last month, and which one leads this month so far?',
        'Which categories have spending this month but had none last month?',
        'Which categories had spending last month but have none so far this month?',
      ],
    },
  },
} satisfies Record<Lang, Record<AssistantTopic, QuestionGroup>>
