// Compressão de fotos no navegador antes do upload: foto de celular (4–12 MB) vira um JPEG de
// ~200–600 KB com até 1920 px no maior lado. Menos espera no 4G e menos espaço no Storage.
// PDFs, DOCX e XLSX passam direto. Se algo falhar, devolve o arquivo original (a validação decide).

const LADO_MAXIMO = 1920;
const QUALIDADE = 0.82;
const COMPRIMIR_ACIMA_DE = 400 * 1024;

const ehFoto = (f: File) => f.type === "image/jpeg" || f.type === "image/png" || /\.(jpe?g|png)$/i.test(f.name);

function paraBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", QUALIDADE));
}

export async function comprimirImagem(f: File): Promise<File> {
  if (typeof window === "undefined" || !ehFoto(f) || typeof createImageBitmap !== "function") return f;
  try {
    const bitmap = await createImageBitmap(f, { imageOrientation: "from-image" });
    const { width, height } = bitmap;
    const escala = Math.min(1, LADO_MAXIMO / Math.max(width, height));
    if (escala === 1 && f.size <= COMPRIMIR_ACIMA_DE) {
      bitmap.close();
      return f;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * escala);
    canvas.height = Math.round(height * escala);
    const ctx = canvas.getContext("2d");
    if (!ctx) return f;
    // PNG com transparência: fundo branco (o JPEG não tem canal alfa).
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await paraBlob(canvas);
    if (!blob || blob.size >= f.size) return f;
    const nome = f.name.replace(/\.(jpe?g|png)$/i, "") + ".jpg";
    return new File([blob], nome, { type: "image/jpeg", lastModified: f.lastModified });
  } catch (e) {
    console.warn("[imagem] não foi possível comprimir", f.name, e);
    return f;
  }
}

export const comprimirImagens = (lista: File[]) => Promise.all(lista.map(comprimirImagem));
