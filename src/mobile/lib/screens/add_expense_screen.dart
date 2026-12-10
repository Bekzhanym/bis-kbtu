import 'package:material_ui/material_ui.dart';

import '../language.dart';
import '../api/api_client.dart';
import '../api/models.dart';
import '../format.dart';
import '../validation.dart';
import '../widgets/common.dart';

/// The main action: add an expense. Same checks as the website form.
class AddExpenseScreen extends StatefulWidget {
  final ApiClient api;
  const AddExpenseScreen({super.key, required this.api});
  @override
  State<AddExpenseScreen> createState() => _AddExpenseScreenState();
}

class _AddExpenseScreenState extends State<AddExpenseScreen> {
  final _form = GlobalKey<FormState>();
  final _amount = TextEditingController();
  final _note = TextEditingController();
  late Future<List<Category>> _categories;
  int? _categoryId;
  DateTime _date = DateTime.now();
  Object? _error;
  bool _busy = false;
  bool _submitted = false;

  @override
  void initState() {
    super.initState();
    _categories = widget.api.categories();
  }

  Future<void> _pickDate() async {
    final now = DateTime.now();
    final d = await showDatePicker(
        context: context, initialDate: _date, firstDate: DateTime(2000), lastDate: now, locale: Localizations.localeOf(context));
    if (d != null) setState(() => _date = d);
  }

  Future<void> _submit() async {
    _submitted = true;
    setState(() => _error = validateExpenseDate(_date) == null ? null : Msg.futureDate);
    if (!_form.currentState!.validate() || _error != null) return;
    setState(() => _busy = true);
    try {
      await widget.api.addExpense(
          categoryId: _categoryId!, amount: normalizeAmount(_amount.text), date: _date, note: _note.text);
      if (!mounted) return;
      showToast(context, context.tr(Msg.expenseAdded));
      Navigator.of(context).pop(true);
    } catch (e) {
      if (mounted) setState(() => _error = e);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(actions: const [LanguageMenu()], title: Text(context.tr(Msg.newExpense))),
        body: FutureBuilder<List<Category>>(
          future: _categories,
          builder: (context, snap) {
            if (snap.hasError) {
              return Padding(padding: const EdgeInsets.all(16), child: ErrorBox(snap.error!));
            }
            if (!snap.hasData) return const Center(child: CircularProgressIndicator());
            final active = snap.data!.where((c) => c.isActive).toList();
            return Form(
              key: _form,
              autovalidateMode: _submitted ? AutovalidateMode.always : AutovalidateMode.disabled,
              child: ListView(padding: const EdgeInsets.all(16), children: [
                if (_error != null) ...[ErrorBox(_error!), const SizedBox(height: 16)],
                DropdownButtonFormField<int>(
                  initialValue: _categoryId,
                  decoration: InputDecoration(labelText: context.tr(Msg.category)),
                  items: [
                    for (final c in active)
                      DropdownMenuItem(
                        value: c.id,
                        child: Text('${categoryIcon(c.name)}  '
                            '${categoryLabel(c.id, c.name, context.language, isSeed: c.isSeedCategory)}'),
                      ),
                  ],
                  onChanged: (v) => setState(() => _categoryId = v),
                  validator: (v) => v == null ? context.tr(Msg.selectCategory) : null,
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _amount,
                  keyboardType: const TextInputType.numberWithOptions(decimal: true),
                  decoration: InputDecoration(labelText: context.tr(Msg.amount), prefixText: '₸  ', hintText: '6000'),
                  validator: (v) => validateAmount(v ?? '', language: context.language),
                ),
                const SizedBox(height: 16),
                InkWell(
                  onTap: _pickDate,
                  child: InputDecorator(
                    decoration: InputDecoration(labelText: context.tr(Msg.date), suffixIcon: Icon(Icons.calendar_today)),
                    child: Text(dateLabel(_date, context.language)),
                  ),
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _note,
                  maxLength: 200,
                  decoration: InputDecoration(
                      labelText: context.tr(Msg.note), helperText: context.tr(Msg.noteHint), hintText: context.tr(Msg.noteExample)),
                  validator: (v) => validateNote(v ?? '', language: context.language),
                ),
                const SizedBox(height: 24),
                FilledButton(onPressed: _busy ? null : _submit, child: Text(_busy ? context.tr(Msg.saving) : context.tr(Msg.addExpense))),
              ]),
            );
          },
        ),
      );
}
