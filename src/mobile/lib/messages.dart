// All app messages require an English, Russian and Kazakh translation at compile time.
enum Msg {
  language('Language', 'Язык', 'Тіл'),
  loginTitle('Sign in', 'Вход', 'Жүйеге кіру'),
  loginIntro('Family spending and monthly limits', 'Семейные расходы и лимиты по месяцам', 'Отбасылық шығындар мен ай сайынғы лимиттер'),
  email('Email', 'Электронная почта', 'Электрондық пошта'),
  password('Password', 'Пароль', 'Құпиясөз'),
  signingIn('Signing in…', 'Вход…', 'Кіріп жатыр…'),
  signIn('Sign in', 'Войти', 'Кіру'),
  registerLink('New here? Create an account', 'Нет аккаунта? Зарегистрироваться', 'Аккаунтыңыз жоқ па? Тіркеліңіз'),
  demoHint('Demo accounts. Enter the password set during demo setup.', 'Демо-аккаунты. Введите пароль, заданный при настройке демо.', 'Демоаккаунтқа кіру үшін баптау кезінде қойылған құпиясөзді енгізіңіз.'),
  admin('admin', 'админ', 'әкімші'),
  member('member', 'участник', 'отбасы мүшесі'),
  registerTitle('Registration', 'Регистрация', 'Тіркелу'),
  registerHint('New accounts have the family member role. A family admin can grant administrator access.', 'Новый аккаунт получает роль «участник». Права администратора выдаёт админ семьи.', 'Жаңа аккаунтқа отбасы мүшесінің рөлі беріледі. Әкімші құқығын отбасы әкімшісі бере алады.'),
  fullName('Full name', 'Имя и фамилия', 'Аты-жөні'),
  passwordHint('At least 8 characters, including letters and numbers', 'Минимум 8 символов, буквы и цифры', 'Кемінде 8 таңба, оның ішінде әріптер мен сандар болуы керек'),
  confirmPassword('Confirm password', 'Повторите пароль', 'Құпиясөзді қайталаңыз'),
  passwordMismatch('The passwords do not match', 'Пароли не совпадают', 'Құпиясөздер сәйкес келмейді'),
  creating('Creating account…', 'Создаём аккаунт…', 'Аккаунт ашылып жатыр…'),
  createAccount('Create account', 'Создать аккаунт', 'Аккаунт ашу'),
  logout('Sign out', 'Выйти', 'Шығу'),
  expense('Expense', 'Расход', 'Шығын'),
  home('Home', 'Главная', 'Басты бет'),
  expenses('Expenses', 'Расходы', 'Шығындар'),
  greeting('Hello, {name}', 'Привет, {name}', 'Сәлем, {name}'),
  summary('Monthly family budget summary', 'Сводка семейного бюджета за месяц', 'Отбасы бюджетінің айлық қорытындысы'),
  limitExceeded('Spending in {category} is {amount} over the limit.', 'Лимит по категории «{category}» превышен на {amount}.', '«{category}» санатындағы шығын лимиттен {amount} асты.'),
  categoryLimits('Category limits', 'Лимиты по категориям', 'Санаттар бойынша лимиттер'),
  emptyMonth('No expenses this month', 'В этом месяце расходов нет', 'Бұл айда шығын жоқ'),
  emptyDashboardHint('Tap “+ Expense” or use the arrows to choose another month.', 'Нажмите «+ Расход» или перейдите стрелками в другой месяц.', '«+ Шығын» түймесін басыңыз немесе көрсеткілермен басқа айды таңдаңыз.'),
  familySpent('Family spending', 'Потрачено семьёй', 'Отбасы шығындары'),
  mySpent('My spending', 'Мои расходы', 'Менің шығындарым'),
  totalLimits('Total limits', 'Сумма лимитов', 'Лимиттердің жалпы сомасы'),
  remaining('Remaining', 'Остаток', 'Қалдық'),
  newExpense('New expense', 'Новый расход', 'Жаңа шығын'),
  category('Category', 'Категория', 'Санат'),
  selectCategory('Choose a category', 'Выберите категорию', 'Санатты таңдаңыз'),
  amount('Amount', 'Сумма', 'Сома'),
  date('Date', 'Дата', 'Күні'),
  note('Note', 'Заметка', 'Жазба'),
  noteHint('Optional. Only you can see this note.', 'Необязательно, видна только вам', 'Міндетті емес. Жазбаны тек өзіңіз көресіз.'),
  noteExample('For example, groceries at Magnum', 'Например, продукты в Magnum', 'Мысалы, Magnum дүкенінен алынған азық-түлік'),
  saving('Saving…', 'Сохранение…', 'Сақталып жатыр…'),
  addExpense('Add expense', 'Добавить расход', 'Шығын қосу'),
  expenseAdded('Expense added', 'Расход добавлен', 'Шығын қосылды'),
  expensesHint('Your expenses. Only you can see your notes.', 'Ваши расходы. Заметки видны только вам.', 'Сіздің шығындарыңыз. Жазбаларды тек өзіңіз көресіз.'),
  emptyExpensesHint('Tap “+ Expense” to add your first expense.', 'Добавьте первый расход кнопкой «+ Расход».', 'Алғашқы шығынды қосу үшін «+ Шығын» түймесін басыңыз.'),
  expenseDeleted('Deleted expense of {amount} ({category})', 'Расход на сумму {amount} («{category}») удалён', '{amount} сомасындағы шығын («{category}») жойылды'),
  undo('Undo', 'Отменить', 'Болдырмау'),
  entries('Total entries: {count}', 'Всего записей: {count}', 'Жазбалар саны: {count}'),
  swipe('Swipe left to delete.', 'Смахните влево, чтобы удалить.', 'Жою үшін солға сырғытыңыз.'),
  retry('Retry', 'Повторить', 'Қайталау'),
  previousMonth('Previous month', 'Предыдущий месяц', 'Алдыңғы ай'),
  nextMonth('Next month', 'Следующий месяц', 'Келесі ай'),
  spentOf('{spent} of {limit}', '{spent} из {limit}', 'Лимит: {limit}, шығын: {spent}'),
  noLimit('{spent} · no limit', '{spent} · без лимита', '{spent} · лимит жоқ'),
  required('This field is required', 'Обязательное поле', 'Бұл өрісті толтырыңыз'),
  maxLength('Use at most {max} characters', 'Не длиннее {max} символов', 'Ең көбі {max} таңба енгізіңіз'),
  enterEmail('Enter your email', 'Введите email', 'Электрондық поштаңызды енгізіңіз'),
  longEmail('The email address is too long', 'Слишком длинный email', 'Электрондық пошта мекенжайы тым ұзын'),
  invalidEmail('Enter a valid email address', 'Некорректный email', 'Электрондық пошта мекенжайын дұрыс енгізіңіз'),
  enterPassword('Enter your password', 'Введите пароль', 'Құпиясөзіңізді енгізіңіз'),
  shortPassword('Use at least 8 characters', 'Минимум 8 символов', 'Кемінде 8 таңба енгізіңіз'),
  mixedPassword('Include letters and numbers in the password', 'Пароль должен содержать буквы и цифры', 'Құпиясөзде әріптер де, сандар да болуы керек'),
  enterAmount('Enter an amount', 'Введите сумму', 'Соманы енгізіңіз'),
  invalidAmount('Enter a number', 'Сумма должна быть числом', 'Соманы санмен енгізіңіз'),
  positiveAmount('The amount must be greater than zero', 'Сумма должна быть больше 0', 'Сома нөлден артық болуы керек'),
  decimalPlaces('Use at most two decimal places', 'Не больше 2 знаков после запятой', 'Бөлшек бөлігінде екіден артық цифр болмауы керек'),
  largeAmount('The amount is too large', 'Слишком большая сумма', 'Сома тым үлкен'),
  enterDate('Choose a date', 'Укажите дату', 'Күнді таңдаңыз'),
  futureDate('The expense date cannot be in the future', 'Дата расхода не может быть в будущем', 'Шығын күнін болашақ күнге қоюға болмайды'),
  badLogin('Incorrect email or password', 'Неверный email или пароль', 'Электрондық пошта немесе құпиясөз қате'),
  emailTaken('This email is already registered', 'Этот email уже зарегистрирован', 'Бұл электрондық пошта тіркелген'),
  sessionExpired('Your session expired. Sign in again.', 'Сессия истекла, войдите снова', 'Сеанс аяқталды. Қайта кіріңіз.'),
  categoryUnavailable('This category does not exist or is inactive', 'Категория не существует или отключена', 'Бұл санат жоқ немесе белсенді емес'),
  ownExpenses('You can only change your own expenses', 'Можно изменять только свои расходы', 'Тек өз шығындарыңызды өзгерте аласыз'),
  expenseMissing('Expense not found', 'Расход не найден', 'Шығын табылмады'),
  invalidData('The server could not accept these details', 'Сервер не смог принять эти данные', 'Сервер бұл деректерді қабылдай алмады'),
  offline('Cannot reach the server. Check your connection.', 'Сервер недоступен. Проверьте подключение.', 'Серверге қосылу мүмкін болмады. Интернет байланысын тексеріңіз.'),
  unavailable('Server unavailable. Try again later.', 'Сервер недоступен. Попробуйте позже.', 'Сервер қолжетімсіз. Кейінірек қайталап көріңіз.'),
  requestFailed('Request failed (HTTP {status})', 'Не удалось выполнить запрос (HTTP {status})', 'Сұрау орындалмады (HTTP {status})'),
  unexpected('Something went wrong. Please try again.', 'Произошла ошибка. Попробуйте ещё раз.', 'Қате шықты. Қайталап көріңіз.'),
  food('Food', 'Питание', 'Тамақтану'),
  transport('Transport', 'Транспорт', 'Көлік'),
  entertainment('Entertainment', 'Развлечения', 'Ойын-сауық');

  final String en;
  final String ru;
  final String kk;
  const Msg(this.en, this.ru, this.kk);

  String inLanguage(String language, [Map<String, Object> values = const {}]) {
    final text = switch (language) { 'en' => en, 'kk' => kk, _ => ru };
    return text.replaceAllMapped(RegExp(r'\{(\w+)\}'), (m) => values[m[1]]?.toString() ?? m[0]!);
  }
}

// A missing seed marker can mean a custom category, even with a familiar name.
String categoryLabel(int id, String name, String language, {required bool isSeed}) {
  if (!isSeed) return name;
  final message = switch ((id, name)) {
    (1, 'Food') => Msg.food,
    (2, 'Transport') => Msg.transport,
    (3, 'Entertainment') => Msg.entertainment,
    _ => null,
  };
  return message?.inLanguage(language) ?? name;
}
