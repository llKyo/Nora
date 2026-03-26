import { consultarDatabase } from "../data-base.js";


export class Parametro {

    constructor( id = null, descripcion = null, valor_int = null, valor_str = null, user_at = null) {
        this.id             = id;
        this.descripcion    = descripcion;
        this.valor_int      = valor_int;
        this.valor_str      = valor_str;
        this.user_at        = user_at;
    }

    buscarPorID(){

        const id = this.id ? this.id : "NULL"

        let query = `SELECT ID, DESCRIPCION , VALOR_INT , VALOR_STR FROM PARAMETRO WHERE ID =` + id;

        return consultarDatabase(query)
    }
}