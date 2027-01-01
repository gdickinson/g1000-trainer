// g1000-trainer/audio — pre-rendered voice-alert clips (Kokoro-82M,
// Apache-2.0; see NOTICE). Opt-in: pass this module to
// registerVoiceClips(). Values are base64 MP3 by alert id.
export const VOICE_CLIPS: {
  female: Record<string, string>;
  male: Record<string, string>;
};
declare const audio: { VOICE_CLIPS: typeof VOICE_CLIPS };
export default audio;
