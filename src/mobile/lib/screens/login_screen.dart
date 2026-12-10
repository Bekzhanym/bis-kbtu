import 'package:material_ui/material_ui.dart';

import '../language.dart';
import '../auth.dart';
import '../theme.dart';
import '../validation.dart';
import '../widgets/common.dart';
import 'register_screen.dart';

class LoginScreen extends StatefulWidget {
  final AuthController auth;
  const LoginScreen({super.key, required this.auth});
  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _form = GlobalKey<FormState>();
  final _email = TextEditingController();
  final _password = TextEditingController();
  Object? _error;
  bool _busy = false;
  bool _submitted = false;

  Future<void> _submit() async {
    _submitted = true;
    setState(() => _error = null);
    if (!_form.currentState!.validate()) return;
    setState(() => _busy = true);
    try {
      await widget.auth.login(_email.text, _password.text);
    } catch (e) {
      if (mounted) setState(() => _error = e);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  void _demo(String email) => _email.text = email;

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(actions: const [LanguageMenu()], title: const Text('Family Budget', style: TextStyle(fontWeight: FontWeight.w800))),
        body: SafeArea(
          child: ListView(padding: const EdgeInsets.all(24), children: [
            Text(context.tr(Msg.loginTitle), style: Theme.of(context).textTheme.headlineMedium),
            const SizedBox(height: 6),
            Text(context.tr(Msg.loginIntro), style: const TextStyle(color: muted)),
            const SizedBox(height: 24),
            if (_error != null) ...[ErrorBox(_error!), const SizedBox(height: 16)],
            Form(
              key: _form,
              autovalidateMode: _submitted ? AutovalidateMode.always : AutovalidateMode.disabled,
              child: Column(children: [
                TextFormField(
                  controller: _email,
                  keyboardType: TextInputType.emailAddress,
                  autofillHints: const [AutofillHints.email],
                  decoration: InputDecoration(labelText: context.tr(Msg.email)),
                  validator: (v) => validateEmail(v ?? '', language: context.language),
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _password,
                  obscureText: true,
                  autofillHints: const [AutofillHints.password],
                  decoration: InputDecoration(labelText: context.tr(Msg.password)),
                  validator: (v) => (v ?? '').isEmpty ? context.tr(Msg.enterPassword) : null,
                  onFieldSubmitted: (_) => _submit(),
                ),
              ]),
            ),
            const SizedBox(height: 24),
            FilledButton(onPressed: _busy ? null : _submit, child: Text(_busy ? context.tr(Msg.signingIn) : context.tr(Msg.signIn))),
            const SizedBox(height: 12),
            TextButton(
              onPressed: () => Navigator.of(context)
                  .push(MaterialPageRoute(builder: (_) => RegisterScreen(auth: widget.auth))),
              child: Text(context.tr(Msg.registerLink), style: const TextStyle(color: magenta)),
            ),
            const Divider(height: 32),
            Text(context.tr(Msg.demoHint), style: const TextStyle(color: muted)),
            TextButton(onPressed: () => _demo('alex.sebelev@example.com'), child: Text('alex.sebelev@example.com (${context.tr(Msg.admin)})')),
            TextButton(onPressed: () => _demo('dana.m@example.com'), child: Text('dana.m@example.com (${context.tr(Msg.member)})')),
          ]),
        ),
      );
}
