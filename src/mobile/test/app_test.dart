import 'package:family_budget/api/api_client.dart';
import 'package:family_budget/auth.dart';
import 'package:family_budget/main.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/testing.dart';
import 'package:intl/date_symbol_data_local.dart';

import 'api_client_test.dart' show MemoryTokens;

void main() {
  setUpAll(() => initializeDateFormatting('ru'));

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
