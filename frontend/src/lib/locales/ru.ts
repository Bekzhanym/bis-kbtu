// Russian is the source dictionary: every key lives here, kk and en must have the same keys.
// {name} placeholders are filled in by t(key, { name }).
export const ru = {
  'app.title': 'Семейный бюджет',
  'nav.home': 'Главная', 'nav.transactions': 'Расходы', 'nav.report': 'Отчёт', 'nav.assistant': 'Помощник', 'nav.admin': 'Управление', 'nav.profile': 'Профиль',
  'header.logout': 'Выйти', 'header.language': 'Язык',
  'month.prev': 'Предыдущий месяц', 'month.next': 'Следующий месяц',
  'login.title': 'Вход', 'login.subtitle': 'Family Budget Tracker: семейные расходы и лимиты по месяцам',
  'login.password': 'Пароль', 'login.submit': 'Войти', 'login.busy': 'Вход…',
  'login.noAccount': 'Нет аккаунта?', 'login.register': 'Зарегистрироваться',
  'login.demo': 'Демо-аккаунты', 'login.demoPassword': 'Пароль у всех:', 'role.admin': 'админ', 'role.member': 'участник',
  'register.title': 'Регистрация',
  'register.subtitle': 'Новый аккаунт получает роль «участник». Права администратора выдаёт админ семьи.',
  'register.name': 'Имя и фамилия', 'register.password': 'Пароль', 'register.passwordHint': 'Минимум 8 символов, буквы и цифры',
  'register.confirm': 'Повторите пароль', 'register.submit': 'Создать аккаунт', 'register.busy': 'Создаём…',
  'register.haveAccount': 'Уже есть аккаунт?', 'register.login': 'Войти',
  'dashboard.hello': 'Привет', 'dashboard.subtitle': 'Сводка семейного бюджета за месяц',
  'transactions.title': 'Расходы', 'transactions.mine': 'Ваши расходы. Заметки видны только вам.',
  'transactions.all': 'Все расходы семьи. Чужие заметки скрыты.',
  'report.title': 'Месячный отчёт', 'report.subtitle': 'Общие итоги семьи. Email и заметки в отчёт не попадают.',
  'profile.title': 'Профиль', 'profile.role': 'Роль',
  'admin.title': 'Управление', 'admin.subtitle': 'Доступно только администраторам семьи',

  // common
  'common.choose': '— выберите —', 'common.save': 'Сохранить', 'common.cancel': 'Отмена', 'common.edit': 'Изменить',
  'common.delete': 'Удалить', 'common.saving': 'Сохранение…', 'common.loading': 'Загрузка…', 'common.close': 'Закрыть',
  'common.category': 'Категория', 'common.amount': 'Сумма', 'common.date': 'Дата', 'common.note': 'Заметка',
  'common.limit': 'Лимит', 'common.spent': 'Потрачено', 'common.remaining': 'Остаток', 'common.name': 'Название',
  'common.description': 'Описание', 'common.spentOf': '{spent} из {limit}', 'common.noLimit': 'без лимита',
  'common.perMonth': '(за месяц)', 'common.limitSum': 'Сумма лимитов', 'common.enable': 'Включить', 'common.noData': 'нет данных',
  'common.overBy': 'превышен на {amount}', 'common.left': 'осталось {amount}',

  // validation
  'v.required': 'Обязательное поле', 'v.maxLen': 'Не длиннее {max} символов',
  'v.emailEmpty': 'Введите email', 'v.emailLong': 'Слишком длинный email', 'v.emailBad': 'Некорректный email',
  'v.passwordEmpty': 'Введите пароль', 'v.passwordShort': 'Минимум 8 символов', 'v.passwordWeak': 'Пароль должен содержать буквы и цифры',
  'v.amountEmpty': 'Введите сумму', 'v.amountNaN': 'Сумма должна быть числом', 'v.amountPositive': 'Сумма должна быть больше 0',
  'v.amountDecimals': 'Не больше 2 знаков после запятой', 'v.amountBig': 'Слишком большая сумма',
  'v.dateEmpty': 'Укажите дату', 'v.dateBad': 'Некорректная дата', 'v.dateMissing': 'Такой даты нет',
  'v.yearRange': 'Год должен быть от {min} до {max}', 'v.monthEmpty': 'Выберите месяц', 'v.monthBad': 'Некорректный месяц',
  'v.categoryEmpty': 'Выберите категорию', 'v.passwordsMismatch': 'Пароли не совпадают',
  'v.currentPasswordEmpty': 'Введите текущий пароль', 'v.passwordSame': 'Новый пароль совпадает со старым',
  'v.dayRange': 'День от 1 до 28', 'v.dateFuture': 'Дата в будущем: расход ещё не случился',
  'v.positive': 'Введите положительное число', 'v.range': '«От» больше, чем «до»',

  // server errors
  'err.offline': 'Сервер недоступен. Запущен ли backend?',
  'err.badLogin': 'Неверный email или пароль', 'err.emailTaken': 'Этот email уже зарегистрирован',
  'err.session': 'Сессия истекла, войдите снова', 'err.adminOnly': 'Нужны права администратора',
  'err.wrongPassword': 'Текущий пароль неверный', 'err.categoryInactive': 'Категория не существует или отключена',
  'err.categoryExists': 'Такая категория уже есть', 'err.limitExists': 'Для этой категории уже есть лимит на этот месяц',
  'err.ownOnly': 'Можно изменять только свои расходы', 'err.allAdminOnly': 'Все расходы семьи видит только администратор',
  'err.lastAdmin': 'В семье должен остаться хотя бы один администратор', 'err.constraint': 'Данные нарушают ограничения базы данных',
  'err.tgNotConfigured': 'Telegram-бот ещё не настроен на сервере', 'err.tgNotLinked': 'Сначала подключите Telegram',
  'err.notPdf': 'Это не PDF-файл', 'err.aiNotConfigured': 'ИИ-помощник ещё не настроен на сервере (нет ANTHROPIC_API_KEY)',
  'err.aiUnavailable': 'ИИ-помощник временно недоступен, попробуйте позже', 'err.aiRate': 'Слишком много вопросов, попробуйте через час',
  'err.pdfUnreadable': 'Не получилось прочитать PDF', 'err.fileTooBig': 'Файл больше 5 МБ',
  'err.noKaspi': 'В файле не найдено расходов Kaspi. Это выписка Kaspi Gold?',
  'err.futureDate': 'Дата расхода не может быть в будущем',
  'err.myLimitExists': 'У вас уже есть личный лимит на эту категорию в этом месяце', 'err.myLimitMissing': 'Личный лимит не найден',

  // checks before saving
  'guard.limitOver': 'После этого расхода лимит «{cat}» будет превышен на {amount}',
  'guard.limitLeft': 'После этого расхода останется {amount} из лимита «{cat}»',
  'guard.myLimitOver': 'После этого расхода ваш личный лимит «{cat}» будет превышен на {amount}',
  'guard.myLimitLeft': 'После этого расхода от вашего личного лимита «{cat}» останется {amount}',
  'guard.duplicate': 'Такой расход уже есть: {cat}, {amount} в тот же день. Это не повтор?',
  'guard.large': 'Сумма {amount} намного больше ваших обычных расходов. Проверьте, нет ли лишнего нуля.',

  // sorting
  'sort.date_desc': 'Сначала новые', 'sort.date_asc': 'Сначала старые',
  'sort.amount_desc': 'Сначала дорогие', 'sort.amount_asc': 'Сначала дешёвые',

  // achievements
  'level.novice': 'Новичок', 'level.planner': 'Планировщик', 'level.keeper': 'Хранитель бюджета', 'level.master': 'Мастер финансов',
  'badge.first.title': 'Первый шаг', 'badge.first.desc': 'Внесите первый расход за месяц',
  'badge.diary.title': 'Аккуратный учёт', 'badge.diary.desc': 'Вносите расходы в 5 разных дней месяца',
  'badge.streak.title': 'Серия', 'badge.streak.desc': '3 дня подряд с записями о расходах',
  'badge.inBudget.title': 'В рамках бюджета', 'badge.inBudget.desc': 'Ни одна категория не превысила лимит',
  'badge.discipline.title': 'Железная дисциплина', 'badge.discipline.desc': 'Все категории потрачены не больше чем на 80%',
  'badge.saver.title': 'Экономист', 'badge.saver.desc': 'Семья потратила на 10% меньше, чем в прошлом месяце',
  'badge.daysLeft': 'ещё {n} дн.', 'badge.streakNow': 'сейчас {n} из 3', 'badge.streakDays': '{n} дн. подряд',
  'badge.overCount': 'превышено: {n}', 'badge.noLimits': 'нет лимитов на месяц', 'badge.noPrev': 'нет данных за прошлый месяц',
  'badge.now': 'сейчас {value}',
  'ach.title': 'Достижения месяца', 'ach.count': '{n} из {total}', 'ach.scoreAria': 'Здоровье бюджета: {score} из 100',
  'ach.of100': 'из 100', 'ach.toNext': 'До уровня «{level}» осталось {n} очк.', 'ach.max': 'Максимальный уровень, так держать!',
  'ach.rules': 'Очки: 70 за соблюдение лимитов и 30 за полученные бейджи.', 'ach.earned': 'получено',

  // Kaspi import
  'kaspi.help': 'В приложении Kaspi: Kaspi Gold → Выписка → выберите период → Отправить PDF. Загрузите файл сюда. Сначала вы увидите список и сами решите, что импортировать: ничего не сохраняется без подтверждения.',
  'kaspi.missingCategory': 'Выберите категорию для отмеченных строк: {n}', 'kaspi.imported': 'Импортировано расходов: {n}',
  'kaspi.reading': 'Читаем выписку…', 'kaspi.choose': 'Выбрать PDF-выписку', 'kaspi.found': 'Найдено расходов',
  'kaspi.skippedIncome': 'пополнения пропущены: {n}', 'kaspi.selected': 'Отмечено', 'kaspi.importRow': 'Импортировать {name}',
  'kaspi.duplicate': 'уже есть', 'kaspi.importing': 'Импорт…', 'kaspi.importN': 'Импортировать {n}',

  // personal limits
  'my.title': 'Мои личные лимиты', 'my.add': '+ Лимит', 'my.added': 'Личный лимит добавлен', 'my.updated': 'Личный лимит обновлён',
  'my.deleted': 'Личный лимит удалён', 'my.confirmDelete': 'Удалить ваш личный лимит для «{cat}»?',
  'my.help': 'Ваш собственный лимит на месяц: считаются только ваши расходы, и видите его только вы.',
  'my.limitLabel': 'Мой лимит в месяц', 'my.emptyTitle': 'Личных лимитов на этот месяц нет',
  'my.emptyText': 'Нажмите «+ Лимит», чтобы ограничить свои расходы по категории.',

  // recurring payments
  'rec.title': 'Регулярные платежи', 'rec.add': '+ Платёж', 'rec.added': 'Регулярный платёж добавлен',
  'rec.help': 'Подписки, аренда, интернет: расход добавится сам в указанный день каждого месяца.',
  'rec.total': 'Всего в месяц:', 'rec.day': 'День месяца', 'rec.dayHint': '1–28, чтобы день был в каждом месяце',
  'rec.placeholder': 'Например, Netflix', 'rec.emptyTitle': 'Регулярных платежей пока нет',
  'rec.emptyText': 'Добавьте подписку или аренду, чтобы не вносить их вручную.', 'rec.every': 'каждое {day} число',
  'rec.paused': 'на паузе', 'rec.pausedToast': 'Платёж на паузе', 'rec.resumedToast': 'Платёж снова активен',
  'rec.pause': 'Пауза', 'rec.deleted': 'Регулярный платёж удалён',

  // split receipt
  'split.notSaved': 'Ни одна строка не сохранена.', 'split.partCategory': 'Часть {n}: категория', 'split.removePart': 'Удалить часть',
  'split.date': 'Дата чека', 'split.notePlaceholder': 'Например, чек из супермаркета', 'split.addPart': '+ Ещё часть',
  'split.total': 'Итого по чеку:', 'split.save': 'Сохранить чек',

  // Telegram
  'tg.title': 'Уведомления в Telegram',
  'tg.help': 'Бот напишет, когда по категории потрачено 80% лимита и когда лимит превышен. Сообщения получают автор расхода и администраторы семьи.',
  'tg.groupHint': 'Бота можно добавить и в общий семейный чат: отправьте там', 'tg.code': 'КОД',
  'tg.notConfigured': 'Бот пока не настроен на сервере (нет TELEGRAM_BOT_TOKEN).', 'tg.connected': 'Подключено',
  'tg.sendExamples': 'Отправить примеры уведомлений', 'tg.sent': 'Отправлено примеров: {n}. Проверьте Telegram.',
  'tg.disconnect': 'Отключить', 'tg.disconnected': 'Telegram отключён', 'tg.connect': 'Подключить Telegram',
  'tg.openBot': 'Откройте бота', 'tg.pressStart': 'и нажмите', 'tg.orSend': 'Или отправьте боту',
  'tg.codeValid': '(код действует 10 минут)', 'tg.check': 'Проверить подключение',

  // expense form
  'tx.addSubmit': 'Добавить расход', 'tx.noteHint': 'Необязательно, видна только вам', 'tx.notePlaceholder': 'Например, продукты в Magnum',
  'tx.check': 'Проверьте:', 'tx.confirmSave': 'Да, всё верно, сохранить', 'tx.fix': 'Исправить',

  // expenses page
  'tx.deleted': 'Расход {amount} ({cat}) удалён', 'tx.undo': 'Отменить', 'tx.restored': 'Расход восстановлен',
  'tx.add': '+ Расход', 'tx.split': 'Разделить чек', 'tx.import': 'Импорт из Kaspi', 'tx.newTitle': 'Новый расход',
  'tx.saved': 'Расход сохранён', 'tx.importTitle': 'Импорт выписки Kaspi Gold', 'tx.splitTitle': 'Разделить чек на категории',
  'tx.splitHelp': 'Все части сохраняются одной транзакцией: если одна не пройдёт проверку, не сохранится ни одна.',
  'tx.splitSaved': 'Чек сохранён, записей: {n}', 'tx.all': 'Все', 'tx.min': 'Сумма от', 'tx.max': 'Сумма до',
  'tx.search': 'Поиск', 'tx.searchPlaceholder': 'Категория, заметка…', 'tx.sort': 'Сортировка', 'tx.show': 'Показать',
  'tx.scopeMine': 'Мои', 'tx.scopeAll': 'Вся семья', 'tx.reset': 'Сбросить', 'tx.who': 'Кто', 'tx.changesSaved': 'Изменения сохранены',
  'tx.notFound': 'Ничего не найдено', 'tx.notFoundText': 'Попробуйте изменить или сбросить фильтры.', 'tx.resetFilters': 'Сбросить фильтры',
  'tx.emptyTitle': 'В этом месяце расходов нет', 'tx.emptyText': 'Добавьте первый расход, и он появится здесь.',
  'tx.addFirst': '+ Добавить расход', 'tx.total': 'Итого, записей: {n}',

  // dashboard
  'dash.overLimit': 'Лимит по категории {cat} превышен на {amount}',
  'dash.myOverLimit': 'Ваш личный лимит по категории {cat} превышен на {amount}',
  'dash.added': 'Расход добавлен', 'dash.limits': 'Лимиты по категориям', 'dash.fullReport': 'Полный отчёт',
  'dash.structure': 'Структура расходов семьи', 'dash.structureAria': 'Доли категорий в расходах',
  'dash.byDay': 'Мои расходы по дням', 'dash.byDayAria': 'Расходы по дням, {month}',
  'dash.myMonth': 'Мои расходы за месяц', 'dash.allExpenses': 'Все расходы',
  'dash.emptyTitle': 'В этом месяце у вас пока нет расходов',
  'dash.emptyText': 'Добавьте расход в форме выше или посмотрите прошлые месяцы стрелками вверху страницы.',
  'dash.panel': 'Ваш бюджет', 'dash.familySpent': 'Потрачено семьёй', 'dash.mySpent': 'Мои расходы', 'dash.vsPrev': 'К прошлому месяцу',

  // report
  'report.byCategory': 'По категориям', 'report.csv': 'Скачать CSV', 'report.used': 'Использовано',
  'report.compare': 'Сравнение с прошлым месяцем', 'report.compareEmpty': 'Нет расходов ни в этом, ни в прошлом месяце.',
  'report.change': 'Изменение', 'report.total': 'Всего', 'report.byMember': 'По членам семьи',
  'report.noExpenses': 'В этом месяце расходов нет.', 'report.panel': 'Итоги', 'report.overCount': 'Превышений',
  'report.noChange': 'без изменений', 'report.csvHeader': 'Категория,Потрачено (₸),Лимит (₸),Остаток (₸)',

  // assistant
  'assistant.subtitle': 'ИИ отвечает по данным вашей семьи: итоги, лимиты и ваши расходы. Email и заметки ему не передаются.',
  'assistant.notConfigured': 'ИИ-помощник ещё не настроен на сервере: нужен ANTHROPIC_API_KEY.',
  'assistant.prompt': 'Спросите что-нибудь о бюджете или выберите вопрос:',
  'assistant.q1': 'Где я перерасходую в этом месяце?', 'assistant.q2': 'Сколько можно ещё потратить до конца месяца?',
  'assistant.q3': 'Сравни этот месяц с прошлым', 'assistant.q4': 'Как сэкономить на еде?',
  'assistant.thinking': 'Помощник думает', 'assistant.placeholder': 'Например: на что уходит больше всего?',
  'assistant.inputLabel': 'Вопрос помощнику', 'assistant.ask': 'Спросить',
  'assistant.disclaimer': 'Ответы ИИ могут быть неточными: проверяйте цифры в отчёте.',

  // profile
  'profile.updated': 'Профиль обновлён', 'profile.passwordChanged': 'Пароль изменён. На других устройствах нужно войти заново.',
  'profile.personal': 'Личные данные', 'profile.emailHint': 'Ваш email видят только вы и администратор',
  'profile.passwordTitle': 'Смена пароля', 'profile.current': 'Текущий пароль', 'profile.new': 'Новый пароль',
  'profile.repeatNew': 'Повторите новый пароль', 'profile.changePassword': 'Изменить пароль',

  // admin
  'admin.tabBudgets': 'Лимиты', 'admin.tabCategories': 'Категории', 'admin.tabUsers': 'Пользователи',
  'admin.limitAdded': 'Лимит добавлен', 'admin.limitUpdated': 'Лимит обновлён', 'admin.confirmDelete': 'Удалить лимит для «{cat}»?',
  'admin.monthlyLimits': 'Месячные лимиты', 'admin.noLimits': 'На этот месяц лимитов нет', 'admin.limitPerMonth': 'Лимит в месяц',
  'admin.addLimit': 'Добавить лимит', 'admin.categoryAdded': 'Категория добавлена', 'admin.categories': 'Категории расходов',
  'admin.categoriesHelp': 'Категории не удаляются, чтобы не терять историю: их можно отключить. В отключённую категорию нельзя добавить новый расход.',
  'admin.status': 'Статус', 'admin.active': 'активна', 'admin.inactive': 'отключена', 'admin.disable': 'Отключить',
  'admin.addCategory': 'Добавить категорию', 'admin.members': 'Члены семьи',
  'admin.membersHelp': 'Email виден только администратору, для управления аккаунтами.', 'admin.colName': 'Имя', 'admin.you': '(вы)',
  'admin.makeMember': 'Сделать участником', 'admin.makeAdmin': 'Сделать админом',
}

export type Key = keyof typeof ru
