import 'package:family_budget/api/api_client.dart';
import 'package:family_budget/auth.dart';
import 'package:family_budget/main.dart';
import 'package:family_budget/language.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/testing.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'api_client_test.dart' show MemoryTokens, json, reportJson;

void main() {
  setUpAll(() => initializeDateFormatting('ru'));

  testWidgets('authenticated pages and date picker follow the language on a phone-sized screen', (tester) async {
    SharedPreferences.setMockInitialValues({});
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final auth = AuthController(ApiClient(tokens: MemoryTokens('token'), client: MockClient((request) async {
      return switch (request.url.path) {
        '/api/auth/me' => json({'user_id': 7, 'full_name': 'Дана А.', 'email': 'dana@example.com', 'role': 'member'}),
        '/api/reports/monthly' => json(reportJson),
        '/api/categories' => json([{'category_id': 1, 'category_name': 'Food'}]),
        '/api/transactions' => json([]),
        _ => throw StateError('Unexpected HTTP request'),
      };
    })));
    await auth.restore();
    await tester.pumpWidget(FamilyBudgetApp(auth: auth));
    await tester.pumpAndSettle();
    for (final entry in languageNames.entries) {
      await tester.tap(find.byIcon(Icons.language));
      await tester.pumpAndSettle();
      await tester.tap(find.text(entry.value));
      await tester.pumpAndSettle();
      final lang = entry.key;
      expect(find.text(Msg.greeting.inLanguage(lang, {'name': 'Дана'})), findsOneWidget);
      await tester.tap(find.widgetWithText(NavigationDestination, Msg.expenses.inLanguage(lang)));
      await tester.pumpAndSettle();
      expect(find.text(Msg.emptyExpensesHint.inLanguage(lang)), findsOneWidget);
      await tester.tap(find.byType(FloatingActionButton));
      await tester.pumpAndSettle();
      expect(find.text(Msg.newExpense.inLanguage(lang)), findsOneWidget);
      await tester.tap(find.byIcon(Icons.calendar_today));
      await tester.pumpAndSettle();
      final picker = tester.element(find.byType(DatePickerDialog));
      expect(Localizations.localeOf(picker).languageCode, lang);
      await tester.tap(find.text(MaterialLocalizations.of(picker).cancelButtonLabel));
      await tester.pumpAndSettle();
      await tester.tap(find.byType(BackButton));
      await tester.pumpAndSettle();
      await tester.tap(find.widgetWithText(NavigationDestination, Msg.home.inLanguage(lang)));
      await tester.pumpAndSettle();
    }
  });

  testWidgets('switches languages on the open form, updates errors and restores the choice', (tester) async {
    SharedPreferences.setMockInitialValues({});
    final auth = AuthController(ApiClient(tokens: MemoryTokens()));
    await auth.restore();
    await tester.pumpWidget(FamilyBudgetApp(auth: auth));
    await tester.pumpAndSettle();

    final emailField = find.byType(TextFormField).first;
    await tester.enterText(emailField, 'demo@example.com');
    await tester.tap(find.widgetWithText(FilledButton, 'Войти'));
    await tester.pump();
    for (final (name, code, error) in [
      ('English', 'en', 'Enter your password'),
      ('Русский', 'ru', 'Введите пароль'),
      ('Қазақша', 'kk', 'Құпиясөзіңізді енгізіңіз'),
    ]) {
      await tester.tap(find.byIcon(Icons.language));
      await tester.pumpAndSettle();
      await tester.tap(find.text(name));
      await tester.pumpAndSettle();
      expect(find.text(error), findsOneWidget);
      expect(find.text('demo@example.com'), findsOneWidget);
      expect(await savedLanguage(), code);
    }
    await tester.pumpWidget(const SizedBox.shrink());
    await tester.pumpWidget(FamilyBudgetApp(auth: auth, initialLanguage: await savedLanguage()));
    await tester.pumpAndSettle();
    expect(find.widgetWithText(FilledButton, 'Кіру'), findsOneWidget);
  });

  testWidgets('without a saved token the app shows the login screen and checks the form', (tester) async {
    final auth = AuthController(ApiClient(
        client: MockClient((_) async => throw StateError('no network in this test')),
        tokens: MemoryTokens(),
        base: 'http://x'));
    await auth.restore();
    await tester.pumpWidget(FamilyBudgetApp(auth: auth));
    await tester.pumpAndSettle();

    expect(find.text('Вход'), findsOneWidget);
    await tester.tap(find.widgetWithText(FilledButton, 'Войти'));
    await tester.pump();
    expect(find.text('Введите email'), findsOneWidget);
    expect(find.text('Введите пароль'), findsOneWidget);

    final demoMember = find.text('dana.m@example.com (участник)');
    await tester.ensureVisible(demoMember);
    await tester.pumpAndSettle();
    await tester.tap(demoMember);
    await tester.pump();
    expect(find.text('dana.m@example.com'), findsOneWidget);
    expect(tester.widget<TextFormField>(find.byType(TextFormField).last).controller!.text, isEmpty);
  });
}
