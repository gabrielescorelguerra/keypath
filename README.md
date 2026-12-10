# KeyPath

Plataforma pessoal de aprendizado de teclado e piano. Reúne três áreas:

- **aprendizado guiado:** trilhas, competências e aulas;
- **Biblioteca:** consulta livre de conceitos musicais;
- **Prática:** exercícios, sessões e repertório.

> Status: em desenvolvimento (MVP). MVP concluído (etapas 1–7) e área de Prática (etapa 8): repertório com anexos, sessões de estudo, metrônomo e backup com arquivos.

## Documentação

- [Especificação do produto](docs/produto.md)
- [Modelo de dados](docs/modelo-de-dados.md)
- [Arquitetura técnica](docs/arquitetura.md)
- [Registro de decisões](docs/decisoes.md)
- [Plano da fatia de Harmonia](docs/plano-fatia-harmonia.md)

Conteúdo: veja [content/README.md](content/README.md) para o formato e os blocos especiais.

## Desenvolvimento

Requer Node 22 ou superior.

| Comando                 | O que faz                                           |
| ----------------------- | --------------------------------------------------- |
| `npm install`           | Instala as dependências                             |
| `npm run dev`           | Abre o app em modo de desenvolvimento               |
| `npm run content:check` | Valida a pasta `content/` e lista erros e avisos    |
| `npm test`              | Roda os testes                                      |
| `npm run check`         | Lint, formatação, tipos e testes (o mesmo que a CI) |
| `npm run build`         | Gera o site estático em `dist/`                     |
| `npm run format`        | Formata todos os arquivos                           |

## App Android (APK)

O mesmo app, empacotado com [Capacitor](https://capacitorjs.com/) em `android/`. No Android o
WebView não tem Web MIDI, então o teclado MIDI (USB) chega por um plugin nativo
(`android/app/src/main/java/app/keypath/MidiPlugin.java` → `src/input/nativeMidi.ts`).

A cada push na `main`, o workflow `Android` gera o APK assinado e publica a release
`build-N` com o arquivo `keypath.apk` (versionName `build-N`, versionCode `N`). Ele precisa
de dois segredos do repositório: `KEYPATH_KEYSTORE_BASE64` (a chave `.jks` em base64) e
`KEYPATH_KEYSTORE_PASSWORD`. Use sempre a mesma chave, senão o Android recusa atualizar.
