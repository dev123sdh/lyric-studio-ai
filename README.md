# Lyric Studio AI — starter website

## Requirements
- Node.js 18+
- An OpenAI API key for AI audio transcription (optional until you use the AI button)

## Run locally
1. Extract this ZIP.
2. Open a terminal in this folder and run `npm install`.
3. Copy `.env.example` to `.env` and add your API key.
4. In terminal 1 run `npm run server`.
5. In terminal 2 run `npm run dev`.
6. Open the local Vite URL shown in terminal.

## Included
- Video/audio upload and preview
- Editable lyric lines and start/end timing
- Basic word/line timing workflow
- Custom TTF/OTF/WOFF font loading
- Text colour, size, glow, neon, outline and shadow controls
- AI transcription endpoint using OpenAI Whisper
- Browser-based video recording/export attempt

## Important limitations
- The AI endpoint currently returns transcription text and timestamps from the service; the UI splits text into editable lyric lines and estimates line timing. Word-level karaoke alignment should be wired to the returned `words` timestamps as a next improvement.
- A reference image cannot reliably reveal the exact original font file. Photo-based matching is a visual approximation feature; exact reproduction requires the actual font file or a dedicated font-identification service.
- Browser MP4 encoding support varies. This prototype exports MP4 only if the browser supports H.264 MediaRecorder; otherwise it downloads WebM. A production 1080p/4K renderer should use a server-side or FFmpeg/WebCodecs pipeline.
- The current export prototype is a starting point, not a finished professional editor. Test with short, non-sensitive media first.
- Do not expose your API key in frontend code or commit `.env`.

## Android APK (phase 2)
Once the website is stable, package it with Capacitor:
`npm install @capacitor/core @capacitor/cli @capacitor/android`
`npx cap init "Lyric Studio AI" "com.example.lyricstudio"`
`npm run build`
`npx cap add android`
`npx cap sync android`
Then open the Android project with Android Studio to build and sign the APK. Camera/gallery permissions, file access, audio playback, and export need device testing.
