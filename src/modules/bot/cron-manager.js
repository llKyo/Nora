import nodeCron from "node-cron"
import * as cmd from "./commands/index.js"
import { AgendaCron } from "../../database/classes/AgendaCron.js"
import { Comando } from "../../database/classes/Comando.js";
import { generarLog, imprimirRespuesta } from "./log.js";
import { DestinatarioCron } from "../../database/classes/DestinatarioCron.js";

// https://cronexpressiontogo.com/every-minute

export async function ejecutarCron(funcion) {
    const ctxCron = {
        chat: { id: -1 },
        from: { id: -1, first_name: "CRON", username: "CRON" },
        message: { text: funcion },
    };

    generarLog(ctxCron);

    const comando = new Comando();
    const comandos_cron = await comando.consultarComandosCronVigentes();

    const nombre = typeof funcion === "string" ? funcion.trim().toLowerCase() : "";
    const vigentes = new Set(
        (Array.isArray(comandos_cron) ? comandos_cron : [])
            .map((row) => row?.PROMPT?.trim().toLowerCase())
            .filter(Boolean)
    );

    if (!vigentes.has(nombre)) return;

    const fn = cmd?.[nombre];
    if (typeof fn === "function") {
        await Promise.resolve(fn.call(cmd, ctxCron, true));
    } else {
        console.warn(`[cron] Comando vigente sin método en cmd: "${nombre}"`);
    }
}

export async function cargarCrons(){
    const agendaCron = new AgendaCron()

    const agendasCron = await agendaCron.obtenerTodosLosCronVigentes()

    agendasCron.forEach(agendaCron => {
        nodeCron.schedule(agendaCron.EXPRESION_CRON, () => ejecutarCron(agendaCron.PROMPT))
    });

    if (G_print_crons) {
        if (agendasCron && agendasCron.length > 0) {
            console.log('⏰ Crons Agendados.\n')
            console.table(agendasCron)
            console.log('\n')
        } else {
            console.log('💠 Sin Crons Agendados.\n')
        }
    }
}

export async function obtenerDestinatariosCron(comando_id, esCron) {
    const destinatarioCron = new DestinatarioCron()
    destinatarioCron.comando_id = comando_id
    
    const destinatarios =  await destinatarioCron.obtenerDestinatarioPorFuncionCron()

    const nombre = esCron ? "CRON" : "BOT"

    destinatarios.forEach(destinatario => imprimirRespuesta(destinatario.PROMPT, destinatario, nombre))

    return destinatarios
}