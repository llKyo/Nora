export function obtenerOpcion(ctx){
    let opcion = ctx.message.text.trim().match(/\/(\d+)_/)
    
    opcion = opcion ? opcion[1] : ctx.message.text.trim()

    return opcion
}