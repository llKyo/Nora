import moment from 'moment';
import { Context } from 'telegraf';

import { Loto } from '../../../../database/classes/Loto.js';
import { Parametro } from '../../../../database/classes/Parametro.js';
import { obtenerDestinatariosCron } from '../../cron-manager.js';
import { number_to_clp } from '../../../../utils/moneda.js';

const URL_POLLA = 'https://www.polla.cl/es';

function obtenerUrlLoteria() {
    if (typeof globalThis.G_LOTERIA_url === 'string' && globalThis.G_LOTERIA_url.trim()) {
        return globalThis.G_LOTERIA_url.trim();
    }
    if (typeof G_LOTERIA_url === 'string' && G_LOTERIA_url.trim()) {
        return G_LOTERIA_url.trim();
    }
    return URL_POLLA;
}

function extraerNumeroSorteo(html) {
    const matchHtml = html.match(
        /class=["'][^"']*draw-number[^"']*["'][\s\S]*?<span[^>]*data-bind=["'][^"']*drawNumber[^"']*["'][^>]*>\s*(\d+)\s*<\/span>/i
    );
    if (matchHtml) return Number(matchHtml[1]);

    const matchJson = html.match(/"drawNumber"\s*:\s*"?(\d+)"?/i);
    if (matchJson) return Number(matchJson[1]);

    return null;
}

async function buscarInfoLotter() {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
        const res = await fetch(URL_POLLA, {
            signal: controller.signal,
            headers: {
                'User-Agent': 'Mozilla/5.0 (compatible; NoraBot/1.5)',
                'Accept': 'text/html,application/xhtml+xml'
            }
        });

        if (!res.ok) {
            throw new Error(`HTTP ${res.status} al consultar polla.cl`);
        }

        const html = await res.text();

        const matchPozo = html.match(/"totalPrize"\s*:\s*(\d+)/);
        const matchLoto = html.match(/"prize"\s*:\s*(\d+)/);

        const precioTotalLoto = matchPozo ? Number(matchPozo[1]) : null;
        const precioLoto = matchLoto ? Number(matchLoto[1]) : null;

        if (
            precioLoto === null || precioTotalLoto === null ||
            Number.isNaN(precioLoto) || Number.isNaN(precioTotalLoto)
        ) {
            throw new Error('No se encontraron totalPrize/prize en el HTML (posible cambio de estructura o bloqueo)');
        }

        const numeroSorteoAnterior = extraerNumeroSorteo(html);
        const numeroSorteoActual = numeroSorteoAnterior !== null ? numeroSorteoAnterior + 1 : null;

        return { precioLoto, precioTotalLoto, numeroSorteo: numeroSorteoActual };
    } finally {
        clearTimeout(timeout);
    }
}

/**
 * @param {Context | null} ctx
 * @param {boolean} esCron
 */
export async function loto(ctx, esCron = false) {
    if (!esCron && ctx) {
        await ctx.reply('Consultando...');
    }

    try {
        const { precioLoto, precioTotalLoto, numeroSorteo } = await buscarInfoLotter();

        const pozoTotalMillones = precioTotalLoto / 1_000_000;
        const pozoLotoMillones = precioLoto / 1_000_000;

        const urlReferencia = obtenerUrlLoteria();
        let mensaje =
            `Se encontró el siguiente monto:\n` +
            (numeroSorteo !== null ? `🎲 Sorteo #${numeroSorteo}\n` : '') +
            `✨ Pozo ${number_to_clp(pozoTotalMillones)} M\n` +
            `🌟 Loto ${number_to_clp(pozoLotoMillones)} M\n\n` +
            `${urlReferencia}`;

        const registro = new Loto();
        registro.fecha = moment().format('YYYY-MM-DD');
        registro.sorteo = numeroSorteo;
        registro.loteria = 'POLLA';
        registro.monto_total = pozoTotalMillones;
        registro.monto_pozo = pozoLotoMillones;
        registro.user_at = ctx?.chat?.id ?? null;

        await registro.registrar();

        const parametro = new Parametro(1);
        const parametroUmbral = await parametro.buscarPorID();
        const umbralPesos = Number(parametroUmbral?.[0]?.VALOR_INT ?? 0);
        const superaUmbral = umbralPesos > 0 && pozoLotoMillones >= umbralPesos;

        if (!esCron && ctx) {
            await ctx.reply('💫');
            if (superaUmbral) {
                mensaje += '\n\n🌟 Superó el umbral.';
            }
            await ctx.reply(mensaje);
        } else if (esCron && superaUmbral) {
            const destinatarios = await obtenerDestinatariosCron(6, esCron);
            const bot = global.G_bot;

            if (bot?.telegram && Array.isArray(destinatarios)) {
                const resultados = await Promise.allSettled(
                    destinatarios.map((d) => bot.telegram.sendMessage(d.USUARIO_ID, mensaje))
                );
                const fallidos = resultados.filter((r) => r.status === 'rejected').length;
                if (fallidos > 0) {
                    console.warn(`[Loto Cron] ${fallidos} envíos fallaron`);
                }
            }
        }
    } catch (error) {
        console.error('[Loto] Error:', error);

        const adminId = process.env.USER_MASTER;
        const telegram = global.G_bot?.telegram;
        if (adminId && telegram) {
            try {
                await telegram.sendMessage(
                    adminId,
                    `⚠️⚠️ Se ha producido un error en Loto: ${error instanceof Error ? error.message : 'error desconocido'}`
                );
            } catch (notifyErr) {
                console.error('[Loto] No se pudo notificar a USER_MASTER:', notifyErr);
            }
        }
    }
}