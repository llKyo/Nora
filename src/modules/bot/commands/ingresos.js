import moment from "moment";
import { Ingreso } from "../../../database/classes/Ingreso.js"

export async function ingresos (ctx){
    
    await ctx.scene.enter('cargarIngreso')
}


export async function cargarIngresoEnBD(ctx){

    const {tipo_ingreso_desc, tipo_ingreso, tipo_remitente, monto} = ctx.session;

    const { id } = ctx.from;

    const ahora = moment().format('YYYYMMDD');

    const ingreso = new Ingreso();
    ingreso.fecha               = ahora;
    ingreso.descripcion         = tipo_ingreso_desc;
    ingreso.t_ingreso           = tipo_ingreso;
    ingreso.t_remitente_ingreso = tipo_remitente;
    ingreso.monto               = monto;
    ingreso.user_at             = 'NoraBot:' + id;


    ingreso.insertarIngreso().then(async resp => {
        if (resp.affectedRows <= 0) ctx.reply('Error al cargar Ingreso.');
        
        await ctx.reply('Ingreso cargado.');
        await ctx.reply('💰');
        
    }).catch(err => {
        ctx.reply('Error inesperado al cargar Ingreso.');
    });
    
}   