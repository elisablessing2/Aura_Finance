import '../models/models.dart';

/// A standalone cross-platform mathematical helper utility class mimicking Aura Finance's React logic.
/// Perfectly normalizes weekly/yearly obligation cycles into corresponding monthly values and balances
/// budget percentages down to precise float points.
class BudgetMathEngine {
  /// Compute total monthly fixed obligations from active commitments
  /// Normalizes weekly, yearly obligation cycles into corresponding monthly values:
  /// - Weekly: c.amount * 4.33
  /// - Yearly: c.amount / 12
  /// - Monthly (default): c.amount
  static double calculateTotalFixedObligations(List<Commitment> commitments) {
    double sum = 0.0;
    for (var c in commitments) {
      if (c.isEnabled) {
        double amt = c.amount;
        if (c.frequency.toLowerCase() == 'weekly') {
          amt *= 4.33;
        } else if (c.frequency.toLowerCase() == 'yearly') {
          amt /= 12.0;
        }
        sum += amt;
      }
    }
    // Round to 2 decimal places to avoid standard IEEE-754 precision floats floating points differences
    return double.parse(sum.toStringAsFixed(2));
  }

  /// Calculates the percentage of monthly income consumed by total fixed obligations
  static double calculateFixedObligationsPct({
    required double totalFixedObligations,
    required double totalMonthlyIncome,
  }) {
    if (totalMonthlyIncome > 0) {
      return double.parse(((totalFixedObligations / totalMonthlyIncome) * 100.0).toStringAsFixed(2));
    }
    return 0.0;
  }

  /// Core math engine that automatically balances remaining unlocked categories
  /// to ensure the cumulative sum of categories and fixed obligations is exactly 100.00%.
  /// This prevents micro-rounding discrepancies during adjustments.
  static List<BudgetRecommendation> autoBalanceUnlocked({
    required List<BudgetRecommendation> recommendations,
    required double fixedObligationsPct,
    required double totalMonthlyIncome,
    required Map<String, bool> lockedCategories,
    int? targetIdx,
  }) {
    // Clone recommendations list inside memory safely
    List<BudgetRecommendation> listToProcess = recommendations.map((r) => BudgetRecommendation(
      category: r.category,
      percentage: r.percentage,
      amount: r.amount,
      description: r.description,
    )).toList();

    // Map lock statuses matching our keys
    List<Map<String, dynamic>> scaleList = [];
    for (int i = 0; i < listToProcess.length; i++) {
      final r = listToProcess[i];
      final isLocked = (lockedCategories[r.category] ?? false) || (targetIdx != null && i == targetIdx);
      scaleList.add({
        'index': i,
        'category': r.category,
        'percentage': r.percentage,
        'isLocked': isLocked,
      });
    }

    double lockedSum = scaleList
        .where((x) => x['isLocked'] as bool)
        .fold(0.0, (sum, x) => sum + (x['percentage'] as double));

    List<Map<String, dynamic>> unlockedItems = scaleList.where((x) => !(x['isLocked'] as bool)).toList();

    // If all items are considered locked, treat none of them as locked except the targetIdx
    if (unlockedItems.isEmpty) {
      scaleList = [];
      for (int i = 0; i < listToProcess.length; i++) {
        final r = listToProcess[i];
        final isLocked = (targetIdx != null && i == targetIdx);
        scaleList.add({
          'index': i,
          'category': r.category,
          'percentage': r.percentage,
          'isLocked': isLocked,
        });
      }
      lockedSum = scaleList
          .where((x) => x['isLocked'] as bool)
          .fold(0.0, (sum, x) => sum + (x['percentage'] as double));
      unlockedItems = scaleList.where((x) => !(x['isLocked'] as bool)).toList();
    }

    // Still empty? (e.g. only 1 category exists or list is sterile)
    if (unlockedItems.isEmpty) {
      List<BudgetRecommendation> updated = List.from(listToProcess);
      if (updated.isNotEmpty) {
        final remainingPct = double.parse((100.0 - fixedObligationsPct).clamp(0.0, 100.0).toStringAsFixed(2));
        final firstUnit = updated[0];
        updated[0] = BudgetRecommendation(
          category: firstUnit.category,
          percentage: remainingPct,
          amount: double.parse(((remainingPct / 100.0) * totalMonthlyIncome).toStringAsFixed(2)),
          description: firstUnit.description,
        );
        return updated;
      }
      return [];
    }

    final poolToDistribute = double.parse((100.0 - fixedObligationsPct - lockedSum).toStringAsFixed(2));
    List<BudgetRecommendation> updated = List.from(listToProcess);

    if (poolToDistribute <= 0) {
      // Locked categories and fixed bills occupy entire plan layout space. Unlocked items are scaled to nil 0%
      for (var item in unlockedItems) {
        final idx = item['index'] as int;
        updated[idx] = BudgetRecommendation(
          category: updated[idx].category,
          percentage: 0.0,
          amount: 0.0,
          description: updated[idx].description,
        );
      }

      // Check cumulative allocated. If they overflow 100%, scale down locked entities proportionally
      final recsAllocatedSum = updated.fold(0.0, (sum, r) => sum + r.percentage);
      final totalAllocated = recsAllocatedSum + fixedObligationsPct;
      if (totalAllocated > 100.0) {
        final remainingSpace = (100.0 - fixedObligationsPct).clamp(0.0, 100.0);
        final scaleFactor = recsAllocatedSum > 0.0 ? (remainingSpace / recsAllocatedSum) : 0.0;
        for (int i = 0; i < updated.length; i++) {
          final newPct = double.parse((updated[i].percentage * scaleFactor).toStringAsFixed(2));
          updated[i] = BudgetRecommendation(
            category: updated[i].category,
            percentage: newPct,
            amount: double.parse(((newPct / 100.0) * totalMonthlyIncome).toStringAsFixed(2)),
            description: updated[i].description,
          );
        }
      }
    } else {
      final currentUnlockedSum = unlockedItems.fold(0.0, (sum, x) => sum + (x['percentage'] as double));

      if (currentUnlockedSum > 0) {
        // Share out remaining portion based on relative unlocked weight scales
        for (var item in unlockedItems) {
          final idx = item['index'] as int;
          final pct = item['percentage'] as double;
          final share = (pct / currentUnlockedSum) * poolToDistribute;
          final roundedShare = double.parse(share.toStringAsFixed(2));
          updated[idx] = BudgetRecommendation(
            category: updated[idx].category,
            percentage: roundedShare,
            amount: double.parse(((roundedShare / 100.0) * totalMonthlyIncome).toStringAsFixed(2)),
            description: updated[idx].description,
          );
        }
      } else {
        // Prevent division-by-zero bounds: split outstanding percentage equally across unlocked fields
        final share = poolToDistribute / unlockedItems.length;
        final roundedShare = double.parse(share.toStringAsFixed(2));
        for (var item in unlockedItems) {
          final idx = item['index'] as int;
          updated[idx] = BudgetRecommendation(
            category: updated[idx].category,
            percentage: roundedShare,
            amount: double.parse(((roundedShare / 100.0) * totalMonthlyIncome).toStringAsFixed(2)),
            description: updated[idx].description,
          );
        }
      }
    }

    // AUTO FINE-TUNE PRECISE ACCURACY OUTLET (Removes floating points math discrepancies)
    final sumPercentages = updated.fold(0.0, (sum, r) => sum + r.percentage);
    final totalAllocatedAfter = double.parse((sumPercentages + fixedObligationsPct).toStringAsFixed(2));
    final remainingDiff = double.parse((100.0 - totalAllocatedAfter).toStringAsFixed(2));

    if (remainingDiff.abs() > 0.001) {
      final targetUnlocked = unlockedItems.firstWhere(
        (x) => !(x['isLocked'] as bool),
        orElse: () => unlockedItems.first,
      );
      final idx = targetUnlocked['index'] as int;
      final adjustedPct = (updated[idx].percentage + remainingDiff).clamp(0.0, 100.0);
      final finalPct = double.parse(adjustedPct.toStringAsFixed(2));
      updated[idx] = BudgetRecommendation(
        category: updated[idx].category,
        percentage: finalPct,
        amount: double.parse(((finalPct / 100.0) * totalMonthlyIncome).toStringAsFixed(2)),
        description: updated[idx].description,
      );
    }

    return updated;
  }
}
