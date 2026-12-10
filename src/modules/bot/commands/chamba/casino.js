import crypto from "crypto";
import axios from "axios";
import jsdom from "jsdom";
import { Context } from "telegraf";
import { MinutaCasino } from "../../../../database/classes/MinutaCasino.js";
import { obtenerDestinatariosCron } from "../../cron-manager.js";

/**
 * Mapeo para obtener el nombre del día en español a partir de Date.getDay()
 */
const DIAS_SEMANA = {
    1: "LUNES",
    2: "MARTES",
    3: "MIÉRCOLES",
    4: "JUEVES",
    5: "VIERNES",
    6: "SÁBADO",
    0: "DOMINGO"
};

/**
 * Normaliza cadenas de texto eliminando tildes y caracteres especiales para comparar días fácilmente.
 * @param {string} texto 
 * @returns {string}
 */
function normalizarTexto(texto) {
    return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().trim();
}

/**
 * @param {Context} ctx 
 * @param {boolean} esCron 
 * @returns {Promise<MinutaCasino|boolean>}
 */
async function obtenerMinuta(ctx, esCron) {
    return new Promise((resolve, reject) => {
        axios.get(G_minuta_url).then(res => {
            const dom = new jsdom.JSDOM(res.data);
            const document = dom.window.document;
            const divCasaCentral = document.querySelector("#casacentral");

            if (divCasaCentral && divCasaCentral.getElementsByTagName("*").length !== 0) {
                const minutaCasino = new MinutaCasino();

                const periodoElement = divCasaCentral.querySelector(".et_pb_code_inner p");
                minutaCasino.periodo = periodoElement ? periodoElement.textContent.trim() : "Período no encontrado";
                minutaCasino.url = G_minuta_url;
                minutaCasino.user_at = ctx.from ? ctx.from.id : null;

                const thElements = Array.from(divCasaCentral.querySelectorAll("table thead th")).slice(1);
                const dias = thElements.map(th => th.textContent.trim());

                const filas = divCasaCentral.querySelectorAll("table tbody tr");
                const menuPorDia = {};
                dias.forEach(dia => { menuPorDia[dia] = {}; });

                filas.forEach(fila => {
                    const categoriaEl = fila.querySelector("td span");
                    if (!categoriaEl) return;
                    
                    const categoria = categoriaEl.textContent.trim();
                    const celdasDias = Array.from(fila.querySelectorAll("td")).slice(1);

                    celdasDias.forEach((celda, index) => {
                        const nombreDia = dias[index];
                        if (!nombreDia) return;

                        const items = Array.from(celda.querySelectorAll("li")).map(li => {
                            const spans = li.querySelectorAll("span");
                            const nombre = spans[0] ? spans[0].textContent.trim() : "";
                            const kcal = spans[1] ? spans[1].textContent.trim() : "";
                            return kcal ? `${nombre} \`(${kcal})\`` : nombre;
                        }).filter(item => item.length > 0);

                        menuPorDia[nombreDia][categoria] = items;
                    });
                });

                minutaCasino.menu = menuPorDia;
                minutaCasino.hash = crypto.createHash('sha256').update(JSON.stringify(menuPorDia)).digest('hex');
                
                resolve(minutaCasino);
            } else {
                resolve(false);
            }
        }).catch(async err => {
            if (!esCron) {
                await ctx.reply('😥');
                await ctx.reply('⚠️ Se produjo un error al buscar la minuta');
                console.log(err);
            } else {
                // TODO: ENVIAR ERROR AL MASTER
            }
            resolve(false);
        });
    });
}

/**
 * Genera la respuesta filtrando por un día en específico o toda la semana.
 * @param {MinutaCasino} minutaCasino 
 * @param {boolean} esNuevo 
 * @param {string|null} diaFiltro NULL o 'TODO' para mostrar todo, o el nombre del día normalizado.
 * @returns {string}
 */
function generarRespuesta(minutaCasino, esNuevo, diaFiltro = null) {
    let msjRespuesta = '';

    if (esNuevo) msjRespuesta += "📌 *[Nuevo]* ";
    msjRespuesta += `🍽 *CASINO CASA CENTRAL*\n`;
    msjRespuesta += `🗓 _${minutaCasino.periodo}_\n`;
    msjRespuesta += `───────────────────\n\n`;

    if (minutaCasino.menu) {
        let hayResultados = false;

        for (const [dia, categorias] of Object.entries(minutaCasino.menu)) {
            const diaNormalizado = normalizarTexto(dia);

            // Si hay un filtro de día específico (y no es 'TODO'), filtramos
            if (diaFiltro && diaFiltro !== "TODO" && diaNormalizado !== diaFiltro) {
                continue;
            }

            let tienePlatos = false;
            for (const platos of Object.values(categorias)) {
                if (platos.length > 0) { tienePlatos = true; break; }
            }

            if (!tienePlatos) continue;

            hayResultados = true;
            msjRespuesta += `📅 *${dia.toUpperCase()}*\n`;

            for (const [categoria, platos] of Object.entries(categorias)) {
                if (platos.length > 0) {
                    msjRespuesta += `🔹 *${categoria}*\n`;
                    platos.forEach(plato => {
                        msjRespuesta += `  • ${plato}\n`;
                    });
                }
            }
            msjRespuesta += `\n`;
        }

        if (!hayResultados) {
            msjRespuesta += `⚠️ No se encontró menú para el día solicitado.\n\n`;
        }
    }

    msjRespuesta += `🌐 [Ver minuta en la web](${minutaCasino.url})`;
    return msjRespuesta;
}

export async function casino(ctx, esCron = false) {
    if (!esCron) ctx.reply("Cazuelanding... ⌛");

    let diaFiltro = null;

    if (esCron) {
        diaFiltro = "TODO";
    } else if (ctx.message && ctx.message.text) {
        const args = ctx.message.text.split(" ").slice(1);
        if (args.length > 0) {
            const param = normalizarTexto(args[0]);
            diaFiltro = param === "TODO" ? "TODO" : param;
        } else {
            // Sin argumentos: tomar el día actual
            const hoyNumero = new Date().getDay();
            diaFiltro = normalizarTexto(DIAS_SEMANA[hoyNumero] || "");
        }
    }

    const minutaCasino = await obtenerMinuta(ctx, esCron);

    if (minutaCasino) {
        const esNuevo = await minutaCasino.registrarSiNoExiste();
        const msjRespuesta = generarRespuesta(minutaCasino, esNuevo, diaFiltro);

        if (esNuevo) {
            const destinatarios = await obtenerDestinatariosCron(3, esCron);
            destinatarios.forEach(destinatario => {
                global.G_bot.telegram.sendMessage(destinatario.USUARIO_ID, msjRespuesta, { 
                    parse_mode: 'Markdown',
                    disable_web_page_preview: true 
                });
            });
        } else if (!esCron) {
            ctx.reply(msjRespuesta, { 
                parse_mode: 'Markdown',
                disable_web_page_preview: true 
            });
        }
    } else if (!esCron) {
        await ctx.reply("No se encontró nada.");
        await ctx.reply("☹");
    }
}