import 'messages.dart';

// Client-side checks, the same rules as src/frontend/src/lib/validation.ts. The server re-checks everything.

final _emailRe = RegExp(r'^(?!\.)(?!.*\.\.)[^\s@]+(?<!\.)@(?!-)[^\s@.]+(\.[^\s@.]+)+$');
const _maxMoney = 9999999999.99;

String? validateName(String v, {int max = 100, String language = 'ru'}) {
  final s = v.trim();
  if (s.isEmpty) return Msg.required.inLanguage(language);
  if (s.runes.length > max) return Msg.maxLength.inLanguage(language, {'max': max});
  return null;
}

String? validateEmail(String v, {String language = 'ru'}) {
  final s = v.trim();
  if (s.isEmpty) return Msg.enterEmail.inLanguage(language);
  if (s.length > 254) return Msg.longEmail.inLanguage(language);
  if (!_emailRe.hasMatch(s)) return Msg.invalidEmail.inLanguage(language);
  return null;
}

String? validatePassword(String v, {String language = 'ru'}) {
  if (v.isEmpty) return Msg.enterPassword.inLanguage(language);
  if (v.length < 8) return Msg.shortPassword.inLanguage(language);
  if (v.length > 128) return Msg.maxLength.inLanguage(language, {'max': 128});
  if (!RegExp(r'\p{L}', unicode: true).hasMatch(v) || !RegExp(r'\d').hasMatch(v)) {
    return Msg.mixedPassword.inLanguage(language);
  }
  return null;
}

/// "1 500,50", "1,500.50", "1.500,50" -> "1500.50"
String normalizeAmount(String v) {
  final s = v.replaceAll(RegExp(r'\s'), '');
  if (s.contains(',') && s.contains('.')) {
    final decimal = s.lastIndexOf(',') > s.lastIndexOf('.') ? ',' : '.';
    final thousands = decimal == ',' ? '.' : ',';
    return s.split(thousands).join().replaceFirst(decimal, '.');
  }
  return s.replaceFirst(',', '.');
}

String? validateAmount(String v, {String language = 'ru'}) {
  final s = normalizeAmount(v);
  if (s.isEmpty) return Msg.enterAmount.inLanguage(language);
  if (!RegExp(r'^-?\d+(\.\d+)?$').hasMatch(s)) return Msg.invalidAmount.inLanguage(language);
  final n = double.parse(s);
  if (n <= 0) return Msg.positiveAmount.inLanguage(language);
  if (!RegExp(r'^\d+(\.\d{1,2})?$').hasMatch(s)) return Msg.decimalPlaces.inLanguage(language);
  if (n > _maxMoney) return Msg.largeAmount.inLanguage(language);
  return null;
}

String? validateExpenseDate(DateTime? d, {DateTime? today, String language = 'ru'}) {
  if (d == null) return Msg.enterDate.inLanguage(language);
  final t = today ?? DateTime.now();
  if (DateTime(d.year, d.month, d.day).isAfter(DateTime(t.year, t.month, t.day))) {
    return Msg.futureDate.inLanguage(language);
  }
  return null;
}

String? validateNote(String v, {int max = 200, String language = 'ru'}) =>
    v.trim().runes.length > max ? Msg.maxLength.inLanguage(language, {'max': max}) : null;
