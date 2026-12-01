# EA Tech Catalog

Catálogo oficial do **EA Reader TV** e do **EA Anime Mobile**.

Os aplicativos não dependem de servidor próprio. Eles leem este repositório: o índice, a ficha de cada título, as capas e os arquivos de episódio ou capítulo. As versões instaláveis também saem daqui, na aba [Releases](https://github.com/erikaraujo578-max/ea-tech-catalog/releases).

## O que este repositório guarda

- `catalog-index.json` — índice leve, esquema 3, com título, capa, tipo, áudio e quantidade
- `catalog/` — ficha de cada anime ou mangá, aberta só quando a pessoa entra no título
- capas e a capa reserva, para a grade não ficar vazia
- APKs assinados da TV e do celular

O índice reúne animes e mangás. A data de geração fica no campo `generated_at`.

## Como os aplicativos usam

1. Baixam o índice e guardam uma cópia no aparelho.
2. Mostram a tela inicial em páginas, sem montar o catálogo inteiro de uma vez.
3. Abrem a ficha do título só no momento em que ela é pedida.
4. Reproduzem vídeo HLS ou MP4 direto, ou as imagens do capítulo.
5. Na abertura, procuram uma release mais nova.
6. Baixam o APK, conferem o SHA-256 e só então pedem autorização para instalar.

Os servidores de vídeo aparecem como Player 1, Player 2 e assim por diante. Links temporários são renovados pelo atualizador do catálogo e republicados aqui.

## Aplicativos

| Aplicativo | Pacote | Onde baixar |
| --- | --- | --- |
| EA Reader TV | `br.com.ea.reader` | tag `ea-reader-v*` e arquivo `EA-ReaderTV-*.apk` |
| EA Anime Mobile | `br.com.ea.reader.mobile` | tag `ea-anime-v*` e arquivo `EA-AnimeMobile-*.apk` |

Versão atual: **2.5.9** (código 29).

- [EA Reader TV 2.5.9](https://github.com/erikaraujo578-max/ea-tech-catalog/releases/tag/ea-reader-v29)
- [EA Anime Mobile 2.5.9](https://github.com/erikaraujo578-max/ea-tech-catalog/releases/tag/ea-anime-v29)

## O que não fica aqui

- Não há API própria.
- Conta, favoritos e histórico ficam somente no aparelho.
- O aplicativo não abre a página de origem para extrair o vídeo. Ele só usa o que já está publicado neste catálogo.

## Releases

Cada release informa o código da versão e o SHA-256 do APK. O aplicativo descarta qualquer arquivo cujo hash não confira.

