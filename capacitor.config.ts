import type { CapacitorConfig } from '@capacitor/cli'

/** App Android: o mesmo build web (dist), empacotado com uma ponte MIDI nativa. */
const config: CapacitorConfig = {
  appId: 'app.keypath',
  appName: 'KeyPath',
  webDir: 'dist',
  android: {
    // Fundo da sala de estudo enquanto a página carrega.
    backgroundColor: '#f3ebe0',
  },
}

export default config
