import { Capacitor } from '@capacitor/core'

/** Rodando dentro do app Android (Capacitor), e não no navegador. */
export const isNativeApp = Capacitor.isNativePlatform()
