import { consultarDatabase, transformarParametro } from "../data-base.js";

export class ViewTurnos {

    constructor(anio = null, mes = null) {

        this.anio = anio
        this.mes = mes
    }

    consultarTurnosRotativos() {

        if (isNaN(this.anio) || isNaN(this.mes)) {
            return false
        }

        let query = `SELECT ANIO, MES, NUM_DIA, DIA_SEMANA, TOTAL_PERSONAS, PERSONAS FROM VIEW_TURNOS_ROTATIVOS`
        query += ` WHERE ANIO = ${transformarParametro(this.anio)}`
        query += ` AND MES = ${transformarParametro(this.mes)}`
        query += ` ORDER BY NUM_DIA;`

        return consultarDatabase(query, 2)
    }

    consultarTurnosLiberacion() {

        if (isNaN(this.anio) || isNaN(this.mes)) {
            return false
        }

        let query = `SELECT ANIO, MES, NUM_DIA, DIA_SEMANA, TOTAL_PERSONAS, PERSONAS FROM VIEW_TURNOS_LIBERACION`
        query += ` WHERE ANIO = ${transformarParametro(this.anio)}`
        query += ` AND MES = ${transformarParametro(this.mes)}`
        query += ` ORDER BY NUM_DIA;`

        return consultarDatabase(query, 2)
    }

}