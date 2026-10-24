import { Scenes } from 'telegraf';
import { obtenerOpcion } from '../../../utils/scenes_utils.js';
import { cargarIngresoEnBD } from '../commands/ingresos.js';

let sMsjSelectIngresos = '';
let sMsjResumen = '';

const cargarIngreso = new Scenes.WizardScene('cargarIngreso',
    async (ctx) => {

        sMsjSelectIngresos = '💠 Selecciona un tipo de ingreso:\n';

        sMsjSelectIngresos += `\n/1_Remuniracion`;
        sMsjSelectIngresos += `\n/2_Quincena`;

        await ctx.reply(sMsjSelectIngresos);

        ctx.wizard.next()
    },
    async (ctx) => {

        let opcion = obtenerOpcion(ctx);

        if (opcion == '*') {
            ctx.reply('❌ Proceso detenido.');
            ctx.scene.leave()
            return
        }

        switch (opcion) {
            case '1':
                ctx.session.tipo_ingreso = 2;
                ctx.session.tipo_remitente = 1;
                ctx.session.tipo_ingreso_desc = 'Remuneración';
                break;
            case '2':
                ctx.session.tipo_ingreso = 1;
                ctx.session.tipo_remitente = 2;
                ctx.session.tipo_ingreso_desc = 'Quincena';
                break;
            default:
                await ctx.reply('❌ Opción no válida.');
                await ctx.reply(sMsjSelectIngresos);
                return;
        }

        await ctx.reply('💰 Ingrese un monto:');

        ctx.wizard.next();
    },
    async (ctx) => {
        const montoTexto = ctx.message.text.trim();
        const monto = Number(montoTexto.replace(/\./g, ''));

        if (isNaN(monto)) {
            await ctx.reply('❌ Opción no válida. El valor ingresado no es un número.');
            await ctx.reply('💰 Ingrese un monto:');
            return; 
        }

        if (parseInt(monto) <= 0) {
            await ctx.reply('❌ Opción no válida. El valor ingresado no es un número positivo.');
            await ctx.reply('💰 Ingrese un monto:');
            return; 
        }

        ctx.session.monto = parseInt(monto);

        sMsjResumen = `🟡 Resumen\n\n`
        sMsjResumen += `Tipo de Ingreso: ${ctx.session.tipo_ingreso_desc}\n`
        sMsjResumen += `Monto: $ ${monto.toLocaleString('es-CL')}\n`
        sMsjResumen += `\n/1_Cargar\n/2_Cancelar`

        await ctx.reply(sMsjResumen);

        ctx.wizard.next();

    },
    async (ctx) => {

        let opcion = obtenerOpcion(ctx);

        switch (opcion) {
            case '1':
                await cargarIngresoEnBD(ctx);
                break;
            case '2':
                await ctx.reply('🗑️ Ingreso abortado.');
                break;
            default:
                await ctx.reply('❌ Opción no válida.');
                await ctx.reply(sMsjResumen);
                return;
        }

        ctx.scene.leave();
    }
)

export default cargarIngreso