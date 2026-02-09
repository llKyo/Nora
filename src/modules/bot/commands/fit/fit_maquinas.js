export function generarTablaFitNombreApodo(data) {

    const ANCHO_COL1 = 21;
    const ANCHO_COL2 = 20;

    const bar_col1 = "-".repeat(ANCHO_COL1);
    const bar_col2 = "-".repeat(ANCHO_COL2);

    const title_col1 = "Nombre";
    const title_col2 = "Apodo";

    let tabla = `${title_col1.padEnd(ANCHO_COL1)}  `;
    tabla += `${title_col2.padEnd(ANCHO_COL2)}\n`;
    tabla += `${bar_col1}  ${bar_col2}\n`;

    data.forEach(fila => {

        const col1 = "→ " + String(fila.nombre);
        const col2 = String(fila.apodo) === 'null' ? '' : String(fila.apodo);

        const lineasCol1 = partirTextoPorPalabras(col1, ANCHO_COL1 - 1);
        const lineasCol2 = partirTextoPorPalabras(col2, ANCHO_COL2 - 1);

        const totalLineas = Math.max(lineasCol1.length, lineasCol2.length);

        for (let i = 0; i < totalLineas; i++) {

            const textoCol1 = lineasCol1[i] ?? "";
            const textoCol2 = lineasCol2[i] ?? "";

            tabla +=
                `${textoCol1.padEnd(ANCHO_COL1)}  ` +
                `${textoCol2.padEnd(ANCHO_COL2)}\n`;
        }
    });

    return tabla;
}


function partirTextoPorPalabras(texto, ancho) {
    const palabras = texto.split(" ");
    const lineas = [];
    let lineaActual = "";

    for (const palabra of palabras) {
        if ((lineaActual + palabra).length <= ancho) {
            lineaActual += (lineaActual ? " " : "") + palabra;
        } else {
            lineas.push(lineaActual);
            lineaActual = palabra;
        }
    }

    if (lineaActual) {
        lineas.push(lineaActual);
    }

    return lineas;
}


export async function fit_maquinas(ctx, esCron = false) {

    ctx.session = { __scenes: ctx.session.__scenes || {} };
    
    ctx.scene.enter('fitMaquinasScene')

}