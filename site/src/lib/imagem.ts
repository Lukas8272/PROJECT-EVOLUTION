/**
 * Reduz uma imagem no navegador (lado maior ≤ `maximo`) e devolve um data URL WebP.
 * Usada no fundo do mapa e nos tokens: o arquivo original nunca sai do aparelho.
 */
export async function reduzirImagem(arquivo: File, maximo: number, qualidade = 0.82) {
  if (!arquivo.type.startsWith("image/")) throw new Error("Escolha um arquivo de imagem.");
  if (arquivo.size > 25 * 1024 * 1024) throw new Error("Imagem grande demais (máximo 25 MB).");
  const url = URL.createObjectURL(arquivo);
  try {
    const img = await new Promise<HTMLImageElement>((ok, erro) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => erro(new Error("Não foi possível abrir essa imagem."));
      i.src = url;
    });
    const escala = Math.min(1, maximo / Math.max(img.naturalWidth, img.naturalHeight));
    const largura = Math.max(1, Math.round(img.naturalWidth * escala));
    const altura = Math.max(1, Math.round(img.naturalHeight * escala));
    const canvas = document.createElement("canvas");
    canvas.width = largura;
    canvas.height = altura;
    canvas.getContext("2d")!.drawImage(img, 0, 0, largura, altura);
    return { url: canvas.toDataURL("image/webp", qualidade), largura, altura };
  } finally {
    URL.revokeObjectURL(url);
  }
}
