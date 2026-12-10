import { isNativeApp } from './native.ts'

/** Lê um Blob como base64 (sem o prefixo "data:"). */
function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).replace(/^data:[^,]*,/, ''))
    reader.onerror = () => reject(reader.error ?? new Error('Falha ao ler o arquivo'))
    reader.readAsDataURL(blob)
  })
}

/**
 * Entrega um arquivo ao usuário. No navegador, baixa. No app Android, onde o WebView não
 * baixa arquivos, abre o "Compartilhar" do sistema (salvar no Drive, em Arquivos, mandar…).
 */
export async function saveFile(blob: Blob, name: string): Promise<void> {
  if (isNativeApp) {
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([
      import('@capacitor/filesystem'),
      import('@capacitor/share'),
    ])
    const { uri } = await Filesystem.writeFile({
      path: name,
      data: await toBase64(blob),
      directory: Directory.Cache,
    })
    await Share.share({ title: name, files: [uri] })
    return
  }
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
