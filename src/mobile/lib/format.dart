import 'package:intl/intl.dart';

String kzt(double? value, [String language = 'ru']) {
  if (value == null) return '—';
  final digits = value == value.roundToDouble() ? 0 : 2;
  return NumberFormat.currency(locale: language, name: 'KZT', symbol: '₸', decimalDigits: digits)
      .format(value).replaceAll('\u00a0', ' ');
}

String monthLabel(DateTime m, [String language = 'ru']) {
  final s = DateFormat('LLLL yyyy', language).format(m);
  return s[0].toUpperCase() + s.substring(1);
}

String dateLabel(DateTime d, [String language = 'ru']) => DateFormat.MMMd(language).format(d);

DateTime monthStart(DateTime d) => DateTime(d.year, d.month);

DateTime shiftMonth(DateTime m, int delta) => DateTime(m.year, m.month + delta);

/// Same icons as src/frontend/src/lib/categories.ts
const _icons = [
  ('food|еда|продукт|grocer|кафе|restaurant', '🛒'),
  ('transport|транспорт|taxi|такси|fuel|бензин', '🚌'),
  ('entertain|развлеч|кино|movie|game', '🎬'),
  ('health|здоров|аптек|medic', '💊'),
  ('educat|образов|учеб|course', '📚'),
  ('home|дом|rent|аренд|util|коммун', '🏠'),
];

String categoryIcon(String name) {
  for (final (pattern, icon) in _icons) {
    if (RegExp(pattern, caseSensitive: false).hasMatch(name)) return icon;
  }
  return '💳';
}
