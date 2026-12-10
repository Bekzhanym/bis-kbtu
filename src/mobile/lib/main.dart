import 'package:material_ui/material_ui.dart';
import 'package:intl/date_symbol_data_local.dart';

import 'api/api_client.dart';
import 'auth.dart';
import 'language.dart';
import 'screens/home_shell.dart';
import 'screens/login_screen.dart';
import 'theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await initializeDateFormatting();
  final auth = AuthController(ApiClient());
  runApp(FamilyBudgetApp(auth: auth, initialLanguage: await savedLanguage()));
  await auth.restore();
}

class FamilyBudgetApp extends StatefulWidget {
  final AuthController auth;
  final String initialLanguage;
  const FamilyBudgetApp({super.key, required this.auth, this.initialLanguage = 'ru'});

  @override
  State<FamilyBudgetApp> createState() => _FamilyBudgetAppState();
}

class _FamilyBudgetAppState extends State<FamilyBudgetApp> {
  late String _language = widget.initialLanguage;

  Future<void> _select(String next) async {
    setState(() => _language = next);
    await saveLanguage(next);
  }

  @override
  Widget build(BuildContext context) {
    final auth = widget.auth;
    return LanguageScope(select: _select, child: MaterialApp(
      title: 'Family Budget',
      debugShowCheckedModeBanner: false,
      theme: appTheme(),
      locale: Locale(_language),
      supportedLocales: languageNames.keys.map((code) => Locale(code)),
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
      home: ListenableBuilder(
        listenable: auth,
        builder: (context, _) {
          if (auth.loading) return const Scaffold(body: Center(child: CircularProgressIndicator()));
          return auth.user == null ? LoginScreen(auth: auth) : HomeShell(auth: auth);
        },
      ),
    ));
  }
}
