import { consultarDatabase, transformarParametro } from "../data-base.js";

export class Ingreso {

    constructor(id = null, fecha = '', descripcion = '', t_ingreso = null
        , t_remitente_ingreso = null, monto = null, credito = null, user_at) {

        this.id = id
        this.fecha = fecha
        this.descripcion = descripcion
        this.t_ingreso = t_ingreso
        this.t_remitente_ingreso = t_remitente_ingreso
        this.monto = monto
        this.credito = credito
        this.user_at = user_at
    }

    insertarIngreso() {

        if (!this.fecha ||isNaN(this.t_ingreso) || isNaN(this.t_remitente_ingreso) || isNaN(this.monto) || !this.user_at) {
            return false
        }

        let query = `INSERT INTO INGRESO`
        query += `(FECHA, DESCRIPCION, T_INGRESO, T_REMITENTE_INGRESO, MONTO, CREDITO, USER_AT)`
        query += ` VALUES(`
        query += `${transformarParametro(this.fecha)},`
        query += `${transformarParametro(this.descripcion)},`
        query += `${transformarParametro(this.t_ingreso)},`
        query += `${transformarParametro(this.t_remitente_ingreso)},`
        query += `${transformarParametro(this.monto)},`
        query += `${transformarParametro(this.credito)},`
        query += `${transformarParametro(this.user_at)}`
     
        query += `);`

        return consultarDatabase(query,2)
    }

}