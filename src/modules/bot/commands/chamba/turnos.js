import { ViewTurnos } from "../../../../database/views/ViewTurnos.js";

const MESES = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];

function escapeHtml(text = "") {
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

function analizarPayload(rawPayload = "") {
    const limpio = typeof rawPayload === "string" ? rawPayload.trim().toLowerCase() : "";
    let tipo = "lib";
    let resto = limpio;

    if (/^(av|aula\s*virtual)\b/.test(limpio)) {
        tipo = "av";
        resto = limpio.replace(/^(av|aula\s*virtual)\s*/, "");
    } else if (/^(lib|liberaci[oó]n(es)?)\b/.test(limpio)) {
        tipo = "lib";
        resto = limpio.replace(/^(lib|liberaci[oó]n(es)?)\s*/, "");
    }

    return {
        tipo,
        ...obtenerPeriodo(resto)
    };
}

function obtenerPeriodo(texto) {
    const ahora = new Date();
    let mes = ahora.getMonth() + 1;
    let anio = ahora.getFullYear();

    if (!texto) {
        return { mes, anio, mesNombre: MESES[mes - 1] };
    }

    // 1. Formato numérico con separador: "03/2026", "3-2026", "2026-03", "2026/3"
    const matchNumerico = texto.match(/^(\d{1,4})[\/\-](\d{1,4})$/);
    if (matchNumerico) {
        const [, p1, p2] = matchNumerico;
        if (p1.length === 4) {
            anio = parseInt(p1, 10);
            mes = parseInt(p2, 10);
        } else {
            mes = parseInt(p1, 10);
            anio = p2.length === 2 ? 2000 + parseInt(p2, 10) : parseInt(p2, 10);
        }
    } else {
        // 2. Nombre de mes ("diciembre", "dic 2026") o número suelto ("12", "12 2026")
        const partes = texto.split(/\s+/);
        for (const parte of partes) {
            if (/^\d{4}$/.test(parte)) {
                anio = parseInt(parte, 10);
            } else if (/^\d{1,2}$/.test(parte)) {
                mes = parseInt(parte, 10);
            } else {
                const idxMes = MESES.findIndex(m => m.toLowerCase().startsWith(parte));
                if (idxMes !== -1) mes = idxMes + 1;
            }
        }
    }

    if (mes < 1 || mes > 12) mes = ahora.getMonth() + 1;

    return { mes, anio, mesNombre: MESES[mes - 1] };
}

function formatearMensajeTurnos(turnos, titulo, icono, mesNombre, anio) {
    const encabezado = [
        `${icono} <b>${titulo}</b>`,
        `📅 <i>${mesNombre} de ${anio}</i>`,
        `────────────────────`
    ].join("\n");

    const listaTurnos = turnos.map(({ DIA_SEMANA, PERSONAS }) => {
        const dia = escapeHtml(DIA_SEMANA);
        const personas = escapeHtml(PERSONAS);
        return `🔹 <code>${dia}</code> ➔ <b>${personas}</b>`;
    });

    return `${encabezado}\n\n${listaTurnos.join("\n")}`;
}

function formatearMensajeSinRegistros(titulo, mesNombre, anio) {
    return [
        `📭 <b>${titulo}</b>`,
        `📅 <i>${mesNombre} de ${anio}</i>`,
        `────────────────────`,
        `No hay turnos programados para este período.`
    ].join("\n");
}

export async function turnos(ctx, esCron = false) {
    const { tipo, mes, anio, mesNombre } = analizarPayload(ctx.payload);

    const esAulaVirtual = tipo === "av";
    const titulo = esAulaVirtual ? "TURNOS AULA VIRTUAL" : "TURNOS DE LIBERACIÓN";
    const icono = esAulaVirtual ? "💻" : "🚀";

    const vistaTurnos = new ViewTurnos();
    vistaTurnos.anio = anio;
    vistaTurnos.mes = mes;

    try {
        // Ajusta el nombre del método de Aula Virtual si en ViewTurnos se llama distinto
        const registros = esAulaVirtual
            ? await vistaTurnos.consultarTurnosRotativos()
            : await vistaTurnos.consultarTurnosLiberacion();

        if (!registros?.length) {
            if (esCron) return;

            await ctx.reply(
                formatearMensajeSinRegistros(titulo, mesNombre, anio),
                { parse_mode: "HTML" }
            );
            return;
        }

        const mensaje = formatearMensajeTurnos(registros, titulo, icono, mesNombre, anio);
        await ctx.reply(mensaje, { parse_mode: "HTML" });

    } catch (err) {
        const detalleError = escapeHtml(err?.stack || err?.message || String(err)).slice(0, 3800);
        const usuario = ctx.from
            ? `${escapeHtml(ctx.from.first_name)} (<code>${ctx.from.id}</code>)`
            : "Ejecución por Cron";

        // 1. Si no es cron, avisa al usuario sin mostrarle el código técnico
        if (!esCron) {
            await ctx.reply(
                `⚠️ <b>Ocurrió un error al consultar los turnos.</b>\nEl equipo técnico ya fue notificado.`,
                { parse_mode: "HTML" }
            );
        }

        // 2. Envía el detalle completo del error al USER_MASTER
        if (process.env.USER_MASTER) {
            await global.G_bot.telegram.sendMessage(
                process.env.USER_MASTER,
                `⚠️ <b>Error en comando /turnos</b>\n\n` +
                `<b>Origen:</b> ${usuario}\n` +
                `<b>Payload:</b> <code>${escapeHtml(ctx.payload || "(vacío)")}</code>\n\n` +
                `<pre>${detalleError}</pre>`,
                { parse_mode: "HTML" }
            );
        }
    }
}