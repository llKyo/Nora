import { consultarDatabase } from "../data-base.js";


export class Loto {

    constructor(id, fecha = null, loteria = null, sorteo = null, monto_total = null, monto_pozo = null, user_at = null) {
        this.id             = id;
        this.fecha          = fecha;
        this.loteria        = loteria;
        this.sorteo         = sorteo;
        this.monto_total    = monto_total;
        this.monto_pozo     = monto_pozo;
        this.user_at        = user_at;
    }

    registrar(){

        const fecha         = this.fecha ?  "'" + this.fecha   + "'" : "NULL"
        const loteria       = this.loteria ?  "'" + this.loteria + "'" : "NULL"
        const sorteo        = this.sorteo ?  this.sorteo : "NULL"
        const monto_total   = this.monto_total ?  this.monto_total : "NULL"
        const monto_pozo    = this.monto_pozo ?  this.monto_pozo : "NULL"
        const user_at       = this.user_at  ?  "'" + this.user_at  + "'" : "NULL"


        let query = "INSERT INTO LOTO"
        query += "(FECHA, LOTERIA, SORTEO, MONTO_TOTAL, MONTO_POZO, USER_AT) VALUES("
        query += `${fecha},`
        query += ` ${loteria},`
        query += ` ${sorteo},`
        query += ` ${monto_total},`
        query += ` ${monto_pozo},`
        query += ` ${user_at})`

        return consultarDatabase(query)
    }
}