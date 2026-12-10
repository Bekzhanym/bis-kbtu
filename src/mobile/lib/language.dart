import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'messages.dart';
export 'messages.dart';

const languageNames = {'en': 'English', 'ru': 'Русский', 'kk': 'Қазақша'};
const _preference = 'fbt_language';

Future<String> savedLanguage() async {
  final code = (await SharedPreferences.getInstance()).getString(_preference);
  return languageNames.containsKey(code) ? code! : 'ru';
}

Future<void> saveLanguage(String code) async {
  final prefs = await SharedPreferences.getInstance();
  await prefs.setString(_preference, code);
}

class LanguageScope extends InheritedWidget {
  final ValueChanged<String> select;
  const LanguageScope({super.key, required this.select, required super.child});

  @override
  bool updateShouldNotify(LanguageScope oldWidget) => oldWidget.select != select;
}

extension BudgetLanguage on BuildContext {
  String get language => Localizations.localeOf(this).languageCode;
  String tr(Msg message, [Map<String, Object> values = const {}]) => message.inLanguage(language, values);
}

class LanguageMenu extends StatelessWidget {
  const LanguageMenu({super.key});

  @override
  Widget build(BuildContext context) => PopupMenuButton<String>(
    tooltip: context.tr(Msg.language),
    icon: const Icon(Icons.language),
    initialValue: context.language,
    onSelected: context.dependOnInheritedWidgetOfExactType<LanguageScope>()!.select,
    itemBuilder: (_) => [
      for (final entry in languageNames.entries)
        PopupMenuItem(value: entry.key, child: Text(entry.value)),
    ],
  );
}
