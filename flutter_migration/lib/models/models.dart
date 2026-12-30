import 'dart:convert';

/// Represents the user's base income structure.
/// Maps directly to 'incomeSetup' map nested inside the User document.
class IncomeSetup {
  final double incomeAmount;
  final String period; // 'weekly' | 'monthly'
  final double totalMonthlyIncome;

  IncomeSetup({
    required this.incomeAmount,
    required this.period,
    required this.totalMonthlyIncome,
  });

  Map<String, dynamic> toMap() {
    return {
      'incomeAmount': incomeAmount,
      'period': period,
      'totalMonthlyIncome': totalMonthlyIncome,
    };
  }

  factory IncomeSetup.fromMap(Map<String, dynamic> map) {
    return IncomeSetup(
      incomeAmount: (map['incomeAmount'] as num?)?.toDouble() ?? 0.0,
      period: map['period'] as String? ?? 'monthly',
      totalMonthlyIncome: (map['totalMonthlyIncome'] as num?)?.toDouble() ?? 0.0,
    );
  }

  String toJson() => json.encode(toMap());

  factory IncomeSetup.fromJson(String source) =>
      IncomeSetup.fromMap(json.decode(source) as Map<String, dynamic>);
}

/// Represents the Commitment entity model inside "/users/{userId}/commitments/{commitmentId}"
class Commitment {
  final String id;
  final String ownerId;
  final String name;
  final double amount;
  final String? dueDate;
  final String frequency; // 'weekly' | 'monthly' | 'yearly'
  final String category;
  final String? notes;
  final bool isEnabled;

  Commitment({
    required this.id,
    required this.ownerId,
    required this.name,
    required this.amount,
    this.dueDate,
    required this.frequency,
    required this.category,
    this.notes,
    required this.isEnabled,
  });

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'ownerId': ownerId,
      'name': name,
      'amount': amount,
      'dueDate': dueDate,
      'frequency': frequency,
      'category': category,
      'notes': notes,
      'isEnabled': isEnabled,
    };
  }

  factory Commitment.fromMap(Map<String, dynamic> map) {
    return Commitment(
      id: map['id'] as String? ?? '',
      ownerId: map['ownerId'] as String? ?? '',
      name: map['name'] as String? ?? '',
      amount: (map['amount'] as num?)?.toDouble() ?? 0.0,
      dueDate: map['dueDate'] as String?,
      frequency: map['frequency'] as String? ?? 'monthly',
      category: map['category'] as String? ?? 'Housing',
      notes: map['notes'] as String?,
      isEnabled: map['isEnabled'] as bool? ?? true,
    );
  }

  String toJson() => json.encode(toMap());

  factory Commitment.fromJson(String source) =>
      Commitment.fromMap(json.decode(source) as Map<String, dynamic>);
}

/// Represents the Transaction entity model inside "/users/{userId}/transactions/{transactionId}"
class Transaction {
  final String id;
  final String ownerId;
  final String type; // 'income' | 'expense'
  final double amount;
  final String category;
  final String description;
  final String date; // YYYY-MM-DD
  final String? paymentMethod;

  Transaction({
    required this.id,
    required this.ownerId,
    required this.type,
    required this.amount,
    required this.category,
    required this.description,
    required this.date,
    this.paymentMethod,
  });

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'ownerId': ownerId,
      'type': type,
      'amount': amount,
      'category': category,
      'description': description,
      'date': date,
      'paymentMethod': paymentMethod,
    };
  }

  factory Transaction.fromMap(Map<String, dynamic> map) {
    return Transaction(
      id: map['id'] as String? ?? '',
      ownerId: map['ownerId'] as String? ?? '',
      type: map['type'] as String? ?? 'expense',
      amount: (map['amount'] as num?)?.toDouble() ?? 0.0,
      category: map['category'] as String? ?? 'General',
      description: map['description'] as String? ?? '',
      date: map['date'] as String? ?? '',
      paymentMethod: map['paymentMethod'] as String?,
    );
  }

  String toJson() => json.encode(toMap());

  factory Transaction.fromJson(String source) =>
      Transaction.fromMap(json.decode(source) as Map<String, dynamic>);
}

/// Represents the PlanDistribution/BudgetRecommendation entity inside "/users/{userId}/plan_distributions/{id}"
class BudgetRecommendation {
  final String category;
  final double percentage; // e.g. 50.0 for 50%
  final double amount;
  final String? description;

  BudgetRecommendation({
    required this.category,
    required this.percentage,
    required this.amount,
    this.description,
  });

  Map<String, dynamic> toMap() {
    return {
      'category': category,
      'percentage': percentage,
      'amount': amount,
      'description': description,
    };
  }

  factory BudgetRecommendation.fromMap(Map<String, dynamic> map) {
    return BudgetRecommendation(
      category: map['category'] as String? ?? '',
      percentage: (map['percentage'] as num?)?.toDouble() ?? 0.0,
      amount: (map['amount'] as num?)?.toDouble() ?? 0.0,
      description: map['description'] as String?,
    );
  }

  String toJson() => json.encode(toMap());

  factory BudgetRecommendation.fromJson(String source) =>
      BudgetRecommendation.fromMap(json.decode(source) as Map<String, dynamic>);
}

/// Helper models to support chat messages within Jordan AI Coach sections
class ChatMessage {
  final String id;
  final String sender; // 'user' | 'assistant'
  final String text;
  final String timestamp;

  ChatMessage({
    required this.id,
    required this.sender,
    required this.text,
    required this.timestamp,
  });

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'sender': sender,
      'text': text,
      'timestamp': timestamp,
    };
  }

  factory ChatMessage.fromMap(Map<String, dynamic> map) {
    return ChatMessage(
      id: map['id'] as String? ?? '',
      sender: map['sender'] as String? ?? 'user',
      text: map['text'] as String? ?? '',
      timestamp: map['timestamp'] as String? ?? '',
    );
  }
}

/// Dynamic User Session holding credentials matching firestore.rules schemas
class AuraUser {
  final String id;
  final String name;
  final String email;
  final String? picture;
  final IncomeSetup incomeSetup;
  final List<String> customCategories;
  final String coachingAdvice;
  final List<ChatMessage> chatHistory;
  final String theme; // 'light' | 'dark'
  final String createdAt;
  final String updatedAt;

  AuraUser({
    required this.id,
    required this.name,
    required this.email,
    this.picture,
    required this.incomeSetup,
    required this.customCategories,
    required this.coachingAdvice,
    required this.chatHistory,
    required this.theme,
    required this.createdAt,
    required this.updatedAt,
  });

  Map<String, dynamic> toMap() {
    return {
      'uid': id,
      'name': name,
      'email': email,
      'picture': picture,
      'incomeSetup': incomeSetup.toMap(),
      'customCategories': customCategories,
      'coachingAdvice': coachingAdvice,
      'chatHistory': chatHistory.map((x) => x.toMap()).toList(),
      'theme': theme,
      'createdAt': createdAt,
      'updatedAt': updatedAt,
    };
  }

  factory AuraUser.fromMap(Map<String, dynamic> map) {
    return AuraUser(
      id: map['uid'] as String? ?? map['id'] as String? ?? '',
      name: map['name'] as String? ?? 'Anonymous Aura User',
      email: map['email'] as String? ?? '',
      picture: map['picture'] as String?,
      incomeSetup: map['incomeSetup'] != null
          ? IncomeSetup.fromMap(map['incomeSetup'] as Map<String, dynamic>)
          : IncomeSetup(incomeAmount: 0.0, period: 'monthly', totalMonthlyIncome: 0.0),
      customCategories: List<String>.from(map['customCategories'] ?? []),
      coachingAdvice: map['coachingAdvice'] as String? ?? '',
      chatHistory: map['chatHistory'] != null
          ? List<ChatMessage>.from(
              (map['chatHistory'] as List).map(
                (x) => ChatMessage.fromMap(x as Map<String, dynamic>),
              ),
            )
          : [],
      theme: map['theme'] as String? ?? 'dark',
      createdAt: map['createdAt'] as String? ?? DateTime.now().toIso8601String(),
      updatedAt: map['updatedAt'] as String? ?? DateTime.now().toIso8601String(),
    );
  }

  String toJson() => json.encode(toMap());

  factory AuraUser.fromJson(String source) =>
      AuraUser.fromMap(json.decode(source) as Map<String, dynamic>);
}
