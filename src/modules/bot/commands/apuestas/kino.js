import { chromium } from 'playwright';
import moment from 'moment';
import { number_to_clp } from '../../../../utils/moneda.js';
import { Loto } from '../../../../database/classes/Loto.js';
import { Parametro } from '../../../../database/classes/Parametro.js';

const URL_KINO = 'https://www.loteria.cl/juegos/kino/';
const URL_PENDON = 'https://pendon-kino.loteria.cl/pendonkino';
const REFERER_KINO = 'https://kino.loteria.cl/';

async function buscarInfoKino() {
    const browser = await chromium.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    let page;

    try {
        page = await browser.newPage({
            viewport: { width: 1280, height: 800 },
            extraHTTPHeaders: { Referer: REFERER_KINO },
            userAgent:
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
        });

        await page.route('**/*', (route) => {
            const type = route.request().resourceType();
            if (type === 'image' || type === 'media' || type === 'font') {
                return route.abort();
            }
            return route.continue();
        });

        const res = await page.goto(URL_PENDON, { waitUntil: 'domcontentloaded', timeout: 30000 });
        if (!res || !res.ok()) {
            throw new Error(`Respuesta HTTP inválida desde pendonkino: ${res?.status() ?? 'sin respuesta'}`);
        }

        const nextData = await page.evaluate(() => {
            const el = document.getElementById('__NEXT_DATA__');
            if (!el?.textContent) return null;
            return JSON.parse(el.textContent);
        });

        const pageProps = nextData?.props?.pageProps;
        const outputs = pageProps?.pendon?.outputs;

        if (!outputs || pageProps?.pendon?.error) {
            throw new Error('No se encontraron outputs válidos en __NEXT_DATA__ de pendonkino');
        }

        const pozoMillones = Number(outputs.F_SrtKinPozoTot);
        const secundarioMillones = Number(outputs.F_SrtKinAproxSrt);

        if (!Number.isFinite(pozoMillones) || !Number.isFinite(secundarioMillones)) {
            throw new Error(
                `Montos inválidos en outputs: pozo=${outputs.F_SrtKinPozoTot}, secundario=${outputs.F_SrtKinAproxSrt}`
            );
        }

        return {
            sorteo: pageProps.firstSorteo ?? null,
            fecha: outputs.F_FechaTxt ?? null,
            pozoMillones,
            secundarioMillones,
            outputs
        };
    } catch (error) {
        if (page && process.env.DEBUG_KINO === '1') {
            try {
                await page.screenshot({ path: 'kino-debug.png', fullPage: true });
                console.log('[Kino Debug] URL final:', page.url());
            } catch (debugErr) {
                console.error('[Kino Debug] No se pudo guardar captura:', debugErr);
            }
        }
        throw error;
    } finally {
        await browser.close();
    }
}

export  function kino(ctx, esCron = false) {
    if (!esCron && ctx) {
        ctx.reply('Consultando...');
    }

    buscarInfoKino()
        .then(async ({ sorteo, fecha, pozoMillones, secundarioMillones }) => {
            const cabecera = sorteo ? `Sorteo Nº ${sorteo}${fecha ? ` (${fecha})` : ''}\n` : '';
            let mensaje =
                `Se encontró el siguiente monto:\n` +
                cabecera +
                `✨ Pozo ${number_to_clp(pozoMillones)} M\n` +
                `🌟 Categorías ${number_to_clp(secundarioMillones)} M\n\n` +
                `${URL_KINO}`;
            
            const registro = new Loto();
            registro.fecha = moment().format('YYYY-MM-DD');
            registro.sorteo = sorteo;
            registro.loteria = 'KINO';
            registro.monto_total = pozoMillones;
            registro.monto_pozo = secundarioMillones;
            registro.user_at = ctx?.chat?.id ?? null;

            await registro.registrar();
            
            const parametro = new Parametro(1);
            const parametroUmbral = await parametro.buscarPorID();
            const umbralPesos = Number(parametroUmbral?.[0]?.VALOR_INT ?? 0);
            const superaUmbral = umbralPesos > 0 && secundarioMillones >= umbralPesos;
    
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
                        console.warn(`[Kino Cron] ${fallidos} envíos fallaron`);
                    }
                }
            }

        })
        .catch(async (error) => {
            console.error('[Kino] Error:', error);

            const adminId = process.env.USER_MASTER;
            const telegram = global.G_bot?.telegram;
            if (adminId && telegram) {
                try {
                    await telegram.sendMessage(
                        adminId,
                        `⚠️⚠️ Se ha producido un error en Kino: ${error instanceof Error ? error.message : 'error desconocido'}`
                    );
                } catch (notifyErr) {
                    console.error('[Kino] No se pudo notificar a USER_MASTER:', notifyErr);
                }
            }
        });
}