import type { RespostaLogin } from "../types/auth";
import type { Usuario } from "../types/usuario";

export function salvarSessao(dados: RespostaLogin) {
    sessionStorage.setItem("token", dados.token);
    sessionStorage.setItem("usuario", JSON.stringify(dados.usuario));
}

export function obterToken() {
    return sessionStorage.getItem("token");
}

export function obterUsuario(): Usuario | null {
    const usuarioSalvo = sessionStorage.getItem("usuario");
    return usuarioSalvo ? (JSON.parse(usuarioSalvo) as Usuario) : null;
}

export function encerrarSessao() {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("usuario");
}

export function sessaoValida(): boolean {
    const token = obterToken();

    if (!token) {
        return false;
    }

    try {
        const payloadBase64 = token.split(".")[1];
        const payload = JSON.parse(atob(payloadBase64));

        if (!payload.exp) {
            return true;
        }

        return payload.exp * 1000 > Date.now();
    } catch {
        return false;
    }
}

const cachePreviews = new Map<string, string | null>();

export async function buscarAudioPreview(
    titulo: string,
    artista: string
): Promise<string | null> {
    const chave = `${titulo.toLowerCase()}-${artista.toLowerCase()}`;

    if (cachePreviews.has(chave)) {
        return cachePreviews.get(chave) ?? null;
    }

    try {
        const termo = encodeURIComponent(`${titulo} ${artista}`);
        const resposta = await fetch(
            `https://itunes.apple.com/search?term=${termo}&media=music&entity=song&limit=1`
        );

        if (!resposta.ok) {
            return null;
        }

        const dados = await resposta.json();
        const previewUrl: string | null = dados.results?.[0]?.previewUrl ?? null;

        cachePreviews.set(chave, previewUrl);
        return previewUrl;
    } catch {
        return null;
    }
}

export interface DadosItunes {
    titulo: string;
    artista: string;
    album: string;
    dataLancamento: string;
    duracaoSegundos: number;
    capaUrl: string;
}

export async function buscarMetadadosItunes(termoBusca: string): Promise<DadosItunes | null> {
    if (!termoBusca.trim()) return null;

    try {
        const termo = encodeURIComponent(termoBusca.trim());
        const resposta = await fetch(
            `https://itunes.apple.com/search?term=${termo}&media=music&entity=song&limit=1`
        );

        if (!resposta.ok) return null;

        const dados = await resposta.json();
        const item = dados.results?.[0];
        if (!item) return null;

        return {
            titulo: item.trackName ?? "",
            artista: item.artistName ?? "",
            album: item.collectionName ?? "",
            dataLancamento: item.releaseDate ? item.releaseDate.split("T")[0] : "",
            duracaoSegundos: item.trackTimeMillis ? Math.round(item.trackTimeMillis / 1000) : 0,
            capaUrl: item.artworkUrl100 ? item.artworkUrl100.replace("100x100bb", "600x600bb") : ""
        };
    } catch {
        return null;
    }
}