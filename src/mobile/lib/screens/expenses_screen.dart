import 'package:material_ui/material_ui.dart';

import '../language.dart';
import '../api/api_client.dart';
import '../api/models.dart';
import '../format.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/month_picker.dart';

/// My expenses for the month. Swipe left to delete (with "Undo", like the website).
class ExpensesScreen extends StatefulWidget {
  final ApiClient api;
  final DateTime month;
  final ValueChanged<DateTime> onMonth;
  const ExpensesScreen({super.key, required this.api, required this.month, required this.onMonth});
  @override
  State<ExpensesScreen> createState() => _ExpensesScreenState();
}

class _ExpensesScreenState extends State<ExpensesScreen> {
  List<Expense>? _rows;
  Object? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void didUpdateWidget(ExpensesScreen old) {
    super.didUpdateWidget(old);
    if (old.month != widget.month) _load();
  }

  Future<void> _load() async {
    setState(() {
      _rows = null;
      _error = null;
    });
    try {
      final rows = await widget.api.expenses(widget.month);
      if (mounted) setState(() => _rows = rows);
    } catch (e) {
      if (mounted) setState(() => _error = e);
    }
  }

  Future<void> _delete(Expense t) async {
    final messenger = ScaffoldMessenger.of(context);
    setState(() => _rows!.remove(t));
    try {
      await widget.api.deleteExpense(t.id);
      if (!mounted) return;
      messenger.showSnackBar(SnackBar(
        content: Text(context.tr(Msg.expenseDeleted, {
          'category': categoryLabel(t.categoryId, t.categoryName, context.language, isSeed: t.isSeedCategory),
          'amount': kzt(t.amount, context.language),
        })),
        behavior: SnackBarBehavior.floating,
        duration: const Duration(seconds: 8),
        action: SnackBarAction(
          label: context.tr(Msg.undo),
          onPressed: () async {
            await widget.api.addExpense(categoryId: t.categoryId, amount: t.amount.toStringAsFixed(2), date: t.date, note: t.note);
            _load();
          },
        ),
      ));
    } catch (e) {
      if (mounted) showToast(context, errorText(e, context.language), error: true);
      _load();
    }
  }

  @override
  Widget build(BuildContext context) {
    final rows = _rows;
    final total = rows?.fold<double>(0, (s, t) => s + t.amount) ?? 0;
    return RefreshIndicator(
      onRefresh: _load,
      child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 96), children: [
        Text(context.tr(Msg.expenses), style: Theme.of(context).textTheme.headlineMedium),
        Text(context.tr(Msg.expensesHint), style: const TextStyle(color: muted)),
        const SizedBox(height: 12),
        MonthPicker(month: widget.month, onChanged: widget.onMonth),
        const SizedBox(height: 8),
        if (_error != null) ErrorBox(_error!, onRetry: _load),
        if (rows == null && _error == null)
          const Padding(padding: EdgeInsets.all(40), child: Center(child: CircularProgressIndicator())),
        if (rows != null && rows.isEmpty)
          EmptyState(icon: '🧾', title: context.tr(Msg.emptyMonth), text: context.tr(Msg.emptyExpensesHint)),
        if (rows != null && rows.isNotEmpty) ...[
          for (final t in rows)
            Dismissible(
              key: ValueKey(t.id),
              direction: t.isMine ? DismissDirection.endToStart : DismissDirection.none,
              background: Container(
                alignment: Alignment.centerRight,
                padding: const EdgeInsets.only(right: 20),
                color: danger,
                child: const Icon(Icons.delete, color: Colors.white),
              ),
              onDismissed: (_) => _delete(t),
              child: ListTile(
                contentPadding: EdgeInsets.zero,
                leading: CircleAvatar(backgroundColor: grey, child: Text(categoryIcon(t.categoryName))),
                title: Text(categoryLabel(t.categoryId, t.categoryName, context.language, isSeed: t.isSeedCategory),
                    style: const TextStyle(fontWeight: FontWeight.w700)),
                subtitle: Text([dateLabel(t.date, context.language), if (t.note != null) t.note!].join(' · '),
                    maxLines: 1, overflow: TextOverflow.ellipsis),
                trailing: Text(kzt(t.amount, context.language), style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
              ),
            ),
          const Divider(),
          Row(children: [
            Expanded(child: Text(context.tr(Msg.entries, {'count': rows.length}), style: const TextStyle(fontWeight: FontWeight.w700))),
            Text(kzt(total, context.language), style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
          ]),
          const SizedBox(height: 4),
          Text(context.tr(Msg.swipe), style: const TextStyle(color: muted, fontSize: 13)),
        ],
      ]),
    );
  }
}
