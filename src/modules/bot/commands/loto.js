import fetch from "node-fetch";
import moment from 'moment';

import { Loto } from '../../../database/classes/Loto.js';
import { Context } from 'telegraf';
import { obtenerDestinatariosCron } from '../cron-manager.js';

import { number_to_clp } from '../../../utils/moneda.js';
import { Parametro } from '../../../database/classes/Parametro.js';

async function buscarInfoLotter()
{
    const res = await fetch("https://www.polla.cl/es");
    const html = await res.text();

    const match_pozo = html.match(/"totalPrize"\s*:\s*(\d+)/);
    const match_loto = html.match(/"prize"\s*:\s*(\d+)/);

    let precioLoto = -1;
    let precioTotalLoto = -1;

    if (match_loto) precioLoto = Number(match_loto[1]);
    if (match_pozo) precioTotalLoto = Number(match_pozo[1]);

    return {
        precioLoto
        , precioTotalLoto 
    }
}

/**
 * 
 * @param {Context} ctx 
 */
export async function loto(ctx, esCron = false){

    if(!esCron) ctx.reply("Consultando...")

    try {
        const aResultado = await buscarInfoLotter()

        let pozo_total = aResultado.precioTotalLoto
        let pozo_loto = aResultado.precioLoto

        let pozo_total_en_millones = 0
        let pozo_loto_en_millones  = 0

        if (pozo_total != -1) pozo_total_en_millones = pozo_total / 1000000
        if (pozo_loto != -1)  pozo_loto_en_millones = pozo_loto / 1000000

        let mensaje = `Se encontró el siguiente monto:\n✨ Pozo ${number_to_clp(pozo_total_en_millones)} M\n🌟 Loto ${number_to_clp(pozo_loto_en_millones)} M`
        mensaje += `\n\n${G_LOTERIA_url}`

        const loto = new Loto()
        loto.fecha      = moment().format('YYYY-MM-DD')
        loto.monto      = pozo_total_en_millones
        loto.user_at    = ctx.chat.id 

        loto.registrar()

        const parametro = new Parametro(1);

        const parametro_umbral = await parametro.buscarPorID();

        const supera_umbral = pozo_loto >= (parametro_umbral[0].VALOR_INT * 1000000)

        if (!esCron) {
            await ctx.reply("💫")

            if (supera_umbral) mensaje += "\n\n🌟 Superó el umbral."

            await ctx.reply(mensaje)
        } else if (supera_umbral) {            
            const destinatarios = await obtenerDestinatariosCron(6, esCron)

            destinatarios.forEach(destinatario => {
                global.G_bot.telegram.sendMessage(destinatario.USUARIO_ID, mensaje)
            });
        }

    } catch (error) {
        console.log(error);
        
        global.G_bot.telegram.sendMessage(process.env.USER_MASTER, "⚠️⚠️ Se ha producido un error en Loto.")
    }
}