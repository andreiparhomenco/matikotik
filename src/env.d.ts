declare module 'virtual:voice-manifest' {
  /** Фразы, записанные Варей (public/voice). */
  const ids: string[];
  export default ids;
  /** Фразы временной озвучки голосом Windows (public/voice-tts). */
  export const tts: string[];
}
