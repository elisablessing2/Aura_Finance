import 'dart:typed_data';
import 'package:google_generative_ai/google_generative_ai.dart';

/// Service integration matching Aura's multi-modal intelligence features.
/// Uses the official google_generative_ai package.
class GeminiService {
  final String apiKey;
  late final GenerativeModel _model;

  GeminiService({required this.apiKey}) {
    // We use gemini-2.5-flash as the default standard smart model
    // which handles text parsing, receipts, and audio natively.
    _model = GenerativeModel(
      model: 'gemini-2.5-flash',
      apiKey: apiKey,
      generationConfig: GenerationConfig(
        responseMimeType: 'application/json', // Output structured JSON data directly
      ),
    );
  }

  /// Sends a written user input message along with historic context to Jordan AI.
  Future<String> getCoachResponse({
    required String prompt,
    required List<Content> chatHistory,
  }) async {
    final chat = _model.startChat(history: chatHistory);
    final response = await chat.sendMessage(Content.text(prompt));
    return response.text ?? 'No response received from your advisor.';
  }

  /// Multimodal Receipt Scanner / Statement Parser
  /// Accepts raw image bytes (cross-platform secure approach) to support 
  /// Web (file_picker bytes) and Native Android/iOS (camera XFile bytes).
  Future<String> parseReceiptImage({
    required Uint8List imageBytes,
    required String mimeType, // e.g. 'image/jpeg', 'image/png'
  }) async {
    final prompt = '''
      You are Aura Finance's high-speed AI scanner. 
      Analyze this receipt or ledger snapshot image. Extract the following properties and respond in JSON:
      {
        "amount": double,
        "type": "income" | "expense",
        "category": string (one of: Housing, Utilities, Subscriptions, Leisure, Transport, Food, Insurance, Crypto, Misc),
        "description": string,
        "date": "YYYY-MM-DD",
        "paymentMethod": string (optional, e.g., Cash, Visa, Apple Pay),
        "confidence": double (0.0 to 1.0)
      }
      If exact fields are missing, estimate intelligently based on items listed.
    ''';

    final response = await _model.generateContent([
      Content.multi([
        TextPart(prompt),
        DataPart(mimeType, imageBytes),
      ])
    ]);

    return response.text ?? '{}';
  }

  /// Audio Voice-to-Text Transcription Integration
  /// Accepts captured audio bytes (wav/mp4 codec streams via cross-platform 'record' package)
  /// and transcribes and categorizes transaction requests directly to ledger arrays.
  Future<String> transcribeVoiceTransaction({
    required Uint8List audioBytes,
    required String mimeType, // e.g. 'audio/wav', 'audio/m4a'
  }) async {
    final prompt = '''
      You are Jordan - Aura's Financial Advisor. 
      This is a voice input transcription containing financial actions (e.g. "Just paid twenty ringgit for dynamic dinner at Mamak").
      Parse the speech to extract transaction parameters. Return a JSON structure representing:
      {
        "transcription": string,
        "amount": double,
        "type": "income" | "expense",
        "category": string,
        "description": string,
        "isApprovedImmediate": boolean
      }
    ''';

    final response = await _model.generateContent([
      Content.multi([
        TextPart(prompt),
        DataPart(mimeType, audioBytes),
      ])
    ]);

    return response.text ?? '{}';
  }
}

/// Flutter Multi-Platform Camera & Audio Capability Instructions:
///
/// 1. IMAGE CAPTURE / PICKER SETUP
/// To make the camera and file picking compile and run everywhere without breaking:
/// - Use 'camera' package on Mobile (Android & iOS).
/// - Use 'file_picker' package to load files on Desktop and Web safely.
///
/// Example Picker implementation that extracts device-agnostic Uint8List bytes:
/// ```dart
/// import 'package:file_picker/file_picker.dart';
///
/// Future<Uint8List?> pickReceiptFile() async {
///   FilePickerResult? result = await FilePicker.platform.pickFiles(
///     type: FileType.custom,
///     allowedExtensions: ['jpg', 'png', 'pdf'],
///     withData: true, // Crucial: populates result.files.first.bytes cross-platform!
///   );
///   if (result != null) {
///     return result.files.first.bytes;
///   }
///   return null;
/// }
/// ```
///
/// 2. CORE AUDIO VOICE RECORDING ENGINE
/// Using 'record' package allows stream/file capturing for voice input:
/// ```dart
/// import 'package:record/record.dart';
///
/// final record = AudioRecorder();
///
/// Future<void> startVoiceRecording() async {
///   if (await record.hasPermission()) {
///     await record.start(const RecordConfig(), path: 'audio.m4a');
///   }
/// }
///
/// Future<Uint8List?> stopAndExtractBytes() async {
///   final path = await record.stop();
///   if (path != null) {
///     // On native platform read via Dart IO, on Web read via HTTP blob or dynamic buffers
///     // Or use a memory stream with RecordConfig(encoder: AudioEncoder.pcm16bits)
///   }
///   return null;
/// }
/// ```
