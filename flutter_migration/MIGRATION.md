# Aura Finance — Cross-Platform Flutter Migration Blueprint

This migration blueprint defines the architecture, platform configurations, and strongly-typed data structures to migrate **Aura Finance** from a unified React 19 + Firebase PWA into a high-performance **Flutter 3.x Engine**. 

From a single codebase, this configuration will support:
- **Desktop Web Browsers** (Chrome, Safari, Edge)
- **Native Android Devices** (.aab packages)
- **Native iOS Devices** (.ipa packages)

---

## 1. Step-by-Step Directory Mapping

To restructure our React components and local states into clean, modifiable Flutter modules, map the unified codebase directories as follows:

```text
aura_flutter/
├── android/                  # Android build configs & gradle scripts
├── ios/                      # iOS build configs & cocoapods scripts
├── web/                      # Web entry index.html & manifest settings
├── assets/
│   ├── icons/                # High-contrast vector icons and logos
│   └── fonts/                # Custom typeface files (Inter / JetBrains Mono)
└── lib/
    ├── main.dart             # Core MaterialApp bootstrap & Responsive Navigation Shell
    ├── models/
    │   └── models.dart       # Strongly-typed Dart model serializers (AuraUser, Commitment, etc.)
    ├── services/
    │   ├── firebase_service.dart  # Native Firestore sync, Auth states, and local caching guards
    │   └── gemini_service.dart    # official Generative AI, speech bytes & camera scans
    ├── state/
    │   ├── auth_provider.dart     # Riverpod Auth controller (Google Auth + Anynomous modes)
    │   ├── balance_provider.dart  # Reactive state engine calculating spending ceilings & ledgers
    │   └── trash_provider.dart    # Under-the-hood 14-day quarantined entries routine
    └── views/
        ├── dashboard_view.dart    # Clean metrics grids and ledger tables
        ├── coach_view.dart        # Full screen chat panel with speech/text streams
        ├── parser_view.dart       # Interactive scanner view taking pictures/uploads
        ├── commitments_view.dart  # Fixed obligation manager and edit sliders
        └── history_view.dart      # Filterable transactional records log
```

---

## 2. Pubspec.yaml Core Setup (`pubspec.yaml`)

Initialize the project dependencies with these verified official Flutter packages:

```yaml
name: aura_finance
description: Unified multiplatform personal finance and AI coaching application.
publish_to: 'none'
version: 1.0.0+1

environment:
  sdk: '>=3.0.0 <4.0.0'

dependencies:
  flutter:
    sdk: flutter

  # Firebase Suite
  firebase_core: ^2.27.0
  firebase_auth: ^4.17.8
  cloud_firestore: ^4.15.8

  # State Management & Local Storage
  flutter_riverpod: ^2.4.10
  shared_preferences: ^2.2.2  # Persistent user configs & local sandbox database backup

  # Multi-modal Intelligence & AI
  google_generative_ai: ^0.2.2

  # Device Hardware Access (Android, iOS, Web unified)
  camera: ^0.10.5+8           # Native camera viewfinder capturing
  file_picker: ^8.0.0         # File uploading and image picking
  record: ^5.0.4              # Dynamic microphone audio recording/streaming

  # Utility Packages
  intl: ^0.19.0               # Currency styling and date structures
  google_fonts: ^6.1.0        # Smooth typography (Inter / JetBrains Mono)

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^3.0.0
```

---

## 3. Firebase & Riverpod Global State Architecture

To bridge multiplatform storage differences, initialize Firestore with localized offline persistence enabled out-of-the-box (this replaces the `localStorage` fallback seamlessly).

### A. Local Sandbox State Provider
Riverpod handles state mutations and keeps calculations synchronized with local caches first, and fires secondary Firestore write pipelines as a background process.

```dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/models.dart';
import 'dart:convert';

/// Provider holding the current active user session status
class UserSessionNotifier extends StateNotifier<AuraUser?> {
  UserSessionNotifier() : super(null) {
    _loadCachedSession();
  }

  Future<void> _loadCachedSession() async {
    final prefs = await SharedPreferences.getInstance();
    final cached = prefs.getString('aura_session');
    if (cached != null) {
      state = AuraUser.fromJson(cached);
    }
  }

  Future<void> loginUser(AuraUser user) async {
    state = user;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('aura_session', user.toJson());
  }

  Future<void> logoutUser() async {
    state = null;
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('aura_session');
  }
}

final userSessionProvider = StateNotifierProvider<UserSessionNotifier, AuraUser?>((ref) {
  return UserSessionNotifier();
});
```

### B. Firestore Collections Structure Mapping
The Firebase collections mirror the original React structure exactly. All documents are nested under `/users/{uid}` using modern subcollections to support quick indexing:

- `/users/{uid}` -> Document (AuraUser custom base metadata)
  - `/users/{uid}/commitments/{commitmentId}` -> Subcollection document (Commitments)
  - `/users/{uid}/logs/{logId}` -> Subcollection document (FinanceLog receipts, income, expenses)
  - `/users/{uid}/trash_logs/{logId}` -> Subcollection document (14-day quarantined trash logs)
  - `/users/{uid}/trash_commitments/{id}` -> Subcollection document (14-day quarantined commitments)

---

## 4. Key Implementation Differences (Web vs. Mobile Native)

| Dimension | React Web Application (PWA) | Dart Flutter Application |
| :--- | :--- | :--- |
| **API Client Proxy** | Handled by backend `/api/*` Express routes to shield secrets. | Handled via serverless API routes or secure cloud endpoints. Direct API requests are authorized using hidden environment variable setups at compile-time (`--dart-define`). |
| **Persistence Engine** | Browser `localStorage` + client IndexedDB indices. | `SharedPreferences` (Web local storage wrapper, iOS NSUserDefaults, Android SharedPreferences binary). |
| **Camera Capturing** | Standard browser `<input type="file" accept="image/*" capture>` picker. | Native camera feed controller widget overlays (`camera`) or cross-platform pickers (`file_picker`). |
| **Offline Sandbox Mode** | Local UUID tracking storing everything in Web storage. | Completely local offline databases (SQLite or Hive / SharedPreferences) activated instantly when auth token is unavailable. |

---

## 5. Deployment Pipelines

- **Web Browser Compilation**: Run `flutter build web --web-renderer canvaskit --release` to produce optimized canvas rendering bundles under `/build/web/`.
- **Android Deployment (.aab)**: Configure `/android/app/build.gradle` keystores and run `flutter build appbundle --release`.
- **iOS deployment (.ipa)**: Configure signing inside Xcode Workspace and run `flutter build ipa --release`.
