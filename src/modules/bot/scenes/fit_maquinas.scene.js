import { Scenes } from 'telegraf';
import { generarTablaFitNombreApodo } from '../commands/fit/fit_maquinas.js';
import { MaquinaFit } from '../../../database/classes/MaquinaFit.js';

let slcNomina = ''
let sGrupoMuscular = ''

function obtenerOpcion(ctx){
    let opcion = ctx.message.text.trim().match(/\/(\d+)_/)
    
    opcion = opcion ? opcion[1] : ctx.message.text.trim()

    return opcion
}

const aGrupoMuscular = [
    {ID:1,DESCRIPCION:"Pecho"},
    {ID:2,DESCRIPCION:"Espalda"},
    {ID:3,DESCRIPCION:"Piernas"},
    {ID:4,DESCRIPCION:"Hombros"},
    {ID:5,DESCRIPCION:"Brazos"},
    {ID:6,DESCRIPCION:"Core"},
]

const fitMaquinasScene = new Scenes.WizardScene('fitMaquinasScene',

    // PASO 1: MOSTRAR TIPOS DE NOMINA ADEUDADO
    async (ctx) => {
        
        sGrupoMuscular = '💠 Selecciona grupo muscular:\n'
        
        let slcGrupoMuscular = ''

        aGrupoMuscular.forEach(({DESCRIPCION}, i) => {
            slcGrupoMuscular += `\n/${i + 1}_${DESCRIPCION}`
        });

        
        sGrupoMuscular += slcGrupoMuscular

        ctx.reply(sGrupoMuscular);
        return ctx.wizard.next();
    },
    //PASO 2
    async (ctx) => {
        let opcion = obtenerOpcion(ctx)

        if (opcion == '*') {
            ctx.reply('❌ Proceso detenido.');
            ctx.scene.leave()
            return
        }

        if (!Object.hasOwn(aGrupoMuscular, opcion - 1)) {
            await ctx.reply('❌ Opción invalida');
            await ctx.reply(sGrupoMuscular);
            return
        }

        const grupo_muscular = aGrupoMuscular[opcion - 1].DESCRIPCION.toLowerCase();

        const maquina_fit = new MaquinaFit();
        maquina_fit.grupo_muscular = grupo_muscular;

        const respuesta = await maquina_fit.consultarPorGrupoMuscular();
        const tabla_md = generarTablaFitNombreApodo(respuesta.rows);

        ctx.reply(`\`\`\`\n${tabla_md}\n\`\`\``, { parse_mode: "Markdown" })
        
        
        ctx.scene.leave()
    },
)

export default fitMaquinasScene;