import 'package:flutter/material.dart';
import 'package:flutter/cupertino.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'dart:convert';

void main() {
  runApp(const AuraApp());
}

class AuraApp extends StatelessWidget {
  const AuraApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Aura Finance',
      debugShowCheckedModeBanner: false,
      themeMode: ThemeMode.dark,
      darkTheme: ThemeData(
        brightness: Brightness.dark,
        scaffoldBackgroundColor: const Color(0xFF0A0B0E),
        primaryColor: const Color(0xFF10B981), // Emerald accent
        cardColor: const Color(0xFF11141B),
        colorScheme: const ColorScheme.dark(
          primary: Color(0xFF10B981),
          secondary: Color(0xFF34D399),
          surface: Color(0xFF11141B),
          background: Color(0xFF0A0B0E),
          onPrimary: Colors.black,
        ),
        textTheme: const TextTheme(
          displayLarge: TextStyle(fontFamily: 'Inter', fontWeight: FontWeight.bold, color: Colors.white),
          titleMedium: TextStyle(fontFamily: 'Inter', fontWeight: FontWeight.w600),
          bodyMedium: TextStyle(fontFamily: 'Inter', color: Color(0xFF94A3B8)), // Slate grey secondary
        ),
        useMaterial3: true,
      ),
      home: const MainResponsiveShell(),
    );
  }
}

/// The core responsive navigation shell switcher
class MainResponsiveShell extends StatefulWidget {
  const MainResponsiveShell({super.key});

  @override
  State<MainResponsiveShell> createState() => _MainResponsiveShellState();
}

class _MainResponsiveShellState extends State<MainResponsiveShell> {
  int _currentIndex = 0;

  // The central tabs available across both responsive layouts
  final List<Widget> _views = [
    const DashboardView(),
    const PlaceholderView(title: 'Jordan AI Coach', icon: Icons.psychology_outlined),
    const PlaceholderView(title: 'Scan Receipts & Statements', icon: Icons.document_scanner_rounded),
    const PlaceholderView(title: 'Commitments Tracker', icon: Icons.calendar_month_rounded),
    const PlaceholderView(title: 'Transaction History', icon: Icons.history_rounded),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: LayoutBuilder(
        builder: (context, constraints) {
          // Switch tier layout engine on width limit threshold (600px)
          if (constraints.maxWidth > 600) {
            return Row(
              children: [
                // 1. Permanent Left Navigation Sidebar (Desktop Widescreen landscape)
                Container(
                  width: 260,
                  decoration: const BoxDecoration(
                    color: Color(0xFF11141B),
                    border: Border(
                      right: BorderSide(color: Color(0xFF1E293B), width: 1),
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Sidebar Header Branding
                      Padding(
                        padding: const EdgeInsets.only(left: 24, top: 40, right: 24, bottom: 24),
                        child: Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.all(8),
                              decoration: BoxDecoration(
                                color: const Color(0xFF10B981).withOpacity(0.1),
                                borderRadius: BorderRadius.circular(10),
                                border: Border.all(color: const Color(0xFF10B981).withOpacity(0.3)),
                              ),
                              child: const Icon(Icons.sparkles, color: Color(0xFF10B981), size: 20),
                            ),
                            const SizedSize(width: 12),
                            const Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'AURA',
                                  style: TextStyle(
                                    fontSize: 16,
                                    fontWeight: FontWeight.black,
                                    letterSpacing: 2,
                                    color: Colors.white,
                                  ),
                                ),
                                Text(
                                  'SECURE FINANCES',
                                  style: TextStyle(
                                    fontSize: 9,
                                    fontWeight: FontWeight.bold,
                                    letterSpacing: 1,
                                    color: Color(0xFF10B981),
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                      const Divider(color: Color(0xFF1E293B), height: 1),
                      const SizedSize(height: 16),
                      // Navigation Sidebar Items
                      Expanded(
                        child: ListView(
                          padding: const EdgeInsets.symmetric(horizontal: 14),
                          children: [
                            _buildSidebarTile(0, 'Dashboard', Icons.grid_view_rounded),
                            _buildSidebarTile(1, 'Jordan AI Coach', Icons.psychology_outlined),
                            _buildSidebarTile(2, 'Smart Parser Scan', Icons.document_scanner_rounded),
                            _buildSidebarTile(3, 'Commitments', Icons.calendar_month_rounded),
                            _buildSidebarTile(4, 'Ledger History', Icons.history_rounded),
                          ],
                        ),
                      ),
                      // Bottom User Account Summary Slot
                      const Divider(color: Color(0xFF1E293B), height: 1),
                      Padding(
                        padding: const EdgeInsets.all(20.0),
                        child: Row(
                          children: [
                            const CircleAvatar(
                              backgroundColor: Color(0xFF10B981),
                              radius: 18,
                              child: Text(
                                'GE',
                                style: TextStyle(color: Colors.black, fontSize: 11, fontWeight: FontWeight.bold),
                              ),
                            ),
                            const SizedSize(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  const Text(
                                    'Guest Explorer',
                                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: Colors.white),
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                  Text(
                                    'local.sandbox',
                                    style: TextStyle(fontSize: 10, color: Colors.grey[500]),
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ],
                              ),
                            ),
                            IconButton(
                              onPressed: () {},
                              icon: const Icon(Icons.logout_rounded, size: 16, color: Colors.grey),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                // 2. Main content display panel
                Expanded(
                  child: _views[_currentIndex],
                ),
              ],
            );
          } else {
            // Compact Mobile Layout with responsive Bottom Navigation Bar (Width <= 600px)
            return SafeArea(
              child: Column(
                children: [
                  // App Top-Bar with status indicator
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                    color: const Color(0xFF11141B),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Row(
                          children: [
                            Icon(Icons.sparkles, color: Color(0xFF10B981), size: 18),
                            SizedBox(width: 8),
                            Text(
                              'AURA',
                              style: TextStyle(fontWeight: FontWeight.bold, letterSpacing: 1.5, color: Colors.white),
                            ),
                          ],
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                          decoration: BoxDecoration(
                            color: const Color(0xFFF59E0B).withOpacity(0.1),
                            border: Border.all(color: const Color(0xFFF59E0B).withOpacity(0.3)),
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: const Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              CircleAvatar(backgroundColor: Color(0xFFF59E0B), radius: 3),
                              SizedBox(width: 5),
                              Text(
                                'SANDBOX',
                                style: TextStyle(fontSize: 8, fontWeight: FontWeight.bold, color: Color(0xFFF59E0B)),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  const Divider(color: Color(0xFF1E293B), height: 1),
                  // Current Active View Frame
                  Expanded(
                    child: _views[_currentIndex],
                  ),
                  // Bottom Navigation Bar
                  const Divider(color: Color(0xFF1E293B), height: 1),
                  Theme(
                    data: Theme.of(context).copyWith(
                      canvasColor: const Color(0xFF11141B),
                    ),
                    child: BottomNavigationBar(
                      currentIndex: _currentIndex,
                      onTap: (index) {
                        setState(() {
                          _currentIndex = index;
                        });
                      },
                      type: BottomNavigationBarType.fixed,
                      backgroundColor: const Color(0xFF11141B),
                      selectedItemColor: const Color(0xFF10B981),
                      unselectedItemColor: Colors.grey[500],
                      selectedFontSize: 11,
                      unselectedFontSize: 11,
                      showUnselectedLabels: true,
                      items: const [
                        BottomNavigationBarItem(
                          icon: Icon(Icons.grid_view_rounded, size: 20),
                          label: 'Overview',
                        ),
                        BottomNavigationBarItem(
                          icon: Icon(Icons.psychology_outlined, size: 20),
                          label: 'AI Coach',
                        ),
                        BottomNavigationBarItem(
                          icon: Icon(Icons.document_scanner_rounded, size: 20),
                          label: 'Scan',
                        ),
                        BottomNavigationBarItem(
                          icon: Icon(Icons.calendar_month_rounded, size: 20),
                          label: 'Commit',
                        ),
                        BottomNavigationBarItem(
                          icon: Icon(Icons.history_rounded, size: 20),
                          label: 'Ledger',
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            );
          }
        },
      ),
    );
  }

  // Sidebar List Tile builder
  Widget _buildSidebarTile(int index, String title, IconData icon) {
    final isSelected = _currentIndex == index;
    return Container(
      margin: const EdgeInsets.symmetric(vertical: 4),
      decoration: BoxDecoration(
        color: isSelected ? const Color(0xFF10B981).withOpacity(0.08) : Colors.transparent,
        borderRadius: BorderRadius.circular(10),
      ),
      child: ListTile(
        onTap: () {
          setState(() {
            _currentIndex = index;
          });
        },
        dense: true,
        leading: Icon(
          icon,
          color: isSelected ? const Color(0xFF10B981) : const Color(0xFF64748B),
          size: 18,
        ),
        title: Text(
          title,
          style: TextStyle(
            color: isSelected ? Colors.white : const Color(0xFF94A3B8),
            fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
            fontSize: 13,
          ),
        ),
        horizontalTitleGap: -4,
      ),
    );
  }
}

/// Helper container for layout margins
class SizedSize extends StatelessWidget {
  final double? width;
  final double? height;
  const SizedSize({super.key, this.width, this.height});

  @override
  Widget build(BuildContext context) {
    return SizedBox(width: width, height: height);
  }
}

/// Demo views used in the main shell prototype
class PlaceholderView extends StatelessWidget {
  final String title;
  final IconData icon;

  const PlaceholderView({
    super.key,
    required this.title,
    required this.icon,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(24.0),
      child: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 48, color: const Color(0xFF10B981).withOpacity(0.6)),
            const SizedSize(height: 16),
            Text(
              title,
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.white),
            ),
            const SizedSize(height: 8),
            const Text(
              'Aura Finance Core Architecture Native Migration Interface',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
            ),
          ],
        ),
      ),
    );
  }
}

/// A local representation of a saving goal, including tracking tags for soft-deletion and timestamps
class SavingGoal {
  final String id;
  String title;
  double targetAmount;
  double currentAmount;
  bool isDeleted;
  DateTime? deletedAt;

  SavingGoal({
    required this.id,
    required this.title,
    required this.targetAmount,
    required this.currentAmount,
    this.isDeleted = false,
    this.deletedAt,
  });

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'title': title,
      'targetAmount': targetAmount,
      'currentAmount': currentAmount,
      'isDeleted': isDeleted,
      'deletedAt': deletedAt?.toIso8601String(),
    };
  }

  factory SavingGoal.fromMap(Map<String, dynamic> map) {
    return SavingGoal(
      id: map['id'] as String,
      title: map['title'] as String,
      targetAmount: (map['targetAmount'] as num).toDouble(),
      currentAmount: (map['currentAmount'] as num).toDouble(),
      isDeleted: map['isDeleted'] as bool? ?? false,
      deletedAt: map['deletedAt'] != null ? DateTime.parse(map['deletedAt'] as String) : null,
    );
  }
}

typedef LogItem = SavingGoal;

/// Represents a Monthly Obligation commitment model item for our visual segment
class CommitmentItem {
  final String id;
  final String name;
  final double amount;
  final String category;
  final String dueDate;
  final bool isPaid;

  CommitmentItem({
    required this.id,
    required this.name,
    required this.amount,
    required this.category,
    required this.dueDate,
    required this.isPaid,
  });
}

/// The beautiful, mobile-designed, theme-adaptive single-page dashboard designed for mobile.
/// Incorporates personal commitments with collaborative saving goals tracking.
class DashboardView extends StatefulWidget {
  const DashboardView({super.key});

  @override
  State<DashboardView> createState() => _DashboardViewState();
}

class _DashboardViewState extends State<DashboardView> {
  int _selectedSegment = 1; // 0: Monthly Fixed Obligations, 1: Saving Goals (defaults to Saving Goals if no pin exists)
  int? _pinnedSegment; // Tracks pinned tab, loaded/saved using SharedPreferences

  bool _isAiLoaded = true; // Tracks AI model loading success
  bool _hasAiLatencyError = false; // Triggers dynamic try-catch exception path
  bool hasAiError = false; // User-requested flag for simulating API failure

  // List of Saving Goals tracking items
  List<SavingGoal> _savingGoals = [];
  // Local Soft-Deleted Trash Queue (Capped at exactly 5 items)
  List<SavingGoal> _trashGoals = [];

  // Monthly Obligations hardcoded database
  final List<CommitmentItem> _commitments = [
    CommitmentItem(id: 'c1', name: 'Cozy Condo Rental', amount: 1200.0, category: 'Housing', dueDate: 'June 5', isPaid: false),
    CommitmentItem(id: 'c2', name: 'Smart High-Speed Fiber', amount: 150.0, category: 'Utilities', dueDate: 'June 10', isPaid: true),
    CommitmentItem(id: 'c3', name: 'Aura Premium AI Coach Suite', amount: 49.0, category: 'Subscriptions', dueDate: 'June 15', isPaid: true),
    CommitmentItem(id: 'c4', name: 'Electric & Water Grid Bills', amount: 250.0, category: 'Utilities', dueDate: 'June 18', isPaid: false),
    CommitmentItem(id: 'c5', name: 'Automobile Zero-Interest Loan', amount: 650.0, category: 'Debt Payments', dueDate: 'June 22', isPaid: false),
  ];

  @override
  void initState() {
    super.initState();
    _loadSavingGoals();
    _loadPreferences();
    _autoCheckAndPurgeExpiredTrash();
  }

  /// Load saving goals from memory with beautiful starting states
  void _loadSavingGoals() {
    _savingGoals = [
      SavingGoal(id: 'g1', title: 'Collaborative Europe Vacation Fund', targetAmount: 7500.0, currentAmount: 5100.0),
      SavingGoal(id: 'g2', title: 'Secondary Emergency Shield Fund', targetAmount: 12000.0, currentAmount: 4200.0),
      SavingGoal(id: 'g3', title: 'Next-Gen Developer Workstation', targetAmount: 3500.0, currentAmount: 1100.0),
    ];
  }

  /// SharedPreferences key loading for pinned tab: key is 'pinned_default_page'
  Future<void> _loadPreferences() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final pinned = prefs.getString('pinned_default_page');
      if (pinned != null) {
        setState(() {
          _pinnedSegment = pinned == 'monthly' ? 0 : 1;
          _selectedSegment = _pinnedSegment!;
        });
      } else {
        setState(() {
          _selectedSegment = 1; // Default to "Saving Goals" if no pin exists
        });
      }
    } catch (e) {
      debugPrint("SharedPreferences load error: $e");
    }
  }

  /// Star Icon button callback: pins or unpins the current tab as default
  Future<void> _togglePinCurrentTab() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      if (_pinnedSegment == _selectedSegment) {
        // Toggled off: Unpin current page
        await prefs.remove('pinned_default_page');
        setState(() {
          _pinnedSegment = null;
        });
        _showStyledToast('Default view unpinned cleanly.');
      } else {
        // Toggled on: Pin current active page
        final valStr = _selectedSegment == 0 ? 'monthly' : 'saving';
        await prefs.setString('pinned_default_page', valStr);
        setState(() {
          _pinnedSegment = _selectedSegment;
        });
        _showStyledToast('Pinned ${_selectedSegment == 0 ? "Monthly Obligations" : "Saving Goals"} as default.');
      }
    } catch (e) {
      debugPrint("SharedPreferences write error: $e");
    }
  }

  /// Automatically check dates to trigger a safe trash database purge partition every 14 days
  void _autoCheckAndPurgeExpiredTrash() {
    final originalLength = _trashGoals.length;
    final now = DateTime.now();
    
    // Purge logic: remove items where time deleted is >= 14 days
    _trashGoals.removeWhere((goal) {
      if (goal.deletedAt == null) return false;
      final difference = now.difference(goal.deletedAt!).inDays;
      return difference >= 14;
    });

    if (_trashGoals.length < originalLength) {
      debugPrint("Aura automatic 14-day schedule trash purged: Cleaned up expired items.");
    }
  }

  /// Soft deleted saving goal under FIFO system constraints.
  void deleteLog(LogItem log) {
    setState(() {
      _savingGoals.removeWhere((g) => g.id == log.id);
      
      // Update soft-deleted parameters
      log.isDeleted = true;
      log.deletedAt = DateTime.now();

      // FIFO Queue Rule Cap check: Capped at exactly 5 items
      if (_trashGoals.length >= 5) {
        // Remove oldest soft-deleted item at index 0
        final removed = _trashGoals.removeAt(0);
        debugPrint("FIFO limit hit! Permanent dropping of oldest trash entry: ${removed.title}");
      }

      // Add to local trash list
      _trashGoals.add(log);
    });
    
    // NOTE: Routine to wipe the trash entirely every 2 weeks of the month:
    /*
    void routineWipeTrash() {
      final now = DateTime.now();
      // Wipe trash if day of month is 14 or 28 (representing every 2 weeks)
      if (now.day == 14 || now.day == 28) {
        _trashGoals.clear();
        debugPrint("Aura automatic routine Trash wipe completely completed.");
      }
    }
    */
    
    _showStyledToast('Goal "${log.title}" soft-deleted to quarantine.');
  }

  /// Restores a soft-deleted saving goal back to active tracker ledger list
  void _restoreSoftDeletedGoal(SavingGoal goal) {
    setState(() {
      _trashGoals.removeWhere((g) => g.id == goal.id);
      goal.isDeleted = false;
      goal.deletedAt = null;
      _savingGoals.add(goal);
    });
    _showStyledToast('Restored "${goal.title}" to active list.');
  }

  void _showStyledToast(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.black)),
        backgroundColor: const Color(0xFF10B981),
        duration: const Duration(seconds: 2),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
      ),
    );
  }

  /// Adds a new saving goal
  void _addNewSavingGoal(String title, double target, double initial) {
    if (title.isEmpty || target <= 0) return;
    setState(() {
      final newGoal = SavingGoal(
        id: DateTime.now().millisecondsSinceEpoch.toString(),
        title: title,
        targetAmount: target,
        currentAmount: initial.clamp(0.0, target),
      );
      _savingGoals.add(newGoal);
    });
    _showStyledToast('New Goal "${title}" added successfully!');
  }

  /// Edit existing saving goal properties
  void _editSavingGoal(String goalId, String newTitle, double newTarget) {
    if (newTitle.isEmpty || newTarget <= 0) return;
    setState(() {
      final idx = _savingGoals.indexWhere((g) => g.id == goalId);
      if (idx != -1) {
        _savingGoals[idx].title = newTitle;
        _savingGoals[idx].targetAmount = newTarget;
        if (_savingGoals[idx].currentAmount > newTarget) {
          _savingGoals[idx].currentAmount = newTarget;
        }
      }
    });
    _showStyledToast('Goal updated successfully.');
  }

  /// Add deposits funds to a saving goal
  void _addFundsToGoal(String goalId, double amount) {
    if (amount <= 0) return;
    setState(() {
      final idx = _savingGoals.indexWhere((g) => g.id == goalId);
      if (idx != -1) {
        _savingGoals[idx].currentAmount = (_savingGoals[idx].currentAmount + amount)
            .clamp(0.0, _savingGoals[idx].targetAmount);
      }
    });
    _showStyledToast('Added \$${amount.toStringAsFixed(2)} to funds!');
  }

  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.of(context).size;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    // Theme-adaptive styling palette
    final Color parentBg = isDark ? const Color(0xFF0A0B0E) : const Color(0xFFF8FAFC);
    final Color cardColor = isDark ? const Color(0xFF11141B) : Colors.white;
    final Color primaryText = isDark ? Colors.white : const Color(0xFF0F172A);
    final Color secondaryText = isDark ? const Color(0xFF94A3B8) : const Color(0xFF475569);
    final Color borderColor = isDark ? const Color(0xFF1E293B) : const Color(0xFFE2E8F0);

    return Scaffold(
      backgroundColor: parentBg,
      body: LayoutBuilder(
        builder: (context, constraints) {
          final isDesktop = constraints.maxWidth > 600;
          return SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 20.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // 1. TOP ZONE (Header)
                Row(
                  children: [
                    Expanded(
                      child: Container(
                        padding: const EdgeInsets.all(2.0),
                        decoration: BoxDecoration(
                          color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: CupertinoSlidingSegmentedControl<int>(
                          groupValue: _selectedSegment,
                          backgroundColor: Colors.transparent,
                          thumbColor: isDark ? const Color(0xFF10B981) : Colors.white,
                          children: {
                            0: Padding(
                              padding: const EdgeInsets.symmetric(vertical: 8.0, horizontal: 8.0),
                              child: Text(
                                'Monthly Fixed Obligations',
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.bold,
                                  color: _selectedSegment == 0
                                      ? (isDark ? Colors.black : const Color(0xFF0F172A))
                                      : secondaryText,
                                ),
                              ),
                            ),
                            1: Padding(
                              padding: const EdgeInsets.symmetric(vertical: 8.0, horizontal: 8.0),
                              child: Text(
                                'Saving Goals',
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.bold,
                                  color: _selectedSegment == 1
                                      ? (isDark ? Colors.black : const Color(0xFF0F172A))
                                      : secondaryText,
                                ),
                              ),
                            ),
                          },
                          onValueChanged: (val) {
                            if (val != null) {
                              setState(() {
                                _selectedSegment = val;
                              });
                            }
                          },
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Container(
                      decoration: BoxDecoration(
                        color: _pinnedSegment == _selectedSegment
                            ? const Color(0xFF10B981).withOpacity(0.15)
                            : cardColor,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                          color: _pinnedSegment == _selectedSegment
                              ? const Color(0xFF10B981)
                              : borderColor,
                          width: 1.2,
                        ),
                      ),
                      child: IconButton(
                        onPressed: _togglePinCurrentTab,
                        tooltip: 'Pin current page as default',
                        splashRadius: 22,
                        icon: Icon(
                          _pinnedSegment == _selectedSegment ? Icons.star : Icons.star_border_rounded,
                          color: _pinnedSegment == _selectedSegment
                              ? const Color(0xFFF59E0B)
                              : secondaryText,
                          size: 20,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 18),

                // 2. MIDDLE ZONE (Smart Selection Hero Widget)
                _buildSmartHeroCard(cardColor, primaryText, secondaryText, borderColor, isDark),
                const SizedBox(height: 18),

                // 3. ACTION ZONE (Add New Goals Button)
                if (_selectedSegment == 1) ...[
                  Align(
                    alignment: isDesktop ? Alignment.centerLeft : Alignment.center,
                    child: SizedBox(
                      width: isDesktop ? 220 : double.infinity,
                      child: ElevatedButton.icon(
                        onPressed: () => _openAddGoalModalBottomSheet(context, cardColor, primaryText, secondaryText, isDark),
                        icon: const Icon(Icons.add_circle_outline, size: 18, color: Colors.black),
                        label: const Text(
                          '+ Add New Goal',
                          style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: Colors.black, letterSpacing: 0.5),
                        ),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF10B981),
                          elevation: 3,
                          padding: const EdgeInsets.symmetric(vertical: 14),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 18),
                ],

                // 4. MAIN SCROLLABLE SECTION CONTROLLER
                _selectedSegment == 0
                    ? _buildCommitmentsTab(cardColor, primaryText, secondaryText, borderColor, isDark)
                    : _buildSavingGoalsTab(cardColor, primaryText, secondaryText, borderColor, isDark),
              ],
            );
          },
        ),
      ),
    );
  }

  /// Builds the Smart Hero Card leveraging a dynamic logic setup to render AI Advices or fallback calculations on failure
  Widget _buildSmartHeroCard(Color cardColor, Color primaryText, Color secondaryText, Color borderColor, bool isDark) {
    try {
      // Dynamic try-catch triggers on true flag
      if (_hasAiLatencyError || hasAiError) {
        throw Exception("Aura AI model connection latency failure triggered!");
      }

      // If AI is successfully loaded: Show dynamic motivation summarizer
      return Container(
        padding: const EdgeInsets.all(18),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(20),
          gradient: LinearGradient(
            colors: isDark
                ? [const Color(0xFF0D9488).withOpacity(0.12), const Color(0xFF10B981).withOpacity(0.04)]
                : [const Color(0xFF0F172A), const Color(0xFF1E293B)],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
          border: Border.all(
            color: const Color(0xFF10B981).withOpacity(isDark ? 0.25 : 0.6),
            width: 1.5,
          ),
          boxShadow: [
            BoxShadow(
              color: const Color(0xFF10B981).withOpacity(0.05),
              blurRadius: 10,
              offset: const Offset(0, 4),
            )
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(6),
                      decoration: BoxDecoration(
                        color: const Color(0xFF10B981).withOpacity(0.2),
                        shape: BoxShape.circle,
                      ),
                      child: const Icon(Icons.auto_awesome_rounded, color: Color(0xFF34D399), size: 16),
                    ),
                    const SizedBox(width: 8),
                    const Text(
                      'AI COACH RECOMMENDATIONS',
                      style: TextStyle(
                        fontFamily: 'JetBrains Mono',
                        fontSize: 10,
                        fontWeight: FontWeight.black,
                        letterSpacing: 1.2,
                        color: Color(0xFF34D399),
                      ),
                    ),
                  ],
                ),
                GestureDetector(
                  onTap: () {
                    setState(() {
                      _hasAiLatencyError = true;
                      hasAiError = true;
                    });
                  },
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: Colors.red.withOpacity(0.15),
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: Colors.red.withOpacity(0.3)),
                    ),
                    child: const Text(
                      'TRIGGER ERROR',
                      style: TextStyle(fontSize: 8, color: Colors.red, fontWeight: FontWeight.bold),
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Text(
              '“Europe Trip goals are trending 14 days ahead! SqueezeRM40 from Subscriptions this cycle to balance outstanding utilities obligations.”',
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.bold,
                height: 1.4,
                color: isDark ? Colors.white : Colors.white,
              ),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                const Icon(Icons.circle, color: Color(0xFF10B981), size: 8),
                const SizedBox(width: 6),
                Text(
                  'Aura system engine optimized • Live Feedback Mode',
                  style: TextStyle(
                    fontSize: 9,
                    fontStyle: FontStyle.italic,
                    color: isDark ? const Color(0xFF34D399).withOpacity(0.8) : Colors.grey[400],
                  ),
                ),
              ],
            ),
          ],
        ),
      );
    } catch (e) {
      // Catch exceptions gracefully: Render Fallback Static Math Component displaying aggregate local data
      double totalSaved = 0.0;
      double totalGoalTarget = 0.0;
      int activeCount = 0;
      
      for (var goal in _savingGoals) {
        if (!goal.isDeleted) {
          totalSaved += goal.currentAmount;
          totalGoalTarget += goal.targetAmount;
          activeCount++;
        }
      }
      
      final int overallPct = totalGoalTarget > 0 ? ((totalSaved / totalGoalTarget) * 100).round() : 0;

      return Container(
        padding: const EdgeInsets.all(18),
        decoration: BoxDecoration(
          color: isDark ? const Color(0xFF1E1B1B) : const Color(0xFFFEF2F2),
          borderRadius: BorderRadius.circular(20),
          border: Border.all(
            color: Colors.red.withOpacity(0.35),
            width: 1.5,
          ),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(6),
                      decoration: BoxDecoration(
                        color: Colors.red.withOpacity(0.2),
                        shape: BoxShape.circle,
                      ),
                      child: const Icon(Icons.warning_amber_rounded, color: Colors.orange, size: 16),
                    ),
                    const SizedBox(width: 8),
                    const Text(
                      'STATIC MATH FALLBACK MODULE',
                      style: TextStyle(
                        fontFamily: 'JetBrains Mono',
                        fontSize: 10,
                        fontWeight: FontWeight.black,
                        letterSpacing: 1.2,
                        color: Colors.red,
                      ),
                    ),
                  ],
                ),
                GestureDetector(
                  onTap: () {
                    setState(() {
                      _hasAiLatencyError = false;
                      hasAiError = false;
                    });
                  },
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: const Color(0xFF10B981).withOpacity(0.15),
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: const Color(0xFF10B981).withOpacity(0.3)),
                    ),
                    child: const Text(
                      'RELOAD AI',
                      style: TextStyle(fontSize: 8, color: Color(0xFF10B981), fontWeight: FontWeight.bold),
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Text(
              'Aura AI connections are currently offline or in latent mode. Falling back to secure local math calculations:',
              style: TextStyle(fontSize: 12, color: primaryText, fontWeight: FontWeight.w500),
            ),
            const SizedBox(height: 14),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                _buildMathStatItem('Pooled Savings', '\$${totalSaved.round()}', primaryText, secondaryText),
                _buildMathStatItem('Active Indexes', '$activeCount Goals', primaryText, secondaryText),
                _buildMathStatItem('Success Rates', '$overallPct%', primaryText, secondaryText),
              ],
            ),
          ],
        ),
      );
    }
  }

  Widget _buildMathStatItem(String label, String val, Color primaryText, Color secondaryText) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: TextStyle(fontSize: 9, color: secondaryText, fontWeight: FontWeight.bold)),
        const SizedBox(height: 4),
        Text(val, style: TextStyle(fontSize: 15, color: primaryText, fontWeight: FontWeight.bold)),
      ],
    );
  }

  /// Builds obligations rendering list layout
  Widget _buildCommitmentsTab(Color cardColor, Color primaryText, Color secondaryText, Color borderColor, bool isDark) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              'MONTHLY BILL COMMITMENTS',
              style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: secondaryText, letterSpacing: 0.8),
            ),
            Text(
              '${_commitments.where((c) => !c.isPaid).length} unpaid bills',
              style: const TextStyle(fontSize: 10, color: Colors.orange, fontWeight: FontWeight.bold),
            ),
          ],
        ),
        const SizedBox(height: 10),
        ListView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          itemCount: _commitments.length,
          itemBuilder: (context, index) {
            final c = _commitments[index];
            return Container(
              margin: const EdgeInsets.only(bottom: 10),
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: cardColor,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: borderColor, width: 1.2),
              ),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: (c.isPaid ? const Color(0xFF10B981) : Colors.orange).withOpacity(0.1),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Icon(
                      c.isPaid ? Icons.check_circle_outline_rounded : Icons.pending_actions_rounded,
                      color: c.isPaid ? const Color(0xFF10B981) : Colors.orange,
                      size: 20,
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          c.name,
                          style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: primaryText),
                        ),
                        const SizedBox(height: 4),
                        Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                              decoration: BoxDecoration(
                                color: (isDark ? Colors.white : Colors.black).withOpacity(0.06),
                                borderRadius: BorderRadius.circular(4),
                              ),
                              child: Text(
                                c.category.toUpperCase(),
                                style: TextStyle(fontSize: 8, fontWeight: FontWeight.bold, color: secondaryText),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Text(
                              'Due by ${c.dueDate}',
                              style: TextStyle(fontSize: 10, color: secondaryText),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  Text(
                    '\$${c.amount.toStringAsFixed(0)}',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.black, color: primaryText),
                  ),
                ],
              ),
            );
          },
        ),
      ],
    );
  }

  /// Builds Saving Goals list layout
  Widget _buildSavingGoalsTab(Color cardColor, Color primaryText, Color secondaryText, Color borderColor, bool isDark) {
    final activeGoals = _savingGoals.where((g) => !g.isDeleted).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              'ACTIVE GOALS LEDGER',
              style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: secondaryText, letterSpacing: 0.8),
            ),
            Text(
              '${activeGoals.length} targets active',
              style: TextStyle(fontSize: 10, color: secondaryText, fontWeight: FontWeight.bold),
            ),
          ],
        ),
        const SizedBox(height: 10),
        if (activeGoals.isEmpty) ...[
          Container(
            padding: const EdgeInsets.symmetric(vertical: 40),
            decoration: BoxDecoration(
              color: cardColor,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: borderColor),
            ),
            child: Center(
              child: Column(
                children: [
                  Icon(Icons.savings_outlined, color: secondaryText.withOpacity(0.4), size: 40),
                  const SizedBox(height: 12),
                  Text('No saving goals found particles.', style: TextStyle(color: secondaryText, fontSize: 12)),
                ],
              ),
            ),
          ),
        ] else ...[
          // RESPONSIVE LAYOUT ENGINE: Swaps stack vs grid on 600px threshold
          LayoutBuilder(
            builder: (context, constraints) {
              final width = constraints.maxWidth;
              if (width < 600) {
                return ListView.builder(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: activeGoals.length,
                  itemBuilder: (context, index) {
                    return _buildIndividualGoalCard(
                      activeGoals[index],
                      cardColor,
                      primaryText,
                      secondaryText,
                      borderColor,
                      isDark,
                    );
                  },
                );
              } else {
                return GridView.builder(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: activeGoals.length,
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 2,
                    crossAxisSpacing: 16,
                    mainAxisSpacing: 16,
                    mainAxisExtent: 165,
                  ),
                  itemBuilder: (context, index) {
                    return _buildIndividualGoalCard(
                      activeGoals[index],
                      cardColor,
                      primaryText,
                      secondaryText,
                      borderColor,
                      isDark,
                    );
                  },
                );
              }
            },
          ),
        ],

        // 5. RECYCLING BIN / SOFT-DELETED TRASH QUEUE DISPLAY PANEL
        const SizedBox(height: 18),
        _buildTrashSection(cardColor, primaryText, secondaryText, borderColor),
      ],
    );
  }

  /// Builds an individual responsive Log Card showing Title, Indicator, and action Buttons
  Widget _buildIndividualGoalCard(
    SavingGoal goal,
    Color cardColor,
    Color primaryText,
    Color secondaryText,
    Color borderColor,
    bool isDark,
  ) {
    final double ratio = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) : 0.0;
    final int percentage = (ratio * 100).round();

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: cardColor,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: borderColor, width: 1.2),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      goal.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: primaryText),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      '\$${goal.currentAmount.toStringAsFixed(0)} of \$${goal.targetAmount.toStringAsFixed(0)} saved',
                      style: TextStyle(fontSize: 11, color: secondaryText, fontWeight: FontWeight.bold),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: const Color(0xFF10B981).withOpacity(0.12),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  '$percentage%',
                  style: const TextStyle(fontSize: 11, fontWeight: FontWeight.black, color: Color(0xFF10B981)),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          // Progress Tracker Indicator Widget
          ClipRRect(
            borderRadius: BorderRadius.circular(10),
            child: Stack(
              children: [
                Container(
                  height: 8,
                  color: (isDark ? Colors.white : Colors.black).withOpacity(0.08),
                ),
                AnimatedFractionallySizedBox(
                  duration: const Duration(milliseconds: 500),
                  widthFactor: ratio.clamp(0.0, 1.0),
                  child: Container(
                    height: 8,
                    decoration: const BoxDecoration(
                      gradient: LinearGradient(
                        colors: [Color(0xFF0D9488), Color(0xFF10B981)],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          // Buttons Zone: Add Funds, Edit Log, and Delete Log
          Row(
            children: [
              // Add Funds Button
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () => _openAddFundsBottomSheet(context, goal, cardColor, primaryText, isDark),
                  icon: const Icon(Icons.add, size: 12, color: Color(0xFF10B981)),
                  label: const Text(
                    'Add Funds',
                    style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFF10B981)),
                  ),
                  style: OutlinedButton.styleFrom(
                    side: const BorderSide(color: Color(0xFF10B981), width: 1.2),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    padding: const EdgeInsets.symmetric(vertical: 8),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              // Edit Log Button
              IconButton(
                onPressed: () => _openEditGoalBottomSheet(context, goal, cardColor, primaryText, isDark),
                icon: const Icon(Icons.edit_outlined, size: 16),
                color: secondaryText,
                tooltip: 'Edit Log',
                constraints: const BoxConstraints(),
                padding: const EdgeInsets.all(8),
              ),
              const SizedBox(width: 4),
              // Delete Log Button
              IconButton(
                onPressed: () => deleteLog(goal),
                icon: const Icon(Icons.delete_outline_rounded, size: 16),
                color: Colors.red[400],
                tooltip: 'Delete Log',
                constraints: const BoxConstraints(),
                padding: const EdgeInsets.all(8),
              ),
            ],
          ),
        ],
      ),
    );
  }

  /// Builds a beautifully interactive section to display quarantined soft-deleted goals
  Widget _buildTrashSection(Color cardColor, Color primaryText, Color secondaryText, Color borderColor) {
    if (_trashGoals.isEmpty) return const SizedBox.shrink();

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: cardColor,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: Colors.orange.withOpacity(0.3), width: 1.5),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  const Icon(Icons.delete_sweep_outlined, color: Colors.orange, size: 20),
                  const SizedBox(width: 8),
                  Text(
                    'QUARANTINE BIN (MAX 5 FIFO CAP)',
                    style: TextStyle(
                      fontFamily: 'JetBrains Mono',
                      fontSize: 10,
                      fontWeight: FontWeight.black,
                      color: Colors.orange[400],
                    ),
                  ),
                ],
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: Colors.orange.withOpacity(0.15),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Text(
                  '${_trashGoals.length}/5 Capacity',
                  style: const TextStyle(fontSize: 8, color: Colors.orange, fontWeight: FontWeight.bold),
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          const Text(
            'Safe trash quarantine engine handles soft deletes under standard guidelines. Old items automatic purge on 14-days timelines.',
            style: TextStyle(fontSize: 10, color: Colors.grey, fontStyle: FontStyle.italic),
          ),
          const SizedBox(height: 10),
          // List deleted logs
          ListView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: _trashGoals.length,
            itemBuilder: (context, index) {
              final item = _trashGoals[index];
              return Container(
                margin: const EdgeInsets.only(bottom: 6),
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                decoration: BoxDecoration(
                  color: Colors.black.withOpacity(0.15),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            item.title,
                            style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: primaryText, decoration: TextDecoration.lineThrough),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            'Deleted recently: ${item.deletedAt != null ? item.deletedAt!.toLocal().toString().substring(0, 16) : ""}',
                            style: TextStyle(fontSize: 9, color: secondaryText),
                          ),
                        ],
                      ),
                    ),
                    ElevatedButton.icon(
                      onPressed: () => _restoreSoftDeletedGoal(item),
                      icon: const Icon(Icons.restore, size: 12, color: Colors.black),
                      label: const Text('RESTORE', style: TextStyle(fontSize: 9, fontWeight: FontWeight.bold, color: Colors.black)),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF10B981),
                        elevation: 0,
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                      ),
                    ),
                  ],
                ),
              );
            },
          ),
        ],
      ),
    );
  }

  /// Opens the sheet modal popup to collect title and target metrics for creating goal
  void _openAddGoalModalBottomSheet(BuildContext context, Color cardColor, Color primaryText, Color secondaryText, bool isDark) {
    final titleController = TextEditingController();
    final targetController = TextEditingController();
    final initialController = TextEditingController();

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: cardColor,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (context) {
        return Padding(
          padding: EdgeInsets.only(
            bottom: MediaQuery.of(context).viewInsets.bottom + 20,
            top: 20,
            left: 20,
            right: 20,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('LAUNCH NEW TARGET', style: TextStyle(fontFamily: 'JetBrains Mono', fontSize: 14, fontWeight: FontWeight.bold, color: primaryText)),
                  IconButton(onPressed: () => Navigator.pop(context), icon: const Icon(Icons.close)),
                ],
              ),
              const Divider(),
              const SizedBox(height: 10),
              TextField(
                controller: titleController,
                style: TextStyle(color: primaryText),
                decoration: InputDecoration(
                  labelText: 'Saving Target Title',
                  labelStyle: TextStyle(color: secondaryText),
                  enabledBorder: OutlineInputBorder(borderSide: BorderSide(color: secondaryText.withOpacity(0.3))),
                  focusedBorder: const OutlineInputBorder(borderSide: BorderSide(color: Color(0xFF10B981))),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: targetController,
                keyboardType: const TextInputType.numberWithOptions(decimal: true),
                style: TextStyle(color: primaryText),
                decoration: InputDecoration(
                  labelText: 'Target Amount (\$)',
                  labelStyle: TextStyle(color: secondaryText),
                  enabledBorder: OutlineInputBorder(borderSide: BorderSide(color: secondaryText.withOpacity(0.3))),
                  focusedBorder: const OutlineInputBorder(borderSide: BorderSide(color: Color(0xFF10B981))),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: initialController,
                keyboardType: const TextInputType.numberWithOptions(decimal: true),
                style: TextStyle(color: primaryText),
                decoration: InputDecoration(
                  labelText: 'Starting Balance (\$)',
                  labelStyle: TextStyle(color: secondaryText),
                  enabledBorder: OutlineInputBorder(borderSide: BorderSide(color: secondaryText.withOpacity(0.3))),
                  focusedBorder: const OutlineInputBorder(borderSide: BorderSide(color: Color(0xFF10B981))),
                ),
              ),
              const SizedBox(height: 20),
              ElevatedButton(
                onPressed: () {
                  final title = titleController.text.trim();
                  final target = double.tryParse(targetController.text) ?? 0.0;
                  final initial = double.tryParse(initialController.text) ?? 0.0;
                  
                  if (title.isNotEmpty && target > 0) {
                    _addNewSavingGoal(title, target, initial);
                    Navigator.pop(context);
                  }
                },
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF10B981),
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                ),
                child: const Text('CREATE SAVING TARGET', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: Colors.black)),
              ),
            ],
          ),
        );
      },
    );
  }

  /// Add deposits sheet modal
  void _openAddFundsBottomSheet(BuildContext context, SavingGoal goal, Color cardColor, Color primaryText, bool isDark) {
    final amountController = TextEditingController();

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: cardColor,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (context) {
        return Padding(
          padding: EdgeInsets.only(
            bottom: MediaQuery.of(context).viewInsets.bottom + 20,
            top: 20,
            left: 20,
            right: 20,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text('BOOST SAVING DEPOSITS', style: TextStyle(fontFamily: 'JetBrains Mono', fontSize: 13, fontWeight: FontWeight.bold, color: primaryText)),
              const SizedBox(height: 8),
              Text('Goal: ${goal.title}', style: TextStyle(fontSize: 11, color: Colors.grey[500])),
              const Divider(),
              const SizedBox(height: 12),
              TextField(
                controller: amountController,
                keyboardType: const TextInputType.numberWithOptions(decimal: true),
                autofocus: true,
                style: TextStyle(color: primaryText),
                decoration: const InputDecoration(
                  labelText: 'Deposit Fund Amount (\$)',
                  focusedBorder: UnderlineInputBorder(borderSide: BorderSide(color: Color(0xFF10B981))),
                ),
              ),
              const SizedBox(height: 20),
              ElevatedButton(
                onPressed: () {
                  final amt = double.tryParse(amountController.text) ?? 0.0;
                  if (amt > 0) {
                    _addFundsToGoal(goal.id, amt);
                    Navigator.pop(context);
                  }
                },
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF10B981),
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                ),
                child: const Text('SUBMIT DEPOSITS', style: TextStyle(fontWeight: FontWeight.bold, color: Colors.black)),
              ),
            ],
          ),
        );
      },
    );
  }

  /// Edit existing target properties sheet modal
  void _openEditGoalBottomSheet(BuildContext context, SavingGoal goal, Color cardColor, Color primaryText, bool isDark) {
    final titleController = TextEditingController(text: goal.title);
    final targetController = TextEditingController(text: goal.targetAmount.toString());

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: cardColor,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (context) {
        return Padding(
          padding: EdgeInsets.only(
            bottom: MediaQuery.of(context).viewInsets.bottom + 20,
            top: 20,
            left: 20,
            right: 20,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text('EDIT SAVING PLAN OBJECTIVE', style: TextStyle(fontFamily: 'JetBrains Mono', fontSize: 13, fontWeight: FontWeight.bold, color: primaryText)),
              const Divider(),
              const SizedBox(height: 12),
              TextField(
                controller: titleController,
                style: TextStyle(color: primaryText),
                decoration: const InputDecoration(labelText: 'Plan Title'),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: targetController,
                keyboardType: const TextInputType.numberWithOptions(decimal: true),
                style: TextStyle(color: primaryText),
                decoration: const InputDecoration(labelText: 'Target Objective Amount (\$)'),
              ),
              const SizedBox(height: 20),
              ElevatedButton(
                onPressed: () {
                  final title = titleController.text.trim();
                  final target = double.tryParse(targetController.text) ?? 0.0;
                  if (title.isNotEmpty && target > 0) {
                    _editSavingGoal(goal.id, title, target);
                    Navigator.pop(context);
                  }
                },
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF10B981),
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                ),
                child: const Text('SAVE OBJECTIVE CHANGES', style: TextStyle(fontWeight: FontWeight.bold, color: Colors.black)),
              ),
            ],
          ),
        );
      },
    );
  }
}

