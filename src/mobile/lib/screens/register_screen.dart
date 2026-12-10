import 'package:material_ui/material_ui.dart';

import '../language.dart';
import '../auth.dart';
import '../theme.dart';
import '../validation.dart';
import '../widgets/common.dart';

class RegisterScreen extends StatefulWidget {
  final AuthController auth;
  const RegisterScreen({super.key, required this.auth});
  @override
  State<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends State<RegisterScreen> {
  final _form = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();
  final _confirm = TextEditingController();
  Object? _error;
  bool _busy = false;
  bool _submitted = false;

  Future<void> _submit() async {
    _submitted = true;
    setState(() => _error = null);
    if (!_form.currentState!.validate()) return;
    setState(() => _busy = true);
    try {
      await widget.auth.register(_name.text, _email.text, _password.text);
      if (mounted) Navigator.of(context).popUntil((r) => r.isFirst);
    } catch (e) {
      if (mounted) setState(() => _error = e);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(actions: const [LanguageMenu()], title: Text(context.tr(Msg.registerTitle))),
        body: SafeArea(
          child: ListView(padding: const EdgeInsets.all(24), children: [
            Text(context.tr(Msg.registerHint),
                style: const TextStyle(color: muted)),
            const SizedBox(height: 20),
            if (_error != null) ...[ErrorBox(_error!), const SizedBox(height: 16)],
            Form(
              key: _form,
              autovalidateMode: _submitted ? AutovalidateMode.always : AutovalidateMode.disabled,
              child: Column(children: [
                TextFormField(
                    controller: _name,
                    decoration: InputDecoration(labelText: context.tr(Msg.fullName)),
                    validator: (v) => validateName(v ?? '', language: context.language)),
                const SizedBox(height: 16),
                TextFormField(
                    controller: _email,
                    keyboardType: TextInputType.emailAddress,
                    decoration: InputDecoration(labelText: context.tr(Msg.email)),
                    validator: (v) => validateEmail(v ?? '', language: context.language)),
                const SizedBox(height: 16),
                TextFormField(
                    controller: _password,
                    obscureText: true,
                    decoration: InputDecoration(
                        labelText: context.tr(Msg.password), helperText: context.tr(Msg.passwordHint)),
                    validator: (v) => validatePassword(v ?? '', language: context.language)),
                const SizedBox(height: 16),
                TextFormField(
                    controller: _confirm,
                    obscureText: true,
                    decoration: InputDecoration(labelText: context.tr(Msg.confirmPassword)),
                    validator: (v) => v == _password.text ? null : context.tr(Msg.passwordMismatch)),
              ]),
            ),
            const SizedBox(height: 24),
            FilledButton(onPressed: _busy ? null : _submit, child: Text(_busy ? context.tr(Msg.creating) : context.tr(Msg.createAccount))),
          ]),
        ),
      );
}
